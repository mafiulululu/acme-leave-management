'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, ArrowRight, Loader2, ShieldCheck, Sparkles, Users } from 'lucide-react';
import { Brand, BloomWatermark } from '@/components/Brand';
import { useSession } from '@/lib/session';
import { ApiError } from '@/lib/api';

/**
 * Sign-in.
 *
 * The left half is the brand: the mark, a line about what the product is for,
 * and the three things it fixes. The right half is only the form — nothing
 * competes with the two fields.
 */

const DEMO_ACCOUNTS = [
  { role: 'Owner', email: 'owner@acmeblooms.com', password: 'owner-dev-password' },
  { role: 'Salesperson', email: 'karim@acmeblooms.com', password: 'karim-dev-password' },
  { role: 'Salesperson', email: 'sumi@acmeblooms.com', password: 'sumi-dev-password' },
] as const;

export default function LoginPage() {
  const { actor, loading, signIn } = useSession();
  const router = useRouter();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && actor !== null) {
      router.replace('/');
    }
  }, [loading, actor, router]);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await signIn(email, password);
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : 'Could not reach the server. Check that the API is running.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  function fill(account: (typeof DEMO_ACCOUNTS)[number]) {
    setEmail(account.email);
    setPassword(account.password);
    setError(null);
  }

  return (
    <div className="login">
      <aside className="login-aside">
        <BloomWatermark />

        <Brand size={32} tone="light" />

        <div className="login-aside-body">
          <p className="welcome-eyebrow">Leads &amp; pipeline</p>
          <h1 className="display login-headline">
            Every enquiry in one place, with someone in charge of each.
          </h1>
          <p className="login-lede">
            No more notebook, no more two people calling the same customer with two different
            prices. Record the enquiry, move it along, and see the money coming.
          </p>
        </div>

        <ul className="login-points">
          <li className="login-point">
            <span className="login-point-icon">
              <Users size={14} aria-hidden />
            </span>
            One salesperson per lead — never two callers
          </li>
          <li className="login-point">
            <span className="login-point-icon">
              <Sparkles size={14} aria-hidden />
            </span>
            New, Proposal sent, Won or Lost — always know where it stands
          </li>
          <li className="login-point">
            <span className="login-point-icon">
              <ShieldCheck size={14} aria-hidden />
            </span>
            The same number can never be saved twice
          </li>
        </ul>
      </aside>

      <div className="login-form-wrap">
        <form className="login-form" onSubmit={handleSubmit} noValidate>
          <div className="show-sm">
            <Brand size={30} />
          </div>

          <h2 className="display login-title">Sign in</h2>
          <p className="login-sub">Use your Acme Blooms account.</p>

          {error !== null && (
            <div className="alert alert-error" role="alert" style={{ marginBottom: 'var(--space-4)' }}>
              <AlertCircle size={17} aria-hidden style={{ flex: 'none', marginTop: 1 }} />
              <span>{error}</span>
            </div>
          )}

          <div className="login-fields">
            <div className="field">
              <label className="label" htmlFor="email">
                Email
              </label>
              <input
                id="email"
                className="input"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@acmeblooms.com"
                required
              />
            </div>

            <div className="field">
              <label className="label" htmlFor="password">
                Password
              </label>
              <input
                id="password"
                className="input"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="••••••••"
                required
              />
            </div>

            <button type="submit" className="btn btn-primary btn-block" disabled={submitting}>
              {submitting ? (
                <>
                  <Loader2 size={16} className="spin" aria-hidden />
                  Signing in…
                </>
              ) : (
                <>
                  Sign in
                  <ArrowRight size={16} aria-hidden />
                </>
              )}
            </button>
          </div>

          <div className="login-demo">
            <p className="login-demo-title">Development accounts</p>
            <div className="login-demo-accounts">
              {DEMO_ACCOUNTS.map((account) => (
                <button
                  key={account.email}
                  type="button"
                  className="demo-account"
                  onClick={() => fill(account)}
                >
                  <span className="demo-account-role">{account.role}</span>
                  <span className="muted">{account.email}</span>
                </button>
              ))}
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
