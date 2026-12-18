'use client';

import type { JSX } from 'react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';
import { homeFor, useSession } from '@/lib/session';

/** Sends a signed-in user to the page their role works from, and everyone else to sign in. */
export default function IndexPage(): JSX.Element {
  const { user, ready } = useSession();
  const router = useRouter();

  useEffect(() => {
    if (!ready) {
      return;
    }
    router.replace(user === null ? '/login' : homeFor(user.role));
  }, [ready, user, router]);

  return <p className="muted">Loading…</p>;
}
