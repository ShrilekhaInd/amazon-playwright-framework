/**
 * Central tag catalogue. Using constants instead of string literals keeps tags
 * typo-proof and discoverable.
 *
 *   npx playwright test --grep @smoke
 *   npx playwright test --grep "@search|@cart"
 *   npx playwright test --grep @regression --grep-invert @auth
 */
export const Tags = {
  SMOKE: '@smoke',
  REGRESSION: '@regression',
  SEARCH: '@search',
  CART: '@cart',
  ACCOUNT: '@account',
  /** Needs an authenticated session (AUTH_MODE=cookies). */
  AUTH: '@auth',
  /** Safe to run on the mobile-emulation projects. */
  MOBILE: '@mobile',
} as const;

export type Tag = (typeof Tags)[keyof typeof Tags];
