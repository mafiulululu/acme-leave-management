/**
 * The three enums the six entities carry.
 *
 * Source: `domain-entities.md` §5 — SRS §3.1, §3.3, §3.6.
 * The values are the SRS's own; none is added or renamed.
 */

/** SRS §3.1 · D-P1-18 — read from the account record only. */
export enum Role {
  EMPLOYEE = 'EMPLOYEE',
  MANAGER = 'MANAGER',
  HR_OFFICER = 'HR_OFFICER',
}

/** SRS §3.3 · D-P1-08 — exactly four statuses, always the current and final state. */
export enum LeaveRequestStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  CANCELLED = 'CANCELLED',
}

/** SRS §3.6 · D-P1-14 — the language chosen by the employee at generation time. */
export enum Locale {
  EN = 'en',
  BN = 'bn',
}

/** The Postgres enum type names the six tables' enum columns use. */
export const ROLE_ENUM = 'user_role';
export const LEAVE_REQUEST_STATUS_ENUM = 'leave_request_status';
export const LOCALE_ENUM = 'template_locale';
