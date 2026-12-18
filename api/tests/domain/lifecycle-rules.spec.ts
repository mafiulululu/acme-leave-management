import { ConflictError, DomainError } from '../../src/common/errors/domain-errors';
import {
  DecidedFieldsInconsistentError,
  LEAVE_REQUEST_STATUSES,
  assertCancellable,
  assertDecidableBy,
  assertDecidedFields,
  assertPending,
} from '../../src/domain/lifecycle-rules';
import { statusForTypedError } from '../../src/common/errors/status-map';
import type { Actor, LeaveRequest, LeaveRequestStatus } from '../../src/domain/value-types';

/**
 * Step 3 — Business Logic Unit Testing.
 *
 * U-2's own unit tests for C-12 Request Lifecycle. **Additional to the 261
 * approved checkpoints** (`unit-of-work.md` §5.4, §6.2).
 *
 * **Every test runs with no database and no network** — boundary condition 14.
 *
 * `testable-properties-register.md` §4 marks C-12 **"No PBT properties
 * identified"** — each of its four methods compares against a fixed set with no
 * arithmetic, no ordering and no inverse to pair, so each is an example-based
 * assertion per row. That is what this suite is.
 */

const OWNER = '11111111-1111-4111-8111-111111111111';
const MANAGER = '22222222-2222-4222-8222-222222222222';

const manager: Actor = { id: MANAGER, role: 'MANAGER' };

const request = (overrides: Partial<LeaveRequest> = {}): LeaveRequest => ({
  employeeId: OWNER,
  status: 'PENDING',
  decidedById: null,
  decidedAt: null,
  managerComment: null,
  ...overrides,
});

const DECIDED_AT = new Date('2030-01-14T09:30:00.000Z');

