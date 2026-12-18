/**
 * The pipeline — FR-03.
 *
 *   New → Proposal sent → Won | Lost
 *
 * Won and Lost are terminal: a closed lead never moves again, and there is no
 * transition that reopens one. The allowed set is a literal table rather than a
 * rule, so an invalid move is a lookup miss and not a condition someone has to
 * remember.
 */

export const LeadStatus = {
  NEW: 'NEW',
  PROPOSAL_SENT: 'PROPOSAL_SENT',
  WON: 'WON',
  LOST: 'LOST',
} as const;

export type LeadStatus = (typeof LeadStatus)[keyof typeof LeadStatus];

export const LEAD_STATUSES: readonly LeadStatus[] = [
  LeadStatus.NEW,
  LeadStatus.PROPOSAL_SENT,
  LeadStatus.WON,
  LeadStatus.LOST,
];

/** The stages a lead can be waiting in. A closed lead is finished, never waiting. */
export const OPEN_STATUSES: readonly LeadStatus[] = [LeadStatus.NEW, LeadStatus.PROPOSAL_SENT];

/** The one legal move out of each stage. An empty list means terminal. */
const ALLOWED_TRANSITIONS: Readonly<Record<LeadStatus, readonly LeadStatus[]>> = {
  [LeadStatus.NEW]: [LeadStatus.PROPOSAL_SENT],
  [LeadStatus.PROPOSAL_SENT]: [LeadStatus.WON, LeadStatus.LOST],
  [LeadStatus.WON]: [],
  [LeadStatus.LOST]: [],
};

export const STATUS_LABELS: Readonly<Record<LeadStatus, string>> = {
  [LeadStatus.NEW]: 'New',
  [LeadStatus.PROPOSAL_SENT]: 'Proposal sent',
  [LeadStatus.WON]: 'Won',
  [LeadStatus.LOST]: 'Lost',
};

/** True when `to` is a legal next stage from `from`. */
export function isTransitionAllowed(from: LeadStatus, to: LeadStatus): boolean {
  return ALLOWED_TRANSITIONS[from].includes(to);
}

/** The stages a lead may move to next; empty for a closed lead. */
export function nextStatuses(from: LeadStatus): readonly LeadStatus[] {
  return ALLOWED_TRANSITIONS[from];
}

/** Won and Lost are closed. */
export function isClosed(status: LeadStatus): boolean {
  return ALLOWED_TRANSITIONS[status].length === 0;
}

export class InvalidTransitionError extends Error {
  readonly from: LeadStatus;
  readonly to: LeadStatus;

  constructor(from: LeadStatus, to: LeadStatus) {
    const reason = isClosed(from)
      ? `A ${STATUS_LABELS[from]} lead is closed and cannot be reopened.`
      : `A ${STATUS_LABELS[from]} lead cannot move to ${STATUS_LABELS[to]}.`;
    super(reason);
    this.name = 'InvalidTransitionError';
    this.from = from;
    this.to = to;
  }
}

/**
 * Validate a move and return the reason a Lost lead requires.
 *
 * Throws `InvalidTransitionError` for a move the pipeline does not allow, and
 * `LostReasonRequiredError` when a lead becomes Lost with no reason — FR-03's
 * "Lost needs a reason". The reason is trimmed; a blank string is no reason.
 */
export function validateTransition(
  from: LeadStatus,
  to: LeadStatus,
  lostReason?: string | null,
): { lostReason: string | null } {
  if (!LEAD_STATUSES.includes(to)) {
    throw new InvalidTransitionError(from, to);
  }
  if (!isTransitionAllowed(from, to)) {
    throw new InvalidTransitionError(from, to);
  }

  if (to === LeadStatus.LOST) {
    const reason = (lostReason ?? '').trim();
    if (reason === '') {
      throw new LostReasonRequiredError();
    }
    return { lostReason: reason };
  }

  // A reason only means anything on a Lost lead; anywhere else it is discarded
  // rather than stored, so the column stays honest.
  return { lostReason: null };
}

export class LostReasonRequiredError extends Error {
  constructor() {
    super('A reason is required when a lead is marked Lost.');
    this.name = 'LostReasonRequiredError';
  }
}
