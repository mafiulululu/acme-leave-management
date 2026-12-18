'use client';

import type { JSX } from 'react';
import { ALL_STATUSES } from '@/lib/format';
import type { LeaveRequestStatus } from '@/lib/api/types';

/**
 * The filter bar the three request lists share.
 *
 * Only the filters each endpoint actually accepts are offered. Sending a
 * parameter an endpoint does not declare would answer 422, because the API's
 * validation pipe refuses an unknown query member rather than dropping it — so
 * the UI offers nothing the server would refuse.
 */
export interface RequestFilters {
  status: LeaveRequestStatus | '';
  year: string;
}

export function RequestFilterBar({
  filters,
  onChange,
  disabled = false,
}: {
  filters: RequestFilters;
  onChange(next: RequestFilters): void;
  disabled?: boolean;
}): JSX.Element {
  const currentYear = new Date().getFullYear();

  return (
    <div className="filters">
      <label className="field field-inline">
        <span className="field-label">Status</span>
        <select
          className="input"
          data-testid="filter-status-select"
          value={filters.status}
          disabled={disabled}
          onChange={(event) =>
            onChange({ ...filters, status: event.target.value as LeaveRequestStatus | '' })
          }
        >
          <option value="">All statuses</option>
          {ALL_STATUSES.map((status) => (
            <option key={status} value={status}>
              {status.charAt(0) + status.slice(1).toLowerCase()}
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
          placeholder={String(currentYear)}
          data-testid="filter-year-input"
          value={filters.year}
          disabled={disabled}
          onChange={(event) => onChange({ ...filters, year: event.target.value })}
        />
      </label>

      {(filters.status !== '' || filters.year !== '') && (
        <button
          type="button"
          className="button button-quiet"
          data-testid="filter-clear-button"
          disabled={disabled}
          onClick={() => onChange({ status: '', year: '' })}
        >
          Clear
        </button>
      )}
    </div>
  );
}

/**
 * Reads the filter bar into the query the API accepts.
 *
 * An empty input is **absent**, not an empty string: a query carrying `year=`
 * would be refused with 422, and a query carrying `status=` would not be one of
 * the four statuses.
 */
export function toQuery(filters: RequestFilters): {
  status?: LeaveRequestStatus;
  year?: number;
} {
  const year = filters.year.trim();
  const parsedYear = year === '' ? Number.NaN : Number(year);

  return {
    ...(filters.status === '' ? {} : { status: filters.status }),
    ...(Number.isInteger(parsedYear) && parsedYear >= 1 && parsedYear <= 9999
      ? { year: parsedYear }
      : {}),
  };
}
