# Amazon Playwright Framework

End-to-end test automation framework for the Amazon storefront, built with **Playwright** and **TypeScript**.

It is a reference implementation of the patterns used in production test suites: Page Object Model with real OOP design, custom fixtures, structured logging, cookie-based authentication with pluggable secrets, cross-browser projects, tags, and layered reporting.

> **Disclaimer.** This is an educational / portfolio project and is not affiliated with Amazon. Amazon's conditions of use restrict automated access, and the site may answer automation with a bot challenge. The framework never tries to get past such a challenge: affected tests are reported as _skipped_. Run it sparingly, or point `BASE_URL` at an application you own.

## Features

| Area              | What is included                                                                                                   |
| ----------------- | ------------------------------------------------------------------------------------------------------------------ |
| Page Object Model | `BasePage` (abstract) → `HomePage`, `SearchResultsPage`, `ProductPage`, `CartPage`, `LoginPage`; `HeaderComponent` |
| Fixtures          | Logger, page objects and auth fixtures, combined with `mergeTests` into one `test` import                          |
| Custom logger     | Levels, scopes, console + file + in-memory transports, secret redaction, log attached to every test in the report  |
| Authentication    | `setup` project + `storageState`; cookie injection; UI-login and AWS Secrets Manager shown as commented references |
| Browsers          | Chromium, Firefox, WebKit, Google Chrome, Microsoft Edge, mobile Chrome (Pixel 7), mobile Safari (iPhone 15)       |
| Tags              | `@smoke`, `@regression`, `@search`, `@cart`, `@account`, `@auth`, `@mobile`                                        |
| Reporting         | HTML, Allure, JUnit XML, JSON, GitHub annotations, plus a custom summary reporter (`reports/summary.json`)         |
| Spec structure    | `describe` (nested), `beforeAll` / `beforeEach` / `afterEach` / `afterAll`, `test.step`, data-driven tests         |
| Quality gates     | ESLint (typescript-eslint + eslint-plugin-playwright), Prettier, strict `tsc`                                      |
| CI                | GitHub Actions: lint + type-check, then a browser matrix with report artifacts                                     |

## Project structure

```
├── playwright.config.ts          # projects, reporters, timeouts, artefacts
├── src
│   ├── auth
│   │   ├── cookie-manager.ts      # load / inject / persist session cookies
│   │   ├── cookies.example.json   # cookie file format
│   │   └── secrets-provider.ts    # SecretsProvider interface, env provider, AWS provider (commented)
│   ├── components
│   │   ├── base.component.ts      # abstract UI fragment
│   │   └── header.component.ts    # search box, cart, account link
│   ├── config/env.config.ts       # typed, validated environment config (singleton)
│   ├── data/search.data.ts        # data-driven test input
│   ├── fixtures
│   │   ├── logger.fixture.ts      # per-test logger + browser console capture (auto fixture)
│   │   ├── pages.fixture.ts       # page objects as fixtures
│   │   ├── auth.fixture.ts        # cookieManager, secretsProvider
│   │   └── index.ts               # mergeTests -> the single `test` / `expect` import
│   ├── pages                      # page objects
│   ├── reporters/summary.reporter.ts
│   └── utils
│       ├── logger.ts              # Logger, transports, redaction
│       ├── step.decorator.ts      # @step() -> test.step()
│       └── tags.ts                # tag catalogue
├── tests
│   ├── setup/auth.setup.ts        # runs once, writes .auth/user.json
│   └── e2e                        # search, cart, account specs
└── .github/workflows/playwright.yml
```

## Getting started

Requires Node.js 20 or newer.

```bash
npm ci
npx playwright install --with-deps      # browsers + OS dependencies
cp .env.example .env                    # optional: every setting has a default
npm test
```

## Running tests

```bash
npm test                         # all projects
npm run test:chromium            # one browser (also :firefox, :webkit, :chrome, :edge)
npm run test:mobile              # mobile emulation (tests tagged @mobile)
npm run test:smoke               # --grep @smoke
npm run test:regression          # --grep @regression
npm run test:headed              # watch it run
npm run test:ui                  # Playwright UI mode
npm run test:debug               # Playwright Inspector

# Tag expressions
npx playwright test --grep "@search|@cart"
npx playwright test --grep @regression --grep-invert @auth
npx playwright test --project=firefox --grep @smoke
```

Tags are defined once in `src/utils/tags.ts` and applied with Playwright's `tag` option, at `describe` level (inherited by every test inside) and at test level.

## Configuration

All settings come from environment variables, optionally via `.env` or `.env.<TEST_ENV>`; see `.env.example`.

| Variable             | Default                 | Purpose                                    |
| -------------------- | ----------------------- | ------------------------------------------ |
| `BASE_URL`           | `https://www.amazon.in` | Storefront under test                      |
| `LOCALE`             | `en-IN`                 | Browser locale                             |
| `TIMEZONE_ID`        | `Asia/Kolkata`          | Browser time zone                          |
| `HEADLESS`           | `true`                  | Headless or headed                         |
| `LOG_LEVEL`          | `INFO`                  | `DEBUG`, `INFO`, `WARN`, `ERROR`, `SILENT` |
| `AUTH_MODE`          | `guest`                 | `guest` or `cookies`                       |
| `COOKIES_FILE`       | `.auth/cookies.json`    | Cookie file for `AUTH_MODE=cookies`        |
| `AMAZON_COOKIES_B64` | (unset)                 | Base64 cookie JSON; takes priority (CI)    |

