/**
 * The value types U-2 publishes — and nothing else. **This module imports
 * nothing.**
 *
 * Source: `domain-entities.md` §1 · `component-methods.md` §1.1, §10–§13.
 *
 * U-2 declares its own value types because `domain/` may not import
 * `persistence/` (`component-dependency.md` §8 rule 3 · §11 constraint 2), and
 * `domain/` imports exactly one module outside itself —
 * `common/errors/domain-errors.ts` (plan §6.1).
 *
 * `LeaveRequestStatus` and `Role` are **string-literal unions, not TypeScript
 * `enum`s.** That is not a style choice: TypeScript enums are nominal, so a U-2
 * enum would make U-1's `LeaveRequest` entity unassignable to U-2's signatures
 * and force a cast at every call site in U-4 and U-5. A literal union admits
 * exactly the same values and accepts U-1's enum members without a cast. This
 * was verified against the project's own TypeScript compiler before the plan was
 * written (plan §6.1).
 *
 * `UserId`, `Instant` and `Role` are declared here because the approved
 * signatures name them — `Actor { id: UserId, role: Role }` and
 * `assertDecidedFields(status, decidedById: UserId | null, decidedAt: Instant | null)`
 * (`component-methods.md` §1.1, §13) — and `domain/` cannot reach U-1's
 * `persistence/shared-types.ts` to borrow them.
 */

/**
 * A calendar date with **no time component** — an ISO `YYYY-MM-DD` string, which
 * is what a Postgres `date` column maps to.
 *
 * `component-methods.md` convention 4 · SRS §3.3, §3.5. A leave day has no
 * time-of-day, so the working-day rule must not depend on a clock.
 */
export type WorkingDate = string;

/** A calendar year as an integer — `component-methods.md` §1.1 · SRS §3.4. */
export type LeaveYear = number;

/** `application-design.md` §4.1 — every primary key is `uuid`. */
export type UserId = string;

/**
 * A point in time — `component-methods.md` convention 5. Stored as `timestamptz`
 * in UTC; no domain rule reads a clock.
 */
export type Instant = Date;

/**
 * The acting user. **There is no ambient "current user"** — every method that
 * touches a request receives the actor explicitly, which is what makes the
 * ownership test auditable (`component-methods.md` convention 7).
 */
export interface Actor {
  readonly id: UserId;
  readonly role: Role;
}

/**
 * One of `EMPLOYEE`, `MANAGER`, `HR_OFFICER`, read from the account record only
 * (D-P1-18 · SRS §3.1). Declared as a union, not an enum — see this file's
 * header.
 */
export type Role = 'EMPLOYEE' | 'MANAGER' | 'HR_OFFICER';

/**
 * Exactly four statuses, and no fifth. Always the current and final state
 * (SRS §3.3 · D-P1-08 · `components.md` C-12).
 */
export type LeaveRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

/**
 * An inclusive range of working dates — `end ≥ start`, inclusive of both ends.
 *
 * `component-methods.md` §12.
 */
export interface DateRange {
  readonly start: WorkingDate;
  readonly end: WorkingDate;
}

/**
 * One row per calendar year the range **touches**, in **ascending year order**.
 *
 * `workingDays ≥ 0` — a touched year whose entire portion falls on the weekend
 * produces a row with `workingDays = 0`. The rows sum to `count(start, end)` —
 * **INV-1** (`component-methods.md` §10 · SRS §3.5, §4.1).
 */
export interface YearSplit {
  readonly year: LeaveYear;
  readonly workingDays: number;
}

/**
 * The **current remaining** balance for a year — a plain number, not a row.
 * `remainingDays ≥ 0`.
 *
 * `component-methods.md` §11 — the service assembles the snapshot from
 * `LeaveBalanceRepository.find` and `BalanceEngine.remaining`; the engine itself
 * holds only the number.
 */
export interface BalanceSnapshot {
  readonly year: LeaveYear;
  readonly remainingDays: number;
}

/**
 * `current` is the remaining balance **now**; `projected` is
 * `current − workingDays` for that year and **may be negative on purpose** —
 * showing a negative figure to the manager is the point, and the refusal is
 * `assertSufficient`'s job (D-P1-17 · `domain-entities.md` §1.6).
 */
export interface BalanceProjection {
  readonly year: LeaveYear;
  readonly current: number;
  readonly projected: number;
}

/**
 * The request, as this unit receives it — the fields its rules read, and no more.
 *
 * **This unit declares no request entity.** The request row belongs to U-1's
 * persistence and the wire shape belongs to the units that own the endpoints
 * (`domain-entities.md` §1.9).
 */
export interface LeaveRequest {
  readonly employeeId: UserId;
  readonly status: LeaveRequestStatus;
  readonly decidedById: UserId | null;
  readonly decidedAt: Instant | null;
  readonly managerComment: string | null;
}
