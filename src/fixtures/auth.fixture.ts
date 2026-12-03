import { CookieManager } from '@auth/cookie-manager';
import { createSecretsProvider, type SecretsProvider } from '@auth/secrets-provider';
import { test as base } from './logger.fixture';

export type AuthFixtures = {
  /** Loads, injects and persists session cookies (see src/auth/cookie-manager.ts). */
  cookieManager: CookieManager;
  /** Source of credentials: env vars by default, AWS Secrets Manager when enabled. */
  secretsProvider: SecretsProvider;
};

export const test = base.extend<AuthFixtures>({
  cookieManager: async ({ logger }, use) => {
    await use(new CookieManager(logger.child('CookieManager')));
  },

  secretsProvider: async ({ logger }, use) => {
    const provider = createSecretsProvider();
    logger.debug(`Secrets provider: ${provider.name}`);
    await use(provider);
  },
});
