/**
 * The configuration U-3 reads. **Every value here is an open parameter** — no
 * approved source fixes one — so each is read from the environment, and the
 * ones the unit cannot run without have **no default and no fallback**.
 *
 * Source: `aidlc-docs/construction/plans/u-3-access-and-accounts-code-generation-plan.md`
 * §6.8 (the open-parameter table) · `nfr-requirements.md` §5.1, §5.2, §5.5 ·
 * `business-logic-model.md` §2.3, §9 · `domain-entities.md` §4, §9.
 *
 * **A missing required value is a startup failure, not a silent default.**
 * SECURITY-09 forbids default credentials and NFR-05 requires every setting to
 * be documented; a fallback here would be a default credential by another name.
 */

/** The names of the environment variables U-3 reads. */
export const ENV = {
  TOKEN_SECRET: 'AUTH_TOKEN_SECRET',
  TOKEN_LIFETIME_SECONDS: 'AUTH_TOKEN_LIFETIME_SECONDS',
  TOKEN_ISSUER: 'AUTH_TOKEN_ISSUER',
  TOKEN_AUDIENCE: 'AUTH_TOKEN_AUDIENCE',
  COOKIE_NAME: 'AUTH_COOKIE_NAME',
  COOKIE_DOMAIN: 'AUTH_COOKIE_DOMAIN',
  HASH_COST: 'AUTH_HASH_COST',
  RATE_LIMIT_THRESHOLD: 'AUTH_RATE_LIMIT_THRESHOLD',
  RATE_LIMIT_WINDOW_SECONDS: 'AUTH_RATE_LIMIT_WINDOW_SECONDS',
  WEB_ORIGIN: 'WEB_ORIGIN',
} as const;

/**
 * The one value this unit refuses to start without. A token signed with a
 * known or guessed secret is a forgeable credential, so there is no fallback.
 */
export function requireEnv(name: string): string {
  const value = process.env[name];
  if (value === undefined || value.trim() === '') {
    throw new Error(
      `${name} is not set. U-3 refuses to start without it — no approved source fixes a default, and a fallback would be a default credential (SECURITY-09).`,
    );
  }
  return value;
}

/** A positive integer from the environment, or `undefined` when unset or invalid. */
export function optionalPositiveInteger(name: string): number | undefined {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === '') {
    return undefined;
  }
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${name} must be a positive integer; received "${raw}".`);
  }
  return value;
}

/**
 * The cookie's identity triple — **(name, domain, path)**. A `Set-Cookie`
 * whose name, domain or path differs does not replace the stored cookie; it
 * creates a **second, distinct** one, and the original survives, so the logout
 * would silently fail to end the session (`business-logic-model.md` §4.2).
 *
 * `CookiePath` is `/api` — fixed by `component-methods.md` §2.1, not configurable.
 */
export const COOKIE_PATH = '/api';

/** The three flags the approved contract fixes, at creation and at clearing. */
export const COOKIE_FLAGS = 'HttpOnly; Secure; SameSite=Strict' as const;

/**
 * The past instant the clearing cookie carries. `business-logic-model.md` §4.3
 * fixes it literally.
 */
export const CLEARED_EXPIRES = 'Thu, 01 Jan 1970 00:00:00 GMT' as const;
