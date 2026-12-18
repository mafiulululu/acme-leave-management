import fc from 'fast-check';
import { assertSufficient, project } from '../../src/domain/balance-rules';
import { assertNoOverlap, overlaps } from '../../src/domain/overlap-rules';
import { count } from '../../src/domain/working-days';
import { splitByYear } from '../../src/domain/year-split';
import {
  dateRangeArbitrary,
  dateRangePairArbitrary,
  oracleCalendarDays,
  oracleWorkingDays,
  splitsWithBalancesArbitrary,
  splitsWithPartialBalancesArbitrary,
  yearSplitArbitrary,
} from './generators';

/**
 * Step 17 — the **property-based tests** for the seven properties U-2 owns.
 *
 * Source: `aidlc-docs/construction/testable-properties-register.md` §3.1 ·
 * `aidlc-docs/construction/u-2-pure-domain-rules/nfr-design/nfr-design-patterns.md`
 * §7.4 · `.aidlc/…/property-based-testing.md`.
 *
 * | ID | Component | Property | Category |
 * |---|---|---|---|
 * | **P-1** | C-9 | The year-split rows sum to the request's `working_days` | **Invariant** |
 * | **P-2** | C-9 | The year-split is stable across repeated computation | **Idempotence** |
 * | **P-3** | C-10 | The balance never goes negative after a valid transaction | **Invariant** |
 * | **P-4** | C-9 | The working-day count stays within the inclusive range | **Invariant** |
 * | **P-5** | C-11 | Overlap detection is symmetric | **Commutativity** |
 * | **P-8** | C-11 | The overlap test's result is stable across repeated evaluation | **Idempotence** |
 * | **P-10** | C-9 | The working-day count matches an enumerate-the-days oracle | **Oracle** |
 *
 * **No property here belongs to another unit.** P-6 is U-3's, P-7 is U-7's, P-9
 * is U-5's — this file plans no other unit's test.
 *
 * **PBT-10 is honoured by construction** — property tests **complement** the
 * example-based tests and never replace them. Every acceptance criterion still
 * has a named example test in the four `*.spec.ts` files beside this one, and
 * every property below names the example-based test that pins the same
 * behaviour.
 *
 * **PBT-08** — shrinking is `fast-check`'s default and stays enabled; nothing
 * here overrides it. The seed is reported by `fast-check` on failure. Its CI
 * clause binds at Build and Test.
 *
 * **PBT-07** — every domain-typed parameter below comes from a generator in
 * `generators.ts`, never from a raw primitive. No property uses
 * `fc.integer()` alone for a domain-typed parameter.
 */

/** `fast-check`'s default run count is 100; the suites below keep it. */
const RUNS = 100;