describe('C-12 Request Lifecycle', () => {
  describe('boundary condition 10 — exactly four statuses', () => {
    it('holds exactly PENDING, APPROVED, REJECTED and CANCELLED', () => {
      expect(LEAVE_REQUEST_STATUSES).toEqual(['PENDING', 'APPROVED', 'REJECTED', 'CANCELLED']);
    });

    it('admits no fifth value', () => {
      expect(LEAVE_REQUEST_STATUSES).toHaveLength(4);
      expect(new Set(LEAVE_REQUEST_STATUSES).size).toBe(4);
    });
  });

  describe('assertPending', () => {
    it('returns for PENDING', () => {
      expect(() => assertPending('PENDING')).not.toThrow();
    });

    it.each<LeaveRequestStatus>(['APPROVED', 'REJECTED', 'CANCELLED'])(
      'refuses %s with ALREADY_DECIDED and no field',
      (status) => {
        try {
          assertPending(status);
          throw new Error('assertPending should have raised');
        } catch (error) {
          expect(error).toBeInstanceOf(ConflictError);
          expect((error as ConflictError).code).toBe('ALREADY_DECIDED');
          expect((error as ConflictError).field).toBeUndefined();
        }
      },
    );
  });

  describe('assertCancellable', () => {
    it('returns for PENDING', () => {
      expect(() => assertCancellable('PENDING')).not.toThrow();
    });

    it.each<LeaveRequestStatus>(['APPROVED', 'REJECTED', 'CANCELLED'])(
      'refuses %s with ALREADY_DECIDED and no field',
      (status) => {
        try {
          assertCancellable(status);
          throw new Error('assertCancellable should have raised');
        } catch (error) {
          expect(error).toBeInstanceOf(ConflictError);
          expect((error as ConflictError).code).toBe('ALREADY_DECIDED');
          expect((error as ConflictError).field).toBeUndefined();
        }
      },
    );

    it('refuses a cancellation after a decision — the two assertions agree', () => {
      expect(() => assertPending('APPROVED')).toThrow(ConflictError);
      expect(() => assertCancellable('APPROVED')).toThrow(ConflictError);
    });
  });

  describe('assertDecidableBy — INV-5, the self-approval test', () => {
    it('returns when the actor is not the request’s employee', () => {
      expect(() => assertDecidableBy(manager, request())).not.toThrow();
    });

    it('refuses when the actor is the request’s own employee', () => {
      const selfActing: Actor = { id: OWNER, role: 'MANAGER' };

      expect(() => assertDecidableBy(selfActing, request())).toThrow(ConflictError);
    });

    it('raises a 409, not a 403 — the actor has the role but may not decide this one', () => {
      const selfActing: Actor = { id: OWNER, role: 'MANAGER' };

      try {
        assertDecidableBy(selfActing, request());
        throw new Error('assertDecidableBy should have raised');
      } catch (error) {
        expect(error).toBeInstanceOf(ConflictError);
        expect(statusForTypedError(error)).toBe(409);
        expect((error as ConflictError).code).toBe('CONFLICT');
        expect((error as ConflictError).field).toBeUndefined();
      }
    });

    it('compares ids only — the role does not affect the outcome', () => {
      const selfActingEmployee: Actor = { id: OWNER, role: 'EMPLOYEE' };
      const otherEmployee: Actor = { id: MANAGER, role: 'EMPLOYEE' };

      expect(() => assertDecidableBy(selfActingEmployee, request())).toThrow(ConflictError);
      expect(() => assertDecidableBy(otherEmployee, request())).not.toThrow();
    });

    it('refuses regardless of the request’s status — the ownership test is status-independent', () => {
      const selfActing: Actor = { id: OWNER, role: 'MANAGER' };

      for (const status of LEAVE_REQUEST_STATUSES) {
        expect(() => assertDecidableBy(selfActing, request({ status }))).toThrow(ConflictError);
      }
    });

    it('receives the actor explicitly — there is no ambient current user', () => {
      // The signature takes the actor, so the same request decides differently
      // for two different actors with no global state anywhere.
      const decided = request({ status: 'APPROVED', decidedById: MANAGER, decidedAt: DECIDED_AT });

      expect(() => assertDecidableBy(manager, decided)).not.toThrow();
      expect(() => assertDecidableBy({ id: OWNER, role: 'MANAGER' }, decided)).toThrow(
        ConflictError,
      );
    });
  });

  describe('assertDecidedFields — boundary condition 11, the PENDING iff rule', () => {
    it('accepts a PENDING request with both fields null', () => {
      expect(() => assertDecidedFields('PENDING', null, null)).not.toThrow();
    });

    it.each<LeaveRequestStatus>(['APPROVED', 'REJECTED', 'CANCELLED'])(
      'accepts %s with both fields set',
      (status) => {
        expect(() => assertDecidedFields(status, MANAGER, DECIDED_AT)).not.toThrow();
      },
    );

    it('refuses PENDING with a decider set', () => {
      expect(() => assertDecidedFields('PENDING', MANAGER, null)).toThrow(DecidedFieldsInconsistentError);
    });

    it('refuses PENDING with a decision time set', () => {
      expect(() => assertDecidedFields('PENDING', null, DECIDED_AT)).toThrow(DecidedFieldsInconsistentError);
    });

    it('refuses PENDING with both fields set', () => {
      expect(() => assertDecidedFields('PENDING', MANAGER, DECIDED_AT)).toThrow(DecidedFieldsInconsistentError);
    });

    it.each<LeaveRequestStatus>(['APPROVED', 'REJECTED', 'CANCELLED'])(
      'refuses %s with no decider',
      (status) => {
        expect(() => assertDecidedFields(status, null, DECIDED_AT)).toThrow(DecidedFieldsInconsistentError);
      },
    );

    it.each<LeaveRequestStatus>(['APPROVED', 'REJECTED', 'CANCELLED'])(
      'refuses %s with no decision time',
      (status) => {
        expect(() => assertDecidedFields(status, MANAGER, null)).toThrow(DecidedFieldsInconsistentError);
      },
    );

    it.each<LeaveRequestStatus>(['APPROVED', 'REJECTED', 'CANCELLED'])(
      'refuses %s with neither field set',
      (status) => {
        expect(() => assertDecidedFields(status, null, null)).toThrow(DecidedFieldsInconsistentError);
      },
    );

    it('raises a DomainError, not a ConflictError — a data-integrity breach, not a caller refusal', () => {
      try {
        assertDecidedFields('APPROVED', null, null);
        throw new Error('assertDecidedFields should have raised');
      } catch (error) {
        expect(error).toBeInstanceOf(DomainError);
        expect(error).not.toBeInstanceOf(ConflictError);
        expect(error).toBeInstanceOf(DecidedFieldsInconsistentError);
        expect((error as DecidedFieldsInconsistentError).code).toBe('DECIDED_FIELDS_INCONSISTENT');
      }
    });

    it('chooses no status code — C-15 falls through to its fail-closed generic failure', () => {
      // Open Item 27 item 2 is not decided here: `statusForTypedError` returns
      // undefined, so the exception is not one of the six mapped errors.
      try {
        assertDecidedFields('PENDING', MANAGER, DECIDED_AT);
        throw new Error('assertDecidedFields should have raised');
      } catch (error) {
        expect(statusForTypedError(error)).toBeUndefined();
      }
    });

    it('exhausts the iff — exactly 4 of the 16 combinations are accepted', () => {
      const values = [null, MANAGER] as const;
      const times = [null, DECIDED_AT] as const;
      let accepted = 0;
      let combinations = 0;

      for (const status of LEAVE_REQUEST_STATUSES) {
        for (const decidedById of values) {
          for (const decidedAt of times) {
            combinations += 1;
            let refused = false;
            try {
              assertDecidedFields(status, decidedById, decidedAt);
            } catch {
              refused = true;
            }

            const bothNull = decidedById === null && decidedAt === null;
            const bothSet = decidedById !== null && decidedAt !== null;
            const consistent = status === 'PENDING' ? bothNull : bothSet;
            expect(refused).toBe(!consistent);
            if (!refused) {
              accepted += 1;
            }
          }
        }
      }

      // 4 statuses × 2 decider values × 2 time values.
      expect(combinations).toBe(16);
      // One per status: PENDING with both null, and each decided status with both set.
      expect(accepted).toBe(4);
    });
  });

  describe('boundary condition 12 — the rejection-comment rule is not reachable through the approved signature', () => {
    it('takes three parameters and no managerComment, so §5.4 step 3 cannot be reached here', () => {
      // `assertDecidedFields.length` is the declared arity. The approved
      // signature has three parameters; adding a fourth would deviate from
      // `component-methods.md` §13, a Gate H artefact. INV-6's second home is
      // `component-methods.md` §7's `reject`, which raises ValidationError (422).
      expect(assertDecidedFields).toHaveLength(3);
      expect(assertDecidedFields('REJECTED', MANAGER, DECIDED_AT)).toBeUndefined();
    });
  });
});
