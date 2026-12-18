import { count, isoDateOf, toUtcDayNumber } from './working-days';
import type { LeaveYear, WorkingDate, YearSplit } from './value-types';

/**
 * C-9 Working-Day Engine — `splitByYear`.
 *
 * Source: `component-methods.md` §10 · `business-logic-model.md` §2.2 ·
 * `business-rules.md` §2.1 · SRS §3.5, §6.
 *
 * **This is the function the preview, the submission and the manager's decision
 * view all call.** One implementation, one rule (SRS §2.3 note ·
 * `component-methods.md` §10). That is what makes *"one rule wherever it is
 * displayed"* enforceable rather than aspirational — the preview's figures and
 * the submission's figures are the same figures **because they are the same
 * computation**, not because two computations agree
 * (`business-logic-model.md` §2.3).
 */

const MS_PER_DAY = 86_400_000;

/**
 * The calendar year of a `WorkingDate`, read from the date value itself.
 *
 * SRS §6.5 fixes the year determination as *"the calendar year of each date
 * within the request's range, in Dhaka time"*. Because a `WorkingDate` carries
 * no time component, the Dhaka rule binds the conversion **at the boundary where
 * a timestamp becomes a date**, not inside this unit (SRS §6.5 · NFR-12 ·
 * `domain-entities.md` §1.1).
 */
function yearOf(date: WorkingDate): LeaveYear {
  return Number(date.split('-')[0]);
}

/** The first and last calendar day of `year`, as day numbers. */
function yearBounds(year: LeaveYear): { first: number; last: number } {
  const startOfYear = new Date(0);
  startOfYear.setUTCFullYear(year, 0, 1);
  const startOfNextYear = new Date(0);
  startOfNextYear.setUTCFullYear(year + 1, 0, 1);
  return {
    first: Math.round(startOfYear.getTime() / MS_PER_DAY),
    last: Math.round(startOfNextYear.getTime() / MS_PER_DAY) - 1,
  };
}

/**
 * Split a range's working days across the calendar years it **touches**.
 *
 * The algorithm, `business-logic-model.md` §2.2 verbatim:
 *
 * 1. Determine the calendar years the range touches — every year containing at
 *    least one calendar date in `[start, end]`.
 * 2. For each touched year, count the working days falling in that year's portion.
 * 3. Emit one `YearSplit` per touched year, in **ascending year order**.
 *
 * **Counting each portion by calling `count` is what makes INV-1 true by
 * construction rather than by coincidence** — the portions are disjoint and
 * cover the range, so the rows sum to `count(start, end)` for every input
 * (INV-1 · SRS §4.1).
 *
 * **A touched year always gets a row.** A range touching a year always contains
 * at least one calendar day in it; whether that day is a working day is a
 * separate question. A year whose entire portion falls on the weekend produces a
 * row with `workingDays = 0` — the row exists because the year is touched, and
 * `workingDays ≥ 0` permits zero (SRS §3.5, §4 REL-6).
 *
 * **The one-row case.** A request that does not cross the year end has
 * **exactly one** split row (SRS §3.5).
 *
 * **Raises** nothing beyond `count`'s — an invalid range is caught by the same
 * `ValidationError`, which the first portion's `count` call raises.
 *
 * **No complexity bound and no cache is introduced** — no approved source states
 * one. The stability is a property (P-2), not a cache.
 */
export function splitByYear(start: WorkingDate, end: WorkingDate): YearSplit[] {
  const firstYear = yearOf(start);
  const lastYear = yearOf(end);
  const firstDay = toUtcDayNumber(start);
  const lastDay = toUtcDayNumber(end);

  const splits: YearSplit[] = [];
  for (let year = firstYear; year <= lastYear; year += 1) {
    const bounds = yearBounds(year);
    const portionStart = isoDateOf(Math.max(bounds.first, firstDay));
    const portionEnd = isoDateOf(Math.min(bounds.last, lastDay));
    splits.push({ year, workingDays: count(portionStart, portionEnd) });
  }

  if (splits.length === 0) {
    // The range is inverted across a year boundary, so no portion is emitted and
    // the `count` call that raises never runs. Delegating keeps `splitByYear`
    // raising exactly what `count` raises, for every input.
    count(start, end);
  }
  return splits;
}
