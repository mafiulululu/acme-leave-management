import {
  InvalidTransitionError,
  LEAD_STATUSES,
  LeadStatus,
  LostReasonRequiredError,
  STATUS_LABELS,
  isClosed,
  isTransitionAllowed,
  nextStatuses,
  validateTransition,
} from '../../src/domain/pipeline';

describe('pipeline transitions — FR-03', () => {
  it('allows New → Proposal sent', () => {
    expect(isTransitionAllowed(LeadStatus.NEW, LeadStatus.PROPOSAL_SENT)).toBe(true);
    expect(validateTransition(LeadStatus.NEW, LeadStatus.PROPOSAL_SENT)).toEqual({
      lostReason: null,
    });
  });

  it('allows Proposal sent → Won and Proposal sent → Lost', () => {
    expect(isTransitionAllowed(LeadStatus.PROPOSAL_SENT, LeadStatus.WON)).toBe(true);
    expect(isTransitionAllowed(LeadStatus.PROPOSAL_SENT, LeadStatus.LOST)).toBe(true);
  });

  it('refuses skipping Proposal sent', () => {
    expect(() => validateTransition(LeadStatus.NEW, LeadStatus.WON)).toThrow(InvalidTransitionError);
    expect(() => validateTransition(LeadStatus.NEW, LeadStatus.LOST)).toThrow(InvalidTransitionError);
  });

  it('refuses moving backwards', () => {
    expect(() => validateTransition(LeadStatus.PROPOSAL_SENT, LeadStatus.NEW)).toThrow(
      InvalidTransitionError,
    );
  });

  it('refuses a no-op move', () => {
    for (const status of LEAD_STATUSES) {
      expect(() => validateTransition(status, status)).toThrow(InvalidTransitionError);
    }
  });

  it('treats Won and Lost as closed and refuses to reopen them', () => {
    expect(isClosed(LeadStatus.WON)).toBe(true);
    expect(isClosed(LeadStatus.LOST)).toBe(true);
    expect(isClosed(LeadStatus.NEW)).toBe(false);
    expect(isClosed(LeadStatus.PROPOSAL_SENT)).toBe(false);

    expect(nextStatuses(LeadStatus.WON)).toEqual([]);
    expect(nextStatuses(LeadStatus.LOST)).toEqual([]);

    for (const closed of [LeadStatus.WON, LeadStatus.LOST]) {
      for (const target of LEAD_STATUSES) {
        expect(() => validateTransition(closed, target)).toThrow(InvalidTransitionError);
      }
    }
  });

  it('requires a reason when a lead is Lost', () => {
    expect(() => validateTransition(LeadStatus.PROPOSAL_SENT, LeadStatus.LOST)).toThrow(
      LostReasonRequiredError,
    );
    expect(() =>
      validateTransition(LeadStatus.PROPOSAL_SENT, LeadStatus.LOST, '   '),
    ).toThrow(LostReasonRequiredError);
  });

  it('keeps the trimmed reason for a Lost lead', () => {
    expect(
      validateTransition(LeadStatus.PROPOSAL_SENT, LeadStatus.LOST, '  Too expensive  '),
    ).toEqual({ lostReason: 'Too expensive' });
  });

  it('discards a reason offered on a move that is not to Lost', () => {
    expect(
      validateTransition(LeadStatus.PROPOSAL_SENT, LeadStatus.WON, 'irrelevant'),
    ).toEqual({ lostReason: null });
  });

  it('refuses a status that is not one of the four', () => {
    expect(() =>
      validateTransition(LeadStatus.NEW, 'ARCHIVED' as LeadStatus),
    ).toThrow(InvalidTransitionError);
  });

  it('names both stages in the refusal so the user can see what went wrong', () => {
    expect(() => validateTransition(LeadStatus.NEW, LeadStatus.WON)).toThrow(
      /New lead cannot move to Won/,
    );
    expect(() => validateTransition(LeadStatus.WON, LeadStatus.NEW)).toThrow(/closed/i);
  });

  it('labels every stage', () => {
    for (const status of LEAD_STATUSES) {
      expect(STATUS_LABELS[status]).toBeTruthy();
    }
  });
});