describe('PBT — C-9 Working-Day Engine', () => {
  /**
   * **P-1 — Invariant.** The year-split rows sum to the request's
   * `working_days` — **INV-1** · `nfr-design-patterns.md` §7.4 row 1 ·
   * `business-rules.md` §3 row 3.
   *
   * Example-based counterpart: `year-split.spec.ts` →
   * *"boundary condition 3 — the split rows sum to the request working_days"*.
   */
  it('P-1 — the year-split rows sum to count(start, end)', () => {
    fc.assert(
      fc.property(dateRangePairArbitrary, ({ start, end }) => {
        const splits = splitByYear(start, end);
        const total = splits.reduce((sum, split) => sum + split.workingDays, 0);

        expect(total).toBe(count(start, end));
      }),
      { numRuns: RUNS },
    );
  });

  it('P-1 — a touched year always emits a row, and rows are ascending and distinct', () => {
    fc.assert(
      fc.property(dateRangePairArbitrary, ({ start, end }) => {
        const splits = splitByYear(start, end);
        const years = splits.map((split) => split.year);
        const firstYear = Number(start.split('-')[0]);
        const lastYear = Number(end.split('-')[0]);

        expect(years).toEqual(
          Array.from({ length: lastYear - firstYear + 1 }, (_, index) => firstYear + index),
        );
        expect(new Set(years).size).toBe(years.length);
        expect(splits.every((split) => split.workingDays >= 0)).toBe(true);
      }),
      { numRuns: RUNS },
    );
  });

  /**
   * **P-2 — Idempotence.** The year-split is stable across repeated computation —
   * `nfr-design-patterns.md` §7.4 row 2.
   *
   * Example-based counterpart: `year-split.spec.ts` →
   * *"no complexity bound and no cache is introduced"*.
   */
  it('P-2 — splitByYear returns an equal result on a second call with the same input', () => {
    fc.assert(
      fc.property(dateRangePairArbitrary, ({ start, end }) => {
        const first = splitByYear(start, end);
        const second = splitByYear(start, end);

        expect(second).toEqual(first);
      }),
      { numRuns: RUNS },
    );
  });

  /**
   * **P-4 — Invariant.** The working-day count stays within the inclusive range —
   * `nfr-design-patterns.md` §7.4 row 4.
   *
   * Example-based counterpart: `working-days.spec.ts` → the boundary-condition-1
   * and inclusive-range suites.
   */
  it('P-4 — 0 ≤ count(start, end) ≤ the inclusive calendar-day count', () => {
    fc.assert(
      fc.property(dateRangePairArbitrary, ({ start, end }) => {
        const workingDays = count(start, end);
        const calendarDays = oracleCalendarDays(start, end);

        expect(workingDays).toBeGreaterThanOrEqual(0);
        expect(workingDays).toBeLessThanOrEqual(calendarDays);
      }),
      { numRuns: RUNS },
    );
  });

  it('P-4 — a count is never negative, and the inclusive range is never exceeded', () => {
    fc.assert(
      fc.property(dateRangePairArbitrary, ({ start, end }) => {
        const workingDays = count(start, end);
        const calendarDays = oracleCalendarDays(start, end);

        expect(Number.isInteger(workingDays)).toBe(true);
        expect(workingDays).toBeLessThanOrEqual(calendarDays);
      }),
      { numRuns: RUNS },
    );
  });

  /**
   * **P-10 — Oracle.** The working-day count matches a reference implementation
   * that enumerates the days and excludes Friday and Saturday —
   * `nfr-design-patterns.md` §7.3 PBT-05 row.
   *
   * The oracle shares no code with `count`: it walks a `Date` cursor and collects
   * dates rather than computing day numbers.
   *
   * Example-based counterpart: `working-days.spec.ts` → *"the count agrees with
   * an independent enumerate-the-days oracle"*.
   */
  it('P-10 — count agrees with the enumerate-the-days oracle', () => {
    fc.assert(
      fc.property(dateRangePairArbitrary, ({ start, end }) => {
        expect(count(start, end)).toBe(oracleWorkingDays(start, end));
      }),
      { numRuns: RUNS },
    );
  });
});

describe('PBT — C-10 Balance Engine', () => {
  /**
   * **P-3 — Invariant.** The balance never goes negative after a valid
   * transaction — `nfr-design-patterns.md` §7.4 row 3 · INV-3.
   *
   * This is the **rule-level** form: whenever `assertSufficient` passes, every
   * `project` entry has `projected ≥ 0`. The transaction-level form is U-5's P-9,
   * which this unit does not plan.
   *
   * Example-based counterpart: `balance-rules.spec.ts` → *"the two engines agree
   * — a sufficient request projects non-negative"*.
   */
  it('P-3 — whenever assertSufficient passes, every projected entry is non-negative', () => {
    fc.assert(
      fc.property(
        yearSplitArbitrary,
        fc.array(fc.integer({ min: 0, max: 40 }), { minLength: 0, maxLength: 6 }),
        (splits, remainingDays) => {
          const balances = splits.map((split, index) => ({
            year: split.year,
            remainingDays: remainingDays[index] ?? 0,
          }));

          let sufficient = true;
          try {
            assertSufficient(splits, balances);
          } catch {
            sufficient = false;
          }

          if (sufficient) {
            for (const entry of project(splits, balances)) {
              expect(entry.projected).toBeGreaterThanOrEqual(0);
            }
          }
          expect(sufficient).toBe(
            splits.every((split, index) => (remainingDays[index] ?? 0) >= split.workingDays),
          );
        },
      ),
      { numRuns: RUNS },
    );
  });

  it('P-3 — a year with no snapshot is never sufficient for a positive split', () => {
    fc.assert(
      fc.property(splitsWithPartialBalancesArbitrary, ({ splits, balances }) => {
        // A year with no snapshot reads as `0` remaining days, so it is refused
        // whenever its split is positive. The same rule refuses a covered year
        // whose snapshot is short, so the predicate states the whole rule.
        const remainingByYear = new Map(
          balances.map((balance) => [balance.year, balance.remainingDays]),
        );
        const shouldRefuse = splits.some(
          (split) => (remainingByYear.get(split.year) ?? 0) < split.workingDays,
        );

        let refused = false;
        try {
          assertSufficient(splits, balances);
        } catch {
          refused = true;
        }

        expect(refused).toBe(shouldRefuse);
      }),
      { numRuns: RUNS },
    );
  });

  it('P-3 — project never refuses and reports projected = current − workingDays', () => {
    fc.assert(
      fc.property(splitsWithBalancesArbitrary, ({ splits, balances }) => {
        const entries = project(splits, balances);

        expect(entries).toHaveLength(splits.length);
        for (const [index, entry] of entries.entries()) {
          expect(entry.year).toBe(splits[index].year);
          expect(entry.projected).toBe(entry.current - splits[index].workingDays);
        }
      }),
      { numRuns: RUNS },
    );
  });
});

