import type { Instant, LeaveRequestStatus, Role, WorkingDate } from './api/types';

/**
 * Rendering — the web part's own concern.
 *
 * Two kinds of value arrive from the API and they are rendered differently:
 *
 *   - a **working date** is a calendar date with no time component
 *     (`YYYY-MM-DD`), so it is rendered exactly as it arrives. Converting it
 *     through a `Date` would shift it by a day for any timezone west of UTC.
 *   - an **instant** is a point in time stored in UTC, and it is rendered in
 *     Dhaka time (UTC+6) — NFR-08 and NFR-12.
 *
 * The working-day count and every balance figure are **the API's**, never
 * recomputed here: the browser computes nothing the domain computes.
 */

const DHAKA = 'Asia/Dhaka';

const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: DHAKA,
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const dateTimeFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: DHAKA,
  day: '2-digit',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

/** Renders a working date as it arrives — no timezone, no shift. */
export function formatDate(value: WorkingDate): string {
  const [year, month, day] = value.split('-').map(Number);
  if (!Number.isFinite(year) || !Number.isFinite(month) || !Number.isFinite(day)) {
    return value;
  }
  // Built in UTC so the formatter's Dhaka offset cannot move the calendar day.
  return dateFormatter.format(new Date(Date.UTC(year, month - 1, day, 12)));
}

/** Renders a UTC instant in Dhaka time. */
export function formatInstant(value: Instant | null | undefined): string {
  if (value === null || value === undefined) {
    return '—';
  }
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return `${dateTimeFormatter.format(date)} (Dhaka)`;
}

/** An inclusive range, collapsed to one date when both ends are the same day. */
export function formatDateRange(start: WorkingDate, end: WorkingDate): string {
  return start === end ? formatDate(start) : `${formatDate(start)} – ${formatDate(end)}`;
}

/** `1 day` / `3 days` — the count is the API's own `workingDays`. */
export function formatDays(days: number): string {
  return days === 1 ? '1 working day' : `${days} working days`;
}

const STATUS_LABELS: Record<LeaveRequestStatus, string> = {
  PENDING: 'Pending',
  APPROVED: 'Approved',
  REJECTED: 'Rejected',
  CANCELLED: 'Cancelled',
};

export function statusLabel(status: LeaveRequestStatus): string {
  return STATUS_LABELS[status] ?? status;
}

const ROLE_LABELS: Record<Role, string> = {
  EMPLOYEE: 'Employee',
  MANAGER: 'Manager',
  HR_OFFICER: 'HR officer',
};

export function roleLabel(role: Role): string {
  return ROLE_LABELS[role] ?? role;
}

/** The four statuses, in the order the filter offers them. */
export const ALL_STATUSES: LeaveRequestStatus[] = [
  'PENDING',
  'APPROVED',
  'REJECTED',
  'CANCELLED',
];

/** Today's calendar date in Dhaka time, as `YYYY-MM-DD` — the default a form offers. */
export function todayInDhaka(): WorkingDate {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: DHAKA,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
  return parts;
}
