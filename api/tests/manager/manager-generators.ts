import fc from 'fast-check';
import { count } from '../../src/domain/working-days';
import { splitByYear } from '../../src/domain/year-split';
import type { YearSplit } from '../../src/domain/value-types';
import { dateRangeArbitrary, userIdArbitrary } from '../domain/generators';

/**
 * The domain generators U-5's property suite needs.
 *
 * **PBT-07** — *"Property-based tests MUST use domain-specific generators that
 * produce realistic, structured inputs — not just primitive types."* The shared
 * domain generators live in `tests/domain/generators.ts`; this file **composes**
 * them into the one shape U-5's property needs and adds no duplicate of a
 * generator that already exists.
 *
 * The shape below is a whole **approval scenario** — a manager, one of their
 * direct reports, that employee's pending request, and the balances its year
 * splits deduct from. Generating the scenario as one domain value is what makes
 * the property meaningful: the split rows sum to the request's working days
 * (INV-1) by construction, because they are produced by `splitByYear` itself,
 * and every balance covers its year (INV-3) by construction, because the
 * remaining days are generated **at or above** that year's portion.
 */

/** A balance row as the scenario carries it, before it becomes an entity. */
export interface ScenarioBalance {
  readonly id: string;
  readonly leaveYear: number;
  readonly openingDays: number;
  readonly usedDays: number;
}

/** One approval scenario — the generated `x` in `f(f(x)) = f(x)`. */
export interface ApprovalScenario {
  readonly managerId: string;
  readonly employeeId: string;
  readonly requestId: string;
  readonly leaveTypeId: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly workingDays: number;
  readonly splits: YearSplit[];
  readonly balances: ScenarioBalance[];
  readonly comment: string | undefined;
}

/**
 * An approval scenario whose balances **always cover** the request.
 *
 * **Edge cases included:** a single-day range, a range whose end equals its
 * start, a range crossing a year end (which produces two split rows and two
 * balance rows), a zero-working-day portion, and a balance whose remaining days
 * equal the portion exactly — the boundary `assertSufficient` exists for.
 *
 * The opening figure is built so that `remaining = openingDays − usedDays` is at
 * or above that year's `workingDays`, which is the precondition the approval's
 * sufficiency test requires. A scenario that could fail the test would make the
 * idempotence property vacuous on the refusal path it is meant to observe.
 */
export const approvalScenarioArbitrary: fc.Arbitrary<ApprovalScenario> = fc
  .tuple(
    userIdArbitrary,
    userIdArbitrary,
    userIdArbitrary,
    userIdArbitrary,
    dateRangeArbitrary,
    fc.option(fc.string({ minLength: 1, maxLength: 60 }), { nil: undefined }),
    fc.array(fc.integer({ min: 0, max: 10 }), { minLength: 4, maxLength: 4 }),
    fc.array(fc.integer({ min: 0, max: 10 }), { minLength: 4, maxLength: 4 }),
  )
  .map(
    ([managerId, employeeId, requestId, leaveTypeId, range, comment, slack, alreadyUsed]) => {
      const splits = splitByYear(range.start, range.end);
      const workingDays = count(range.start, range.end);

      const balances: ScenarioBalance[] = splits.map((split, index) => {
        // `remaining ≥ workingDays` by construction, so the sufficiency test
        // admits the request and the property observes the *committed* path.
        const remainingDays = split.workingDays + slack[index % slack.length];
        const usedDays = alreadyUsed[index % alreadyUsed.length];
        return {
          id: `balance-${split.year}`,
          leaveYear: split.year,
          openingDays: remainingDays + usedDays,
          usedDays,
        };
      });

      return {
        managerId,
        employeeId,
        requestId,
        leaveTypeId,
        startDate: range.start,
        endDate: range.end,
        workingDays,
        splits,
        balances,
        comment,
      };
    },
  );

/** How many times the operation is applied — `f` applied one to five times. */
export const repeatCountArbitrary: fc.Arbitrary<number> = fc.integer({ min: 1, max: 5 });
