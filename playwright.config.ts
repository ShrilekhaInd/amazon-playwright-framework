import { defineConfig, devices, type ReporterDescription } from '@playwright/test';
import { env } from './src/config/env.config';
import { Tags } from './src/utils/tags';

const reporters: ReporterDescription[] = [
  ['list'],
  ['html', { outputFolder: 'reports/html', open: 'never' }],
  ['junit', { outputFile: 'reports/junit/results.xml' }],
  ['json', { outputFile: 'reports/json/results.json' }],
  ['allure-playwright', { resultsDir: 'reports/allure-results' }],
  ['./src/reporters/summary.reporter.ts', { outputFile: 'reports/summary.json' }],
];
if (env.isCI) reporters.push(['github']);

/** Shared by every browser project: start signed in (or as guest) and wait for `setup`. */
const authenticated = {
  storageState: env.storageStatePath,
};

const mobileOnly = new RegExp(Tags.MOBILE);

export default defineConfig({
  testDir: './tests',
  outputDir: 'test-results',

  fullyParallel: true,
  forbidOnly: env.isCI,
  retries: env.isCI ? 2 : 0,
  workers: env.isCI ? 2 : undefined,

  timeout: 60_000,
  expect: { timeout: 10_000 },

  reporter: reporters,

  use: {
    baseURL: env.baseUrl,
    headless: env.headless,
    locale: env.locale,
    timezoneId: env.timezoneId,
    actionTimeout: 15_000,
    navigationTimeout: 30_000,
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
  },

  projects: [
    // Runs once before the browser projects and produces .auth/user.json.
    {
      name: 'setup',
      testMatch: /.*\.setup\.ts/,
    },

    // --- Desktop: Playwright-bundled engines --------------------------------
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'], ...authenticated },
      dependencies: ['setup'],
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'], ...authenticated },
      dependencies: ['setup'],
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'], ...authenticated },
      dependencies: ['setup'],
    },

    // --- Desktop: branded browsers (need Chrome / Edge installed, or
    //     `npx playwright install chrome msedge`) ----------------------------
    {
      name: 'google-chrome',
      use: { ...devices['Desktop Chrome'], channel: 'chrome', ...authenticated },
      dependencies: ['setup'],
    },
    {
      name: 'microsoft-edge',
      use: { ...devices['Desktop Edge'], channel: 'msedge', ...authenticated },
      dependencies: ['setup'],
    },

    // --- Mobile emulation: only tests tagged @mobile, because the mobile
    //     storefront has a different layout ----------------------------------
    {
      name: 'mobile-chrome',
      use: { ...devices['Pixel 7'], ...authenticated },
      dependencies: ['setup'],
      grep: mobileOnly,
    },
    {
      name: 'mobile-safari',
      use: { ...devices['iPhone 15'], ...authenticated },
      dependencies: ['setup'],
      grep: mobileOnly,
    },
  ],
});
