import fs from 'node:fs';
import path from 'node:path';
import type { BrowserContext } from '@playwright/test';
import { env } from '@config/env.config';
import type { Logger } from '@utils/logger';

export type CookieInput = Parameters<BrowserContext['addCookies']>[0][number];

/**
 * Cookie-based authentication.
 *
 * Why cookies instead of typing a password in every test?
 *  - Speed: login happens once in the `setup` project; every test then starts
 *    already signed in through Playwright's `storageState`.
 *  - Stability: Amazon protects its sign-in form with OTP / CAPTCHA challenges,
 *    which automated UI logins cannot (and should not) get past.
 *
 * Flow (AUTH_MODE=cookies)
 *   1. loadCookies()  - read session cookies from AMAZON_COOKIES_B64 or COOKIES_FILE
 *   2. inject()       - context.addCookies(...)
 *   3. persist()      - context.storageState({ path: '.auth/user.json' })
 *   4. playwright.config.ts points every browser project at that file.
 *
 * How to obtain cookies for a TEST account: sign in manually once, then export
 * the cookies for the storefront domain (DevTools > Application > Cookies, or
 * `npx playwright codegen --save-storage=.auth/user.json https://www.amazon.in`).
 * Never commit them: `.auth/` is git-ignored.
 */
export class CookieManager {
  constructor(
    private readonly logger: Logger,
    private readonly storageStatePath: string = env.storageStatePath,
  ) {}

  /** Reads cookies from the CI secret (base64 JSON) or, failing that, the local cookie file. */
  loadCookies(): CookieInput[] {
    const fromEnv = process.env.AMAZON_COOKIES_B64;
    let raw: string;
    let source: string;

    if (fromEnv) {
      raw = Buffer.from(fromEnv, 'base64').toString('utf8');
      source = 'AMAZON_COOKIES_B64';
    } else if (fs.existsSync(env.cookiesFilePath)) {
      raw = fs.readFileSync(env.cookiesFilePath, 'utf8');
      source = path.relative(process.cwd(), env.cookiesFilePath);
    } else {
      throw new Error(
        `AUTH_MODE=cookies but no cookies found. Set AMAZON_COOKIES_B64 or create ${env.cookiesFilePath} ` +
          '(format: src/auth/cookies.example.json).',
      );
    }

    const cookies = CookieManager.parse(raw);
    // Only names are logged; values are secrets.
    this.logger.info(`Loaded ${cookies.length} cookie(s) from ${source}`, {
      names: cookies.map((cookie) => cookie.name),
    });
    return cookies;
  }

  async inject(
    context: BrowserContext,
    cookies: CookieInput[] = this.loadCookies(),
  ): Promise<void> {
    await context.addCookies(cookies);
    this.logger.info(`Injected ${cookies.length} cookie(s) into the browser context`);
  }

  /** Saves cookies + localStorage so later projects can reuse the session. */
  async persist(context: BrowserContext): Promise<string> {
    fs.mkdirSync(path.dirname(this.storageStatePath), { recursive: true });
    await context.storageState({ path: this.storageStatePath });
    this.logger.info(
      `Storage state saved to ${path.relative(process.cwd(), this.storageStatePath)}`,
    );
    return this.storageStatePath;
  }

  /** Guest mode: an empty state file keeps the config identical for both auth modes. */
  writeGuestState(): string {
    fs.mkdirSync(path.dirname(this.storageStatePath), { recursive: true });
    fs.writeFileSync(this.storageStatePath, JSON.stringify({ cookies: [], origins: [] }, null, 2));
    this.logger.info('Guest mode: wrote empty storage state');
    return this.storageStatePath;
  }

  private static parse(raw: string): CookieInput[] {
    const parsed: unknown = JSON.parse(raw);
    // Accept either a bare cookie array or a full storageState object.
    const cookies = Array.isArray(parsed)
      ? parsed
      : (parsed as { cookies?: unknown } | null)?.cookies;
    if (!Array.isArray(cookies) || cookies.length === 0) {
      throw new Error('Cookie source must be a non-empty array of Playwright cookies');
    }
    for (const cookie of cookies as Partial<CookieInput>[]) {
      if (!cookie.name || typeof cookie.value !== 'string' || !(cookie.url || cookie.domain)) {
        throw new Error('Each cookie needs "name", "value" and either "url" or "domain" + "path"');
      }
    }
    return cookies as CookieInput[];
  }
}
