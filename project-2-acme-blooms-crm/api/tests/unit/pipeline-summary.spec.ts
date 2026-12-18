import { LeadStatus } from '../../src/domain/pipeline';
import { summarizePipeline, summarizeStages } from '../../src/domain/pipeline-summary';

describe('pipeline numbers — FR-07', () => {
  it('counts leads and totals their amount per stage', () => {
    const summary = summarizePipeline([
      { status: LeadStatus.NEW, expectedAmount: 50_000 },
      { status: LeadStatus.PROPOSAL_SENT, expectedAmount: 40_000 },
      { status: LeadStatus.PROPOSAL_SENT, expectedAmount: 60_000 },
      { status: LeadStatus.PROPOSAL_SENT, expectedAmount: 40_000 },
      { status: LeadStatus.WON, expectedAmount: 120_000 },
      { status: LeadStatus.LOST, expectedAmount: 18_000 },
    ]);

    const proposal = summary.stages.find((s) => s.status === LeadStatus.PROPOSAL_SENT);
    expect(proposal).toEqual({ status: LeadStatus.PROPOSAL_SENT, count: 3, totalAmount: 140_000 });

    expect(summary.stages.find((s) => s.status === LeadStatus.NEW)).toEqual({
      status: LeadStatus.NEW,
      count: 1,
      totalAmount: 50_000,
    });
    expect(summary.stages.find((s) => s.status === LeadStatus.WON)).toEqual({
      status: LeadStatus.WON,
      count: 1,
      totalAmount: 120_000,
    });
    expect(summary.stages.find((s) => s.status === LeadStatus.LOST)).toEqual({
      status: LeadStatus.LOST,
      count: 1,
      totalAmount: 18_000,
    });
  });

  it('always returns all four stages, even empty ones', () => {
    const summary = summarizePipeline([{ status: LeadStatus.NEW, expectedAmount: 1_000 }]);
    expect(summary.stages).toHaveLength(4);
    expect(summary.stages.find((s) => s.status === LeadStatus.LOST)).toEqual({
      status: LeadStatus.LOST,
      count: 0,
      totalAmount: 0,
    });
  });

  it('separates money still in play from the whole book', () => {
    const summary = summarizePipeline([
      { status: LeadStatus.NEW, expectedAmount: 10_000 },
      { status: LeadStatus.PROPOSAL_SENT, expectedAmount: 20_000 },
      { status: LeadStatus.WON, expectedAmount: 30_000 },
      { status: LeadStatus.LOST, expectedAmount: 40_000 },
    ]);

    expect(summary.totalLeads).toBe(4);
    expect(summary.totalAmount).toBe(100_000);
    expect(summary.openAmount).toBe(30_000);
  });

  it('handles an empty book', () => {
    const summary = summarizePipeline([]);
    expect(summary.totalLeads).toBe(0);
    expect(summary.totalAmount).toBe(0);
    expect(summary.openAmount).toBe(0);
    expect(summary.stages.every((stage) => stage.count === 0)).toBe(true);
  });

  it('builds the same summary from per-stage totals', () => {
    const summary = summarizeStages([
      { status: LeadStatus.NEW, count: 2, totalAmount: 90_000 },
      { status: LeadStatus.WON, count: 1, totalAmount: 120_000 },
    ]);

    expect(summary.totalLeads).toBe(3);
    expect(summary.totalAmount).toBe(210_000);
    expect(summary.openAmount).toBe(90_000);
    expect(summary.stages.find((s) => s.status === LeadStatus.PROPOSAL_SENT)).toEqual({
      status: LeadStatus.PROPOSAL_SENT,
      count: 0,
      totalAmount: 0,
    });
  });
});
