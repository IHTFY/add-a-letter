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
	// Existing strict-lint exceptions, tracked in #52; clear per file.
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
	}
);
