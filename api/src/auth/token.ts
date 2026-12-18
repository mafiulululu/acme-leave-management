import { createHmac, timingSafeEqual } from 'node:crypto';
import { UnauthenticatedError } from '../common/errors/domain-errors';
import { Role } from '../persistence/enums';
import { Instant, UserId } from '../persistence/shared-types';

/**
 * The access token — signed and verified with Node's built-in `crypto`, so U-3
 * adds **no dependency** and `api/package.json` stays as U-1 authored it
 * (D-CG-02 · plan §6.1).
 *
 * Source: `components.md` C-1 responsibility 3 — *"Issue the access token
 * carrying the account's identity and role"* · `nfr-requirements.md` §5.2
 * (SECURITY-08) · `business-logic-model.md` §2.2, §2.3, §4.4.
 *
 * **The signing algorithm, the issuer, the audience and the lifetime are open
 * parameters** — no approved source fixes one. HS256 is this plan's position
 * (plan §6.8); the other three are read from configuration and validated on
 * every verification.
 *
 * **No status code is chosen here.** A refusal is an `UnauthenticatedError`; C-15
 * maps it to 401 (`business-rules.md` §4).
 */

/** The fixed JOSE header. `alg` is `HS256`; `none` is never accepted. */
const HEADER = { alg: 'HS256', typ: 'JWT' } as const;

/** The claims the token carries. The role is read from the account record only (D-P1-18). */
export interface TokenClaims {
  readonly sub: UserId;
  readonly role: Role;
  readonly fullName: string;
  readonly iat: number;
  readonly exp: number;
  readonly iss: string;
  readonly aud: string;
}

/** What `issue` returns — the token and the instant it expires. */
export interface IssuedToken {
  readonly token: string;
  readonly expiresAt: Instant;
}

/** The signing and validation parameters, all read from configuration. */
export interface TokenOptions {
  readonly secret: string;
  readonly issuer: string;
  readonly audience: string;
  /** The token's lifetime in seconds. Open — no approved value (`business-logic-model.md` §2.3). */
  readonly lifetimeSeconds: number;
}

/** base64url without padding — RFC 7515's own encoding, so no `=` appears in a cookie. */
function encode(value: string): string {
  return Buffer.from(value, 'utf8').toString('base64url');
}

function decode(value: string): string {
  return Buffer.from(value, 'base64url').toString('utf8');
}

/** The HMAC-SHA256 signature over `header.payload`. */
function sign(signingInput: string, secret: string): string {
  return createHmac('sha256', secret).update(signingInput).digest('base64url');
}

/**
 * Issue a token for an account.
 *
 * `expiresAt` is the token's own expiry, and the cookie's `Max-Age` **equals**
 * it — the equality is the only thing the approved design fixes
 * (`business-logic-model.md` §2.3).
 */
export function issue(
  account: { readonly id: UserId; readonly role: Role; readonly fullName: string },
  options: TokenOptions,
  now: Instant = new Date(),
): IssuedToken {
  const issuedAt = Math.floor(now.getTime() / 1000);
  const expiresAt = issuedAt + options.lifetimeSeconds;

  const claims: TokenClaims = {
    sub: account.id,
    role: account.role,
    fullName: account.fullName,
    iat: issuedAt,
    exp: expiresAt,
    iss: options.issuer,
    aud: options.audience,
  };

  const signingInput = `${encode(JSON.stringify(HEADER))}.${encode(JSON.stringify(claims))}`;
  return {
    token: `${signingInput}.${sign(signingInput, options.secret)}`,
    expiresAt: new Date(expiresAt * 1000),
  };
}

/**
 * Verify a token and return its claims, or raise `UnauthenticatedError`.
 *
 * **SECURITY-08** requires server-side validation of the signature, the
 * expiration, the audience and the issuer — all four are checked, in that
 * order, and any failure answers the same refusal.
 *
 * The signature comparison is **constant-time**. A byte-by-byte comparison
 * would leak how much of a forged signature was correct, which is the classic
 * way a token secret is recovered one byte at a time.
 */
export function verify(
  token: string,
  options: Omit<TokenOptions, 'lifetimeSeconds'>,
  now: Instant = new Date(),
): TokenClaims {
  const parts = token.split('.');
  if (parts.length !== 3) {
    throw new UnauthenticatedError('The credential is not valid.');
  }
  const [encodedHeader, encodedClaims, providedSignature] = parts;

  const expected = sign(`${encodedHeader}.${encodedClaims}`, options.secret);
  const provided = Buffer.from(providedSignature, 'utf8');
  const computed = Buffer.from(expected, 'utf8');
  if (provided.length !== computed.length || !timingSafeEqual(provided, computed)) {
    throw new UnauthenticatedError('The credential is not valid.');
  }

  let header: { alg?: unknown };
  let claims: TokenClaims;
  try {
    header = JSON.parse(decode(encodedHeader)) as { alg?: unknown };
    claims = JSON.parse(decode(encodedClaims)) as TokenClaims;
  } catch {
    throw new UnauthenticatedError('The credential is not valid.');
  }

  // `alg: none` and an unexpected algorithm are refused rather than honoured.
  if (header.alg !== HEADER.alg) {
    throw new UnauthenticatedError('The credential is not valid.');
  }

  if (typeof claims.exp !== 'number' || claims.exp * 1000 <= now.getTime()) {
    throw new UnauthenticatedError('The credential has expired.');
  }
  if (claims.iss !== options.issuer || claims.aud !== options.audience) {
    throw new UnauthenticatedError('The credential is not valid.');
  }
  if (typeof claims.sub !== 'string' || typeof claims.role !== 'string') {
    throw new UnauthenticatedError('The credential is not valid.');
  }
  if (!Object.values(Role).includes(claims.role as Role)) {
    throw new UnauthenticatedError('The credential is not valid.');
  }

  return claims;
}
