import { ConflictError } from '../common/errors/domain-errors';
import type { DateRange } from './value-types';

/**
 * C-11 Overlap Engine — `assertNoOverlap`.
 *
 * Source: `component-methods.md` §12 · `business-logic-model.md` §4 ·
 * `business-rules.md` §2.3.
 *
 * **Purpose. The overlap test.**
 */

/**
 * Whether two inclusive ranges overlap.
 *
 * Two inclusive ranges `[a.start, a.end]` and `[b.start, b.end]` overlap **iff**
 * `a.start ≤ b.end` **and** `b.start ≤ a.end` (`component-methods.md` §12 ·
 * `business-logic-model.md` §4.1 step 2).
 *
 * **Inclusive at the boundary.** A range that only **touches** another range's
 * boundary is an overlap — including a request starting on the **last day** of
 * another (SR-07 · INV-4 · boundary condition 7).
 *
 * The comparison is on ISO `YYYY-MM-DD` strings, which order lexicographically
 * exactly as the dates order.
 */
export function overlaps(a: DateRange, b: DateRange): boolean {
  return a.start <= b.end && b.start <= a.end;
}

/**
 * Raise if `candidate` overlaps one of the employee's existing ranges.
 *
 * The algorithm, `business-logic-model.md` §4.1 verbatim:
 *
 * 1. For each range in `existing`, test whether `candidate` overlaps it.
 * 2. Two inclusive ranges overlap iff `a.start ≤ b.end` **and** `b.start ≤ a.end`.
 * 3. On the first overlap, raise `ConflictError` with reason code `OVERLAP`.
 * 4. If none overlaps, return.
 *
 * **The comparison is against the employee's own requests only.** Two employees
 * may hold the same dates; there is no cross-employee test (`components.md` C-11 ·
 * boundary condition 8). The engine has no way to reach another employee's
 * ranges — it takes the list it is given.
 *
 * **At approval, the request being decided is excluded from `existing`** —
 * otherwise every approval would overlap with itself (SR-07 ·
 * `components.md` C-11 responsibility 2 · boundary condition 9). **Excluding it
 * is the service's job, not the engine's.**
 *
 * **The engine has no status awareness at all.** It takes the candidate list it
 * is given. Which statuses the **service** passes is a service-layer decision
 * this unit does not make, and no approved source states it — **Open Item 27
 * item 7, carried forward undecided** (`business-rules.md` §4 · plan §6.4).
 */
export function assertNoOverlap(candidate: DateRange, existing: DateRange[]): void {
  for (const range of existing) {
    if (overlaps(candidate, range)) {
      throw new ConflictError(
        `The requested range overlaps an existing request from ${range.start} to ${range.end}.`,
        'OVERLAP',
      );
    }
  }
}
