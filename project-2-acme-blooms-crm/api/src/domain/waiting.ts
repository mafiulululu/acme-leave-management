/**
 * The Waiting indicator — FR-06.
 *
 * Waiting is *derived*, never stored: it is a function of the lead's last
 * activity and the clock, so it cannot drift out of step with reality. A lead
 * untouched for seven days shows Waiting; a closed lead never does.
 */

import { LeadStatus, isClosed } from './pipeline';

/** A lead untouched for this long is Waiting. */
export const WAITING_AFTER_DAYS = 7;
const DAY_IN_MS = 24 * 60 * 60 * 1000;

export interface WaitingInput {
  readonly status: LeadStatus;
  /** The last time anything touched the lead — a status change or an edit. */
  readonly lastActivityAt: Date;
}

/** True when the lead is open and its last activity is older than the threshold. */
export function isWaiting(lead: WaitingInput, now: Date = new Date()): boolean {
  if (isClosed(lead.status)) {
    return false;
  }
  return daysSince(lead.lastActivityAt, now) >= WAITING_AFTER_DAYS;
}

/** Whole days elapsed, floored. A lead touched 6 days 23 hours ago is not yet Waiting. */
export function daysSince(from: Date, now: Date = new Date()): number {
  const elapsed = now.getTime() - from.getTime();
  if (elapsed < 0) {
    return 0;
  }
  return Math.floor(elapsed / DAY_IN_MS);
}
