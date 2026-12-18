import { createHmac, timingSafeEqual } from 'node:crypto';
import { Role } from '../domain/roles';
import { UnauthenticatedError } from '../common/errors';

/**
 * The access token — an HS256 JWT signed with Node's built-in `crypto`, so the
 * API needs no JWT dependency.
 */

const HEADER = { alg: 'HS256', typ: 'JWT' } as const;

export interface TokenClaims {
  readonly sub: string;
  readonly role: Role;
  readonly name: string;
  readonly iat: number;
  readonly exp: number;
  readonly iss: string;
  readonly aud: string;
}

export interface IssuedToken {
  readonly token: string;
  readonly expiresAt: Date;
}

export interface TokenOptions {
  readonly secret: string;
  readonly issuer: string;
  readonly audience: string;
  readonly lifetimeSeconds: number;
}

function encode(value: string): string {
  return Buffer.from(value, 'utf8').toString('base64url');
}

function sign(signingInput: string, secret: string): string {
  return createHmac('sha256', secret).update(signingInput).digest('base64url');
}

export function issue(
  account: { readonly id: string; readonly role: Role; readonly name: string },
  options: TokenOptions,
  now: Date = new Date(),
): IssuedToken {
  const issuedAt = Math.floor(now.getTime() / 1000);
  const expiresAt = issuedAt + options.lifetimeSeconds;

  const claims: TokenClaims = {
    sub: account.id,
    role: account.role,
    name: account.name,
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
 * Verify signature, expiry, issuer and audience — all four, or one refusal.
 *
 * The signature comparison is constant-time; a byte-by-byte comparison leaks how
 * much of a forged signature was right.
 */
export function verify(
  token: string,
  options: Omit<TokenOptions, 'lifetimeSeconds'>,
  now: Date = new Date(),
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
    header = JSON.parse(Buffer.from(encodedHeader, 'base64url').toString('utf8')) as {
      alg?: unknown;
    };
    claims = JSON.parse(Buffer.from(encodedClaims, 'base64url').toString('utf8')) as TokenClaims;
  } catch {
    throw new UnauthenticatedError('The credential is not valid.');
  }

  // `alg: none` and any unexpected algorithm are refused, never honoured.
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
  if (claims.role !== Role.OWNER && claims.role !== Role.SALESPERSON) {
    throw new UnauthenticatedError('The credential is not valid.');
  }

  return claims;
}
