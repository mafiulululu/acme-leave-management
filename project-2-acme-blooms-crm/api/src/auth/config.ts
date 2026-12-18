/**
 * Configuration the API reads from the environment.
 *
 * The token secret has no default: a fallback would be a default credential, so
 * the process refuses to start without it.
 */

export const ENV = {
  TOKEN_SECRET: 'AUTH_TOKEN_SECRET',
  TOKEN_LIFETIME_SECONDS: 'AUTH_TOKEN_LIFETIME_SECONDS',
  TOKEN_ISSUER: 'AUTH_TOKEN_ISSUER',
  TOKEN_AUDIENCE: 'AUTH_TOKEN_AUDIENCE',
  COOKIE_NAME: 'AUTH_COOKIE_NAME',
  WEB_ORIGIN: 'WEB_ORIGIN',
} as const;

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (value === undefined || value.trim() === '') {
    throw new Error(`${name} is not set. The API refuses to start without it.`);
  }
  return value;
}

/** A positive integer, or the fallback when unset. */
export function positiveInteger(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === '') {
    return fallback;
  }
  const value = Number(raw);
  if (!Number.isInteger(value) || value <= 0) {
    throw new Error(`${name} must be a positive integer; received "${raw}".`);
  }
  return value;
}
