import { ValidationError } from '../../src/common/errors/domain-errors';
import { splitByYear } from '../../src/domain/year-split';
import { count } from '../../src/domain/working-days';

/**
 * Step 3 — Business Logic Unit Testing.
 *
 * U-2's own unit tests for C-9's `splitByYear`. **Additional to the 261 approved
 * checkpoints** (`unit-of-work.md` §5.4, §6.2).
 *
 * **Every test runs with no database and no network** — boundary condition 14.
 */

const sum = (values: number[]): number => values.reduce((total, value) => total + value, 0);

describe('C-9 Working-Day Engine — splitByYear', () => {
  describe('the SRS §6.2 worked example, asserted literally with the year fixed', () => {
    it.each([
      // year of 28 Dec | first leave year | second leave year | total
      ['2028', '2028-12-28', '2029-01-03', 2028, 2, 2029, 3, 5],
      ['2027', '2027-12-28', '2028-01-03', 2027, 3, 2028, 2, 5],
      ['2026', '2026-12-28', '2027-01-03', 2026, 4, 2027, 1, 5],
      ['2030', '2030-12-28', '2031-01-03', 2030, 3, 2031, 2, 5],
    ])(
      'splits 28 December to 3 January in %s into the SRS figures',
      (_label, start, end, firstYear, firstDays, secondYear, secondDays, total) => {
        const splits = splitByYear(start as string, end as string);

        expect(splits).toEqual([
          { year: firstYear, workingDays: firstDays },
          { year: secondYear, workingDays: secondDays },
        ]);
        expect(sum(splits.map((split) => split.workingDays))).toBe(total);
        expect(total).toBe(count(start as string, end as string));
      },
    );
  });

  describe('boundary condition 3 — the split rows sum to the request working_days', () => {
    it.each([
      ['2030-01-07', '2030-01-13'],
      ['2028-12-28', '2029-01-03'],
      ['2027-12-31', '2028-01-02'],
      ['2026-06-15', '2026-06-15'],
      ['2026-01-01', '2029-12-31'],
    ])('sums to count(%s, %s)', (start, end) => {
      expect(sum(splitByYear(start, end).map((split) => split.workingDays))).toBe(count(start, end));
    });

    it('holds across a three-year span', () => {
      const start = '2027-12-20';
      const end = '2029-01-10';

      expect(sum(splitByYear(start, end).map((split) => split.workingDays))).toBe(
        count(start, end),
      );
    });
  });

  describe('one row per touched year, in ascending year order', () => {
    it('emits exactly one row for a range that does not cross a year end', () => {
      expect(splitByYear('2030-01-07', '2030-01-13')).toEqual([{ year: 2030, workingDays: 5 }]);
    });

    it('emits two rows for a range crossing one year end', () => {
      const splits = splitByYear('2028-12-28', '2029-01-03');

      expect(splits.map((split) => split.year)).toEqual([2028, 2029]);
    });

    it('emits three rows for a range crossing two year ends', () => {
      const splits = splitByYear('2027-12-20', '2029-01-10');

      expect(splits.map((split) => split.year)).toEqual([2027, 2028, 2029]);
    });

    it('orders the rows ascending even when the input is given as a single day', () => {
      const splits = splitByYear('2029-12-31', '2029-12-31');

      expect(splits).toEqual([{ year: 2029, workingDays: 1 }]); // a Monday
    });
  });

  describe('a touched year always gets a row — a zero-working-day year still emits one', () => {
    it('emits a zero row for a year whose entire portion falls on the weekend', () => {
      // 2027-12-31 is a Friday and 2028-01-01 is a Saturday, so the whole 2027
      // portion is the weekend while 2028-01-02 is a Sunday.
      expect(splitByYear('2027-12-31', '2028-01-02')).toEqual([
        { year: 2027, workingDays: 0 },
        { year: 2028, workingDays: 1 },
      ]);
    });

    it('emits a row for a year touched by a single weekend day', () => {
      // 2028-12-30 is a Saturday — the whole range is one weekend day.
      expect(splitByYear('2028-12-30', '2028-12-30')).toEqual([{ year: 2028, workingDays: 0 }]);
    });

    it('never emits a negative workingDays', () => {
      for (const split of splitByYear('2026-01-01', '2029-12-31')) {
        expect(split.workingDays).toBeGreaterThanOrEqual(0);
      }
    });
  });

  describe('the year is read from the date value itself', () => {
    it('places a 31 December date in its own calendar year', () => {
      expect(splitByYear('2028-12-31', '2028-12-31')).toEqual([{ year: 2028, workingDays: 1 }]);
    });

    it('places a 1 January date in its own calendar year', () => {
      expect(splitByYear('2029-01-01', '2029-01-01')).toEqual([{ year: 2029, workingDays: 1 }]);
    });
  });

  describe('the refusal is count’s own', () => {
    it('raises ValidationError naming end_date for an inverted range', () => {
      try {
        splitByYear('2029-01-03', '2028-12-28');
        throw new Error('splitByYear should have raised');
      } catch (error) {
        expect(error).toBeInstanceOf(ValidationError);
        expect((error as ValidationError).field).toBe('end_date');
      }
    });

    it('raises for an inverted range inside a single year', () => {
      expect(() => splitByYear('2030-01-13', '2030-01-07')).toThrow(ValidationError);
    });
  });

  describe('no complexity bound and no cache is introduced', () => {
    it('recomputes rather than memoising — a second call on the same input returns an equal but distinct array', () => {
      const first = splitByYear('2028-12-28', '2029-01-03');
      const second = splitByYear('2028-12-28', '2029-01-03');

      expect(second).toEqual(first);
      expect(second).not.toBe(first);
      expect(second[0]).not.toBe(first[0]);
    });
  });
});
