'use client';

import type { JSX } from 'react';
import { useState } from 'react';
import { Notice } from '@/components/Notice';
import { Pagination } from '@/components/Pagination';
import { RequireSession } from '@/components/RequireSession';
import { listOwnBalances } from '@/lib/api/endpoints';
import { useApi } from '@/lib/use-api';

const PAGE_SIZE = 20;

/**
 * The employee's own balances — `GET /api/balances`.
 *
 * `remainingDays` is the server's figure, produced by the same rule the
 * sufficiency test refuses against, so the number shown here is the number the
 * submission is tested with. Nothing is recomputed in the browser.
 *
 * There is no sort control and no write control: the endpoint offers neither,
 * and a query carrying a sort would be refused with 422.
 */
export default function OwnBalancesPage(): JSX.Element {
  const [year, setYear] = useState('');
  const [page, setPage] = useState(1);
  const hasFilters = year !== '';

  const parsedYear = year.trim() === '' ? Number.NaN : Number(year.trim());
  const yearFilter =
    Number.isInteger(parsedYear) && parsedYear >= 1 && parsedYear <= 9999 ? parsedYear : undefined;

  const { data, error, loading } = useApi(
    (signal) => listOwnBalances({ page, pageSize: PAGE_SIZE, year: yearFilter }, signal),
    [yearFilter, page],
  );

  return (
    <RequireSession roles={['EMPLOYEE', 'MANAGER']}>
      <h1 className="page-title">My balances</h1>
      <p className="page-subtitle">
        Per leave type, per leave year. Days are deducted only when a manager approves a request.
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
            data-testid="employee-balances-year-filter"
            value={year}
            onChange={(event) => {
              setYear(event.target.value);
              setPage(1);
            }}
          />
        </label>
        {year !== '' && (
          <button
            type="button"
            className="button button-quiet"
            data-testid="employee-balances-filter-clear"
            onClick={() => {
              setYear('');
              setPage(1);
            }}
          >
            Clear
          </button>
        )}
      </div>

      <Notice kind="error">{error}</Notice>

      {loading && data === null && <p className="muted">Loading…</p>}

      {data !== null && (
        <>
          {data.items.length === 0 ? (
            <p className="empty" data-testid="empty-state">
              {hasFilters
                ? 'No balances match this filter. Clear the year filter to see every leave year you hold.'
                : 'No balances have been set up for you yet. Ask your HR officer to seed your leave balances.'}
            </p>
          ) : (
            <div className="table-wrap" data-testid="employee-balances-list">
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
