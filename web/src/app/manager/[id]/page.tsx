'use client';

import type { JSX } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { Notice } from '@/components/Notice';
import { StatusBadge } from '@/components/StatusBadge';
import { YearSplits } from '@/components/YearSplits';
import { RequireSession } from '@/components/RequireSession';
import {
  approveLeaveRequest,
  getTeamLeaveRequest,
  rejectLeaveRequest,
} from '@/lib/api/endpoints';
import { describeError } from '@/lib/errors';
import { formatDateRange, formatDays, formatInstant } from '@/lib/format';
import { useApi } from '@/lib/use-api';

/**
 * The manager's decision view — `GET /api/manager/leave-requests/{id}`.
 *
 * It is the one view that carries `balances`: the remaining balance **now** and
 * the balance **projected** after approval, per affected year. `projected` may
 * be negative on purpose — showing the manager that figure is the point, and
 * the refusal is the server's, taken when the decision is actually made.
 *
 * The two decisions are different approved shapes:
 *
 *   - **Approve** — the comment is optional. An approval deducts the balance,
 *     and the figures returned are read after the commit, so they are the
 *     post-deduction values.
 *   - **Reject** — the comment is required by the rule, and the server answers
 *     422 naming `comment` when it is absent or empty. The request then stays
 *     `PENDING` and nothing is written.
 *
 * Four distinct reasons share the 409 — an already-decided request, a
 * self-approval, an overlap, and an insufficient balance — and the payload's
 * `code` is what tells them apart, so the message shown names the reason.
 */
export default function TeamRequestDetailPage(): JSX.Element {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params.id;

  const { data, error, loading, reload } = useApi(
    (signal) => getTeamLeaveRequest(id, signal),
    [id],
  );

  const [comment, setComment] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const decided = data !== null && data.status !== 'PENDING';

  async function handleApprove(): Promise<void> {
    setActionError(null);
    setActionMessage(null);
    setBusy(true);
    try {
      // The comment is optional on an approval, so an empty box sends none
      // rather than an empty string.
      const trimmed = comment.trim();
      await approveLeaveRequest(id, trimmed === '' ? {} : { comment: trimmed });
      setActionMessage('The request was approved.');
      setComment('');
      reload();
    } catch (cause) {
      setActionError(describeError(cause));
    } finally {
      setBusy(false);
    }
  }

  async function handleReject(): Promise<void> {
    setActionError(null);
    setActionMessage(null);
    setBusy(true);
    try {
      await rejectLeaveRequest(id, { comment });
      setActionMessage('The request was rejected.');
      setComment('');
      reload();
    } catch (cause) {
      setActionError(describeError(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <RequireSession roles={['MANAGER']}>
      <h1 className="page-title">Review a team request</h1>
      <p className="page-subtitle">
        <Link href="/manager">Back to team requests</Link>
      </p>

      <Notice kind="error">{error}</Notice>
      <Notice kind="error" testId="field-error">
        {actionError}
      </Notice>
      <Notice kind="success">{actionMessage}</Notice>

      {loading && data === null && <p className="muted">Loading…</p>}

      {data !== null && (
        <div data-testid="manager-decision-view">
          <section className="card">
            <dl className="detail-grid">
              <dt>Leave type</dt>
              <dd>{data.leaveTypeCode}</dd>

              <dt>Dates</dt>
              <dd>{formatDateRange(data.startDate, data.endDate)}</dd>

              <dt>Working days</dt>
              <dd>{formatDays(data.workingDays)}</dd>

              <dt>Status</dt>
              <dd>
                <StatusBadge status={data.status} />
              </dd>

              <dt>Reason</dt>
              <dd>{data.reason}</dd>

              <dt>Decided at</dt>
              <dd>{formatInstant(data.decidedAt)}</dd>

              <dt>Comment</dt>
              <dd>{data.managerComment ?? '—'}</dd>
            </dl>
          </section>

          <section className="card">
            <h2 className="card-title">Balance effect of an approval</h2>
            <YearSplits
              yearSplits={data.yearSplits}
              balances={data.balances}
              leaveTypeCode={data.leaveTypeCode}
            />
            <p className="muted">
              A negative figure shows what the balance would become. There is no partial approval —
              one short year refuses the whole request and no balance changes.
            </p>
          </section>

          {decided ? (
            <section className="card">
              <h2 className="card-title">Decision</h2>
              <p className="muted">
                This request has already been decided and can no longer be approved or rejected.
              </p>
            </section>
          ) : (
            <section className="card stack">
              <h2 className="card-title">Decide</h2>

              <label className="field">
                <span className="field-label">Comment (required to reject)</span>
                <textarea
                  className="input"
                  data-testid="manager-comment-input"
                  value={comment}
                  placeholder="Optional for an approval, required for a rejection"
                  onChange={(event) => setComment(event.target.value)}
                />
              </label>

              <div className="button-group">
                <button
                  type="button"
                  className="button"
                  data-testid="manager-approve-button"
                  disabled={busy}
                  onClick={() => void handleApprove()}
                >
                  Approve
                </button>
                <button
                  type="button"
                  className="button button-danger"
                  data-testid="manager-reject-button"
                  disabled={busy}
                  onClick={() => void handleReject()}
                >
                  Reject
                </button>
                <button
                  type="button"
                  className="button button-quiet"
                  data-testid="manager-back-button"
                  disabled={busy}
                  onClick={() => router.push('/manager')}
                >
                  Back
                </button>
              </div>
            </section>
          )}
        </div>
      )}
    </RequireSession>
  );
}
