import type { JSX } from 'react';
import type { BalanceProjection, YearSplit } from '@/lib/api/types';

/**
 * The year split of a request, with the balance effect when the endpoint
 * carries one.
 *
 * Every figure is the API's own. The `projected` column is shown even when it is
 * negative — the projection reports what the balance *would* be, and showing the
 * negative figure is the point (D-P1-17). The refusal is the server's job, at
 * the moment a decision is actually taken.
 */
export function YearSplits({
  yearSplits,
  balances = [],
  leaveTypeCode,
}: {
  yearSplits: YearSplit[];
  balances?: BalanceProjection[];
  leaveTypeCode: string;
}): JSX.Element {
  const projectionOf = (year: number): BalanceProjection | undefined =>
    balances.find((entry) => entry.year === year);

  return (
    <div className="table-wrap">
      <table className="table table-compact table-responsive">
        <caption className="table-caption">
          Working days per leave year — {leaveTypeCode}
        </caption>
        <thead>
          <tr>
            <th scope="col">Year</th>
            <th scope="col">Working days</th>
            {balances.length > 0 && <th scope="col">Balance now</th>}
            {balances.length > 0 && <th scope="col">Balance after</th>}
          </tr>
        </thead>
        <tbody>
          {yearSplits.map((split) => {
            const projection = projectionOf(split.year);
            return (
              <tr key={split.year}>
                <th scope="row">{split.year}</th>
                <td data-label="Working days">{split.workingDays}</td>
                {balances.length > 0 && (
                  <td data-label="Balance now">{projection?.current ?? '—'}</td>
                )}
                {balances.length > 0 && (
                  <td
                    data-label="Balance after"
                    className={
                      projection !== undefined && projection.projected < 0 ? 'negative' : undefined
                    }
                  >
                    {projection?.projected ?? '—'}
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
