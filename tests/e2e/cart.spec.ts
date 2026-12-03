import { defaultSearchTerm } from '@data/search.data';
import { expect, test } from '@fixtures/index';
import { createLogger } from '@utils/logger';
import { Tags } from '@utils/tags';

const suiteLogger = createLogger('cart.spec');

test.describe('Amazon | Shopping cart', { tag: Tags.CART }, () => {
  // Every test starts with a brand-new guest session so cart state never leaks between tests.
  test.use({ storageState: { cookies: [], origins: [] } });

  test.beforeAll(async () => {
    suiteLogger.info('Suite start: cart tests run as a guest with an empty cart');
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
    'a new guest session starts with an empty cart',
    { tag: Tags.SMOKE },
    async ({ homePage, cartPage }) => {
      await test.step('Header shows zero items', async () => {
        expect(await homePage.header.getCartCount()).toBe(0);
      });

      await test.step('Cart page lists no items', async () => {
        await cartPage.open();
        await expect(cartPage.cartItems).toHaveCount(0);
      });
    },
  );

  test(
    'adding a product increases the cart count',
    { tag: Tags.REGRESSION },
    async ({ homePage }) => {
      const results = await test.step('Search for a product', async () =>
        homePage.search(defaultSearchTerm));

      const product = await test.step('Open the first result', async () => results.openResult(0));

      test.skip(
        !(await product.canAddToCart()),
        'Listing has no buy box (out of stock or needs a variation)',
      );

      await test.step('Add the product to the cart', async () => {
        await product.addToCart();
      });

      await test.step('Header cart count becomes 1', async () => {
        // Polling assertion: the counter updates asynchronously after the click.
        await expect.poll(async () => product.header.getCartCount(), { timeout: 15_000 }).toBe(1);
      });
    },
  );
});
