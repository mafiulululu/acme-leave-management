/**
 * Pipeline numbers — FR-07.
 *
 * For every stage: how many leads it holds and their total expected amount.
 * The owner sees every lead, a salesperson only their own, so the summary is
 * built from whatever set the caller is permitted to see.
 */

import { LEAD_STATUSES, LeadStatus } from './pipeline';

export interface PipelineLead {
  readonly status: LeadStatus;
  readonly expectedAmount: number;
}

/** One stage's numbers, already counted. The database aggregate returns this shape. */
export interface StageTotals {
  readonly status: LeadStatus;
  readonly count: number;
  readonly totalAmount: number;
}

export interface StageSummary {
  readonly status: LeadStatus;
  readonly count: number;
  readonly totalAmount: number;
}

export interface PipelineSummary {
  readonly stages: readonly StageSummary[];
  readonly totalLeads: number;
  /** The sum across every stage, including Lost — the whole book's value. */
  readonly totalAmount: number;
  /** The sum across open stages only — money still in play. */
  readonly openAmount: number;
}

/**
 * Build the summary from per-stage totals.
 *
 * Every stage is present even when it holds nothing, so the dashboard can render
 * a stable four-column layout instead of collapsing around whichever stages
 * happen to be empty. A stage the caller has no rows for is simply absent from
 * the input and comes out as zero.
 */
export function summarizeStages(totals: readonly StageTotals[]): PipelineSummary {
  const byStatus = new Map<LeadStatus, StageTotals>();
  for (const entry of totals) {
    byStatus.set(entry.status, entry);
  }

  let totalLeads = 0;
  let totalAmount = 0;
  let openAmount = 0;

  const stages: StageSummary[] = LEAD_STATUSES.map((status) => {
    const entry = byStatus.get(status);
    const count = entry?.count ?? 0;
    const amount = entry?.totalAmount ?? 0;

    totalLeads += count;
    totalAmount += amount;
    if (status === LeadStatus.NEW || status === LeadStatus.PROPOSAL_SENT) {
      openAmount += amount;
    }

    return { status, count, totalAmount: amount };
  });

  return { stages, totalLeads, totalAmount, openAmount };
}

/** Build the summary from individual leads — the in-memory form. */
export function summarizePipeline(leads: readonly PipelineLead[]): PipelineSummary {
  const accumulated = new Map<LeadStatus, { count: number; totalAmount: number }>();
  for (const lead of leads) {
    const bucket = accumulated.get(lead.status);
    if (bucket === undefined) {
      accumulated.set(lead.status, { count: 1, totalAmount: lead.expectedAmount });
      continue;
    }
    bucket.count += 1;
    bucket.totalAmount += lead.expectedAmount;
  }

  return summarizeStages(
    [...accumulated.entries()].map(([status, value]) => ({
      status,
      count: value.count,
      totalAmount: value.totalAmount,
    })),
  );
}
