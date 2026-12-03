import { env } from '@config/env.config';
import { expect, test } from '@fixtures/index';
import { createLogger } from '@utils/logger';
import { Tags } from '@utils/tags';

const suiteLogger = createLogger('account.spec');

test.describe('Amazon | Account', { tag: Tags.ACCOUNT }, () => {
  test.beforeAll(async () => {
    suiteLogger.info(`Suite start (auth mode: ${env.authMode})`);
  });

  test.afterAll(async () => {
    suiteLogger.info('Suite end');
  });

  test.describe('Guest visitor', () => {
    // Override the project-level storage state: these tests must be signed out.
    test.use({ storageState: { cookies: [], origins: [] } });

    test.beforeEach(async ({ homePage }) => {
      await homePage.open();
      test.skip(await homePage.isBotChallengeShown(), 'Storefront served a bot challenge');
    });

    test('header invites the visitor to sign in', { tag: Tags.SMOKE }, async ({ homePage }) => {
      await test.step('Greeting asks to sign in', async () => {
        expect(await homePage.header.getAccountGreeting()).toMatch(/sign in/i);
      });
    });

    test(
      'account link leads to the sign-in page',
      { tag: Tags.REGRESSION },
      async ({ loginPage }) => {
        await test.step('Open sign-in from the header', async () => {
          await loginPage.open();
        });

        await test.step('Sign-in form is shown', async () => {
          expect(loginPage.getUrl()).toContain('/ap/signin');
          await expect(loginPage.emailField).toBeVisible();
        });
      },
    );
  });

  test.describe('Signed-in customer', { tag: Tags.AUTH }, () => {
    // Uses the storage state produced by tests/setup/auth.setup.ts.
    test.skip(env.authMode === 'guest', 'Needs AUTH_MODE=cookies (see README: Authentication)');

    test.beforeEach(async ({ homePage }) => {
      await homePage.open();
      test.skip(await homePage.isBotChallengeShown(), 'Storefront served a bot challenge');
    });

    test('header greets the customer by name', { tag: Tags.REGRESSION }, async ({ homePage }) => {
      await test.step('Greeting no longer asks to sign in', async () => {
        const greeting = await homePage.header.getAccountGreeting();
        expect(greeting).toMatch(/^hello/i);
        expect(greeting).not.toMatch(/sign in/i);
      });
    });
  });
});
