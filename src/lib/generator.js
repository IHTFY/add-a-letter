import { COMMON4, FREQ4_RANKS, SCRABBLE4, WORDLES } from '#lib/bigwords.js';
import { fiveLetterWords, fourLetterWords } from '#lib/stores/gameStore.js';

/**
 * Shuffle an array
 * @template T
 * @param {T[]} a The array to shuffle
 * @returns {T[]} A shuffled copy
 */
const shuffle = (a) => {
	const arr = [...a];
	for (let i = arr.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		// Both indexes are inside the array.
		[arr[i], arr[j]] = /** @type {[T, T]} */ ([arr[j], arr[i]]);
	}
	return arr;
};

/**
 * Cut array like a deck of cards
 * @template T
 * @param {T[]} a The array to cut
 * @param {number} n The index to cut at, defaults to a random index
 * @returns {T[]} The cut array
 */
const cut = (a, n = Math.floor(Math.random() * a.length)) => [...a.slice(n), ...a.slice(0, n)];

/**
 * Get all unique n-length permutations of a string's subsets
 * @param {string} str The string to permute
 * @param {number} n The length of the permutations
 * @returns {string[]} An array of all permutations
 */
const permute = (str, n) => {
	if (n === 1) return str.split('');
	/** @type {Set<string>} */
	const perms = new Set();
	for (let i = 0; i < str.length; i++) {
		const rest = str.slice(0, i) + str.slice(i + 1);
		const restPerms = permute(rest, n - 1);
		for (const perm of restPerms) {
			perms.add(str.charAt(i) + perm);
		}
	}
	return [...perms];
};

/**
 * Filter out words that are not in the dictionary
 * @param {string[]} words The words to filter
 * @param {string[]} dict The dictionary to filter against
 * @returns {string[]} The words that are in the dictionary
 */
const filterWords = (words, dict) => words.filter((word) => dict.includes(word));

/**
 * Get a word containing a given letter
 * @param {string} letter The letter to include
 * @param {string[]} dict The dictionary to search
 * @returns {string} A word containing the letter
 */
const getWordWithLetter = (letter, dict) => dict.find((word) => word.includes(letter)) || '';

/** @type {Map<string, number> | undefined} */
let frequencyScores;

/**
 * Get how common a 4-letter word is. Only 4-letter permutations are ever sorted,
 * so the 5-letter frequency list stays out of the bundle.
 * @param {string} word The word to get frequency of
 * @returns {number} A score that is higher for more common words, 0 for unlisted words
 */
const getFrequency = (word) => {
	if (word.length === 4) {
		if (!frequencyScores) {
			const scores = new Map();
			FREQ4_RANKS.forEach((group, i) => {
				for (const w of group.split(' ')) scores.set(w, FREQ4_RANKS.length - i);
			});
			frequencyScores = scores;
		}
		return frequencyScores.get(word) || 0;
	} else {
		console.error('Unsupported word length');
		return 0;
	}
};

/**
 * Sort by frequency
 * @param {string[]} words The words to sort
 */
const sortByFrequency = (words) => {
	return words.sort((a, b) => getFrequency(b) - getFrequency(a));
};

/**
 * Pick a solution containing a letter, and a clue: its other four letters rearranged into a word.
 * @param {string} letter The letter the clue leaves out
 * @returns {[clue: string, solution: string] | undefined} Undefined when no Wordle word has the letter
 */
function pickClueAndSolution(letter) {
	const solutions = WORDLES.filter((word) => word.includes(letter));
	const dict = letter === 'q' ? SCRABBLE4 : COMMON4; // need more q words
	for (;;) {
		const solution = getWordWithLetter(letter, cut(solutions));
		if (!solution) return undefined;

		const otherLetters = solution.replace(letter, '');
		const common = filterWords(permute(otherLetters, otherLetters.length), dict);
		const clues = sortByFrequency(filterWords(common, SCRABBLE4)); // filter out non scrabble common words
		// Prefer a high frequency permutation. A solution with none is passed over for another.
		const clue = clues[Math.floor(clues.length * Math.random() ** 2)];
		if (clue) return [clue, solution];
	}
}

/**
 * Generate the 4-letter and 5-letter words for the game.
 */
export function generateWords() {
	const pairs = shuffle(
		'abcdefghijklmnopqrstuvwxyz'
			.split('')
			.map(pickClueAndSolution)
			.filter((pair) => pair !== undefined)
	);

	// Update the persistent stores
	fourLetterWords.set(pairs.map(([clue]) => clue));
	fiveLetterWords.set(pairs.map(([, solution]) => solution));
}
