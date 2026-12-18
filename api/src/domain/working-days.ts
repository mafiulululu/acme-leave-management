import { ValidationError } from '../common/errors/domain-errors';
import type { WorkingDate } from './value-types';

/**
 * C-9 Working-Day Engine — `count`.
 *
 * Source: `component-methods.md` §10 · `business-logic-model.md` §2.1 ·
 * `business-rules.md` §2.1 · SRS §3.3, §6.2.
 *
 * **No NestJS DI. No repository. No framework types. Plain functions over
 * `WorkingDate` values** (`component-methods.md` §10). The single import above is
 * the one module `domain/` may import outside itself (plan §6.1); it is imported
 * by file, not through the `common/errors` barrel, because the barrel also
 * re-exports the exception filter, which imports the framework — and no file
 * under `domain/` may do that (`component-dependency.md` §11 constraint 2).
 */

/** Friday and Saturday are the non-working days — SRS §3.3 · SR-01 · NFR-11. */
const FRIDAY = 5;
const SATURDAY = 6;

const MS_PER_DAY = 86_400_000;

/**
 * The number of days from the UTC epoch to `date`, read from the date value
 * itself. **Shared by C-9's two files** so the day arithmetic exists in one place
 * (NFR-19).
 *
 * A `WorkingDate` carries **no time component** (`component-methods.md`
 * convention 4), so the rule never reads a clock and never depends on the host's
 * time zone. `setUTCFullYear` is used rather than `Date.UTC` because `Date.UTC`
 * maps years below 100 onto 1900–1999, and `leave_year` is a plain integer with
 * the range `1…9999` (SRS §3.4).
 */
export function toUtcDayNumber(date: WorkingDate): number {
  const [year, month, day] = date.split('-').map(Number);
  const utc = new Date(0);
  utc.setUTCFullYear(year, month - 1, day);
  return Math.round(utc.getTime() / MS_PER_DAY);
}

/** The inverse of `toUtcDayNumber` — an ISO `YYYY-MM-DD` string. */
export function isoDateOf(dayNumber: number): WorkingDate {
  const date = new Date(dayNumber * MS_PER_DAY);
  const year = String(date.getUTCFullYear()).padStart(4, '0');
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  const day = String(date.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * The working-day count over the **inclusive** range `[start, end]`.
 *
 * The algorithm, `business-logic-model.md` §2.1 verbatim:
 *
 * 1. If `end < start`, raise `ValidationError` naming `end_date` (SRS §3.3).
 * 2. Walk the calendar dates from `start` to `end`, **inclusive of both ends**.
 * 3. A date is a working day **iff** it is neither Friday nor Saturday.
 * 4. Return the count.
 *
 * **Inclusive at both ends.** The SRS's worked example counts both the 28th and
 * the 3rd (SRS §3.3, §6.2).
 *
 * **No holiday calendar is consulted, because none is modelled** — SRS §3.7 ·
 * `components.md` C-9 · boundary condition 15.
 *
 * **No maximum duration is imposed** — D-P1-13 records that none is specified.
 */
export function count(start: WorkingDate, end: WorkingDate): number {
  const first = toUtcDayNumber(start);
  const last = toUtcDayNumber(end);

  if (last < first) {
    throw new ValidationError('The end date must not precede the start date.', 'end_date');
  }

  let workingDays = 0;
  for (let day = first; day <= last; day += 1) {
    // 0 = Sunday … 6 = Saturday, in UTC.
    const weekday = new Date(day * MS_PER_DAY).getUTCDay();
    if (weekday !== FRIDAY && weekday !== SATURDAY) {
      workingDays += 1;
    }
  }
  return workingDays;
}
