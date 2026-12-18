/** The shapes the API returns. Kept in one place so a change shows up as a type error. */

export type Role = 'OWNER' | 'SALESPERSON';

export type LeadStatus = 'NEW' | 'PROPOSAL_SENT' | 'WON' | 'LOST';

export type LeadSource = 'PHONE' | 'FACEBOOK' | 'WEBSITE';

export interface Actor {
  readonly id: string;
  readonly name: string;
  readonly role: Role;
}

export interface Lead {
  readonly id: string;
  readonly customerName: string;
  readonly phone: string;
  readonly normalizedPhone: string;
  readonly source: LeadSource;
  readonly note: string;
  readonly expectedAmount: number;
  readonly status: LeadStatus;
  readonly lostReason: string | null;
  readonly assignedTo: { readonly id: string; readonly name: string };
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly daysSinceActivity: number;
  readonly isWaiting: boolean;
  readonly allowedNextStatuses: readonly LeadStatus[];
}

export interface LeadList {
  readonly items: readonly Lead[];
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
}

export interface HistoryEntry {
  readonly id: string;
  readonly previousStatus: LeadStatus | null;
  readonly newStatus: LeadStatus;
  readonly changedBy: { readonly id: string; readonly name: string };
  readonly changedAt: string;
}

export interface StageSummary {
  readonly status: LeadStatus;
  readonly count: number;
  readonly totalAmount: number;
}

export interface PipelineSummary {
  readonly stages: readonly StageSummary[];
  readonly totalLeads: number;
  readonly totalAmount: number;
  readonly openAmount: number;
}

export interface Salesperson {
  readonly id: string;
  readonly name: string;
  readonly role: string;
}

export const STATUS_ORDER: readonly LeadStatus[] = ['NEW', 'PROPOSAL_SENT', 'WON', 'LOST'];

export const STATUS_LABEL: Readonly<Record<LeadStatus, string>> = {
  NEW: 'New',
  PROPOSAL_SENT: 'Proposal sent',
  WON: 'Won',
  LOST: 'Lost',
};

export const SOURCE_LABEL: Readonly<Record<LeadSource, string>> = {
  PHONE: 'Phone',
  FACEBOOK: 'Facebook',
  WEBSITE: 'Website',
};
