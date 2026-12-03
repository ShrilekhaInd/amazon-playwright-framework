import type { Locator } from '@playwright/test';
import { step } from '@utils/step.decorator';
import { BasePage } from './base.page';
import { ProductPage } from './product.page';

export class SearchResultsPage extends BasePage {
  protected readonly path = '/s';
  protected readonly pageName = 'Search results page';

  private readonly results: Locator = this.page.locator(
    '[data-component-type="s-search-result"][data-asin]:not([data-asin=""])',
  );

  get resultCards(): Locator {
    return this.results;
  }

  async waitForLoaded(): Promise<void> {
    await this.results.first().waitFor({ state: 'visible' });
  }

  async getResultCount(): Promise<number> {
    return this.results.count();
  }

  async getResultTitles(limit = 10): Promise<string[]> {
    const titles = await this.results.locator('h2').allInnerTexts();
    return titles
      .map((title) => title.trim())
      .filter(Boolean)
      .slice(0, limit);
  }

  /**
   * Opens a result by index. The storefront opens products in a new tab on some
   * locales, so we navigate with the link's href to keep the test in one tab.
   */
  @step('Results: open a product')
  async openResult(index = 0): Promise<ProductPage> {
    const link = this.results.nth(index).locator('a:has(h2), h2 a').first();
    const href = await link.getAttribute('href');
    if (!href) throw new Error(`Search result #${index} has no product link`);

    this.logger.info(`Opening search result #${index}`);
    await this.page.goto(href, { waitUntil: 'domcontentloaded' });
    await this.dismissInterruptions();

    const product = new ProductPage(this.page, this.logger);
    await product.waitForLoaded();
    return product;
  }
}
