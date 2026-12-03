import { CartPage } from '@pages/cart.page';
import { HomePage } from '@pages/home.page';
import { LoginPage } from '@pages/login.page';
import { ProductPage } from '@pages/product.page';
import { SearchResultsPage } from '@pages/search-results.page';
import { test as base } from './logger.fixture';

export type PageFixtures = {
  homePage: HomePage;
  searchResultsPage: SearchResultsPage;
  productPage: ProductPage;
  cartPage: CartPage;
  loginPage: LoginPage;
};

/**
 * Page objects as fixtures: specs just ask for `{ homePage }`.
 * Fixtures are lazy, so only the pages a test actually uses are constructed.
 */
export const test = base.extend<PageFixtures>({
  homePage: async ({ page, logger }, use) => {
    await use(new HomePage(page, logger));
  },
  searchResultsPage: async ({ page, logger }, use) => {
    await use(new SearchResultsPage(page, logger));
  },
  productPage: async ({ page, logger }, use) => {
    await use(new ProductPage(page, logger));
  },
  cartPage: async ({ page, logger }, use) => {
    await use(new CartPage(page, logger));
  },
  loginPage: async ({ page, logger }, use) => {
    await use(new LoginPage(page, logger));
  },
});
