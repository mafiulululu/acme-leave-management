import fc from 'fast-check';
import { splitByYear } from '../../src/domain/year-split';
import { count, isoDateOf, toUtcDayNumber } from '../../src/domain/working-days';
import type {
  Actor,
  BalanceSnapshot,
  DateRange,
  LeaveRequest,
  LeaveRequestStatus,
  LeaveYear,
  Role,
  WorkingDate,
  YearSplit,
} from '../../src/domain/value-types';

/**
 * Step 17 — the **five domain-specific generators** U-2 owes under PBT-07.
 *
 * **PBT-07** — *"Property-based tests MUST use domain-specific generators that
 * produce realistic, structured inputs — not just primitive types."* Its
 * verification requires that *"no PBT uses only raw primitive generators for
 * domain-typed parameters"*, that *"custom generators exist for domain objects
 * used in PBT"*, that *"generators respect documented business constraints"*,
 * and that *"generator definitions are centralized and reusable where multiple
 * tests share the same domain types"*.
 *
 * **This file is that central, reusable place.** It is **not** a `*.spec.ts`, so
 * the existing Jest `testRegex` (`tests/.*\.spec\.ts$`) does not collect it as a
 * suite.
 *
 * The five generators, `tech-stack-decisions.md` §3.5:
 *
 * | Type | The constraint the generator must respect |
 * |---|---|
 * | `DateRange` | `end ≥ start`; **no maximum duration is approved** (D-P1-13) |
 * | `YearSplit` | The rows sum to the total; a year touched emits a row |
 * | `BalanceSnapshot` | `remainingDays ≥ 0` |
 * | `LeaveRequestStatus` | Exactly the four statuses |
 * | `Actor` | `{ id, role }` with the role one of the three authorised roles |
 *
 * **Edge case inclusion** — PBT-07 says generators SHOULD include boundary
 * values alongside normal ones. Each generator below carries its boundaries:
 * a single-day range, a range whose end equals its start, a full-year range, a
 * zero-working-day split, a zero remaining balance, the weekend boundaries.
 */

/** A fixed, well-spread set of day numbers — the anchor for every date below. */
const EPOCH_DAY = toUtcDayNumber('2000-01-01');

/**
 * A calendar year in a realistic range. `leave_year` is `1…9999` (SRS §3.4), and
 * a realistic employee record sits far inside it; `1970…2100` keeps every
 * generated date within what a leave system plausibly records while still
 * spanning the year-end boundaries the year-split rule exists for.
 */
const leaveYearArbitrary = fc.integer({ min: 1970, max: 2100 });

/** A day offset inside a year, including both the first and the last day. */
const dayOfYearArbitrary = fc.integer({ min: 0, max: 365 });

/**
 * A `WorkingDate` — an ISO `YYYY-MM-DD` string with no time component
 * (`component-methods.md` convention 4 · `domain-entities.md` §1.1).
 */
export const workingDateArbitrary: fc.Arbitrary<WorkingDate> = fc
  .tuple(leaveYearArbitrary, dayOfYearArbitrary)
  .map(([year, dayOfYear]) => {
    const startOfYear = new Date(0);
    startOfYear.setUTCFullYear(year, 0, 1);
    const dayNumber = Math.round(startOfYear.getTime() / 86_400_000) + dayOfYear;
    // A dayOfYear of 365 in a non-leap year lands on 1 January of the next year,
    // which is a legitimate working date; the range constraint is applied by
    // `dateRangeArbitrary`, not here.
    return isoDateOf(dayNumber);
  });

/**
 * A `DateRange` — `{ start, end }` with **`end ≥ start`**, inclusive of both ends
 * (`component-methods.md` §12 · `domain-entities.md` §1.3).
 *
 * **No maximum duration is imposed** — D-P1-13 records that none is specified, so
 * the span below is bounded only by the generator's own working window and never
 * by an invented business ceiling. The span is capped at 800 days so a run stays
 * fast; that is a **test-runtime** bound, not a domain rule, and the example-based
 * suite separately asserts that a four-year range is accepted.
 *
 * **Edge cases included:** a single-day range (span 0) is the most frequent
 * outcome of a small `max` and is kept deliberately.
 */
export const dateRangeArbitrary: fc.Arbitrary<DateRange> = fc
  .tuple(fc.integer({ min: 0, max: 400 }), fc.integer({ min: 0, max: 800 }))
  .map(([startOffset, span]) => {
    const startDay = EPOCH_DAY + startOffset;
    const endDay = startDay + span;
    return { start: isoDateOf(startDay), end: isoDateOf(endDay) };
  });

