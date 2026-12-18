import type { ErrorPayload } from './types';

/**
 * The one HTTP client the whole web part uses.
 *
 * Every request goes through `request`, so three things are decided once:
 *
 *   - `credentials: 'include'` — the credential is an HttpOnly cookie the API
 *     sets at sign-in, so the browser has to be told to send it cross-origin.
 *     The web part never reads or stores the token itself.
 *   - the `Accept` and `Content-Type` headers — JSON on the way in, JSON on the
 *     way out, except for the one letter route, which asks for a PDF and is the
 *     only route in the system that answers a non-JSON body.
 *   - the failure shape — the API answers every failure with the same
 *     `{ code, message, field? }` body, so a failure becomes an `ApiError`
 *     carrying the status, the reason code, the message and the offending field.
 *
 * Nothing here retries, redirects or caches: a 401 is surfaced to the caller so
 * the session layer can clear the stale identity and send the user to sign in.
 */

/**
 * The api origin.
 *
 * The default is the published host port of the `api` container, fixed by
 * **D-CG-09** in `docker-compose.yml` — an approved value, not an invented one.
 * `NEXT_PUBLIC_API_BASE_URL` overrides it, and it is read at build time because
 * it is a `NEXT_PUBLIC_` variable.
 *
 * The base path `/api` is carried by every request path in `endpoints.ts`, so
 * this is the origin only.
 */
const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3001';

/**
 * A failed API response, carrying everything the API said about it.
 *
 * `code` is a reason code and never a status code: several distinct reasons
 * share the 409 and `code` is what tells them apart.
 */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly field?: string;

  constructor(status: number, payload: ErrorPayload) {
    super(payload.message);
    this.name = 'ApiError';
    this.status = status;
    this.code = payload.code;
    this.field = payload.field;
  }
}

/** A network-level failure — the API was unreachable, so there is no payload. */
export class NetworkError extends Error {
  constructor(cause: unknown) {
    super('The server could not be reached. Please try again.');
    this.name = 'NetworkError';
    this.cause = cause;
  }
}

export interface RequestOptions {
  method?: 'GET' | 'POST';
  body?: unknown;
  /** `json` for every route; `blob` for the letter PDF. */
  accept?: 'json' | 'blob';
  signal?: AbortSignal;
  query?: Record<string, string | number | undefined>;
}

/** Builds the URL for a path and a query, omitting the members left undefined. */
function buildUrl(path: string, query?: RequestOptions['query']): string {
  const url = `${API_BASE_URL}${path}`;
  if (query === undefined) {
    return url;
  }
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined && value !== '') {
      search.set(key, String(value));
    }
  }
  const queryString = search.toString();
  return queryString === '' ? url : `${url}?${queryString}`;
}

/** Reads a failure body when it is one, and falls back to a generic payload. */
async function readError(response: Response): Promise<ErrorPayload> {
  try {
    const body = (await response.json()) as Partial<ErrorPayload>;
    if (typeof body.message === 'string' && typeof body.code === 'string') {
      return {
        code: body.code,
        message: body.message,
        ...(typeof body.field === 'string' ? { field: body.field } : {}),
      };
    }
  } catch {
    // A failure body that is not the project's error payload — the status is
    // still meaningful, so fall through to the generic payload below.
  }
  return {
    code: 'INTERNAL_ERROR',
    message: 'An unexpected error occurred',
  };
}

/** The one request function. */
export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, accept = 'json', signal, query } = options;

  let response: Response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      credentials: 'include',
      signal,
      headers: {
        Accept: accept === 'json' ? 'application/json' : 'application/pdf',
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch (cause) {
    throw new NetworkError(cause);
  }

  if (!response.ok) {
    throw new ApiError(response.status, await readError(response));
  }

  if (accept === 'blob') {
    return (await response.blob()) as T;
  }

  // 204 No Content — the logout answers this, with no body at all.
  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
