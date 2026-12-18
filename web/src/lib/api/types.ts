/**
 * The wire types of `api/openapi.yaml`, one TypeScript type per schema.
 *
 * The web part depends on the API's HTTP contract and not on a unit, so these
 * are hand-written from the shared OpenAPI document rather than generated from
 * it. Every field name here is the wire's own — the wire is camelCase, and the
 * 422 payload's `field` is snake_case, which is a property of the error body
 * and not of any request or response shape below.
 */

/** `Role` — read from the account record only; no route sets or changes it. */
export type Role = 'EMPLOYEE' | 'MANAGER' | 'HR_OFFICER';

/** `LeaveRequestStatus` — exactly four, always the current and final state. */
export type LeaveRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'CANCELLED';

/** `Locale` — the language chosen by the employee at generation time. */
export type Locale = 'en' | 'bn';

/** An ISO calendar date, `YYYY-MM-DD`. A leave day has no time-of-day. */
export type WorkingDate = string;

/** An instant in UTC, rendered in Dhaka time (UTC+6) by the web part. */
export type Instant = string;

/** `SignInRequest` — `email` and `password`, and deliberately no `role`. */
export interface SignInRequest {
  email: string;
  password: string;
}

/** `SignInResponse`. The `token` is never read by the web part — the cookie is. */
export interface SignInResponse {
  token: string;
  expiresAt: Instant;
  user: {
    id: string;
    fullName: string;
    role: Role;
  };
}

/** `LeaveType` — exactly three rows, each with its English and Bangla name. */
export interface LeaveType {
  id: string;
  code: string;
  nameEn: string;
  nameBn: string;
}

/** `YearSplit` — one entry per touched year, ascending. */
export interface YearSplit {
  year: number;
  workingDays: number;
}

/** `BalanceProjection` — `projected` may be negative on purpose (D-P1-17). */
export interface BalanceProjection {
  year: number;
  current: number;
  projected: number;
}

/** `SubmitLeaveRequest` — all four fields, and no fifth. */
export interface SubmitLeaveRequest {
  leaveTypeId: string;
  startDate: WorkingDate;
  endDate: WorkingDate;
  reason: string;
}

/** `PreviewLeaveRequest` — the same draft without `reason`. */
export interface PreviewLeaveRequest {
  leaveTypeId: string;
  startDate: WorkingDate;
  endDate: WorkingDate;
}

/**
 * `LeaveRequestSummary` — the list row.
 *
 * It carries no `reason` and no employee identifier. `decidedAt` is **absent,
 * not null**, while the request is undecided.
 */
export interface LeaveRequestSummary {
  id: string;
  leaveTypeCode: string;
  startDate: WorkingDate;
  endDate: WorkingDate;
  workingDays: number;
  status: LeaveRequestStatus;
  decidedAt?: Instant;
}

/** `LeaveRequestDetail` — eleven fields and no twelfth. No `balances`. */
export interface LeaveRequestDetail {
  id: string;
  leaveTypeCode: string;
  startDate: WorkingDate;
  endDate: WorkingDate;
  workingDays: number;
  status: LeaveRequestStatus;
  reason: string;
  decidedById: string | null;
  decidedAt: Instant | null;
  managerComment: string | null;
  yearSplits: YearSplit[];
}

/** `LeaveRequestPreview` — it is not request-scoped, so it carries no `id`. */
export interface LeaveRequestPreview {
  workingDays: number;
  yearSplits: YearSplit[];
  balances: BalanceProjection[];
}

/** `LeaveBalanceView` — the balance row. It carries no employee identifier. */
export interface LeaveBalanceView {
  leaveTypeCode: string;
  leaveYear: number;
  openingDays: number;
  usedDays: number;
  remainingDays: number;
}

/** `TeamRequestSummary` — the team list row. No `reason`, no employee id. */
export type TeamRequestSummary = LeaveRequestSummary;

/** `TeamRequestDetail` — the eleven approved fields plus `balances`. */
export interface TeamRequestDetail extends LeaveRequestDetail {
  balances: BalanceProjection[];
}

/** `ApprovalInput` — an approval may carry a comment, and may not. */
export interface ApprovalInput {
  comment?: string;
}

/** `RejectionInput` — the comment is required by the rule, optional by shape. */
export interface RejectionInput {
  comment?: string;
}

/** The paged envelope every list answers (FR-12 · NFR-01). */
export interface Paged<T> {
  items: T[];
  /** The values the server's clamp applied, not the values the caller asked for. */
  page: number;
  pageSize: number;
  total: number;
}

/** The reason codes `ErrorPayload.code` may carry. */
export type ErrorCode =
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN_ROLE'
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'CONFLICT'
  | 'UNPROCESSABLE'
  | 'INTERNAL_ERROR'
  | 'OVERLAP'
  | 'INSUFFICIENT_BALANCE'
  | 'ALREADY_DECIDED';

/** `ErrorPayload` — the body is always this shape. */
export interface ErrorPayload {
  code: ErrorCode | string;
  message: string;
  /** Present only on the 422 cases — the offending input, in snake_case. */
  field?: string;
}

/** The query every list endpoint accepts. Absent members are not sent. */
export interface PagedQuery {
  page?: number;
  pageSize?: number;
  status?: LeaveRequestStatus;
  year?: number;
  sortBy?: 'createdAt' | 'startDate';
  sortOrder?: 'ASC' | 'DESC';
  employeeId?: string;
  leaveTypeId?: string;
}
