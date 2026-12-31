import { generateWords } from '#lib/generator.js';
import { get, writable } from 'svelte/store';

// Set when a saved value could not be read. Nothing is saved after that, so the game started
// from defaults cannot overwrite what is still in storage, until the player starts a new game.
let readFailed = false;
/** @type {Array<() => boolean>} */
const savers = [];
// Set while a value from another tab is being applied, or once this tab is reloading to pick up
// another tab's new puzzle. Nothing is saved then, so this tab never writes what it was just
// told back over what the other tab has saved since.
let applyingRemote = false;
let reloading = false;

/**
 * Create a writable store that automatically
 * syncs to localStorage under the given key.
 * @template T
 * @param {string} key The localStorage key
 * @param {T} initialValue The initial value
 * @param {(value: unknown) => boolean} [isValid] Ignores saved data in an unexpected shape
 * @param {boolean} [reloadOnRemoteChange] Reload this tab when another tab saves a different value
 */
function createPersistedStore(
	key,
	initialValue,
	isValid = () => true,
	reloadOnRemoteChange = false
) {
	// Create a regular writable store
	const store = writable(initialValue);

	// If we're in the browser, sync with localStorage
	if (typeof window !== 'undefined') {
		// 1) On load, pull existing data from localStorage
		let json = null;
		try {
			json = localStorage.getItem(key);
		} catch {
			// Blocked storage: start from the initial value and leave what is saved alone.
			readFailed = true;
		}
		try {
			if (json) {
				const saved = JSON.parse(json);
				if (isValid(saved)) store.set(saved);
			}
		} catch {
			// A damaged value: start from the initial value.
		}

		// 2) Anytime the store changes, save it to localStorage
		// Returns false when the value could not be written.
		const save = () => {
			if (readFailed || applyingRemote || reloading) return true;
			try {
				localStorage.setItem(key, JSON.stringify(get(store)));
				return true;
			} catch {
				// Blocked or full storage: keep playing without saving.
				return false;
			}
		};
		store.subscribe(save);
		savers.push(save);

		// 3) Another tab saved this value. A different puzzle restarts this tab from what is saved,
		// which drops its results screen and ad timer; other values are taken without saving.
		window.addEventListener('storage', (event) => {
			if (event.storageArea !== localStorage || event.key !== key || event.newValue === null)
				return;
			if (event.newValue === JSON.stringify(get(store))) return;
			try {
				// A late event for a value that was replaced since: the newer one has its own event.
				if (localStorage.getItem(key) !== event.newValue) return;
				const saved = JSON.parse(event.newValue);
				if (!isValid(saved)) return;
				if (reloadOnRemoteChange) {
					reloading = true;
					window.location.reload();
					return;
				}
				applyingRemote = true;
				try {
					store.set(saved);
				} finally {
					applyingRemote = false;
				}
			} catch {
				// A damaged value: keep this tab's.
			}
		});
	}

	return store;
}

/**
 * Four-letter words & five-letter words
 * are stored and persisted.
 */
const isWordList = (/** @type {number} */ length) => (/** @type {unknown} */ value) =>
	Array.isArray(value) &&
	value.every((word) => typeof word === 'string' && new RegExp(`^[a-z]{${length}}$`).test(word));
/** @type {import('svelte/store').Writable<string[]>} */
export const fourLetterWords = createPersistedStore('fourLetterWords', [], isWordList(4), true);
/** @type {import('svelte/store').Writable<string[]>} */
export const fiveLetterWords = createPersistedStore('fiveLetterWords', [], isWordList(5));

/**
 * What the player has typed for each word, saved so a reload or app update keeps their progress.
 * @type {import('svelte/store').Writable<string[]>}
 */
export const answers = createPersistedStore(
	'answers',
	[],
	(value) =>
		Array.isArray(value) &&
		value.every((answer) => typeof answer === 'string' && /^[a-z]{0,5}$/.test(answer))
);

/**
 * Track used letters if you want to mark them off.
 */
// initial value is an object with all letters set to zero {a:0, b:0, c:0, ...}
/** @type {import('svelte/store').Writable<Record<string, number>>} */
export const extraLetterCounts = writable(
	Object.fromEntries('abcdefghijklmnopqrstuvwxyz'.split('').map((letter) => [letter, 0]))
);

export const showAnswers = createPersistedStore(
	'showAnswers',
	false,
	(value) => typeof value === 'boolean'
);

/**
 * A saved puzzle is usable only when it has a clue and a solution for each of the 26 letters,
 * and each clue is its solution with one letter taken out.
 * @param {string[]} clues
 * @param {string[]} solutions
 */
function isCompletePuzzle(clues, solutions) {
	return (
		clues.length === 26 &&
		solutions.length === 26 &&
		clues.every((clue, i) => {
			const rest = [.../** @type {string} */ (solutions[i])];
			for (const letter of clue) {
				const at = rest.indexOf(letter);
				if (at === -1) return false;
				rest.splice(at, 1);
			}
			return rest.length === 1;
		})
	);
}

export function startGame() {
	// Keep a saved puzzle that is whole. Otherwise (nothing saved, or the clues or the solutions
	// were damaged or do not match) make a new one, because answers typed for the old clues no
	// longer fit it.
	if (isCompletePuzzle(get(fourLetterWords), get(fiveLetterWords))) return;
	generateWords();
	showAnswers.set(false);
	// The 26 word lines may already be on screen, each bound to its own answer slot, so every
	// slot needs a string before they draw again.
	answers.set(Array.from({ length: 26 }, () => ''));
}

export function newGame() {
	// Starting over on purpose may replace what could not be read.
	readFailed = false;
	// Overwrite existing puzzle with a fresh one
	generateWords();
	showAnswers.set(false);
	// Keep all 26 answer slots populated in case storage fails and the page does not reload.
	answers.set(Array.from({ length: 26 }, () => ''));
	// Reset all letter counts to zero
	extraLetterCounts.set(
		Object.fromEntries('abcdefghijklmnopqrstuvwxyz'.split('').map((letter) => [letter, 0]))
	);
	// A reset that changes nothing in memory (a damaged value read as the default) still replaces it.
	const saved = savers.map((save) => save()).every(Boolean);
	// HACK clear all user input
	// [...document.querySelectorAll('input')].forEach((node) => {
	// 	node.value = '';
	// 	node.previousElementSibling?.replaceChildren();
	// });
	// When the new puzzle could not be saved, the old one would come back on reload. Keep the new
	// one on screen instead; the old save stays untouched.
	if (saved) window.location.reload();
}
