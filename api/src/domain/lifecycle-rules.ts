import { ConflictError, DomainError } from '../common/errors/domain-errors';
import type { Actor, Instant, LeaveRequest, LeaveRequestStatus, UserId } from './value-types';

/**
 * C-12 Request Lifecycle — the four lifecycle assertions.
 *
 * Source: `component-methods.md` §13 · `business-logic-model.md` §5 ·
 * `business-rules.md` §2.4 · SRS §3.3 · D-P1-08.
 *
 * **It holds the four statuses and the rules about moving between them. It does
 * not write; the service writes, inside the transaction** (`components.md` C-12).
 *
 * **No domain rule ever chooses a status code.** Each assertion raises a typed
 * domain error; the boundary and C-15 map it (`component-methods.md` conventions
 * 2 and 3).
 */

/** The four statuses, and no fifth — SRS §3.3 · D-P1-08 · boundary condition 10. */
export const LEAVE_REQUEST_STATUSES: readonly LeaveRequestStatus[] = [
  'PENDING',
  'APPROVED',
  'REJECTED',
  'CANCELLED',
] as const;

/**
 * `DomainError` is **abstract** in U-1's generated code, with an abstract `code`
 * and a protected constructor, so it cannot be instantiated. Raising "a
 * `DomainError`" therefore requires a concrete subclass, and **no approved source
 * names one**. This plan proposes this one, declared inside `lifecycle-rules.ts`,
 * carrying the reason code `DECIDED_FIELDS_INCONSISTENT` (plan §6.2).
 *
 * **No status code is chosen.** `statusForTypedError` returns `undefined` for it,
 * so C-15 falls through to its existing fail-closed generic failure. **Open Item
 * 27 item 2 — what `DomainError` maps to — remains open and is not decided here.**
 *
 * The subclass's name and its reason-code string are values no approved source
 * fixes.
 */
export class DecidedFieldsInconsistentError extends DomainError {
  readonly code = 'DECIDED_FIELDS_INCONSISTENT';

  /** Public, because the base class's constructor is protected. */
  constructor(message: string) {
    super(message);
  }
}

/**
 * The pending check.
 *
 * **The algorithm.** If the status is not `PENDING`, raise `ConflictError`.
 * Otherwise return.
 *
 * Rules enforced: SRS §2.3, §2.4 · INV-7 · SR-08.
 */
export function assertPending(request: LeaveRequestStatus): void {
  if (request !== 'PENDING') {
    throw new ConflictError(
      `The request is already ${request} and can no longer be decided.`,
      'ALREADY_DECIDED',
    );
  }
}

/**
 * The cancellation precondition.
 *
 * **The algorithm.** If the status is not `PENDING`, raise `ConflictError`.
 * Otherwise return.
 *
 * Rules enforced: SR-08.
 */
export function assertCancellable(request: LeaveRequestStatus): void {
  if (request !== 'PENDING') {
    throw new ConflictError(
      `The request is already ${request} and can no longer be cancelled.`,
      'ALREADY_DECIDED',
    );
  }
}

/**
 * The self-approval check.
 *
 * **The algorithm.** If `actor.id = request.employeeId`, raise `ConflictError`.
 * Otherwise return.
 *
 * **What it compares.** `actor.id ≠ request.employeeId` (INV-5 ·
 * `component-methods.md` §13).
 *
 * **The refusal is a 409, not a 403.** The actor *does* have the role to decide
 * requests — they may not decide **this** one. SRS §2.5 names the conflict, not
 * the authorisation failure.
 *
 * **The reason code is `CONFLICT`** — U-1's constructor default. `component-methods.md`
 * §1.2 names three reason codes sharing the 409 — `ALREADY_DECIDED`, `OVERLAP`,
 * `INSUFFICIENT_BALANCE` — while its own ConflictError row lists five conditions
 * including self-approval, and **no approved source fixes a reason code for this
 * refusal**. No new reason-code string is invented (plan §6.3).
 *
 * **The actor is received explicitly.** There is no ambient "current user",
 * which is what makes the ownership test auditable (`component-methods.md`
 * convention 7).
 */
export function assertDecidableBy(actor: Actor, request: LeaveRequest): void {
  if (actor.id === request.employeeId) {
    throw new ConflictError('A request may not be decided by the employee who made it.');
  }
}

/**
 * The PENDING-if-and-only-if-decided-fields rule.
 *
 * **The algorithm** — `business-logic-model.md` §5.4 steps 1 and 2:
 *
 * 1. If `status = PENDING`, both `decidedById` and `decidedAt` must be null; if
 *    either is set, raise `DomainError`.
 * 2. If `status ≠ PENDING`, both must be set; if either is null, raise
 *    `DomainError`.
 *
 * **Step 3 of §5.4 — *"If `status = REJECTED`, `manager_comment` must be
 * non-null"* — is not reachable through this function.** The approved signature
 * has three parameters and no `managerComment`, and a three-parameter function
 * cannot read a fourth field. Adding one would deviate from `component-methods.md`
 * §13, which is a Gate H artefact, so **no fourth parameter is added** (plan §6.2).
 *
 * **There is a second home for the rule in the approved sources**:
 * `component-methods.md` §7's `reject` raises `ValidationError` (422) when the
 * comment is missing, and §1.3 maps *"A rejection with no comment → 422 → C-6's
 * validation"*. **U-5 may already own INV-6 at the boundary.** Whether C-12
 * should also carry it — and with what parameter — is the user's decision and is
 * carried forward undecided.
 *
 * **Applied before and after the write**, so an inconsistent pair can never be
 * committed (INV-6, INV-7 · boundary condition 11).
 *
 * **`DomainError`, not `ConflictError`.** This is a data-integrity breach, not a
 * caller refusal — no caller can fix it by changing their request.
 */
export function assertDecidedFields(
  status: LeaveRequestStatus,
  decidedById: UserId | null,
  decidedAt: Instant | null,
): void {
  if (status === 'PENDING') {
    if (decidedById !== null || decidedAt !== null) {
      throw new DecidedFieldsInconsistentError(
        'A pending request must carry neither a decider nor a decision time.',
      );
    }
    return;
  }

  if (decidedById === null || decidedAt === null) {
    throw new DecidedFieldsInconsistentError(
      `A ${status} request must carry both a decider and a decision time.`,
    );
  }
}
