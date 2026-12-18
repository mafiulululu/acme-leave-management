import { ConflictError } from '../../src/common/errors/domain-errors';
import { assertNoOverlap, overlaps } from '../../src/domain/overlap-rules';
import type { DateRange } from '../../src/domain/value-types';

/**
 * Step 3 — Business Logic Unit Testing.
 *
 * U-2's own unit tests for C-11 Overlap Engine. **Additional to the 261 approved
 * checkpoints** (`unit-of-work.md` §5.4, §6.2).
 *
 * **Every test runs with no database and no network** — boundary condition 14.
 */

const range = (start: string, end: string): DateRange => ({ start, end });

describe('C-11 Overlap Engine — assertNoOverlap', () => {
  describe('the overlap test — a.start ≤ b.end and b.start ≤ a.end', () => {
    it('reports a clear overlap', () => {
      expect(overlaps(range('2030-01-07', '2030-01-10'), range('2030-01-09', '2030-01-14'))).toBe(
        true,
      );
    });

    it('reports a containment as an overlap', () => {
      expect(overlaps(range('2030-01-07', '2030-01-20'), range('2030-01-09', '2030-01-14'))).toBe(
        true,
      );
    });

    it('reports identical ranges as an overlap', () => {
      expect(overlaps(range('2030-01-07', '2030-01-10'), range('2030-01-07', '2030-01-10'))).toBe(
        true,
      );
    });

    it('reports a clear separation as no overlap', () => {
      expect(overlaps(range('2030-01-07', '2030-01-10'), range('2030-01-14', '2030-01-20'))).toBe(
        false,
      );
    });

    it('reports a separation of exactly one day as no overlap', () => {
      expect(overlaps(range('2030-01-07', '2030-01-10'), range('2030-01-12', '2030-01-20'))).toBe(
        false,
      );
    });
  });

  describe('boundary condition 7 — inclusive at the boundary, including one starting on the last day of another', () => {
    it('treats a candidate starting on the last day of an existing range as an overlap', () => {
      expect(overlaps(range('2030-01-10', '2030-01-14'), range('2030-01-07', '2030-01-10'))).toBe(
        true,
      );
    });

    it('treats a candidate ending on the first day of an existing range as an overlap', () => {
      expect(overlaps(range('2030-01-01', '2030-01-07'), range('2030-01-07', '2030-01-10'))).toBe(
        true,
      );
    });

    it('refuses a submission that starts on the last day of an existing request', () => {
      const existing = [range('2030-01-07', '2030-01-10')];

      expect(() => assertNoOverlap(range('2030-01-10', '2030-01-14'), existing)).toThrow(
        ConflictError,
      );
    });

    it('refuses a submission that ends on the first day of an existing request', () => {
      const existing = [range('2030-01-07', '2030-01-10')];

      expect(() => assertNoOverlap(range('2030-01-01', '2030-01-07'), existing)).toThrow(
        ConflictError,
      );
    });
  });

  describe('the refusal', () => {
    it('raises ConflictError with reason code OVERLAP and no field', () => {
      try {
        assertNoOverlap(range('2030-01-09', '2030-01-14'), [range('2030-01-07', '2030-01-10')]);
        throw new Error('assertNoOverlap should have raised');
      } catch (error) {
        expect(error).toBeInstanceOf(ConflictError);
        expect((error as ConflictError).code).toBe('OVERLAP');
        expect((error as ConflictError).field).toBeUndefined();
      }
    });

    it('returns when no existing range overlaps', () => {
      expect(() =>
        assertNoOverlap(range('2030-01-14', '2030-01-20'), [range('2030-01-07', '2030-01-10')]),
      ).not.toThrow();
    });

    it('returns for an empty existing list', () => {
      expect(() => assertNoOverlap(range('2030-01-07', '2030-01-10'), [])).not.toThrow();
    });

    it('refuses on the first overlap in the list', () => {
      const existing = [
        range('2030-01-01', '2030-01-03'),
        range('2030-01-09', '2030-01-12'),
        range('2030-01-20', '2030-01-25'),
      ];

      try {
        assertNoOverlap(range('2030-01-10', '2030-01-11'), existing);
        throw new Error('assertNoOverlap should have raised');
      } catch (error) {
        expect((error as ConflictError).message).toContain('2030-01-09');
      }
    });
  });

  describe('boundary condition 8 — the comparison is against the employee’s own requests only', () => {
    it('has no way to reach another employee — the engine takes the list it is given', () => {
      // Two employees may hold the same dates. The engine holds no reference to
      // any employee at all, so a second employee's ranges simply do not appear
      // in `existing` and cannot affect the result.
      const ownRequests = [range('2030-01-07', '2030-01-10')];
      const otherEmployeeRequests = [range('2030-01-14', '2030-01-20')];

      expect(() => assertNoOverlap(range('2030-01-14', '2030-01-20'), ownRequests)).not.toThrow();
      expect(() => assertNoOverlap(range('2030-01-14', '2030-01-20'), otherEmployeeRequests)).toThrow(
        ConflictError,
      );
    });
  });

  describe('boundary condition 9 — the request being decided is excluded from existing', () => {
    it('refuses when the request itself is left in the list', () => {
      const beingDecided = range('2030-01-07', '2030-01-10');

      // Every approval would overlap with itself unless the service excludes it.
      expect(() => assertNoOverlap(beingDecided, [beingDecided])).toThrow(ConflictError);
    });

    it('returns when the service has excluded it', () => {
      const beingDecided = range('2030-01-07', '2030-01-10');

      expect(() => assertNoOverlap(beingDecided, [])).not.toThrow();
    });
  });

  describe('the engine has no status awareness — Open Item 27 item 7 is not decided here', () => {
    it('takes the candidate list it is given and cannot filter by status', () => {
      // `assertNoOverlap` has two parameters and no status. A cancelled range
      // passed in `existing` blocks exactly as a pending one does; whether the
      // service passes a cancelled request at all is a service-layer decision
      // this unit does not make.
      const cancelled = [range('2030-01-07', '2030-01-10')];

      expect(() => assertNoOverlap(range('2030-01-09', '2030-01-14'), cancelled)).toThrow(
        ConflictError,
      );
    });
  });

  describe('symmetry — the two halves of one approved assertion', () => {
    it.each([
      ['2030-01-07', '2030-01-10', '2030-01-09', '2030-01-14'],
      ['2030-01-07', '2030-01-20', '2030-01-09', '2030-01-14'],
      ['2030-01-07', '2030-01-10', '2030-01-07', '2030-01-10'],
      ['2030-01-07', '2030-01-10', '2030-01-14', '2030-01-20'],
      ['2030-01-07', '2030-01-10', '2030-01-12', '2030-01-20'],
      ['2030-01-07', '2030-01-10', '2030-01-10', '2030-01-14'],
      ['2030-01-01', '2030-01-07', '2030-01-07', '2030-01-10'],
    ])(
      'overlaps(a, b) equals overlaps(b, a) for [%s, %s] and [%s, %s]',
      (aStart, aEnd, bStart, bEnd) => {
        const a = range(aStart, aEnd);
        const b = range(bStart, bEnd);

        expect(overlaps(a, b)).toBe(overlaps(b, a));
      },
    );
  });

  describe('stability — the same candidate list evaluates identically on a second call', () => {
    it.each([
      ['2030-01-09', '2030-01-14', ['2030-01-07', '2030-01-10'], true],
      ['2030-01-14', '2030-01-20', ['2030-01-07', '2030-01-10'], false],
      ['2030-01-07', '2030-01-10', [], false],
    ])('evaluates %s to %s identically twice', (start, end, existingStart, expectedRefusal) => {
      const existing = existingStart.length > 0 ? [range(existingStart[0], existingStart[1])] : [];

      const first = (): boolean => {
        try {
          assertNoOverlap(range(start, end), existing);
          return false;
        } catch (error) {
          expect(error).toBeInstanceOf(ConflictError);
          return true;
        }
      };

      expect(first()).toBe(expectedRefusal);
      expect(first()).toBe(expectedRefusal);
    });
  });
});