/** The same range, given as two `WorkingDate`s — used by the C-9 properties. */
export const dateRangePairArbitrary: fc.Arbitrary<{ start: WorkingDate; end: WorkingDate }> =
  dateRangeArbitrary.map((range) => ({ start: range.start, end: range.end }));

/**
 * A `YearSplit[]` that **satisfies INV-1 by construction** — it is produced by
 * calling `splitByYear` itself, so the rows sum to `count(start, end)` and a
 * touched year always emits a row, `workingDays ≥ 0`.
 *
 * `tech-stack-decisions.md` §3.5 states the constraint as *"the rows sum to the
 * total; a year touched emits a row"*, which is exactly what the rule guarantees
 * and what P-1 verifies independently. Generating the rows from the rule — rather
 * than fabricating arbitrary `{ year, workingDays }` pairs that would violate
 * INV-1 — is what makes the generator respect the documented business constraint
 * as PBT-07 requires.
 *
 * **Edge cases included:** a zero-working-day row appears whenever a touched
 * year's whole portion falls on the weekend; a single-row array appears whenever
 * the range does not cross a year end.
 */
export const yearSplitArbitrary: fc.Arbitrary<YearSplit[]> = dateRangePairArbitrary.map(
  ({ start, end }) => splitByYear(start, end),
);

/**
 * A `YearSplit[]` built **independently of the rule**, for P-1's oracle-style
 * comparison and for the balance engine's own inputs — ascending distinct years
 * with a non-negative `workingDays`.
 */
export const freeYearSplitArbitrary: fc.Arbitrary<YearSplit[]> = fc
  .tuple(
    leaveYearArbitrary,
    fc.array(fc.integer({ min: 1, max: 3 }), { minLength: 1, maxLength: 3 }),
    fc.array(fc.integer({ min: 0, max: 25 }), { minLength: 3, maxLength: 3 }),
  )
  .map(([firstYear, yearOffsets, dayCounts]) => {
    const offsets = [...new Set(yearOffsets.map((offset) => offset - 1))].sort((a, b) => a - b);
    return offsets.map((offset, index) => ({
      year: firstYear + offset,
      workingDays: dayCounts[index],
    }));
  });

/**
 * A `BalanceSnapshot` — `{ year, remainingDays }` with **`remainingDays ≥ 0`**
 * (`domain-entities.md` §1.5).
 *
 * **Edge cases included:** `0` is the lower bound and appears frequently, because
 * an exhausted balance is the boundary `assertSufficient` exists for.
 */
export const balanceSnapshotArbitrary: fc.Arbitrary<BalanceSnapshot> = fc
  .tuple(leaveYearArbitrary, fc.integer({ min: 0, max: 30 }))
  .map(([year, remainingDays]) => ({ year, remainingDays }));

/**
 * A `BalanceSnapshot[]` whose years **cover** the given splits — the shape the
 * service assembles from `LeaveBalanceRepository.find` for the years a request
 * touches.
 */
export function balancesFor(splits: YearSplit[]): fc.Arbitrary<BalanceSnapshot[]> {
  if (splits.length === 0) {
    return fc.constant([]);
  }
  return fc
    .array(fc.integer({ min: 0, max: 30 }), {
      minLength: splits.length,
      maxLength: splits.length,
    })
    .map((remainingDays) =>
      splits.map((split, index) => ({
        year: split.year,
        remainingDays: remainingDays[index],
      })),
    );
}

/**
 * A `BalanceSnapshot[]` that **may omit a year** — the edge case plan §6.5
 * covers, where a split's year has no snapshot at all.
 */
export function partialBalancesFor(splits: YearSplit[]): fc.Arbitrary<BalanceSnapshot[]> {
  if (splits.length === 0) {
    return fc.constant([]);
  }
  return fc
    .array(fc.option(fc.integer({ min: 0, max: 30 }), { nil: null }), {
      minLength: splits.length,
      maxLength: splits.length,
    })
    .map((values) =>
      splits
        .map((split, index) => ({ year: split.year, remainingDays: values[index] }))
        .filter((snapshot): snapshot is BalanceSnapshot => snapshot.remainingDays !== null),
    );
}

/**
 * A **splits-with-balances** pair, generated as one domain value.
 *
 * `fc.property` takes arbitraries, not functions of arbitraries, so the
 * dependency is expressed with `chain`. The pair is the shape the balance engine
 * actually receives from a service — the requested working days per year beside
 * the current remaining balance per year — and every balance in it is a
 * `BalanceSnapshot` produced by `balanceSnapshotArbitrary`'s own constraints,
 * never a bare integer.
 */
