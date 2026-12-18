'use client';

import type { JSX } from 'react';
import Link from 'next/link';
import { useState } from 'react';
import { Notice } from '@/components/Notice';
import { Pagination } from '@/components/Pagination';
import { StatusBadge } from '@/components/StatusBadge';
import { RequestFilterBar, toQuery, type RequestFilters } from '@/components/Filters';
import { RequireSession } from '@/components/RequireSession';
import { listTeamLeaveRequests } from '@/lib/api/endpoints';
import { formatDateRange, formatInstant } from '@/lib/format';
import { useApi } from '@/lib/use-api';

const PAGE_SIZE = 20;

/**
 * The manager's team list — `GET /api/manager/leave-requests`.
 *
 * **Pending first is the server's ordering, not this page's.** The endpoint
 * partitions the whole filtered result and pages it, so the pending rows of
 * page 2 precede no decided row of page 1 — nothing is re-sorted here and no
 * sort control is offered, because the endpoint exposes none.
 *
 * The row carries no `reason` and no employee identifier; the reason is on the
 * decision view, which is where the manager reads it.
 */
export default function TeamRequestsPage(): JSX.Element {
  const [filters, setFilters] = useState<RequestFilters>({ status: '', year: '' });
  const [page, setPage] = useState(1);
  const query = toQuery(filters);
  const hasFilters = filters.status !== '' || filters.year.trim() !== '';

  const { data, error, loading } = useApi(
    (signal) => listTeamLeaveRequests({ ...query, page, pageSize: PAGE_SIZE }, signal),
    [query.status, query.year, page],
  );

  return (
    <RequireSession roles={['MANAGER']}>
      <h1 className="page-title">Team leave requests</h1>
      <p className="page-subtitle">
        Your team&apos;s requests, pending first. Open a request to read the reason and decide.
      </p>

      <RequestFilterBar
        filters={filters}
        disabled={loading}
        onChange={(next) => {
          setFilters(next);
          setPage(1);
        }}
      />

      <Notice kind="error">{error}</Notice>

      {loading && data === null && <p className="muted">Loading…</p>}

      {data !== null && (
        <>
          {data.items.length === 0 ? (
            <p className="empty" data-testid="empty-state">
              {hasFilters
                ? 'No team requests match these filters. Clear the filters to see every request from your team.'
                : 'Your team has no leave requests yet. A pending request appears here when a team member submits one.'}
            </p>
          ) : (
            <div className="table-wrap" data-testid="manager-team-list">
              <table className="table table-responsive">
                <thead>
                  <tr>
                    <th scope="col">Leave type</th>
                    <th scope="col">Dates</th>
                    <th scope="col">Working days</th>
                    <th scope="col">Status</th>
                    <th scope="col">Decided</th>
                    <th scope="col">
                      <span className="visually-hidden">Open</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item) => (
                    <tr key={item.id}>
                      <th scope="row">{item.leaveTypeCode}</th>
                      <td data-label="Dates">{formatDateRange(item.startDate, item.endDate)}</td>
                      <td data-label="Working days">{item.workingDays}</td>
                      <td data-label="Status">
                        <StatusBadge status={item.status} />
                      </td>
                      <td data-label="Decided">{formatInstant(item.decidedAt)}</td>
                      <td data-label="Action">
                        <Link href={`/manager/${item.id}`} data-testid="manager-review-link">
                          Review
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <Pagination page={data} busy={loading} onChange={setPage} />
        </>
      )}
    </RequireSession>
  );
}
