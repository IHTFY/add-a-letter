<script>
	import { dictionary, loadDictionary } from '#lib/dictionary.js';
	import { Label } from '#lib/components/ui/label/index.js';
	import { extraLetterCounts } from '#lib/stores/gameStore.js';

	export let word = '';
	// The word can appear twice in a puzzle, so the id comes from the position instead.
	export let index = 0;
	export let answer = '';
	/** @type {string | undefined} The parent's list of answers can be shorter than its words. */
	let userInput = '';
	export { userInput as value };
	let previousExtras = '';
	/** @type {string} */
	let wordStatus;

	// Recalculate extra letters
	$: {
		let available = word.split('');
		let extras = [];

		// Remove old letters from extraLetters store
		extraLetterCounts.update((counts) => {
			for (const letter of previousExtras) {
				counts[letter] = Math.max(0, (counts[letter] ?? 0) - 1);
			}
			return counts;
		});

		// Assign only on a real change: `userInput` is bound to the saved answers, and every
		// assignment writes them back, which would rerun this block forever.
		const cleaned = (userInput ?? '').replace(/[^a-zA-Z]/g, '').toLowerCase();
		if (cleaned !== userInput) userInput = cleaned;
		for (const char of cleaned) {
			const idx = available.indexOf(char);
			if (idx !== -1) {
				available.splice(idx, 1); // Use letter if available
			} else {
				extras.push(char);
				extraLetterCounts.update((counts) => {
					counts[char] = (counts[char] ?? 0) + 1;
					return counts;
				});
			}
		}

		if (cleaned.length === 0) {
			wordStatus = '';
		} else if (cleaned.length < 5) {
			wordStatus = 'short';
		} else if (!$dictionary.words) {
			if (!$dictionary.failed) loadDictionary();
			wordStatus = $dictionary.failed ? "Can't check words offline yet" : '';
		} else if (!$dictionary.words.includes(cleaned)) {
			wordStatus = 'not recognized';
		} else {
			wordStatus = '';
		}
		if (extras.length > 1) {
			wordStatus = `missing letter from ${word}`;
		}
		previousExtras = extras.join('');
	}
</script>

<div
	class="flex items-center justify-center gap-1.5 border-b border-border pb-[1.375rem] text-base font-extrabold uppercase sm:gap-2 sm:text-lg xl:text-xl 2xl:text-2xl short:text-base"
>
	<!-- Fixed width so the inputs line up down each column -->
	<Label
		class="w-[5.75em] shrink-0 text-[length:inherit] whitespace-nowrap sm:w-[6.25em]"
		for={`word-${String(index)}`}
	>
		<span class="font-serif font-bold">{word}</span> +
		<!-- The added letter goes in red on its own red line, like a proofreader's insertion. -->
		<span
			class="inline-block min-w-[1.25em] border-b-2 border-mark text-center leading-tight text-mark"
			>{previousExtras || '\u00a0'}<span class="sr-only">{previousExtras ? '' : '__'}</span></span
		> =
	</Label>

	<!-- Overlayed container for styling input -->
	<div class="relative w-[4.5em] shrink-0">
		<!-- Styled input text overlay -->
		<div class="pointer-events-none absolute inset-0 flex items-center justify-center">
			{#each (userInput ?? '').split('') as char, i (i)}
				{#if (userInput ?? '')
					.slice(0, i + 1)
					.split('')
					.filter((c) => c === char).length <= word.split('').filter((c) => c === char).length}
					<span>{char}</span> <!-- Normal letter (within expected count) -->
				{:else}
					<!-- The added letter, in red; wavy when another word already added it. -->
					<span
						class="text-mark"
						class:underline={($extraLetterCounts[char] ?? 0) > 1}
						class:decoration-wavy={($extraLetterCounts[char] ?? 0) > 1}
					>
						{char}
					</span>
				{/if}
			{/each}
		</div>

		<!-- Transparent Input Field; text stays at least 16px so iOS doesn't zoom on focus -->
		<input
			type="text"
			id={`word-${String(index)}`}
			pattern={'[a-zA-Z]{5}'}
			bind:value={userInput}
			on:input={() => {
				if ($dictionary.failed) loadDictionary();
			}}
			maxlength="5"
			class="h-9 w-full scroll-mt-[calc(var(--board-height,0px)+0.5rem)] rounded-none border-0 border-b-2 border-foreground/70 bg-transparent text-center text-transparent uppercase caret-foreground 2xl:h-11 two-pane:scroll-mt-2 short:h-8"
			placeholder=""
			autocomplete="off"
			autocapitalize="off"
		/>

		<!-- Below the input, inside the row gap, so messages don't shift the grid -->
		{#if answer}
			<p class="absolute top-full right-0 mt-0.5 text-sm text-sky-600 dark:text-sky-400">
				{answer}
			</p>
		{:else if wordStatus.length}
			<p
				class="absolute top-full right-0 mt-0.5 text-xs font-semibold whitespace-nowrap text-muted-foreground normal-case"
			>
				{wordStatus}
			</p>
		{/if}
	</div>
</div>
