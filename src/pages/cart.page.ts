import type { Locator } from '@playwright/test';
import { BasePage } from './base.page';

export class CartPage extends BasePage {
  protected readonly path = '/gp/cart/view.html';
  protected readonly pageName = 'Cart page';

  private readonly cartContainer: Locator = this.page.locator('#sc-active-cart, #sc-empty-cart');
  private readonly items: Locator = this.page.locator('#sc-active-cart .sc-list-item[data-asin]');
  private readonly subtotal: Locator = this.page.locator('#sc-subtotal-amount-activecart');

  get cartItems(): Locator {
    return this.items;
  }

  async waitForLoaded(): Promise<void> {
    await this.cartContainer.first().waitFor({ state: 'visible' });
  }

  async getItemCount(): Promise<number> {
    return this.items.count();
  }

  async isEmpty(): Promise<boolean> {
    return (await this.getItemCount()) === 0;
  }

  async getSubtotal(): Promise<string | null> {
    if ((await this.subtotal.count()) === 0) return null;
    return (await this.subtotal.innerText()).trim();
  }
}
