'use client';

import type { JSX } from 'react';
import type { Paged } from '@/lib/api/types';

/**
 * The pager every list renders.
 *
 * `page` and `pageSize` are the values the server's clamp applied, not the ones
 * the caller asked for, so the page count is derived from them and never from
 * the request. `total` counts every matching row across all pages.
 */
export function Pagination({
  page,
  onChange,
  busy = false,
}: {
  page: Paged<unknown>;
  onChange(nextPage: number): void;
  busy?: boolean;
}): JSX.Element | null {
  const pageCount = Math.max(1, Math.ceil(page.total / page.pageSize));
  if (page.total === 0) {
    return null;
  }

  const first = (page.page - 1) * page.pageSize + 1;
  const last = Math.min(page.total, page.page * page.pageSize);

  return (
    <div className="pager">
      <span className="pager-summary">
        Showing {first}–{last} of {page.total}
      </span>
      <div className="pager-controls">
        <button
          type="button"
          className="button button-quiet"
          data-testid="paged-list-previous"
          onClick={() => onChange(page.page - 1)}
          disabled={busy || page.page <= 1}
        >
          Previous
        </button>
        <span className="pager-position">
          Page {page.page} of {pageCount}
        </span>
        <button
          type="button"
          className="button button-quiet"
          data-testid="paged-list-next"
          onClick={() => onChange(page.page + 1)}
          disabled={busy || page.page >= pageCount}
        >
          Next
        </button>
      </div>
    </div>
  );
}
