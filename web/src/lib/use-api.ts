'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { describeError, isUnauthenticated } from './errors';
import { useSession } from './session';

/**
 * Running one API call from a page, with the three things every page needs.
 *
 *   - `loading` while the call is in flight, so a list never renders as empty
 *     while it is still being read;
 *   - `error` as words the user can act on, derived from the API's own payload;
 *   - a **401 clears the session**, because the credential the API would accept
 *     has ended and there is no refresh mechanism by design. The session layer
 *     then sends the user to sign in.
 *
 * A call that is superseded — the user changed a filter before the previous
 * response arrived — is discarded rather than allowed to overwrite newer data.
 */
export function useApi<T>(
  fetcher: (signal: AbortSignal) => Promise<T>,
  deps: readonly unknown[],
): {
  data: T | null;
  error: string | null;
  loading: boolean;
  reload: () => void;
} {
  const { clear } = useSession();
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [nonce, setNonce] = useState(0);
  const latest = useRef(0);

  const reload = useCallback(() => setNonce((value) => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    const ticket = ++latest.current;

    setLoading(true);
    setError(null);

    fetcher(controller.signal)
      .then((result) => {
        if (ticket !== latest.current) {
          return;
        }
        setData(result);
        setLoading(false);
      })
      .catch((cause: unknown) => {
        if (ticket !== latest.current || controller.signal.aborted) {
          return;
        }
        if (isUnauthenticated(cause)) {
          // The credential has ended, so there is nothing to show and no
          // refresh to attempt; the session layer sends the user to sign in.
          clear();
          setLoading(false);
          return;
        }
        setError(describeError(cause));
        setLoading(false);
      });

    return () => controller.abort();
    // The fetcher is rebuilt on every render by its caller, so the dependency
    // list is the caller's own — which is what the lint rule asks for here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, nonce, clear]);

  return { data, error, loading, reload };
}
