import { mergeTests } from '@playwright/test';
import { test as authTest } from './auth.fixture';
import { test as pagesTest } from './pages.fixture';

/**
 * The single `test` object every spec imports:
 *
 *   import { test, expect } from '@fixtures/index';
 *
 * It combines the logger, page-object and auth fixtures. New fixture modules
 * are added here once and become available everywhere.
 */
export const test = mergeTests(pagesTest, authTest);
export { expect } from '@playwright/test';
