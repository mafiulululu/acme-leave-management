/**
 * The shared value types U-1 publishes for every unit.
 *
 * Source: `domain-entities.md` §4, §5 — fixed once at `component-methods.md` §1.1.
 * `Money` is deliberately absent: the system counts days, not money.
 */

/** `application-design.md` §4.1 — every primary key is `uuid`. */
export type UserId = string;
export type LeaveTypeId = string;
export type RequestId = string;
export type BalanceId = string;
export type SplitId = string;
export type TemplateId = string;

import { Role } from './enums';

/** `component-methods.md` §1.1 — the acting user. There is no ambient "current user". */
export interface Actor {
  readonly id: UserId;
  readonly role: Role;
}

/**
 * A calendar date with no time component — `component-methods.md` convention 4.
 * Carried as an ISO `YYYY-MM-DD` string, which is what a Postgres `date` column
 * maps to; a leave day has no time-of-day (SRS §3.3, §3.5).
 */
export type WorkingDate = string;

/** A calendar year as an integer — `component-methods.md` §1.1. */
export type LeaveYear = number;

/**
 * A point in time — `component-methods.md` convention 5. Stored as `timestamptz`
 * in UTC; rendered in Dhaka time (UTC+6) by the web part, which is U-8's concern.
 */
export type Instant = Date;

/** The query every list method takes — `component-methods.md` §1.1, FR-12. */
export interface PagedQuery {
  readonly page?: number;
  readonly pageSize?: number;
  readonly [filter: string]: unknown;
}

/** The shape every list method returns — `component-methods.md` §1.1, FR-12. */
export interface PagedResult<T> {
  readonly items: T[];
  readonly page: number;
  readonly pageSize: number;
  readonly total: number;
}

/** D-CG-07 — the default and the maximum. No approved source fixed either. */
export const DEFAULT_PAGE_SIZE = 20;
export const MAX_PAGE_SIZE = 100;

/**
 * Applies the paging bounds to a caller-supplied query.
 *
 * This is the mechanical shape of `PagedQuery`, not a business rule — C-14 knows
 * the shape of a row and how to lock it, and decides nothing about who may see one.
 */
export function normalisePagedQuery(query: PagedQuery = {}): {
  page: number;
  pageSize: number;
  skip: number;
} {
  const page = Math.max(1, Math.trunc(Number(query.page ?? 1)) || 1);
  const requested = Math.trunc(Number(query.pageSize ?? DEFAULT_PAGE_SIZE));
  const pageSize = Math.min(
    MAX_PAGE_SIZE,
    Math.max(1, Number.isFinite(requested) ? requested : DEFAULT_PAGE_SIZE),
  );
  return { page, pageSize, skip: (page - 1) * pageSize };
}

/**
 * The application-generated primary key — D-CG-07.
 *
 * The ERD fixes the type as `uuid`; no approved source fixed the strategy, and
 * the user chose application-generated uuid v4 on 2026-12-17.
 */
export function newId(): string {
  return crypto.randomUUID();
}
