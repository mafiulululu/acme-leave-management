'use client';

import { useRouter } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type JSX,
  type ReactNode,
} from 'react';
import { signIn as signInRequest, signOut as signOutRequest } from './api/endpoints';
import type { Role, SignInRequest, SignInResponse } from './api/types';

/**
 * The session the web part keeps.
 *
 * The credential itself is an **HttpOnly cookie the API sets and the browser
 * never exposes to script** — the web part holds no token, so there is nothing
 * here to leak. What this context holds is the identity the sign-in response
 * carried (`id`, `fullName`, `role`) and the instant the credential expires.
 *
 * The identity is kept in `sessionStorage` so a reload does not force a second
 * sign-in while the cookie is still valid. It is **not** the credential: a
 * tampered copy of it authorises nothing, because every request is authorised by
 * the cookie the server verifies.
 *
 * A 401 anywhere in the app clears the identity, because the credential the API
 * would accept has ended — there is no refresh mechanism by design.
 */

const STORAGE_KEY = 'acme-leave.identity';

export interface SessionUser {
  id: string;
  fullName: string;
  role: Role;
}

interface Session {
  readonly user: SessionUser | null;
  readonly expiresAt: string | null;
  /** False until the stored identity has been read, so nothing renders early. */
  readonly ready: boolean;
  signIn(credentials: SignInRequest): Promise<void>;
  signOut(): Promise<void>;
  /** Clears the identity without calling the API — for a 401 the app surfaced. */
  clear(): void;
}

const SessionContext = createContext<Session | null>(null);

function readStoredUser(): SessionUser | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<SessionUser> & { expiresAt?: string };
    if (typeof parsed.id !== 'string' || typeof parsed.role !== 'string') {
      return null;
    }
    return {
      id: parsed.id,
      fullName: typeof parsed.fullName === 'string' ? parsed.fullName : '',
      role: parsed.role as Role,
    };
  } catch {
    return null;
  }
}

function readStoredExpiry(): string | null {
  if (typeof window === 'undefined') {
    return null;
  }
  try {
    const raw = window.sessionStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      return null;
    }
    const parsed = JSON.parse(raw) as { expiresAt?: unknown };
    return typeof parsed.expiresAt === 'string' ? parsed.expiresAt : null;
  } catch {
    return null;
  }
}

export function SessionProvider({ children }: { children: ReactNode }): JSX.Element {
  const router = useRouter();
  const [user, setUser] = useState<SessionUser | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setUser(readStoredUser());
    setExpiresAt(readStoredExpiry());
    setReady(true);
  }, []);

  const clear = useCallback(() => {
    setUser(null);
    setExpiresAt(null);
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(STORAGE_KEY);
    }
  }, []);

  const signIn = useCallback(async (credentials: SignInRequest) => {
    const result: SignInResponse = await signInRequest(credentials);
    const identity: SessionUser = {
      id: result.user.id,
      fullName: result.user.fullName,
      role: result.user.role,
    };
    setUser(identity);
    setExpiresAt(result.expiresAt);
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({ ...identity, expiresAt: result.expiresAt }),
      );
    }
  }, []);

  const signOut = useCallback(async () => {
    try {
      await signOutRequest();
    } finally {
      // The identity goes whether or not the call succeeded — a local sign-out
      // that leaves the identity behind would strand the user on a page whose
      // requests the server has already stopped authorising.
      clear();
      router.replace('/login');
    }
  }, [clear, router]);

  const value = useMemo<Session>(
    () => ({ user, expiresAt, ready, signIn, signOut, clear }),
    [user, expiresAt, ready, signIn, signOut, clear],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}

export function useSession(): Session {
  const session = useContext(SessionContext);
  if (session === null) {
    throw new Error('useSession must be used inside a SessionProvider.');
  }
  return session;
}

/** The landing page for a role, so a sign-in sends each user to their own work. */
export function homeFor(role: Role): string {
  if (role === 'MANAGER') {
    return '/manager';
  }
  if (role === 'HR_OFFICER') {
    return '/hr';
  }
  return '/requests';
}
