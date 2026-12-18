import { ApiError, NetworkError } from './api/client';

/**
 * Turning a failure into words the user can act on.
 *
 * The API already answers every failure with a plain-words `message` and no
 * internal detail, so the message is shown as it arrives. What is added here is
 * the *reason* a status carries when several reasons share it — the 409 in
 * particular, where `code` is the only thing that tells them apart.
 */

/** The reason a 409 carries, by `code`. */
const CONFLICT_REASONS: Record<string, string> = {
  OVERLAP: 'These dates overlap another leave request of yours.',
  INSUFFICIENT_BALANCE:
    'You do not have enough balance for every year this request touches. There is no partial approval.',
  ALREADY_DECIDED: 'This request has already been decided.',
  CONFLICT: 'You may not decide your own request.',
};

/** The reason a 403 carries. */
const FORBIDDEN_REASON = 'Your role may not view this page.';

/** The reason a 401 carries. */
const UNAUTHENTICATED_REASON = 'Your session has ended. Please sign in again.';

/**
 * The message to show for a failure, or `null` when there is nothing to show.
 *
 * A field-named 422 is returned as the API wrote it — the user sees which input
 * was refused, in the API's own words.
 */
export function describeError(error: unknown): string | null {
  if (error instanceof NetworkError) {
    return error.message;
  }

  if (error instanceof ApiError) {
    if (error.status === 401) {
      return UNAUTHENTICATED_REASON;
    }
    if (error.status === 403) {
      return FORBIDDEN_REASON;
    }
    if (error.status === 409) {
      return CONFLICT_REASONS[error.code] ?? error.message;
    }
    return error.message;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return null;
}

/** Whether a failure is the credential ending, so the session layer may react. */
export function isUnauthenticated(error: unknown): boolean {
  return error instanceof ApiError && error.status === 401;
}
