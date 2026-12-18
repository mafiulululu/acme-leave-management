'use client';

import type { JSX } from 'react';
import { useRouter } from 'next/navigation';
import { useEffect, useState, type FormEvent } from 'react';
import { Notice } from '@/components/Notice';
import { describeError } from '@/lib/errors';
import { homeFor, useSession } from '@/lib/session';

/**
 * The sign-in page.
 *
 * The body carries `email` and `password` **and nothing else** — the role is
 * read from the account record, so there is no role control here and the API
 * would refuse a body carrying one with 422.
 *
 * A refusal answers 401 with the same body for a wrong password, an unknown
 * email and an inactive account, so the message shown is the API's own and
 * never says which of the three it was.
 */
export default function LoginPage(): JSX.Element {
  const { user, ready, signIn } = useSession();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (ready && user !== null) {
      router.replace(homeFor(user.role));
    }
  }, [ready, user, router]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await signIn({ email, password });
      setPassword('');
    } catch (cause) {
      setError(describeError(cause));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="signin-page">
      <aside className="signin-hero">
        <div className="signin-brand">
          <span className="brand-mark" aria-hidden="true">
            AT
          </span>
          <span className="signin-brand-text">
            <span className="signin-brand-name">Acme Textiles</span>
            <span className="signin-brand-sub">Leave Management</span>
          </span>
        </div>

        <div className="signin-hero-body">
          <p className="signin-hero-title">Leave management for the whole team.</p>
          <ul className="signin-hero-list">
            <li>
              Apply for Annual, Sick or Casual leave in one form, with a live preview of the
              working days and the balance impact.
            </li>
            <li>Managers approve or reject team requests with a comment, on the request itself.</li>
            <li>
              Balances move only on approval — and the approval letter downloads in English or
              Bangla.
            </li>
          </ul>
        </div>

        <p className="signin-hero-foot">Acme Textiles — internal leave management</p>
      </aside>

      <div className="signin-panel">
        <div className="signin-card">
          <h1 className="signin-title">Sign in</h1>
          <p className="signin-subtitle">Use your Acme Textiles account to continue.</p>

          <Notice kind="error">{error}</Notice>

          <form
            className="stack"
            data-testid="auth-signin-form"
            onSubmit={(event) => void handleSubmit(event)}
          >
            <label className="field">
              <span className="field-label">Email address</span>
              <input
                className="input"
                type="email"
                name="email"
                autoComplete="username"
                required
                data-testid="auth-email-input"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
              />
            </label>

            <label className="field">
              <span className="field-label">Password</span>
              <input
                className="input"
                type="password"
                name="password"
                autoComplete="current-password"
                required
                data-testid="auth-password-input"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
              />
            </label>

            <button
              type="submit"
              className="button button-block"
              data-testid="auth-signin-submit"
              disabled={submitting}
            >
              {submitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
