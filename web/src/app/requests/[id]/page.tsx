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
  cancelOwnLeaveRequest,
  downloadApprovalLetter,
  getOwnLeaveRequest,
} from '@/lib/api/endpoints';
import type { Locale } from '@/lib/api/types';
import { describeError } from '@/lib/errors';
import { formatDateRange, formatDays, formatInstant } from '@/lib/format';
import { useApi } from '@/lib/use-api';

/**
 * One of the employee's own requests — `GET /api/leave-requests/{id}`.
 *
 * The `reason` appears here and not in the list, which is the point of the
 * detail view. A record belonging to another employee answers 404, the same 404
 * as one that does not exist, and that message is what the user sees.
 *
 * Two actions are offered, both of them the server's to refuse:
 *
 *   - **Cancel** — `POST /api/leave-requests/{id}/cancel`, only while the
 *     request is `PENDING`. Once a decision exists the server answers 409.
 *     Cancellation retains the record with status `CANCELLED`; nothing is deleted.
 *   - **Download the letter** — `GET /api/leave-requests/{id}/letter`, only
 *     while the request is `APPROVED`. The button is a convenience and the
 *     server's 404 is the rule.
 */
export default function OwnRequestDetailPage(): JSX.Element {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params.id;

  const { data, error, loading, reload } = useApi(
    (signal) => getOwnLeaveRequest(id, signal),
    [id],
  );

  const [actionError, setActionError] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [locale, setLocale] = useState<Locale>('en');

  async function handleCancel(): Promise<void> {
    setActionError(null);
    setActionMessage(null);
    setBusy(true);
    try {
      await cancelOwnLeaveRequest(id);
      setActionMessage('The request was cancelled.');
      reload();
    } catch (cause) {
      setActionError(describeError(cause));
    } finally {
      setBusy(false);
    }
  }

  async function handleDownload(locale: Locale): Promise<void> {
    setActionError(null);
    setActionMessage(null);
    setBusy(true);
    try {
      const blob = await downloadApprovalLetter(id, locale);
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `leave-letter-${id}.pdf`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
    } catch (cause) {
      setActionError(describeError(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <RequireSession roles={['EMPLOYEE', 'MANAGER']}>
      <h1 className="page-title">Leave request</h1>
      <p className="page-subtitle">
        <Link href="/requests">Back to my requests</Link>
      </p>

      <Notice kind="error">{error}</Notice>
      <Notice kind="error" testId="field-error">
        {actionError}
      </Notice>
      <Notice kind="success">{actionMessage}</Notice>

      {loading && data === null && <p className="muted">Loading…</p>}

      {data !== null && (
        <>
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

              <dt>Manager comment</dt>
              <dd>{data.managerComment ?? '—'}</dd>
            </dl>
          </section>

          <section className="card">
            <h2 className="card-title">Balance impact</h2>
            <YearSplits yearSplits={data.yearSplits} leaveTypeCode={data.leaveTypeCode} />
            <p className="muted">
              {data.status === 'APPROVED'
                ? 'These days have been deducted from your balance.'
                : 'Nothing has been deducted yet. The balance moves only when a manager approves.'}
            </p>
          </section>

          <section className="card">
            <h2 className="card-title">Actions</h2>
            <div className="button-group">
              {data.status === 'PENDING' && (
                <button
                  type="button"
                  className="button button-danger"
                  data-testid="employee-cancel-request-button"
                  disabled={busy}
                  onClick={() => void handleCancel()}
                >
                  Cancel this request
                </button>
              )}

              {data.status === 'APPROVED' && (
                <>
                  <label className="field field-inline">
                    <span className="field-label">Letter language</span>
                    <select
                      className="input"
                      data-testid="employee-letter-locale-select"
                      value={locale}
                      disabled={busy}
                      onChange={(event) => setLocale(event.target.value as Locale)}
                    >
                      <option value="en">English</option>
                      <option value="bn">বাংলা</option>
                    </select>
                  </label>
                  <button
                    type="button"
                    className="button"
                    data-testid="employee-letter-download"
                    disabled={busy}
                    onClick={() => void handleDownload(locale)}
                  >
                    Download letter
                  </button>
                </>
              )}

              <button
                type="button"
                className="button button-quiet"
                data-testid="employee-request-back-button"
                onClick={() => router.push('/requests')}
                disabled={busy}
              >
                Back
              </button>
            </div>
            {data.status === 'CANCELLED' && (
              <p className="muted">
                This request was cancelled. The record is retained; it no longer represents an
                absence.
              </p>
            )}
          </section>
        </>
      )}
    </RequireSession>
  );
}
