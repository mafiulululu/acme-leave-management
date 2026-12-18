'use client';

import type { JSX } from 'react';
import { useRouter } from 'next/navigation';
import { useEffect, type ReactNode } from 'react';
import { useSession } from '@/lib/session';
import type { Role } from '@/lib/api/types';
import { Notice } from './Notice';

/**
 * The client-side gate for a page.
 *
 * **It is a convenience, not an authorisation.** Every route the API exposes
 * declares its own role and is refused server-side; a page that renders for the
 * wrong role shows an empty shell whose requests all answer 403. What this
 * component does is keep the user out of that shell.
 *
 * An unauthenticated visitor is sent to sign in. A signed-in user whose role the
 * page does not admit sees a plain refusal rather than a redirect loop.
 */
export function RequireSession({
  roles,
  children,
}: {
  roles?: Role[];
  children: ReactNode;
}): JSX.Element {
  const { user, ready } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (ready && user === null) {
      router.replace('/login');
    }
  }, [ready, user, router]);

  if (!ready) {
    return <p className="muted">Loading…</p>;
  }

  if (user === null) {
    return <p className="muted">Redirecting to sign in…</p>;
  }

  if (roles !== undefined && !roles.includes(user.role)) {
    return (
      <Notice kind="error">Your role may not view this page.</Notice>
    );
  }

  return <>{children}</>;
}
