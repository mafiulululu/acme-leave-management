import { LeadStatus } from '../../src/domain/pipeline';
import { WAITING_AFTER_DAYS, daysSince, isWaiting } from '../../src/domain/waiting';

const NOW = new Date('2026-12-18T10:00:00.000Z');
const daysBack = (days: number): Date =>
  new Date(NOW.getTime() - days * 24 * 60 * 60 * 1000);

describe('waiting indicator — FR-06', () => {
  it('marks an open lead untouched for seven days as waiting', () => {
    expect(
      isWaiting({ status: LeadStatus.NEW, lastActivityAt: daysBack(7) }, NOW),
    ).toBe(true);
  });

  it('leaves a lead touched yesterday alone', () => {
    expect(
      isWaiting({ status: LeadStatus.NEW, lastActivityAt: daysBack(1) }, NOW),
    ).toBe(false);
  });

  it('waits at exactly seven days and not at six', () => {
    expect(
      isWaiting({ status: LeadStatus.PROPOSAL_SENT, lastActivityAt: daysBack(7) }, NOW),
    ).toBe(true);
    expect(
      isWaiting({ status: LeadStatus.PROPOSAL_SENT, lastActivityAt: daysBack(6) }, NOW),
    ).toBe(false);
  });

  it('never marks a closed lead as waiting', () => {
    for (const status of [LeadStatus.WON, LeadStatus.LOST]) {
      expect(isWaiting({ status, lastActivityAt: daysBack(400) }, NOW)).toBe(false);
    }
  });

  it('updates as time passes — the same lead is not waiting today and waiting in a week', () => {
    const lead = { status: LeadStatus.NEW, lastActivityAt: daysBack(2) };
    expect(isWaiting(lead, NOW)).toBe(false);
    expect(isWaiting(lead, daysBack(-5))).toBe(true);
  });

  it('counts whole days, floored', () => {
    expect(daysSince(daysBack(6), NOW)).toBe(6);
    expect(daysSince(daysBack(7), NOW)).toBe(7);
    expect(daysSince(NOW, NOW)).toBe(0);
    // A lead whose last activity is in the future reads as zero, never negative.
    expect(daysSince(daysBack(-3), NOW)).toBe(0);
  });

  it('uses a seven-day threshold', () => {
    expect(WAITING_AFTER_DAYS).toBe(7);
  });
});
