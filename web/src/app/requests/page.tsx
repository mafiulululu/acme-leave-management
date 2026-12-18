'use client';

import type { JSX } from 'react';
import Link from 'next/link';
import { useState } from 'react';
import { Notice } from '@/components/Notice';
import { Pagination } from '@/components/Pagination';
import { StatusBadge } from '@/components/StatusBadge';
import { RequestFilterBar, toQuery, type RequestFilters } from '@/components/Filters';
import { RequireSession } from '@/components/RequireSession';
import { listOwnLeaveRequests } from '@/lib/api/endpoints';
import { formatDateRange, formatInstant } from '@/lib/format';
import { useApi } from '@/lib/use-api';

const PAGE_SIZE = 20;

/**
 * The employee's own requests — `GET /api/leave-requests`.
 *
 * The list is the caller's own by construction: the endpoint takes no employee
 * id, so there is nothing here to widen. The row carries no `reason`, which is
 * why the reason appears on the detail page and not here.
 */
export default function OwnRequestsPage(): JSX.Element {
  const [filters, setFilters] = useState<RequestFilters>({ status: '', year: '' });
  const [page, setPage] = useState(1);
  const query = toQuery(filters);
  const hasFilters = filters.status !== '' || filters.year.trim() !== '';

  const { data, error, loading } = useApi(
    (signal) => listOwnLeaveRequests({ ...query, page, pageSize: PAGE_SIZE }, signal),
    [query.status, query.year, page],
  );

  return (
    <RequireSession roles={['EMPLOYEE', 'MANAGER']}>
      <h1 className="page-title">My leave requests</h1>
      <p className="page-subtitle">Every request you have submitted, newest first.</p>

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
                ? 'No requests match these filters. Clear the filters to see all your requests.'
                : 'You have not submitted a request yet. Use New request to apply for leave.'}
            </p>
          ) : (
            <div className="table-wrap" data-testid="employee-requests-list">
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
                        <Link href={`/requests/${item.id}`} data-testid="employee-request-open-link">
                          Open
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