## Authentication

Login is done **once**, in the `setup` project (`tests/setup/auth.setup.ts`). It writes `.auth/user.json`; every browser project depends on `setup` and loads that file through `storageState`, so tests start in the right session without repeating a login.

- **`AUTH_MODE=guest`** (default): an empty storage state is written and tests run signed out. Works with no configuration.
- **`AUTH_MODE=cookies`**: `CookieManager` reads session cookies from `AMAZON_COOKIES_B64` or `COOKIES_FILE`, injects them with `context.addCookies()`, verifies the header no longer says "sign in", and persists the storage state. Tests tagged `@auth` run only in this mode.

To get cookies for a test account, sign in manually once and save the session:

```bash
npx playwright codegen --save-storage=.auth/cookies.json https://www.amazon.in
```

Reference implementations kept as **comments**, ready to enable:

| Option                                   | Where                                                             |
| ---------------------------------------- | ----------------------------------------------------------------- |
| UI login with username / password        | `src/pages/login.page.ts`, `tests/setup/auth.setup.ts` (option A) |
| Credentials from AWS Secrets Manager     | `src/auth/secrets-provider.ts` (`AwsSecretsManagerProvider`)      |
| Session cookies from AWS Secrets Manager | `tests/setup/auth.setup.ts` (option B)                            |
| API login, multiple roles                | `tests/setup/auth.setup.ts` (options C and D)                     |
| AWS access from CI through GitHub OIDC   | `.github/workflows/playwright.yml`                                |

Security rules the framework follows: `.auth/` and `.env*` are git-ignored, cookie values and passwords are never logged (the logger redacts sensitive keys), and no credential lives in the repository.

## Logging

`src/utils/logger.ts` provides a small logger with pluggable transports. The `logger` fixture gives each test its own scoped logger:

```
2026-12-03T06:20:11.482Z [INFO ] [chromium › e2e/search.spec.ts › Amazon | Product search › ... › HomePage] Opening Home page (/)
```

Each line goes to the console, to `logs/execution.log`, and to an `execution-log` attachment on the test in the HTML and Allure reports. An auto fixture also forwards browser console errors, uncaught page errors and failed requests.

## Reporting

| Report         | Location                    | Open with                                              |
| -------------- | --------------------------- | ------------------------------------------------------ |
| HTML           | `reports/html`              | `npm run report`                                       |
| Allure         | `reports/allure-results`    | `npm run report:allure` (needs Java)                   |
| JUnit XML      | `reports/junit/results.xml` | CI test-result publishers                              |
| JSON           | `reports/json/results.json` | Custom tooling                                         |
| Custom summary | `reports/summary.json`      | Totals per project and per tag, flaky and failed lists |

On failure Playwright keeps a screenshot and video; a trace is recorded on the first retry (`npx playwright show-trace <trace.zip>`).

## OOP concepts in the code

| Concept       | Example                                                                                                                                                               |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Abstraction   | `BasePage` and `BaseComponent` are abstract; `SecretsProvider` and `LogTransport` are interfaces                                                                      |
| Inheritance   | Every page extends `BasePage`; `HeaderComponent` extends `BaseComponent`                                                                                              |
| Encapsulation | Locators are `private readonly`; pages expose intent-level methods and read-only getters; `EnvConfig` hides `process.env`                                             |
| Polymorphism  | `LoginPage.open()` and `ProductPage.open()` override the base behaviour; each page implements `waitForLoaded()`; transports and secrets providers are interchangeable |
| Composition   | Each page _has a_ `HeaderComponent`; the logger _has_ transports                                                                                                      |
| Patterns      | Singleton (`EnvConfig`), Factory (`createLogger`, `createSecretsProvider`), Template Method (`BasePage.open`), Decorator (`@step`)                                    |

## Writing a new test

1. Add or extend a page object in `src/pages` (extend `BasePage`, implement `path`, `pageName`, `waitForLoaded()`).
2. Register it in `src/fixtures/pages.fixture.ts`.
3. Write the spec:

```ts
import { expect, test } from '@fixtures/index';
import { Tags } from '@utils/tags';

test.describe('Feature', { tag: Tags.REGRESSION }, () => {
  test.beforeEach(async ({ homePage }) => {
    await homePage.open();
  });

  test('does something', async ({ homePage }) => {
    const results = await test.step('Search', async () => homePage.search('headphones'));

    await test.step('Results are shown', async () => {
      await expect(results.resultCards.first()).toBeVisible();
    });
  });
});
```

## Code quality

```bash
npm run lint        # ESLint
npm run typecheck   # tsc --noEmit (strict)
npm run format      # Prettier
```

## CI

`.github/workflows/playwright.yml` runs lint and type-check, then the suite on Chromium, Firefox and WebKit in parallel, and uploads reports, logs and traces as artifacts. It triggers on pull requests and manually (with a tag filter input); a nightly schedule is included as a comment.
