import { ConflictError } from '../common/errors/domain-errors';
import type { BalanceProjection, BalanceSnapshot, YearSplit } from './value-types';

/**
 * C-10 Balance Engine.
 *
 * Source: `component-methods.md` §11 · `business-logic-model.md` §3 ·
 * `business-rules.md` §2.2.
 *
 * > *Plain numbers in, plain numbers out. It never reads a balance row.*
 * > — `component-methods.md` §11
 */

/**
 * The remaining balance — `openingDays − usedDays`.
 *
 * **It is the only place the subtraction happens.** Every `remainingDays` figure
 * in the system — the employee's own balance list, the HR balance list, the
 * sufficiency test — comes from this function, never from an arithmetic
 * expression in a service and never in the browser (INV-3 ·
 * `component-methods.md` §6, §8, §11).
 *
 * **It never refuses.**
 */
export function remaining(openingDays: number, usedDays: number): number {
  return openingDays - usedDays;
}

/**
 * The per-year sufficiency test.
 *
 * The algorithm, `business-logic-model.md` §3.2 verbatim:
 *
 * 1. Walk the splits in **ascending year order**.
 * 2. For each split, find the balance snapshot for that year and compare its
 *    remaining value with the split's `workingDays`.
 * 3. On the **first** short year, raise `ConflictError` with reason code
 *    `INSUFFICIENT_BALANCE`.
 * 4. If every year is sufficient, return.
 *
 * **The test is per year, not on a total.** A request that spans two years must
 * have enough in **each** year it touches (SR-04, SR-05).
 *
 * **No partial approval.** If any one year is short, the **whole** request is
 * refused and no balance changes (SR-05 · D-P1-02 · boundary condition 5).
 *
 * **The payload carries no `field`** — no input field is at fault.
 *
 * **A year with no snapshot is treated as insufficient.** `business-logic-model.md`
 * §3.2 says *"find the balance snapshot for that year and compare"* and does not
 * say what happens when there is none. A year with no balance row has no
 * remaining days, so it cannot cover a positive split, and refusing is the
 * conservative outcome — **the request is never granted on an unknown balance**
 * (plan §6.5).
 *
 * **The same method serves the submission and the approval.** SR-04 is the same
 * rule at two points in the lifecycle, and D-P1-40 gives both ends the same 409.
 */
export function assertSufficient(splits: YearSplit[], balances: BalanceSnapshot[]): void {
  const remainingByYear = new Map(balances.map((balance) => [balance.year, balance.remainingDays]));

  for (const split of splits) {
    const available = remainingByYear.get(split.year) ?? 0;
    if (available < split.workingDays) {
      throw new ConflictError(
        `The ${split.year} balance does not cover the requested ${split.workingDays} working days.`,
        'INSUFFICIENT_BALANCE',
      );
    }
  }
}

/**
 * The current **and** the projected remaining balance per affected year — the
 * figures the manager's decision view shows (D-P1-17 · `component-methods.md` §11).
 *
 * `current` is the remaining balance **now**; `projected` is
 * `current − workingDays` for that year.
 *
 * **The projection never fails.** It reports what the balance *would* be.
 * `projected` **may be negative** — that is the point of showing it to the
 * manager (`domain-entities.md` §1.6). The refusal is `assertSufficient`'s job,
 * and it runs only when a decision is actually taken (boundary condition 6).
 *
 * **A year with no snapshot emits an entry with `current = 0`**, so
 * `projected = −workingDays`. `project` never refuses, so it cannot raise, and
 * it must emit *"one entry per affected year"* — negative is the approved
 * behaviour (plan §6.5).
 */
export function project(splits: YearSplit[], balances: BalanceSnapshot[]): BalanceProjection[] {
  const remainingByYear = new Map(balances.map((balance) => [balance.year, balance.remainingDays]));

  return splits.map((split) => {
    const current = remainingByYear.get(split.year) ?? 0;
    return { year: split.year, current, projected: current - split.workingDays };
  });
}
