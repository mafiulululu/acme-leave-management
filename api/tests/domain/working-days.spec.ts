import { ValidationError } from '../../src/common/errors/domain-errors';
import { count } from '../../src/domain/working-days';

/**
 * Step 3 — Business Logic Unit Testing.
 *
 * U-2's own unit tests for C-9's `count`. These are **additional to the 261
 * approved checkpoints** (`unit-of-work.md` §5.4, §6.2) — they create no
 * checkpoint, renumber none and redefine none.
 *
 * **Every test runs with no database and no network** — boundary condition 14 ·
 * NFR-15 · mentor Test rule 2.
 *
 * Every date below is fixed in a named year, because the answer depends on which
 * weekday the start falls on (SRS §6.2).
 */

const MS_PER_DAY = 86_400_000;

/** The inclusive calendar-day count — the upper bound P-4 asserts against. */
function calendarDays(start: string, end: string): number {
  const dayNumber = (date: string): number => {
    const [year, month, day] = date.split('-').map(Number);
    const utc = new Date(0);
    utc.setUTCFullYear(year, month - 1, day);
    return Math.round(utc.getTime() / MS_PER_DAY);
  };
  return dayNumber(end) - dayNumber(start) + 1;
}

/**
 * An **independent** enumerate-the-days oracle: it walks the inclusive range with
 * a `Date` cursor and keeps every date that is neither Friday nor Saturday. This
 * is P-10's reference implementation — `nfr-design-patterns.md` §7.3 PBT-05
 * row — *"a trivial reference implementation of working-day counting (enumerate
 * days, exclude Fri/Sat) can serve as the oracle"*.
 */
function enumerateWorkingDays(start: string, end: string): string[] {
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
  return dates;
}

describe('C-9 Working-Day Engine — count', () => {
  describe('boundary condition 1 — the count equals the number of days excluding Friday and Saturday', () => {
    it('counts a Monday-to-Sunday week as five', () => {
      // 2030-01-07 Mon … 2030-01-13 Sun — 7 calendar days, Fri 11 and Sat 12 excluded.
      expect(count('2030-01-07', '2030-01-13')).toBe(5);
    });

    it('counts a single working day as one', () => {
      expect(count('2030-01-07', '2030-01-07')).toBe(1);
    });

    it('counts a single Friday as zero', () => {
      // 2030-01-11 is a Friday.
      expect(count('2030-01-11', '2030-01-11')).toBe(0);
    });

    it('counts a single Saturday as zero', () => {
      // 2030-01-12 is a Saturday.
      expect(count('2030-01-12', '2030-01-12')).toBe(0);
    });

    it('counts a Friday-and-Saturday pair as zero', () => {
      expect(count('2030-01-11', '2030-01-12')).toBe(0);
    });

    it('counts a Sunday-to-Thursday run as five — no weekend falls inside it', () => {
      // 2030-01-13 Sun … 2030-01-17 Thu.
      expect(count('2030-01-13', '2030-01-17')).toBe(5);
    });

    it('excludes Friday and Saturday wherever they fall inside the range', () => {
      // 2030-01-10 Thu … 2030-01-16 Wed: 7 calendar days, 2 excluded.
      expect(count('2030-01-10', '2030-01-16')).toBe(5);
    });
  });

  describe('boundary condition 2 — a working day is a date, not a timestamp', () => {
    it('reads no clock — the same range always yields the same count', () => {
      expect(count('2030-01-07', '2030-01-13')).toBe(count('2030-01-07', '2030-01-13'));
    });

    it('never depends on the host time zone — the rule reads the date value in UTC', () => {
      // A range whose boundaries fall on the local-midnight edge in one zone and
      // not another must still be five. 2028-12-28 … 2029-01-03 spans a year end.
      expect(count('2028-12-28', '2029-01-03')).toBe(5);
    });
  });

  describe('the inclusive range', () => {
    it('counts both ends — the SRS worked example counts the 28th and the 3rd', () => {
      // SRS §6.2, 2028: 28 Dec Thu … 3 Jan Wed, 7 calendar days, 2 excluded.
      expect(count('2028-12-28', '2029-01-03')).toBe(5);
    });

    it('counts the start date when it is a working day', () => {
      expect(count('2030-01-07', '2030-01-08')).toBe(2);
    });

    it('counts the end date when it is a working day', () => {
      expect(count('2030-01-09', '2030-01-10')).toBe(2);
    });

    it('counts a one-day range as one when the day is a working day', () => {
      expect(count('2026-06-15', '2026-06-15')).toBe(1); // a Monday
    });
  });

  describe('the end-before-start refusal', () => {
    it('raises ValidationError naming end_date', () => {
      try {
        count('2030-01-13', '2030-01-07');
        throw new Error('count should have raised');
      } catch (error) {
        expect(error).toBeInstanceOf(ValidationError);
        expect((error as ValidationError).field).toBe('end_date');
        expect((error as ValidationError).code).toBe('VALIDATION_ERROR');
      }
    });

    it('accepts a range whose end equals its start', () => {
      expect(() => count('2030-01-07', '2030-01-07')).not.toThrow();
    });

    it('raises for an inverted range across a year boundary', () => {
      expect(() => count('2029-01-03', '2028-12-28')).toThrow(ValidationError);
    });
  });

  describe('boundary condition 15 — the holiday calendar is not modelled', () => {
    it('counts every non-weekend weekday as a working day, because no holiday table exists', () => {
      // No calendar is consulted, so no date is ever excluded for being a
      // holiday. SRS §3.7 · components.md C-9.
      expect(count('2026-12-24', '2026-12-24')).toBe(1); // Thursday
      expect(count('2026-03-17', '2026-03-17')).toBe(1); // Tuesday
    });
  });

  describe('no maximum duration is imposed — D-P1-13 records that none is specified', () => {
    it('counts a range of several years without refusing', () => {
      const start = '2026-01-01';
      const end = '2029-12-31';

      expect(() => count(start, end)).not.toThrow();
      expect(count(start, end)).toBe(enumerateWorkingDays(start, end).length);
      expect(count(start, end)).toBeLessThanOrEqual(calendarDays(start, end));
    });
  });

  describe('the SRS §6.2 worked example, with the year fixed as the SRS requires', () => {
    it.each([
      ['2028', '2028-12-28', '2029-01-03'],
      ['2027', '2027-12-28', '2028-01-03'],
      ['2026', '2026-12-28', '2027-01-03'],
      ['2030', '2030-12-28', '2031-01-03'],
    ])('gives a total of 5 for 28 December to 3 January in %s', (_year, start, end) => {
      expect(count(start, end)).toBe(5);
    });
  });

  describe('the count agrees with an independent enumerate-the-days oracle', () => {
    it.each([
      ['2030-01-07', '2030-01-13'],
      ['2028-12-28', '2029-01-03'],
      ['2027-12-31', '2028-01-02'],
      ['2026-06-15', '2026-06-15'],
    ])('matches the enumeration for %s to %s', (start, end) => {
      expect(count(start, end)).toBe(enumerateWorkingDays(start, end).length);
    });

    it('agrees that every enumerated date is neither a Friday nor a Saturday', () => {
      for (const date of enumerateWorkingDays('2030-01-07', '2030-01-13')) {
        const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();

        expect(weekday).not.toBe(5);
        expect(weekday).not.toBe(6);
      }
    });
  });
});
