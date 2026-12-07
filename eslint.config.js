import js from '@eslint/js';
import { defineConfig, includeIgnoreFile } from 'eslint/config';
import prettier from 'eslint-config-prettier';
import { configs as sonarjsConfigs } from 'eslint-plugin-sonarjs';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';
import { fileURLToPath } from 'node:url';
import ts from 'typescript-eslint';

const gitignorePath = fileURLToPath(new URL('./.gitignore', import.meta.url));

export default defineConfig(
	includeIgnoreFile(gitignorePath),
	js.configs.recommended,
	...ts.configs.strictTypeChecked,
	...svelte.configs.recommended,
	sonarjsConfigs.recommended,
	prettier,
	...svelte.configs.prettier,
	{
		languageOptions: {
			parserOptions: {
				projectService: true,
				tsconfigRootDir: import.meta.dirname,
				extraFileExtensions: ['.svelte']
			}
		},
		rules: {
			'@typescript-eslint/switch-exhaustiveness-check': [
				'error',
				{ allowDefaultCaseForExhaustiveSwitch: false, requireDefaultForNonUnion: true }
			],
			'@typescript-eslint/consistent-type-assertions': [
				'error',
				{ assertionStyle: 'as', objectLiteralTypeAssertions: 'never' }
			],
			complexity: ['error', 6],
			'max-depth': ['error', 2],
			'no-nested-ternary': 'error',
			'sonarjs/cognitive-complexity': ['error', 6]
		}
	},
	{
		files: ['src/**/*.{js,svelte}'],
		ignores: ['src/service-worker/**'],
		languageOptions: {
			globals: {
				...globals.browser
			}
		}
	},
	{
		files: ['src/service-worker/**/*.js'],
		languageOptions: {
			globals: {
				...globals.serviceworker
			}
		}
	},
	{
		files: ['*.config.js', 'scripts/**/*.mjs'],
		languageOptions: {
			globals: {
				...globals.node
			}
		}
	},
	{
		// Vitest specs run in Node with the happy-dom browser environment.
		files: ['test/**/*.js'],
		languageOptions: {
			globals: {
				...globals.node,
				...globals.browser
			}
		},
		rules: {
			// A test reads what it just built: `!` on a missing element fails on the next line anyway.
			'@typescript-eslint/no-non-null-assertion': 'off'
		}
	},
	{
		// svelte-eslint-parser runs type-aware rules on JS <script> blocks via ts.parser + projectService.
		// ban-ts-comment only inspects comments before the first program node,
		// so it misses @ts-nocheck inside Svelte <script> blocks.
		files: ['**/*.svelte'],
		languageOptions: {
			parserOptions: {
				parser: ts.parser
			}
		},
		rules: {
			'no-warning-comments': ['error', { terms: ['@ts-nocheck'], location: 'anywhere' }]
		}
	},
	// Existing checkJs exceptions, tracked in #ISSUE; clear per file.
	{
		files: [
			'scripts/generate-icons.mjs',
			'src/lib/components/AlphabetBoard.svelte',
			'src/lib/components/WordEntry.svelte',
			'src/lib/generator.js',
			'test/storageGuard.test.js',
			'vite.config.js'
		],
		rules: {
			'@typescript-eslint/ban-ts-comment': [
				'error',
				{ 'ts-nocheck': 'allow-with-description', minimumDescriptionLength: 10 }
			]
		}
	},
	{
		files: ['src/lib/components/AlphabetBoard.svelte', 'src/lib/components/WordEntry.svelte'],
		rules: {
			'no-warning-comments': 'off'
		}
	},
	// Existing strict-lint exceptions, tracked in #ISSUE; clear per file.
	{
		files: ['scripts/generate-icons.mjs'],
		rules: {
			'@typescript-eslint/restrict-template-expressions': 'off'
		}
	},
	{
		files: ['src/lib/ads.js'],
		rules: {
			'@typescript-eslint/no-confusing-void-expression': 'off',
			'@typescript-eslint/no-unnecessary-condition': 'off',
			'@typescript-eslint/no-unsafe-assignment': 'off',
			complexity: 'off',
			'max-depth': 'off',
			'sonarjs/cognitive-complexity': 'off'
		}
	},
	{
		files: ['src/lib/components/AlphabetBoard.svelte'],
		rules: {
			'@typescript-eslint/no-confusing-void-expression': 'off',
			'@typescript-eslint/no-unnecessary-condition': 'off',
			'@typescript-eslint/restrict-template-expressions': 'off',
			'no-nested-ternary': 'off',
			'sonarjs/no-nested-conditional': 'off'
		}
	},
	{
		files: ['src/lib/components/AppUpdater.svelte'],
		rules: {
			'@typescript-eslint/no-confusing-void-expression': 'off',
			'@typescript-eslint/use-unknown-in-catch-callback-variable': 'off'
		}
	},
	{
		files: ['src/lib/components/Game.svelte'],
		rules: {
			'@typescript-eslint/no-confusing-void-expression': 'off',
			'@typescript-eslint/no-floating-promises': 'off',
			'@typescript-eslint/no-unsafe-argument': 'off',
			'@typescript-eslint/no-unsafe-assignment': 'off',
			'@typescript-eslint/no-unsafe-call': 'off',
			'@typescript-eslint/no-unsafe-member-access': 'off',
			'@typescript-eslint/no-unsafe-return': 'off'
		}
	},
	{
		files: ['src/lib/components/WordEntry.svelte'],
		rules: {
			'@typescript-eslint/no-floating-promises': 'off',
			'@typescript-eslint/restrict-template-expressions': 'off'
		}
	},
	{
		files: ['src/lib/components/ui/button/button.svelte'],
		rules: {
			'@typescript-eslint/no-useless-default-assignment': 'off'
		}
	},
	{
		files: ['src/lib/components/ui/label/label.svelte'],
		rules: {
			'@typescript-eslint/no-useless-default-assignment': 'off'
		}
	},
	{
		files: ['src/lib/dictionary.js'],
		rules: {
			'@typescript-eslint/no-floating-promises': 'off',
			'@typescript-eslint/restrict-template-expressions': 'off'
		}
	},
	{
		files: ['src/lib/generator.js'],
		rules: {
			'@typescript-eslint/no-misused-spread': 'off',
			'@typescript-eslint/no-unsafe-argument': 'off',
			'@typescript-eslint/no-unsafe-assignment': 'off',
			'@typescript-eslint/no-unsafe-return': 'off',
			'@typescript-eslint/restrict-plus-operands': 'off',
			complexity: 'off',
			'max-depth': 'off',
			'sonarjs/cognitive-complexity': 'off'
		}
	},
	{
		files: ['src/lib/launch.js'],
		rules: {
			'@typescript-eslint/restrict-template-expressions': 'off'
		}
	},
	{
		files: ['src/lib/storageGuard.js'],
		rules: {
			'@typescript-eslint/no-confusing-void-expression': 'off',
			'@typescript-eslint/no-unnecessary-type-conversion': 'off',
			'sonarjs/void-use': 'off'
		}
	},
	{
		files: ['src/lib/stores/gameStore.js'],
		rules: {
			'@typescript-eslint/no-misused-spread': 'off',
			'@typescript-eslint/no-unsafe-argument': 'off',
			'@typescript-eslint/no-unsafe-assignment': 'off',
			'@typescript-eslint/restrict-template-expressions': 'off',
			complexity: 'off',
			'max-depth': 'off',
			'sonarjs/cognitive-complexity': 'off'
		}
	},
	{
		files: ['src/service-worker/index.js'],
		rules: {
			'@typescript-eslint/no-floating-promises': 'off',
			'@typescript-eslint/no-unsafe-member-access': 'off',
			complexity: 'off',
			'sonarjs/cognitive-complexity': 'off'
		}
	},
	{
		files: ['test/ads.test.js'],
		rules: {
			'@typescript-eslint/no-confusing-void-expression': 'off',
			'@typescript-eslint/no-unsafe-call': 'off',
			'@typescript-eslint/no-unsafe-member-access': 'off',
			'@typescript-eslint/unbound-method': 'off'
		}
	},
	{
		files: ['test/gameStore.test.js'],
		rules: {
			'@typescript-eslint/no-confusing-void-expression': 'off',
			'@typescript-eslint/no-unsafe-assignment': 'off',
			'@typescript-eslint/no-unsafe-call': 'off',
			'@typescript-eslint/no-unsafe-member-access': 'off',
			'@typescript-eslint/no-unsafe-return': 'off'
		}
	},
	{
		files: ['test/results.test.js'],
		rules: {
			'@typescript-eslint/no-unnecessary-condition': 'off',
			'@typescript-eslint/no-unsafe-argument': 'off',
			'@typescript-eslint/require-await': 'off'
		}
	},
	{
		files: ['test/storageGuard.test.js'],
		rules: {
			'sonarjs/prefer-specific-assertions': 'off'
		}
	}
);
