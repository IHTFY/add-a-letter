/**
 * Watches service worker updates and reloads when safe (never while typing in an input).
 * @param {{
 *   onUpdating?: () => void,
 *   sw?: Pick<ServiceWorkerContainer, 'controller' | 'addEventListener' | 'register'>,
 *   doc?: Document,
 *   reload?: () => void
 * }} [config]
 */
export function startAppUpdater({
	onUpdating = () => {},
	sw = navigator.serviceWorker,
	doc = document,
	reload = () => {
		location.reload();
	}
} = {}) {
	const listeners = new AbortController();
	const options = { signal: listeners.signal };
	// Pages that started without a service worker are taken over by the first one without a
	// reload; any later change of worker means a new version, so reload to load its files.
	let controlled = Boolean(sw.controller);
	let reloading = false;
	let reloadPending = false;
	/** @type {ServiceWorkerRegistration | undefined} */
	let registration;
	/** @type {ReturnType<typeof setTimeout> | undefined} */
	let focusTimer;

	const isTyping = () =>
		doc.visibilityState === 'visible' && doc.activeElement instanceof HTMLInputElement;

	function triggerReload() {
		if (reloading) return;
		reloading = true;
		reload();
	}

	const waitingWorker = () => (sw.controller ? registration?.waiting : null);

	// Answers are saved, so updating never loses progress, but don't reload under someone
	// mid-word: wait until they leave the input or switch away from the app.
	function applyUpdate() {
		if (listeners.signal.aborted || isTyping()) return;
		const waiting = waitingWorker();
		if (waiting) {
			onUpdating();
			waiting.postMessage({ type: 'SKIP_WAITING' });
			return;
		}
		if (reloadPending) triggerReload();
	}

	function checkForUpdate() {
		// Fails while offline; the next open or return to the app tries again.
		registration?.update().catch(() => {});
	}

	/** @param {ServiceWorkerRegistration} reg */
	function watchRegistration(reg) {
		if (listeners.signal.aborted) return;
		registration = reg;
		reg.addEventListener(
			'updatefound',
			() => {
				const worker = reg.installing;
				worker?.addEventListener(
					'statechange',
					() => {
						if (worker.state === 'installed') applyUpdate();
					},
					options
				);
			},
			options
		);
		// A version downloaded on an earlier visit may already be waiting.
		applyUpdate();
		checkForUpdate();
	}

	sw.addEventListener(
		'controllerchange',
		() => {
			if (!controlled) {
				controlled = true;
				return;
			}
			if (isTyping()) {
				reloadPending = true;
				return;
			}
			triggerReload();
		},
		options
	);

	sw.register('./service-worker.js')
		.then(watchRegistration)
		.catch((/** @type {unknown} */ error) => {
			console.error('Service worker not registered; offline play is off.', error);
		});

	doc.addEventListener(
		'visibilitychange',
		() => {
			if (doc.visibilityState === 'visible') checkForUpdate();
			else applyUpdate();
		},
		options
	);
	// Focus has moved on by the time this runs, so check where it went.
	doc.addEventListener(
		'focusout',
		() => {
			clearTimeout(focusTimer);
			focusTimer = setTimeout(applyUpdate);
		},
		options
	);
	// Installed apps can stay open for days.
	const interval = setInterval(checkForUpdate, 60 * 60 * 1000);

	return () => {
		listeners.abort();
		clearTimeout(focusTimer);
		clearInterval(interval);
	};
}
