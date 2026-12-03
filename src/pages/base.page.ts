import { test, type Locator, type Page } from '@playwright/test';
import { HeaderComponent } from '@components/header.component';
import type { Logger } from '@utils/logger';

/**
 * Parent of every page object.
 *
 * OOP notes
 *  - Abstraction : `path`, `pageName` and `waitForLoaded()` are a contract each page must fulfil.
 *  - Inheritance : navigation, interruption handling and bot-challenge detection are written once.
 *  - Composition : every page HAS a HeaderComponent.
 *  - Encapsulation: `page` is protected, so specs cannot bypass page objects by accident.
 */
export abstract class BasePage {
  /** Path relative to `baseURL`, e.g. `/gp/cart/view.html`. */
  protected abstract readonly path: string;
  protected abstract readonly pageName: string;

  readonly header: HeaderComponent;
  protected readonly logger: Logger;

  private readonly botChallenge: Locator;
  private readonly continueShoppingButton: Locator;
  private readonly rejectCookiesLink: Locator;

  constructor(
    protected readonly page: Page,
    logger: Logger,
  ) {
    this.logger = logger.child(this.constructor.name);
    this.header = new HeaderComponent(page, this.logger);
    this.botChallenge = page.locator('form[action*="validateCaptcha"], #captchacharacters');
    this.continueShoppingButton = page.getByRole('button', { name: /continue shopping/i });
    this.rejectCookiesLink = page.locator('#sp-cc-rejectall-link');
  }

  /** Each page decides what "ready" means (template-method hook used by `open()`). */
  abstract waitForLoaded(): Promise<void>;

  /**
   * Template method: navigate, clear overlays, then wait for the page-specific
   * "ready" signal. Reported as a step via `test.step()` directly; concrete
   * classes use the shorter `@step()` decorator for the same effect.
   */
  async open(): Promise<void> {
    await test.step(`Open ${this.pageName}`, async () => {
      this.logger.info(`Opening ${this.pageName} (${this.path})`);
      await this.page.goto(this.path, { waitUntil: 'domcontentloaded' });
      await this.dismissInterruptions();
      if (await this.isBotChallengeShown()) {
        this.logger.warn(`${this.pageName}: storefront served a bot challenge`);
        return;
      }
      await this.waitForLoaded();
    });
  }

  async getTitle(): Promise<string> {
    return this.page.title();
  }

  getUrl(): string {
    return this.page.url();
  }

  /**
   * Amazon may answer automated traffic with a CAPTCHA page. The framework never
   * tries to get past it; specs call this and `test.skip()` so the run reports
   * "skipped: bot challenge" instead of a misleading product failure.
   */
  async isBotChallengeShown(): Promise<boolean> {
    return this.botChallenge.first().isVisible();
  }

  /** Clears overlays that would intercept clicks: soft interstitial and the EU cookie banner. */
  protected async dismissInterruptions(): Promise<void> {
    if (await this.continueShoppingButton.isVisible()) {
      this.logger.debug('Dismissing "continue shopping" interstitial');
      await this.continueShoppingButton.click();
    }
    if (await this.rejectCookiesLink.isVisible()) {
      this.logger.debug('Declining non-essential cookies');
      await this.rejectCookiesLink.click();
    }
  }
}
