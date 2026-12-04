import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';

export default [
  { ignores: ['dist/**', 'src/**/*.generated.ts', 'src/**/*.test.{ts,tsx}', 'src/test-utils/**'] },
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: { parser: tseslint.parser },
    plugins: { 'react-hooks': reactHooks },
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: {
      ...reactHooks.configs.flat.recommended.rules,
      // facebook/react#34743: flags legitimate subscription syncs; kept visible as a warning.
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
];
