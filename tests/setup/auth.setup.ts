import { env } from '@config/env.config';
import { expect, test as setup } from '@fixtures/index';

/**
 * Global authentication, executed once by the `setup` project before any
 * browser project starts. Its only job is to produce `.auth/user.json`, which
 * every project then loads through `use.storageState`.
 *
 *   AUTH_MODE=guest    (default) -> empty storage state, tests run signed out
 *   AUTH_MODE=cookies            -> inject session cookies, verify, persist
 */
setup('prepare storage state', async ({ page, context, cookieManager, logger }) => {
  logger.info(`Auth mode: ${env.authMode}`);

  if (env.authMode === 'guest') {
    cookieManager.writeGuestState();
    return;
  }

  // ---- AUTH_MODE=cookies ----------------------------------------------------
  await setup.step('Inject session cookies', async () => {
    await cookieManager.inject(context);
  });

  await setup.step('Verify the session is accepted', async () => {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    // A signed-out header says "Hello, sign in"; a valid session shows the customer name.
    await expect(
      page.locator('#nav-link-accountList-nav-line-1'),
      'Cookies were rejected or have expired: export fresh ones',
    ).not.toContainText(/sign in/i);
  });

  await setup.step('Persist storage state', async () => {
    await cookieManager.persist(context);
  });

  /* ---------------------------------------------------------------------------
   * REFERENCE: other ways to sign in. Kept commented; pick one per project.
   *
   * (A) UI login with credentials from a SecretsProvider
   *     (env vars, or AWS Secrets Manager once enabled in src/auth/secrets-provider.ts).
   *     Add `loginPage` and `secretsProvider` to the fixture list above.
   *
   *   const credentials = await secretsProvider.getCredentials();
   *   await loginPage.open();
   *   await loginPage.login(credentials);          // see the commented method in login.page.ts
   *   await cookieManager.persist(context);
   *
   * (B) Cookies stored in AWS Secrets Manager instead of a local file.
   *     Store the cookie JSON as the secret value, then:
   *
   *   import { GetSecretValueCommand, SecretsManagerClient } from '@aws-sdk/client-secrets-manager';
   *
   *   const client = new SecretsManagerClient({ region: process.env.AWS_REGION });
   *   const secret = await client.send(
   *     new GetSecretValueCommand({ SecretId: 'qa/amazon/session-cookies' }),
   *   );
   *   await cookieManager.inject(context, JSON.parse(secret.SecretString ?? '[]'));
   *   await cookieManager.persist(context);
   *
   * (C) API login (fastest, for applications that expose an auth endpoint):
   *
   *   const response = await page.request.post('/api/login', { data: credentials });
   *   expect(response.ok()).toBeTruthy();
   *   await page.context().storageState({ path: env.storageStatePath });
   *
   * (D) Several roles: write one file per role (.auth/admin.json, .auth/buyer.json)
   *     and select it in a spec with `test.use({ storageState: '.auth/admin.json' })`.
   * ------------------------------------------------------------------------ */
});
