export interface Credentials {
  readonly username: string;
  readonly password: string;
}

/**
 * Abstraction over "where do test credentials come from".
 * Polymorphism: callers depend on this interface only, so swapping `.env` for
 * AWS Secrets Manager / Vault / Azure Key Vault needs no change in tests.
 */
export interface SecretsProvider {
  readonly name: string;
  getCredentials(): Promise<Credentials>;
}

/** Reads credentials from environment variables (`.env` locally, CI secrets in pipelines). */
export class EnvSecretsProvider implements SecretsProvider {
  readonly name = 'env';

  async getCredentials(): Promise<Credentials> {
    const username = process.env.AMAZON_USERNAME;
    const password = process.env.AMAZON_PASSWORD;
    if (!username || !password) {
      throw new Error('AMAZON_USERNAME / AMAZON_PASSWORD are not set. See .env.example.');
    }
    return { username, password };
  }
}

/* -----------------------------------------------------------------------------
 * REFERENCE: AWS Secrets Manager provider (kept commented so the framework has
 * no AWS dependency by default).
 *
 * To enable:
 *   1. npm i -D @aws-sdk/client-secrets-manager
 *   2. Create a secret whose value is JSON: {"username":"...","password":"..."}
 *   3. Set SECRETS_SOURCE=aws, AWS_REGION and AWS_SECRET_ID (see .env.example)
 *   4. Uncomment this class and the `aws` branch in createSecretsProvider()
 *
 * Authentication uses the default AWS credential chain, so nothing is hard-coded:
 *   - locally : `aws sso login` / a named profile
 *   - CI      : GitHub OIDC -> IAM role (see the commented step in
 *               .github/workflows/playwright.yml). The role only needs
 *               `secretsmanager:GetSecretValue` on that one secret ARN.
 *
 * import { GetSecretValueCommand, SecretsManagerClient } from '@aws-sdk/client-secrets-manager';
 *
 * export class AwsSecretsManagerProvider implements SecretsProvider {
 *   readonly name = 'aws-secrets-manager';
 *   private readonly client: SecretsManagerClient;
 *   private cached?: Credentials; // one network call per worker
 *
 *   constructor(
 *     private readonly secretId = process.env.AWS_SECRET_ID ?? 'qa/amazon/test-user',
 *     region = process.env.AWS_REGION ?? 'ap-south-1',
 *   ) {
 *     this.client = new SecretsManagerClient({ region });
 *   }
 *
 *   async getCredentials(): Promise<Credentials> {
 *     if (this.cached) return this.cached;
 *
 *     const response = await this.client.send(
 *       new GetSecretValueCommand({ SecretId: this.secretId }),
 *     );
 *     if (!response.SecretString) {
 *       throw new Error(`Secret "${this.secretId}" has no SecretString`);
 *     }
 *
 *     const parsed = JSON.parse(response.SecretString) as Partial<Credentials>;
 *     if (!parsed.username || !parsed.password) {
 *       throw new Error(`Secret "${this.secretId}" must contain "username" and "password"`);
 *     }
 *     this.cached = { username: parsed.username, password: parsed.password };
 *     return this.cached;
 *   }
 * }
 *
 * The same idea works for session cookies: store the cookie JSON as a secret,
 * fetch it here and hand it to CookieManager instead of reading a local file.
 * -------------------------------------------------------------------------- */

/** Factory: picks the provider from SECRETS_SOURCE (defaults to environment variables). */
export function createSecretsProvider(): SecretsProvider {
  // if (process.env.SECRETS_SOURCE === 'aws') return new AwsSecretsManagerProvider();
  return new EnvSecretsProvider();
}
