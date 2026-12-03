import type { Locator, Page } from '@playwright/test';
import type { Logger } from '@utils/logger';

/**
 * A reusable UI fragment (header, footer, modal ...) scoped to a root locator.
 * Pages are built from components by composition ("a page HAS a header").
 */
export abstract class BaseComponent {
  protected abstract readonly componentName: string;
  protected readonly root: Locator;

  constructor(
    protected readonly page: Page,
    protected readonly logger: Logger,
    rootSelector: string,
  ) {
    this.root = page.locator(rootSelector).first();
  }

  async isVisible(): Promise<boolean> {
    return this.root.isVisible();
  }

  async waitUntilVisible(): Promise<void> {
    await this.root.waitFor({ state: 'visible' });
    this.logger.debug(`${this.componentName} is visible`);
  }
}