export const splitsWithBalancesArbitrary: fc.Arbitrary<{
  splits: YearSplit[];
  balances: BalanceSnapshot[];
}> = yearSplitArbitrary.chain((splits) =>
  balancesFor(splits).map((balances) => ({ splits, balances })),
);

/** The same pair, with the balances **possibly omitting a year**. */
export const splitsWithPartialBalancesArbitrary: fc.Arbitrary<{
  splits: YearSplit[];
  balances: BalanceSnapshot[];
}> = yearSplitArbitrary.chain((splits) =>
  partialBalancesFor(splits).map((balances) => ({ splits, balances })),
);

/** A `LeaveRequestStatus` — **exactly the four**, and no fifth (SRS §3.3 · D-P1-08). */
export const leaveRequestStatusArbitrary: fc.Arbitrary<LeaveRequestStatus> = fc.constantFrom(
  'PENDING',
  'APPROVED',
  'REJECTED',
  'CANCELLED',
);

/** A `Role` — one of the three authorised roles (D-P1-18 · SRS §3.1). */
export const roleArbitrary: fc.Arbitrary<Role> = fc.constantFrom(
  'EMPLOYEE',
  'MANAGER',
  'HR_OFFICER',
);

/** A `UserId` — a uuid-shaped string. `application-design.md` §4.1. */
export const userIdArbitrary: fc.Arbitrary<string> = fc.uuid();

/** An `Actor` — `{ id, role }` (`component-methods.md` §1.1 · convention 7). */
export const actorArbitrary: fc.Arbitrary<Actor> = fc
  .tuple(userIdArbitrary, roleArbitrary)
  .map(([id, role]) => ({ id, role }));

/**
 * A `LeaveRequest` as U-2 receives it — the fields its rules read, and no more
 * (`domain-entities.md` §1.9).
 *
 * The shape is generated **consistent with INV-7** — `PENDING` with both decided
 * fields null, every other status with both set — because that is the shape a
 * request in that status actually has. The iff rule itself is verified by
 * `lifecycle-rules.spec.ts`'s exhaustive example-based table, not here.
 */
export const leaveRequestArbitrary: fc.Arbitrary<LeaveRequest> = fc
  .tuple(userIdArbitrary, leaveRequestStatusArbitrary, userIdArbitrary, fc.date())
  .map(([employeeId, status, deciderId, decidedAt]) => ({
    employeeId,
    status,
    decidedById: status === 'PENDING' ? null : deciderId,
    decidedAt: status === 'PENDING' ? null : decidedAt,
    managerComment: null,
  }));

/**
 * A `LeaveRequest` whose owner and decider are **the same id** — the shape INV-5
 * forbids. PBT does not assert that this shape is unreachable from a service;
 * it asserts that `assertDecidableBy` refuses it whenever it is presented, which
 * is the rule's own guarantee.
 */
export const selfDecidedRequestArbitrary: fc.Arbitrary<LeaveRequest> = fc
  .tuple(userIdArbitrary, leaveRequestStatusArbitrary, fc.date())
  .map(([employeeId, status, decidedAt]) => ({
    employeeId,
    status,
    decidedById: status === 'PENDING' ? null : employeeId,
    decidedAt: status === 'PENDING' ? null : decidedAt,
    managerComment: null,
  }));

/**
 * The **independent oracle** P-10 requires — `nfr-design-patterns.md` §7.3
 * PBT-05 row: *"a trivial reference implementation of working-day counting
 * (enumerate days, exclude Fri/Sat) can serve as the oracle"*.
 *
 * It shares no code with `count`: it walks a `Date` cursor rather than computing
 * day numbers, and it collects the dates rather than counting them.
 */
export function oracleWorkingDays(start: WorkingDate, end: WorkingDate): number {
  const dates: string[] = [];
  const cursor = new Date(`${start}T00:00:00Z`);
  const last = new Date(`${end}T00:00:00Z`);
  while (cursor.getTime() <= last.getTime()) {
    const weekday = cursor.getUTCDay();
    if (weekday !== 5 && weekday !== 6) {
      dates.push(cursor.toISOString().slice(0, 10));
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return dates.length;
}

/** The inclusive calendar-day count — P-4's upper bound. */
export function oracleCalendarDays(start: WorkingDate, end: WorkingDate): number {
  return toUtcDayNumber(end) - toUtcDayNumber(start) + 1;
}

/** A `LeaveYear` drawn from the same realistic window the dates use. */
export const leaveYearValueArbitrary: fc.Arbitrary<LeaveYear> = leaveYearArbitrary;

/** Re-exported so a property suite can compare against the rule without importing
 * both modules and duplicating the import list. */
export { count };
