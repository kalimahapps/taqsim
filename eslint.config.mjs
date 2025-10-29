import eslintConfig from '@kalimahapps/eslint-config';
import kalimahAppsTailwind from '@kalimahapps/eslint-plugin-tailwind';
export default [
	...eslintConfig, {
		plugins: {
			kalimahAppsTailwind,
		},
		rules: {
			'kalimahAppsTailwind/sort': 'warn',
			'kalimahAppsTailwind/multiline': 'warn',
			'no-undef': 'off',
			'vue/no-undef-properties': 'off',

			'unicorn/prevent-abbreviations': [
				'warn', {
					checkFilenames: false,
				},
			],
			'unicorn/numeric-separators-style': 'off',

			// This rule is causing an error:
			// `Cannot read properties of undefined (reading 'decoration')` error
			// Disable it until it's fixed
			'unicorn/expiring-todo-comments': 'off',

		},
	},
];