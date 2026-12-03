import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import playwright from 'eslint-plugin-playwright';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  {
    ignores: ['node_modules', 'reports', 'test-results', 'playwright-report', 'logs', '.auth'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['tests/**/*.ts'],
    ...playwright.configs['flat/recommended'],
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      // Assertions frequently live inside test.step() callbacks and page objects.
      'playwright/expect-expect': 'off',
      // Conditional skips (bot challenge, auth mode) are a deliberate framework feature.
      'playwright/no-skipped-test': 'off',
      'playwright/no-conditional-in-test': 'off',
      // Tags come from the typed `Tags` catalogue (src/utils/tags.ts), which this rule cannot resolve.
      'playwright/valid-test-tags': 'off',
    },
  },
  prettier,
);
