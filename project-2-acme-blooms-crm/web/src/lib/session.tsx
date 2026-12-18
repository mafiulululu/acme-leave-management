'use client';

/**
 * The session: who is signed in, and the means to sign in and out.
 *
 * One provider near the root, so no screen fetches `/auth/me` on its own and
 * two screens can never disagree about who the user is.
 */

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { api } from './api';
import type { Actor } from './types';

interface SessionValue {
  readonly actor: Actor | null;
  readonly loading: boolean;
  readonly signIn: (email: string, password: string) => Promise<void>;
  readonly signOut: () => Promise<void>;
}

const SessionContext = createContext<SessionValue | null>(null);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const [actor, setActor] = useState<Actor | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  // One probe on mount. The login page is public, so it does not redirect.
  useEffect(() => {
    let cancelled = false;
    api
      .me()
      .then((me) => {
        if (!cancelled) {
          setActor(me);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setActor(null);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Any screen other than the login page needs a session.
  useEffect(() => {
    if (!loading && actor === null && pathname !== '/login') {
      router.replace('/login');
    }
  }, [loading, actor, pathname, router]);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const result = await api.signIn(email, password);
      setActor(result.user);
      router.push('/');
    },
    [router],
  );

  const signOut = useCallback(async () => {
    await api.signOut().catch(() => undefined);
    setActor(null);
    router.replace('/login');
  }, [router]);

  const value = useMemo<SessionValue>(
    () => ({ actor, loading, signIn, signOut }),
    [actor, loading, signIn, signOut],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): SessionValue {
  const value = useContext(SessionContext);
  if (value === null) {
    throw new Error('useSession must be used inside a SessionProvider.');
  }
  return value;
}
