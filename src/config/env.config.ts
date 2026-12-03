import fs from 'node:fs';
import path from 'node:path';
import * as dotenv from 'dotenv';

export type AuthMode = 'guest' | 'cookies';
export type LogLevelName = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR' | 'SILENT';

const AUTH_MODES: readonly AuthMode[] = ['guest', 'cookies'];
const LOG_LEVELS: readonly LogLevelName[] = ['DEBUG', 'INFO', 'WARN', 'ERROR', 'SILENT'];

/**
 * Single source of truth for runtime configuration.
 *
 * OOP notes
 *  - Singleton: one immutable instance per process (private constructor + static accessor).
 *  - Encapsulation: parsing/validation of raw `process.env` strings is hidden; consumers
 *    only see typed, read-only properties.
 */
export class EnvConfig {
  private static instance?: EnvConfig;

  readonly testEnv: string;
  readonly baseUrl: string;
  readonly locale: string;
  readonly timezoneId: string;
  readonly isCI: boolean;
  readonly headless: boolean;
  readonly logLevel: LogLevelName;
  readonly authMode: AuthMode;
  readonly storageStatePath: string;
  readonly cookiesFilePath: string;

  private constructor() {
    EnvConfig.loadDotEnvFiles();

    this.testEnv = EnvConfig.read('TEST_ENV', 'prod');
    this.baseUrl = EnvConfig.read('BASE_URL', 'https://www.amazon.in').replace(/\/+$/, '');
    this.locale = EnvConfig.read('LOCALE', 'en-IN');
    this.timezoneId = EnvConfig.read('TIMEZONE_ID', 'Asia/Kolkata');
    this.isCI = EnvConfig.readBoolean('CI', false);
    this.headless = EnvConfig.readBoolean('HEADLESS', true);
    this.logLevel = EnvConfig.readEnum('LOG_LEVEL', LOG_LEVELS, 'INFO', (v) => v.toUpperCase());
    this.authMode = EnvConfig.readEnum('AUTH_MODE', AUTH_MODES, 'guest', (v) => v.toLowerCase());
    this.storageStatePath = path.resolve(process.cwd(), '.auth', 'user.json');
    this.cookiesFilePath = path.resolve(
      process.cwd(),
      EnvConfig.read('COOKIES_FILE', '.auth/cookies.json'),
    );
  }

  static get(): EnvConfig {
    return (EnvConfig.instance ??= new EnvConfig());
  }

  /** `.env.<TEST_ENV>` wins over `.env`; real environment variables win over both. */
  private static loadDotEnvFiles(): void {
    const candidates = [`.env.${process.env.TEST_ENV ?? 'prod'}`, '.env'];
    for (const file of candidates) {
      const fullPath = path.resolve(process.cwd(), file);
      if (fs.existsSync(fullPath)) {
        dotenv.config({ path: fullPath, quiet: true });
      }
    }
  }

  private static read(key: string, fallback: string): string {
    const value = process.env[key]?.trim();
    return value ? value : fallback;
  }

  private static readBoolean(key: string, fallback: boolean): boolean {
    const value = process.env[key]?.trim().toLowerCase();
    if (!value) return fallback;
    return ['1', 'true', 'yes', 'on'].includes(value);
  }

  private static readEnum<T extends string>(
    key: string,
    allowed: readonly T[],
    fallback: T,
    normalise: (raw: string) => string,
  ): T {
    const raw = process.env[key]?.trim();
    if (!raw) return fallback;
    const value = normalise(raw) as T;
    if (!allowed.includes(value)) {
      throw new Error(`Invalid ${key}="${raw}". Allowed values: ${allowed.join(', ')}`);
    }
    return value;
  }
}

export const env = EnvConfig.get();
