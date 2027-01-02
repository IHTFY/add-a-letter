// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startAppUpdater } from '../src/lib/appUpdater.js';

/** @type {(() => void) | undefined} */
let stop;

beforeEach(() => {
	vi.useFakeTimers();
});

afterEach(() => {
	stop?.();
	stop = undefined;
	document.body.innerHTML = '';
	vi.useRealTimers();
	vi.restoreAllMocks();
});

function createEnv() {
	const swEvents = new EventTarget();
	const reg = Object.assign(new EventTarget(), {
		waiting: null,
		installing: null,
		update: () => Promise.resolve()
	});
	const sw = /** @type {ServiceWorkerContainer} */ (
		/** @type {unknown} */ (
			Object.assign(swEvents, {
				controller: { state: 'activated' },
				register: () => Promise.resolve(reg)
			})
		)
	);
	const reload = vi.fn();
	return { swEvents, reg, sw, reload };
}

describe('startAppUpdater', () => {
	it('defers a cross-tab controllerchange reload while typing in an input until focus leaves', async () => {
		const { swEvents, sw, reload } = createEnv();
		Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });

		const input = document.createElement('input');
		document.body.appendChild(input);
		input.focus();
		expect(document.activeElement).toBe(input);

		stop = startAppUpdater({ sw, doc: document, reload });
		await Promise.resolve();

		// Another tab triggers SKIP_WAITING while the player is typing here.
		swEvents.dispatchEvent(new Event('controllerchange'));
		expect(reload).not.toHaveBeenCalled();

		// Leaving the input triggers the deferred reload cleanly.
		input.blur();
		document.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
		await vi.advanceTimersByTimeAsync(10);
		expect(reload).toHaveBeenCalledTimes(1);
	});

	it('triggers a deferred cross-tab reload when switching away from the tab', async () => {
		const { swEvents, sw, reload } = createEnv();
		let visibility = 'visible';
		Object.defineProperty(document, 'visibilityState', {
			configurable: true,
			get: () => visibility
		});

		const input = document.createElement('input');
		document.body.appendChild(input);
		input.focus();

		stop = startAppUpdater({ sw, doc: document, reload });
		await Promise.resolve();

		swEvents.dispatchEvent(new Event('controllerchange'));
		expect(reload).not.toHaveBeenCalled();

		visibility = 'hidden';
		document.dispatchEvent(new Event('visibilitychange'));
		expect(reload).toHaveBeenCalledTimes(1);
	});

	it('reloads immediately on controllerchange when not typing, and ignores first-install claim', async () => {
		const { swEvents, sw, reload } = createEnv();
		Object.defineProperty(sw, 'controller', { configurable: true, value: null, writable: true });
		Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });

		stop = startAppUpdater({ sw, doc: document, reload });
		await Promise.resolve();

		// First-install claim does not reload.
		swEvents.dispatchEvent(new Event('controllerchange'));
		expect(reload).not.toHaveBeenCalled();

		// Subsequent update reloads once when no input is focused.
		swEvents.dispatchEvent(new Event('controllerchange'));
		swEvents.dispatchEvent(new Event('controllerchange'));
		expect(reload).toHaveBeenCalledTimes(1);
	});
});
