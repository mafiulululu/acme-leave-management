'use client';

import type { JSX } from 'react';
import { useState } from 'react';
import { Notice } from '@/components/Notice';
import { Pagination } from '@/components/Pagination';
import { RequireSession } from '@/components/RequireSession';
import { listAllBalances } from '@/lib/api/endpoints';
import { useApi } from '@/lib/use-api';

const PAGE_SIZE = 20;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Every employee's balances — `GET /api/hr/balances`.
 *
 * The filter is the query, as on the request list: `employeeId` and `year`, both
 * caller-supplied, because the role is the authorisation. **There is no leave-type
 * filter and no status filter**, because the endpoint declares neither and a
 * query carrying one is refused with 422.
 *
 * `remainingDays` is the server's figure — the same rule the employee's own list
 * uses and the same rule the sufficiency test refuses against. Nothing is
 * recomputed here.
 */
export default function HrBalancesPage(): JSX.Element {
  const [year, setYear] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [page, setPage] = useState(1);
  const hasFilters = year !== '' || employeeId !== '';

  const parsedYear = year.trim() === '' ? Number.NaN : Number(year.trim());
  const yearFilter =
    Number.isInteger(parsedYear) && parsedYear >= 1 && parsedYear <= 9999 ? parsedYear : undefined;
  const trimmedEmployee = employeeId.trim();
  const employeeFilter = UUID.test(trimmedEmployee) ? trimmedEmployee : undefined;

  const { data, error, loading } = useApi(
    (signal) =>
      listAllBalances({ page, pageSize: PAGE_SIZE, year: yearFilter, employeeId: employeeFilter }, signal),
    [yearFilter, employeeFilter, page],
  );

  return (
    <RequireSession roles={['HR_OFFICER']}>
      <h1 className="page-title">All balances</h1>
      <p className="page-subtitle">
        Every employee&apos;s balances, per leave type per leave year, read-only.
      </p>

      <div className="filters">
        <label className="field field-inline">
          <span className="field-label">Year</span>
          <input
            className="input"
            type="number"
            min={1}
            max={9999}
            step={1}
            placeholder={String(new Date().getFullYear())}
            data-testid="hr-balances-year-filter"
            value={year}
            disabled={loading}
            onChange={(event) => {
              setYear(event.target.value);
              setPage(1);
            }}
          />
        </label>

        <label className="field">
          <span className="field-label">Employee id</span>
          <input
            className="input"
            type="text"
            placeholder="uuid"
            data-testid="hr-balances-employee-filter"
            value={employeeId}
            disabled={loading}
            onChange={(event) => {
              setEmployeeId(event.target.value);
              setPage(1);
            }}
          />
        </label>

        {(year !== '' || employeeId !== '') && (
          <button
            type="button"
            className="button button-quiet"
            data-testid="hr-balances-filter-clear"
            disabled={loading}
            onClick={() => {
              setYear('');
              setEmployeeId('');
              setPage(1);
            }}
          >
            Clear
          </button>
        )}
      </div>

      {trimmedEmployee !== '' && employeeFilter === undefined && (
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
                ? 'No balances match these filters. Clear the filters to see every employee\'s balances.'
                : 'No balance records exist yet. Balances appear here once they are seeded for employees.'}
            </p>
          ) : (
            <div className="table-wrap" data-testid="hr-balances-list">
              <table className="table table-responsive">
                <thead>
                  <tr>
                    <th scope="col">Leave type</th>
                    <th scope="col">Leave year</th>
                    <th scope="col">Opening</th>
                    <th scope="col">Used</th>
                    <th scope="col">Remaining</th>
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((item) => (
                    <tr key={`${item.leaveTypeCode}-${item.leaveYear}`}>
                      <th scope="row">{item.leaveTypeCode}</th>
                      <td data-label="Leave year">{item.leaveYear}</td>
                      <td data-label="Opening">{item.openingDays}</td>
                      <td data-label="Used">{item.usedDays}</td>
                      <td
                        data-label="Remaining"
                        className={item.remainingDays < 0 ? 'negative' : undefined}
                      >
                        {item.remainingDays}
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