describe('PBT — C-11 Overlap Engine', () => {
  /**
   * **P-5 — Commutativity.** Overlap detection is symmetric — the *symmetric*
   * half of `nfr-design-patterns.md` §7.4 row 5, *"Overlap detection is
   * symmetric and stable"*.
   *
   * Example-based counterpart: `overlap-rules.spec.ts` → *"symmetry — the two
   * halves of one approved assertion"*.
   */
  it('P-5 — overlaps(a, b) equals overlaps(b, a)', () => {
    fc.assert(
      fc.property(dateRangeArbitrary, dateRangeArbitrary, (a, b) => {
        expect(overlaps(a, b)).toBe(overlaps(b, a));
      }),
      { numRuns: RUNS },
    );
  });

  it('P-5 — the same symmetry holds through assertNoOverlap', () => {
    fc.assert(
      fc.property(dateRangeArbitrary, dateRangeArbitrary, (a, b) => {
        const refused = (candidate: typeof a, existing: typeof b[]): boolean => {
          try {
            assertNoOverlap(candidate, existing);
            return false;
          } catch {
            return true;
          }
        };

        expect(refused(a, [b])).toBe(refused(b, [a]));
      }),
      { numRuns: RUNS },
    );
  });

  /**
   * **P-8 — Idempotence.** The overlap test's result is stable across repeated
   * evaluation of the same candidate list — the *stable* half of
   * `nfr-design-patterns.md` §7.4 row 5.
   *
   * **P-8's owning component is C-11 Overlap Engine**, corrected at Register
   * §2.3 on 2026-12-17: the overlap test is
   * `OverlapEngine.assertNoOverlap` (`component-methods.md` §12), and C-12 has
   * no overlap function at all.
   *
   * Example-based counterpart: `overlap-rules.spec.ts` → *"stability — the same
   * candidate list evaluates identically on a second call"*.
   */
  it('P-8 — assertNoOverlap raises or returns identically on a second call', () => {
    fc.assert(
      fc.property(
        dateRangeArbitrary,
        fc.array(dateRangeArbitrary, { minLength: 0, maxLength: 4 }),
        (candidate, existing) => {
          const outcome = (): string => {
            try {
              assertNoOverlap(candidate, existing);
              return 'returned';
            } catch (error) {
              return (error as { code?: string }).code ?? 'raised';
            }
          };

          expect(outcome()).toBe(outcome());
        },
      ),
      { numRuns: RUNS },
    );
  });

  it('P-8 — the candidate list is not mutated by evaluation', () => {
    fc.assert(
      fc.property(
        dateRangeArbitrary,
        fc.array(dateRangeArbitrary, { minLength: 0, maxLength: 4 }),
        (candidate, existing) => {
          const before = JSON.stringify(existing);
          const candidateBefore = JSON.stringify(candidate);

          try {
            assertNoOverlap(candidate, existing);
          } catch {
            // the refusal is the point, not the mutation check
          }

          expect(JSON.stringify(existing)).toBe(before);
          expect(JSON.stringify(candidate)).toBe(candidateBefore);
        },
      ),
      { numRuns: RUNS },
    );
  });
});
