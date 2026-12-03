import { test as base } from '@playwright/test';
import { createLogger, type Logger, MemoryTransport } from '@utils/logger';

export type LoggerFixtures = {
  /** Per-test logger. Its output goes to console, logs/execution.log and the test's report entry. */
  logger: Logger;
  /** Auto fixture: forwards browser console errors, page crashes and failed requests to the logger. */
  browserLogs: void;
};

export const test = base.extend<LoggerFixtures>({
  // Playwright requires the first argument to be an object destructuring pattern.
  // eslint-disable-next-line no-empty-pattern
  logger: async ({}, use, testInfo) => {
    const memory = new MemoryTransport();
    const scope = `${testInfo.project.name} › ${testInfo.titlePath.slice(1).join(' › ')}`;
    const logger = createLogger(scope, [memory]);

    logger.info(`▶ START (retry ${testInfo.retry}, worker ${testInfo.workerIndex})`);
    await use(logger);

    const summary = `■ END ${testInfo.status?.toUpperCase()} in ${testInfo.duration}ms`;
    if (testInfo.status === testInfo.expectedStatus) logger.info(summary);
    else logger.error(summary, { error: testInfo.error?.message });

    // Makes the log visible next to the test in the HTML and Allure reports.
    await testInfo.attach('execution-log', { body: memory.dump(), contentType: 'text/plain' });
  },

  browserLogs: [
    async ({ page, logger }, use) => {
      const browserLogger = logger.child('browser');

      page.on('console', (message) => {
        if (message.type() === 'error') browserLogger.debug(`console.error: ${message.text()}`);
      });
      page.on('pageerror', (error) => browserLogger.warn(`Uncaught page error: ${error.message}`));
      page.on('requestfailed', (request) =>
        browserLogger.debug(`Request failed: ${request.method()} ${request.url()}`, {
          reason: request.failure()?.errorText,
        }),
      );

      await use();
    },
    { auto: true },
  ],
});
