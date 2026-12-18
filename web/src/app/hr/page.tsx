'use client';

import type { JSX } from 'react';
import Link from 'next/link';
import { useState } from 'react';
import { Notice } from '@/components/Notice';
import { Pagination } from '@/components/Pagination';
import { StatusBadge } from '@/components/StatusBadge';
import { RequireSession } from '@/components/RequireSession';
import { listAllLeaveRequests, listLeaveTypes } from '@/lib/api/endpoints';
import type { LeaveRequestStatus } from '@/lib/api/types';
import { ALL_STATUSES, formatDateRange, formatInstant } from '@/lib/format';
import { useApi } from '@/lib/use-api';

const PAGE_SIZE = 20;

/** The shape-checked uuid the API accepts, or `undefined` when the box is unusable. */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function uuidOrUndefined(value: string): string | undefined {
  const trimmed = value.trim();
  return UUID.test(trimmed) ? trimmed : undefined;
}

/**
 * The HR officer's request records — `GET /api/hr/leave-requests`.
 *
 * **This is the one list whose filter is the query.** The role is the
 * authorisation, so `employeeId`, `status`, `year` and `leaveTypeId` are all
 * caller-supplied here — the opposite of the employee's and the manager's
 * lists, where the actor is the filter and no such field exists.
 *
 * A filter that matches nothing answers 200 with an empty `items` array, so
 * there is no not-found state to render. All four statuses are observable,
 * because a record is retained and nothing is ever deleted.
 *
 * The row carries no `reason` and no employee identifier — the approved shape is
 * the same one the employee's own list returns, so the reason is on the detail
 * page.
 */
export default function HrRequestsPage(): JSX.Element {
  const [status, setStatus] = useState<LeaveRequestStatus | ''>('');
  const [year, setYear] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [leaveTypeId, setLeaveTypeId] = useState('');
  const [page, setPage] = useState(1);
  const hasFilters = status !== '' || year !== '' || employeeId !== '' || leaveTypeId !== '';

  const parsedYear = year.trim() === '' ? Number.NaN : Number(year.trim());
  const yearFilter =
    Number.isInteger(parsedYear) && parsedYear >= 1 && parsedYear <= 9999 ? parsedYear : undefined;
  const employeeFilter = uuidOrUndefined(employeeId);
  const leaveTypeFilter = leaveTypeId === '' ? undefined : leaveTypeId;

  const { data: leaveTypes } = useApi((signal) => listLeaveTypes(signal), []);

  const { data, error, loading } = useApi(
    (signal) =>
      listAllLeaveRequests(
        {
          page,
          pageSize: PAGE_SIZE,
          status: status === '' ? undefined : status,
          year: yearFilter,
          employeeId: employeeFilter,
          leaveTypeId: leaveTypeFilter,
        },
        signal,
      ),
    [status, yearFilter, employeeFilter, leaveTypeFilter, page],
  );

  return (
    <RequireSession roles={['HR_OFFICER']}>
      <h1 className="page-title">All leave requests</h1>
      <p className="page-subtitle">
        Every employee&apos;s records, read-only. Narrow the list with the filters below.
      </p>

      <div className="filters">
        <label className="field field-inline">
          <span className="field-label">Status</span>
          <select
            className="input"
            data-testid="hr-status-filter"
            value={status}
            disabled={loading}
            onChange={(event) => {
              setStatus(event.target.value as LeaveRequestStatus | '');
              setPage(1);
            }}
          >
            <option value="">All statuses</option>
            {ALL_STATUSES.map((value) => (
              <option key={value} value={value}>
                {value.charAt(0) + value.slice(1).toLowerCase()}
              </option>
            ))}
          </select>
        </label>

        <label className="field field-inline">
          <span className="field-label">Year</span>
          <input
            className="input"
            type="number"
            min={1}
            max={9999}
            step={1}
            placeholder={String(new Date().getFullYear())}
            data-testid="hr-year-filter"
            value={year}
            disabled={loading}
            onChange={(event) => {
              setYear(event.target.value);
              setPage(1);
            }}
          />
        </label>

        <label className="field field-inline">
          <span className="field-label">Leave type</span>
          <select
            className="input"
            data-testid="hr-leave-type-filter"
            value={leaveTypeId}
            disabled={loading}
            onChange={(event) => {
              setLeaveTypeId(event.target.value);
              setPage(1);
            }}
          >
            <option value="">All types</option>
            {leaveTypes?.map((type) => (
              <option key={type.id} value={type.id}>
                {type.nameEn}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span className="field-label">Employee id</span>
          <input
            className="input"
            type="text"
            inputMode="text"
            placeholder="uuid"
            data-testid="hr-employee-filter"
            value={employeeId}
            disabled={loading}
            onChange={(event) => {
              setEmployeeId(event.target.value);
              setPage(1);
            }}
          />
        </label>

        {(status !== '' || year !== '' || employeeId !== '' || leaveTypeId !== '') && (
          <button
            type="button"
            className="button button-quiet"
            data-testid="hr-filter-clear"
            disabled={loading}
            onClick={() => {
              setStatus('');
              setYear('');
              setEmployeeId('');
              setLeaveTypeId('');
              setPage(1);
            }}
          >
            Clear
          </button>
        )}
      </div>

      {employeeId.trim() !== '' && employeeFilter === undefined && (
        <Notice kind="info">
          The employee id is not a uuid yet, so the filter is not applied. A value that is not a
          uuid is refused by the server with 422.
        </Notice>
      )}

      <Notice kind="error">{error}</Notice>

      {loading && data === null && <p className="muted">Loading…</p>}

      {data !== null && (
        <>
          {data.items.length === 0 ? (
            <p className="empty" data-testid="empty-state">
              {hasFilters
                ? 'No records match these filters. Clear the filters to see every employee\'s records.'
                : 'No leave request records exist yet. Records appear here as employees submit requests.'}
            </p>
          ) : (
            <div className="table-wrap" data-testid="hr-requests-list">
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
                        <Link href={`/hr/${item.id}`} data-testid="hr-request-open-link">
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
