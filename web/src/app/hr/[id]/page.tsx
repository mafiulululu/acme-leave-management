'use client';

import type { JSX } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { Notice } from '@/components/Notice';
import { StatusBadge } from '@/components/StatusBadge';
import { YearSplits } from '@/components/YearSplits';
import { RequireSession } from '@/components/RequireSession';
import { getAnyLeaveRequest } from '@/lib/api/endpoints';
import { formatDateRange, formatDays, formatInstant } from '@/lib/format';
import { useApi } from '@/lib/use-api';

/**
 * One employee's request record — `GET /api/hr/leave-requests/{id}`.
 *
 * It returns `LeaveRequestDetail`, **not** `TeamRequestDetail`: the HR view
 * carries no `balances`, because the current and projected figures belong to the
 * manager's decision view. There is no balance table here for that reason.
 *
 * The `reason` and the `managerComment` are both visible. A 404 here means one
 * thing only — the request does not exist — so the message is the API's own.
 *
 * There is no action on this page. The HR officer's surfaces are read-only and
 * there is no write method anywhere under `/api/hr/...`.
 */
export default function HrRequestDetailPage(): JSX.Element {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params.id;

  const { data, error, loading } = useApi(
    (signal) => getAnyLeaveRequest(id, signal),
    [id],
  );

  return (
    <RequireSession roles={['HR_OFFICER']}>
      <h1 className="page-title">Leave request record</h1>
      <p className="page-subtitle">
        <Link href="/hr">Back to all requests</Link>
      </p>

      <Notice kind="error">{error}</Notice>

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
            <h2 className="card-title">Year split</h2>
            <YearSplits yearSplits={data.yearSplits} leaveTypeCode={data.leaveTypeCode} />
          </section>

          <div className="button-group">
            <button
              type="button"
              className="button button-quiet"
              data-testid="hr-request-back-button"
              onClick={() => router.push('/hr')}
            >
              Back
            </button>
          </div>
        </>
      )}
    </RequireSession>
  );
}
