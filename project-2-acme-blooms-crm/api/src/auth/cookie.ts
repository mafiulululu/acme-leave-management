import type { Request, Response } from 'express';

/**
 * The session cookie.
 *
 * One definition used by both sign-in and logout, because a `Set-Cookie` whose
 * name, path or SameSite differs does not *replace* the stored cookie — it
 * creates a second one, the browser then sends both, and logout silently fails
 * to end the session.
 *
 * `SameSite=Lax` is enough here: the web app and the API are served from the
 * same site (localhost on different ports is still one site), so the cookie
 * travels with the browser's own requests without exposing it cross-site.
 * `HttpOnly` keeps it out of reach of scripts.
 */

export interface CookieIdentity {
  readonly name: string;
}

const COOKIE_PATH = '/';

/** The cookie flags. `Secure` is added when the deployment is served over HTTPS. */
function flags(): string {
  const secure = process.env.AUTH_COOKIE_SECURE === 'true';
  return ['HttpOnly', 'SameSite=Lax', ...(secure ? ['Secure'] : [])].join('; ');
}

export function setCookie(
  response: Response,
  identity: CookieIdentity,
  token: string,
  maxAgeSeconds: number,
): void {
  response.setHeader(
    'Set-Cookie',
    [
      `${identity.name}=${token}`,
      `Max-Age=${maxAgeSeconds}`,
      `Path=${COOKIE_PATH}`,
      flags(),
    ].join('; '),
  );
}

export function clearCookie(response: Response, identity: CookieIdentity): void {
  response.setHeader(
    'Set-Cookie',
    [
      `${identity.name}=`,
      'Max-Age=0',
      'Expires=Thu, 01 Jan 1970 00:00:00 GMT',
      `Path=${COOKIE_PATH}`,
      flags(),
    ].join('; '),
  );
}

/**
 * Read the credential: the cookie first, then an `Authorization: Bearer` header
 * for API clients that cannot hold a cookie. The cookie is the only credential
 * the API ever issues.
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

/** Hand-rolled because no cookie middleware is installed. */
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
