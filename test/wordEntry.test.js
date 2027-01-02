// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import WordEntry from '../src/lib/components/WordEntry.svelte';

/** @type {Record<string, unknown> | undefined} */
let component;

beforeEach(() => {
	vi.stubGlobal(
		'fetch',
		vi.fn(() => Promise.resolve(new Response('image\n')))
	);
});

afterEach(async () => {
	if (component) await unmount(component);
	component = undefined;
	document.body.innerHTML = '';
	vi.restoreAllMocks();
	vi.unstubAllGlobals();
});

describe('WordEntry', () => {
	it('keeps ASCII I under Turkish locale lowercasing', () => {
		vi.spyOn(String.prototype, 'toLocaleLowerCase').mockImplementation(
			/** @this {string} */
			function () {
				return this.replace(/I/g, 'ı').toLowerCase();
			}
		);

		component = mount(WordEntry, {
			target: document.body,
			props: { word: 'mage', index: 0, value: 'IMAGE' }
		});
		flushSync();

		const input = /** @type {HTMLInputElement} */ (document.querySelector('input'));
		expect(input.value).toBe('image');
	});

	it('renders a 5-letter regex pattern so valid answers pass constraint validation', () => {
		component = mount(WordEntry, {
			target: document.body,
			props: { word: 'mage', index: 0, value: 'image' }
		});
		flushSync();

		const input = /** @type {HTMLInputElement} */ (document.querySelector('input'));
		expect(input.getAttribute('pattern')).toBe('[a-zA-Z]{5}');
		expect(input.validity.patternMismatch).toBe(false);

		input.value = 'imag';
		expect(input.validity.patternMismatch).toBe(true);
	});
});
