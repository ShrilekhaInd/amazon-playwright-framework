import type { Locator } from '@playwright/test';
import { step } from '@utils/step.decorator';
import { BasePage } from './base.page';

export class LoginPage extends BasePage {
  protected readonly path = '/ap/signin';
  protected readonly pageName = 'Sign-in page';

  private readonly emailInput: Locator = this.page
    .locator('input[type="email"], input[name="email"]')
    .first();
  // Used only by the commented UI-login reference below.
  // private readonly continueButton: Locator = this.page.locator('#continue');
  // private readonly passwordInput: Locator = this.page.locator('#ap_password');
  // private readonly signInButton: Locator = this.page.locator('#signInSubmit');

  get emailField(): Locator {
    return this.emailInput;
  }

  async waitForLoaded(): Promise<void> {
    await this.emailInput.waitFor({ state: 'visible' });
  }

  /**
   * Polymorphism: `/ap/signin` only works with the OpenID query string Amazon
   * generates, so this page is opened the way a user does it: via the header.
   */
  @step('Open sign-in page from the header')
  override async open(): Promise<void> {
    this.logger.info('Opening sign-in page through the account link');
    await this.page.goto('/', { waitUntil: 'domcontentloaded' });
    await this.dismissInterruptions();
    if (await this.isBotChallengeShown()) return;
    await this.header.openAccount();
    await this.waitForLoaded();
  }

  /* ---------------------------------------------------------------------------
   * REFERENCE: UI login. Kept commented on purpose.
   *
   * Amazon challenges automated sign-ins with OTP / CAPTCHA, so real suites use
   * the cookie flow (src/auth/cookie-manager.ts). On an application you own,
   * where test accounts are exempt from such challenges, the pattern is:
   *
   * @step('Sign in through the UI')
   * async login(credentials: Credentials): Promise<void> {
   *   this.logger.info('Signing in', { username: credentials.username }); // password is never logged
   *   await this.emailInput.fill(credentials.username);
   *   await this.continueButton.click();
   *   await this.passwordInput.fill(credentials.password);
   *   await this.signInButton.click();
   *   await this.page.waitForURL((url) => !url.pathname.startsWith('/ap/'));
   * }
   *
   * Credentials come from a SecretsProvider (env vars or AWS Secrets Manager),
   * never from the repository: see src/auth/secrets-provider.ts.
   * ------------------------------------------------------------------------ */
}
