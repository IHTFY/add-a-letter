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
});
