import { defaultSearchTerm, searchScenarios } from '@data/search.data';
import { expect, test } from '@fixtures/index';
import { createLogger } from '@utils/logger';
import { Tags } from '@utils/tags';

// Worker-scoped logger for the beforeAll / afterAll hooks (test fixtures are per-test).
const suiteLogger = createLogger('search.spec');

test.describe('Amazon | Product search', { tag: Tags.SEARCH }, () => {
  test.beforeAll(async () => {
    suiteLogger.info(`Suite start: ${searchScenarios.length} data-driven scenario(s)`);
  });

  test.beforeEach(async ({ homePage }) => {
    await homePage.open();
    test.skip(await homePage.isBotChallengeShown(), 'Storefront served a bot challenge');
  });

  test.afterEach(async ({ page, logger }, testInfo) => {
    if (testInfo.status !== testInfo.expectedStatus) {
      logger.error(`Failed at URL: ${page.url()}`);
    }
  });

  test.afterAll(async () => {
    suiteLogger.info('Suite end');
  });

  test(
    'home page loads with the storefront title',
    { tag: [Tags.SMOKE, Tags.MOBILE] },
    async ({ page }) => {
      await expect(page).toHaveTitle(/amazon/i);
    },
  );

  test('search box is visible and editable', { tag: Tags.SMOKE }, async ({ homePage }) => {
    await test.step('Search box is shown in the header', async () => {
      await expect(homePage.header.searchBox).toBeVisible();
      await expect(homePage.header.searchBox).toBeEditable();
    });
  });

  // Data-driven: one test per scenario.
  for (const { term, expectedKeyword } of searchScenarios) {
    test(
      `searching for "${term}" returns relevant results`,
      { tag: Tags.REGRESSION },
      async ({ homePage, logger }) => {
        const results = await test.step(`Search for "${term}"`, async () => homePage.search(term));

        await test.step('Results are listed', async () => {
          await expect(results.resultCards.first()).toBeVisible();
          expect(await results.getResultCount()).toBeGreaterThan(0);
        });

        await test.step(`At least one title mentions "${expectedKeyword}"`, async () => {
          const titles = await results.getResultTitles();
          logger.info(`First ${titles.length} result title(s) captured`, { titles });
          expect(titles.join(' | ').toLowerCase()).toContain(expectedKeyword);
        });

        await test.step('Search term is kept in the search box', async () => {
          await expect(results.header.searchBox).toHaveValue(term);
        });
      },
    );
  }

  test.describe('Result details', () => {
    test(
      'opening a result shows the product page',
      {
        tag: Tags.REGRESSION,
        annotation: { type: 'feature', description: 'Search to product navigation' },
      },
      async ({ homePage }) => {
        const results = await test.step('Search', async () => homePage.search(defaultSearchTerm));

        const product = await test.step('Open the first result', async () => results.openResult(0));

        await test.step('Product title and URL are correct', async () => {
          await expect(product.productTitle).toBeVisible();
          // Soft assertion: report it, but keep checking the rest of the step.
          expect.soft(product.getUrl()).toMatch(/\/dp\/|\/gp\/|\/sspa\//);
          expect((await product.getProductTitle()).length).toBeGreaterThan(0);
        });
      },
    );
  });
});
