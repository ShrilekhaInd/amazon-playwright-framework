import type { Locator } from '@playwright/test';
import { step } from '@utils/step.decorator';
import { BasePage } from './base.page';

export class ProductPage extends BasePage {
  // Product URLs are dynamic (/dp/<ASIN>); this page is reached through search results.
  protected readonly path = '/dp';
  protected readonly pageName = 'Product page';

  private readonly title: Locator = this.page.locator('#productTitle');
  private readonly price: Locator = this.page.locator('.a-price .a-offscreen').first();
  private readonly addToCartButton: Locator = this.page.locator('#add-to-cart-button');

  get productTitle(): Locator {
    return this.title;
  }

  async waitForLoaded(): Promise<void> {
    await this.title.waitFor({ state: 'visible' });
  }

  /** Polymorphism: a product cannot be opened by a fixed path, so the inherited behaviour is replaced. */
  override async open(): Promise<void> {
    throw new Error('ProductPage has no fixed URL. Use SearchResultsPage.openResult() instead.');
  }

  async getProductTitle(): Promise<string> {
    return (await this.title.innerText()).trim();
  }

  async getPrice(): Promise<string | null> {
    if ((await this.price.count()) === 0) return null;
    return (await this.price.textContent())?.trim() ?? null;
  }

  /** Some listings (out of stock, variation not selected) have no buy box. */
  async canAddToCart(): Promise<boolean> {
    return this.addToCartButton.isVisible();
  }

  @step('Product: add to cart')
  async addToCart(): Promise<void> {
    this.logger.info(`Adding to cart: ${await this.getProductTitle()}`);
    await this.addToCartButton.click();
  }
}
