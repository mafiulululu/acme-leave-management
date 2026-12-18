import type { Request, Response } from 'express';
import { CLEARED_EXPIRES, COOKIE_FLAGS, COOKIE_PATH } from './auth.config';

/**
 * The cookie contract — **one definition, used by both operations**, so the
 * cookie set at sign-in and the cookie cleared at logout are guaranteed to
 * match.
 *
 * Source: `component-methods.md` §2.1 · `domain-entities.md` §4 ·
 * `business-logic-model.md` §4.1–§4.3.
 *
 * **No cookie-parser middleware is used** — U-3 adds no dependency (plan §6.1).
 * The request's `Cookie` header is parsed here and the response's `Set-Cookie`
 * header is written here.
 *
 * **The identity triple is (name, domain, path).** A `Set-Cookie` whose name,
 * domain or path differs does not *replace* the stored cookie — it creates a
 * **second, distinct** cookie, the original survives, the browser then sends
 * **both** on every request, and the logout silently fails to end the session
 * (`business-logic-model.md` §4.2). That is *"the one thing that would break
 * it"* (`components.md` C-1).
 */

/** The cookie's identity triple, read once from configuration. */
export interface CookieIdentity {
  readonly name: string;
  /** `undefined` means the cookie is host-only — no `Domain` attribute is written. */
  readonly domain?: string;
}

/**
 * The `Set-Cookie` value that **creates** the credential.
 *
 * `Max-Age` **equals the token's own expiry**, so the browser discards the
 * cookie exactly when the API would refuse the token (`business-logic-model.md`
 * §2.2, §4.4).
 */
export function creationHeader(
  identity: CookieIdentity,
  token: string,
  maxAgeSeconds: number,
): string {
  const attributes = [
    `${identity.name}=${token}`,
    `Max-Age=${maxAgeSeconds}`,
    `Path=${COOKIE_PATH}`,
    ...(identity.domain === undefined ? [] : [`Domain=${identity.domain}`]),
    COOKIE_FLAGS,
  ];
  return attributes.join('; ');
}

/**
 * The `Set-Cookie` value that **clears** the credential — the same name,
 * `Domain` and `Path`, with `Max-Age=0`, a past `Expires` and an empty value.
 *
 * `business-logic-model.md` §4.3 fixes the header literally:
 *
 * ```
 * Set-Cookie: <CookieName>=; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT;
 *             Path=/api; HttpOnly; Secure; SameSite=Strict
 * ```
 *
 * **`HttpOnly` does not prevent the clearing** — it restricts *script* from
 * reading the cookie, not the *server* from instructing the browser to delete
 * it (`business-logic-model.md` §4.2).
 *
 * **Both `Max-Age=0` and a past `Expires`:** `Max-Age=0` is the unambiguous
 * immediate-expiry form, and the past `Expires` is the belt-and-braces form for
 * any client that does not honour `Max-Age`.
 */
export function clearingHeader(identity: CookieIdentity): string {
  const attributes = [
    `${identity.name}=`,
    'Max-Age=0',
    `Expires=${CLEARED_EXPIRES}`,
    `Path=${COOKIE_PATH}`,
    ...(identity.domain === undefined ? [] : [`Domain=${identity.domain}`]),
    COOKIE_FLAGS,
  ];
  return attributes.join('; ');
}

/** Write the creation header onto a response. */
export function setCookie(
  response: Response,
  identity: CookieIdentity,
  token: string,
  maxAgeSeconds: number,
): void {
  response.setHeader('Set-Cookie', creationHeader(identity, token, maxAgeSeconds));
}

/** Write the clearing header onto a response. */
export function clearCookie(response: Response, identity: CookieIdentity): void {
  response.setHeader('Set-Cookie', clearingHeader(identity));
}

/**
 * Read the credential from the request — **the cookie first, then an
 * `Authorization: Bearer` header** (plan §6.4, the user's approved position).
 *
 * Three approved artefacts permit the bearer form — `component-dependency.md:37`
 * (`HTTP /api  (cookie or bearer)`), `components.md:125` and
 * `unit-of-work.md:212` — while the U-3 Functional Design artefacts describe the
 * credential as a cookie. Reading both satisfies each reading. **The cookie
 * remains the only credential the API ever issues.**
 *
 * Returns `undefined` when no credential is presented at all; whether the
 * credential is *valid* is the token verifier's question, not this function's.
 */
export function readCredential(request: Request, identity: CookieIdentity): string | undefined {
  const fromCookie = readCookie(request, identity.name);
  if (fromCookie !== undefined) {
    return fromCookie;
  }

  const header = request.headers.authorization;
  if (typeof header === 'string' && header.startsWith('Bearer ')) {
    const value = header.slice('Bearer '.length).trim();
    return value === '' ? undefined : value;
  }
  return undefined;
}

/**
 * Read one cookie by name from the request's `Cookie` header.
 *
 * Written by hand because no cookie middleware is installed. A `Cookie` header
 * is `name=value; name=value`; a value may itself contain `=`, so only the
 * **first** `=` separates the pair.
 */
function readCookie(request: Request, name: string): string | undefined {
  const header = request.headers.cookie;
  if (typeof header !== 'string') {
    return undefined;
  }
  for (const part of header.split(';')) {
    const separator = part.indexOf('=');
    if (separator === -1) {
      continue;
    }
    if (part.slice(0, separator).trim() === name) {
      const value = part.slice(separator + 1).trim();
      return value === '' ? undefined : value;
    }
  }
  return undefined;
}
