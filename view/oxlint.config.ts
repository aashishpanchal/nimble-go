import {defineConfig} from 'oxlint';

export default defineConfig({
	ignorePatterns: ['bindings/**'],
	categories: {
		correctness: 'error',
	},
	plugins: ['react', 'typescript', 'unicorn', 'oxc'],
	rules: {
		'react/rules-of-hooks': 'error',
		'react/only-export-components': ['warn', {allowConstantExport: true}],
	},
	overrides: [
		{
			files: ['src/widgets/ui/**'],
			rules: {
				'react/only-export-components': 'off',
			},
		},
	],
});
