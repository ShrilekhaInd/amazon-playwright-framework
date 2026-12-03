import type { Locator, Page } from '@playwright/test';
import type { Logger } from '@utils/logger';
import { step } from '@utils/step.decorator';
import { BaseComponent } from './base.component';

/** The navigation bar shared by every storefront page. */
export class HeaderComponent extends BaseComponent {
  protected readonly componentName = 'Header';

  // Encapsulation: locators stay private; tests talk to intent-revealing methods.
  private readonly searchInput: Locator = this.page.locator('#twotabsearchtextbox');
  private readonly searchButton: Locator = this.page.locator('#nav-search-submit-button');
  private readonly cartLink: Locator = this.page.locator('#nav-cart');
  private readonly cartCount: Locator = this.page.locator('#nav-cart-count');
  private readonly accountLink: Locator = this.page.locator('#nav-link-accountList');
  private readonly accountGreeting: Locator = this.page.locator('#nav-link-accountList-nav-line-1');

  constructor(page: Page, logger: Logger) {
    super(page, logger, '#navbar-main, #navbar');
  }

  /** Exposed read-only for web-first assertions such as `toBeVisible()` / `toHaveValue()`. */
  get searchBox(): Locator {
    return this.searchInput;
  }

  @step('Header: search for a product')
  async searchFor(term: string): Promise<void> {
    this.logger.info(`Searching for "${term}"`);
    await this.searchInput.fill(term);
    await this.searchButton.click();
  }

  async getCartCount(): Promise<number> {
    const text = (await this.cartCount.textContent())?.trim() ?? '0';
    const count = Number.parseInt(text, 10);
    return Number.isNaN(count) ? 0 : count;
  }

  @step('Header: open the cart')
  async openCart(): Promise<void> {
    await this.cartLink.click();
  }

  async getAccountGreeting(): Promise<string> {
    return (await this.accountGreeting.innerText()).trim();
  }

  @step('Header: open account / sign-in')
  async openAccount(): Promise<void> {
    await this.accountLink.click();
  }
}
