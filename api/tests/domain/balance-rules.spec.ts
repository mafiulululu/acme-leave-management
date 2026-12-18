import { ConflictError } from '../../src/common/errors/domain-errors';
import { assertSufficient, project, remaining } from '../../src/domain/balance-rules';
import type { BalanceSnapshot, YearSplit } from '../../src/domain/value-types';

/**
 * Step 3 — Business Logic Unit Testing.
 *
 * U-2's own unit tests for C-10 Balance Engine. **Additional to the 261 approved
 * checkpoints** (`unit-of-work.md` §5.4, §6.2).
 *
 * **Every test runs with no database and no network** — boundary condition 14.
 */

describe('C-10 Balance Engine', () => {
  describe('remaining — boundary condition 4, the subtraction in one place', () => {
    it('returns openingDays − usedDays', () => {
      expect(remaining(10, 2)).toBe(8);
      expect(remaining(10, 0)).toBe(10);
      expect(remaining(5, 5)).toBe(0);
    });

    it('never refuses — it returns a negative value rather than raising', () => {
      expect(remaining(1, 3)).toBe(-2);
    });

    it('is the arithmetic the SRS §6.2 cases state', () => {
      // Case A — both years sufficient.
      expect(remaining(10, 2)).toBe(8);
      expect(remaining(10, 3)).toBe(7);
    });

    it('is not below zero whenever usedDays does not exceed openingDays', () => {
      for (const [opening, used] of [
        [10, 0],
        [10, 2],
        [10, 10],
        [5, 4],
      ]) {
        expect(remaining(opening, used)).toBeGreaterThanOrEqual(0);
      }
    });
  });

  describe('assertSufficient — boundary condition 5, per-year sufficiency with no partial approval', () => {
    const splits: YearSplit[] = [
      { year: 2028, workingDays: 2 },
      { year: 2029, workingDays: 3 },
    ];

    it('returns when every touched year has enough', () => {
      const balances: BalanceSnapshot[] = [
        { year: 2028, remainingDays: 10 },
        { year: 2029, remainingDays: 10 },
      ];

      expect(() => assertSufficient(splits, balances)).not.toThrow();
    });

    it('accepts a year whose remaining exactly equals the request', () => {
      const balances: BalanceSnapshot[] = [
        { year: 2028, remainingDays: 2 },
        { year: 2029, remainingDays: 3 },
      ];

      expect(() => assertSufficient(splits, balances)).not.toThrow();
    });

    it('refuses when the second year is short — SRS §6.2 Case B', () => {
      const balances: BalanceSnapshot[] = [
        { year: 2028, remainingDays: 10 },
        { year: 2029, remainingDays: 1 },
      ];

      try {
        assertSufficient(splits, balances);
        throw new Error('assertSufficient should have raised');
      } catch (error) {
        expect(error).toBeInstanceOf(ConflictError);
        expect((error as ConflictError).code).toBe('INSUFFICIENT_BALANCE');
        expect((error as ConflictError).field).toBeUndefined();
      }
    });

    it('refuses the whole request when the first year is short — no partial approval', () => {
      const balances: BalanceSnapshot[] = [
        { year: 2028, remainingDays: 1 },
        { year: 2029, remainingDays: 10 },
      ];

      expect(() => assertSufficient(splits, balances)).toThrow(ConflictError);
    });

    it('tests per year, not on a total — 2 + 3 needs 5, and 5 in one year does not cover it', () => {
      const balances: BalanceSnapshot[] = [
        { year: 2028, remainingDays: 5 },
        { year: 2029, remainingDays: 0 },
      ];

      expect(() => assertSufficient(splits, balances)).toThrow(ConflictError);
    });

    it('names the first short year in ascending order when several are short', () => {
      const balances: BalanceSnapshot[] = [
        { year: 2028, remainingDays: 0 },
        { year: 2029, remainingDays: 0 },
      ];

      try {
        assertSufficient(splits, balances);
        throw new Error('assertSufficient should have raised');
      } catch (error) {
        expect((error as ConflictError).message).toContain('2028');
        expect((error as ConflictError).message).not.toContain('2029');
      }
    });

    it('treats a year with no snapshot as insufficient — a request is never granted on an unknown balance', () => {
      expect(() => assertSufficient(splits, [{ year: 2028, remainingDays: 10 }])).toThrow(
        ConflictError,
      );
    });

    it('accepts a zero-working-day year with no snapshot, because nothing is asked of it', () => {
      const zeroYear: YearSplit[] = [{ year: 2027, workingDays: 0 }];

      expect(() => assertSufficient(zeroYear, [])).not.toThrow();
    });

    it('returns for an empty split list', () => {
      expect(() => assertSufficient([], [])).not.toThrow();
    });

    it('ignores snapshots for years no split touches', () => {
      const balances: BalanceSnapshot[] = [
        { year: 2027, remainingDays: 0 },
        { year: 2028, remainingDays: 10 },
        { year: 2029, remainingDays: 10 },
        { year: 2030, remainingDays: 0 },
      ];

      expect(() => assertSufficient(splits, balances)).not.toThrow();
    });
  });

  describe('project — boundary condition 6, current and projected per affected year', () => {
    const splits: YearSplit[] = [
      { year: 2028, workingDays: 2 },
      { year: 2029, workingDays: 3 },
    ];

    it('emits one entry per affected year with current and projected', () => {
      const balances: BalanceSnapshot[] = [
        { year: 2028, remainingDays: 10 },
        { year: 2029, remainingDays: 10 },
      ];

      expect(project(splits, balances)).toEqual([
        { year: 2028, current: 10, projected: 8 },
        { year: 2029, current: 10, projected: 7 },
      ]);
    });

    it('never refuses — projected may be negative, and that is the point', () => {
      const balances: BalanceSnapshot[] = [
        { year: 2028, remainingDays: 1 },
        { year: 2029, remainingDays: 0 },
      ];

      expect(project(splits, balances)).toEqual([
        { year: 2028, current: 1, projected: -1 },
        { year: 2029, current: 0, projected: -3 },
      ]);
    });

    it('emits an entry with current 0 for a year with no snapshot', () => {
      expect(project(splits, [{ year: 2028, remainingDays: 10 }])).toEqual([
        { year: 2028, current: 10, projected: 8 },
        { year: 2029, current: 0, projected: -3 },
      ]);
    });

    it('emits a zero-projected entry for a zero-working-day year', () => {
      const zeroYear: YearSplit[] = [{ year: 2027, workingDays: 0 }];

      expect(project(zeroYear, [{ year: 2027, remainingDays: 4 }])).toEqual([
        { year: 2027, current: 4, projected: 4 },
      ]);
    });

    it('returns an empty array for an empty split list', () => {
      expect(project([], [{ year: 2028, remainingDays: 10 }])).toEqual([]);
    });

    it('reports projected as current − workingDays for every entry', () => {
      const entries = project(splits, [
        { year: 2028, remainingDays: 10 },
        { year: 2029, remainingDays: 4 },
      ]);

      for (const entry of entries) {
        const split = splits.find((candidate) => candidate.year === entry.year);

        expect(entry.projected).toBe(entry.current - (split as YearSplit).workingDays);
      }
    });
  });

  describe('the two engines agree — a sufficient request projects non-negative', () => {
    it.each([
      [
        [{ year: 2028, workingDays: 2 }, { year: 2029, workingDays: 3 }],
        [{ year: 2028, remainingDays: 10 }, { year: 2029, remainingDays: 10 }],
      ],
      [
        [{ year: 2028, workingDays: 2 }, { year: 2029, workingDays: 3 }],
        [{ year: 2028, remainingDays: 2 }, { year: 2029, remainingDays: 3 }],
      ],
      [
        [{ year: 2030, workingDays: 0 }],
        [{ year: 2030, remainingDays: 0 }],
      ],
    ])('projects non-negative whenever assertSufficient passes', (splits, balances) => {
      expect(() => assertSufficient(splits, balances)).not.toThrow();
      for (const entry of project(splits, balances)) {
        expect(entry.projected).toBeGreaterThanOrEqual(0);
      }
    });
  });
});
