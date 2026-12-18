'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Clock,
  Plus,
  RefreshCw,
  Sparkles,
  TrendingUp,
  XCircle,
  CheckCircle2,
  Send,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { BloomMark } from '@/components/Brand';
import { EmptyState, LeadLink, SourceBadge, StatusBadge, WaitingBadge } from '@/components/Badges';
import { api, ApiError } from '@/lib/api';
import { useSession } from '@/lib/session';
import { formatBdt, formatBdtCompact, formatRelative } from '@/lib/format';
import { STATUS_LABEL, STATUS_ORDER, type Lead, type PipelineSummary } from '@/lib/types';

const STAGE_ICON = {
  NEW: Sparkles,
  PROPOSAL_SENT: Send,
  WON: CheckCircle2,
  LOST: XCircle,
} as const;

const STAGE_ICON_CLASS = {
  NEW: 'stat-icon stat-icon-new',
  PROPOSAL_SENT: 'stat-icon stat-icon-proposal',
  WON: 'stat-icon stat-icon-won',
  LOST: 'stat-icon stat-icon-lost',
} as const;

export default function DashboardPage() {
  const { actor } = useSession();
  const [summary, setSummary] = useState<PipelineSummary | null>(null);
  const [recent, setRecent] = useState<readonly Lead[]>([]);
  const [waiting, setWaiting] = useState<readonly Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      // Three reads in parallel — the dashboard is one screen, not three.
      const [pipeline, newest, waitingLeads] = await Promise.all([
        api.pipeline(),
        api.listLeads({ limit: 5 }),
        api.listLeads({ waiting: true, limit: 5 }),
      ]);
      setSummary(pipeline);
      setRecent(newest.items);
      setWaiting(waitingLeads.items);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not load the dashboard.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const firstName = actor?.name.split(' ')[0] ?? 'there';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  const stage = (status: string) => summary?.stages.find((entry) => entry.status === status);
  const largestStage = summary
    ? Math.max(1, ...summary.stages.map((entry) => entry.totalAmount))
    : 1;

  return (
    <AppShell>
      <div className="page">
        <div className="page-head">
          <div>
            <p className="eyebrow">Overview</p>
            <h1 className="display page-title">Dashboard</h1>
          </div>
          <div className="row" style={{ gap: 'var(--space-2)' }}>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => void load()}
              disabled={loading}
            >
              <RefreshCw size={15} className={loading ? 'spin' : undefined} aria-hidden />
              Refresh
            </button>
            <Link href="/leads/new" className="btn btn-primary">
              <Plus size={16} aria-hidden />
              New lead
            </Link>
          </div>
        </div>

        {error !== null && (
          <div className="alert alert-error" role="alert" style={{ marginBottom: 'var(--space-5)' }}>
            <AlertCircle size={17} aria-hidden style={{ flex: 'none', marginTop: 1 }} />
            <span className="grow">{error}</span>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => void load()}>
              Try again
            </button>
          </div>
        )}

        {/* Welcome */}
        <section className="welcome fade-up">
          <span className="welcome-bloom">
            <BloomMark size={420} />
          </span>
          <div className="welcome-body">
            <p className="welcome-eyebrow">{greeting}</p>
            <h2 className="display welcome-title">{firstName}, here is where the shop stands.</h2>
            <p className="welcome-text">
              {actor?.role === 'OWNER'
                ? 'Every enquiry across the shop, with who owns it and what it is worth.'
                : 'Your own enquiries — the leads you are responsible for, and what they are worth.'}
            </p>
          </div>
        </section>

        {/* Stage cards — FR-07: count and total per stage. */}
        <section style={{ marginTop: 'var(--space-6)' }} aria-label="Pipeline stages">
          <div className="grid-4">
            {STATUS_ORDER.map((status) => {
              const Icon = STAGE_ICON[status];
              const entry = stage(status);
              return (
                <Link key={status} href={`/leads?status=${status}`} className="stat-card fade-up">
                  <div className="stat-top">
                    <span className="stat-label">{STATUS_LABEL[status]}</span>
                    <span className={STAGE_ICON_CLASS[status]}>
                      <Icon size={16} aria-hidden />
                    </span>
                  </div>
                  <p className="stat-value amount">
                    {loading || summary === null ? '—' : formatBdt(entry?.totalAmount ?? 0)}
                  </p>
                  <p className="stat-foot">
                    {loading || summary === null
                      ? 'loading…'
                      : `${entry?.count ?? 0} ${(entry?.count ?? 0) === 1 ? 'lead' : 'leads'}`}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Totals + distribution */}
        <section style={{ marginTop: 'var(--space-6)' }} className="grid-main-aside">
          <div className="card card-pad">
            <div className="section-head">
              <h2 className="display section-title">Where the money is</h2>
              <span className="muted">
                {summary === null ? '' : `${summary.totalLeads} leads in total`}
              </span>
            </div>

            {loading || summary === null ? (
              <div className="stack" style={{ gap: 'var(--space-4)' }}>
                {[0, 1, 2, 3].map((index) => (
                  <div key={index} className="skeleton" style={{ height: 34 }} />
                ))}
              </div>
            ) : summary.totalLeads === 0 ? (
              <EmptyState
                icon={<TrendingUp size={22} />}
                title="Nothing in the pipeline yet"
                description="Record the first enquiry and the numbers will start to fill in."
                action={
                  <Link href="/leads/new" className="btn btn-primary">
                    <Plus size={16} aria-hidden />
                    New lead
                  </Link>
                }
              />
            ) : (
              <div className="distribution">
                {summary.stages.map((entry) => (
                  <div key={entry.status} className="distribution-row">
                    <div className="distribution-head">
                      <span className="distribution-name">{STATUS_LABEL[entry.status]}</span>
                      <span className="distribution-count">
                        {entry.count} {entry.count === 1 ? 'lead' : 'leads'} ·{' '}
                        <strong className="amount">{formatBdt(entry.totalAmount)}</strong>
                      </span>
                    </div>
                    <div className="distribution-track">
                      <div
                        className={`distribution-fill fill-${entry.status}`}
                        style={{ width: `${Math.round((entry.totalAmount / largestStage) * 100)}%` }}
                      />
                    </div>
                  </div>
                ))}

                <div
                  className="panel row between wrap"
                  style={{ marginTop: 'var(--space-2)', gap: 'var(--space-4)' }}
                >
                  <span>
                    <span className="eyebrow" style={{ display: 'block' }}>
                      Still in play
                    </span>
                    <span className="amount" style={{ fontSize: 'var(--text-xl)' }}>
                      {formatBdt(summary.openAmount)}
                    </span>
                  </span>
                  <span style={{ textAlign: 'right' }}>
                    <span className="eyebrow" style={{ display: 'block' }}>
                      Whole book
                    </span>
                    <span className="amount" style={{ fontSize: 'var(--text-xl)' }}>
                      {formatBdt(summary.totalAmount)}
                    </span>
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Waiting — FR-06 */}
          <div className="card card-pad">
            <div className="section-head">
              <h2 className="display section-title">Waiting</h2>
              <Link href="/leads?waiting=true" className="section-link">
                See all
              </Link>
            </div>

            {loading ? (
              <div className="stack" style={{ gap: 'var(--space-3)' }}>
                {[0, 1, 2].map((index) => (
                  <div key={index} className="skeleton" style={{ height: 46 }} />
                ))}
              </div>
            ) : waiting.length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>
                Nothing has been left alone for seven days. Every open lead has been touched
                recently.
              </p>
            ) : (
              <div className="stack" style={{ gap: 'var(--space-3)' }}>
                {waiting.map((lead) => (
                  <Link key={lead.id} href={`/leads/${lead.id}`} className="waiting-row">
                    <span className="grow">
                      <span className="waiting-name">{lead.customerName}</span>
                      <span className="waiting-meta">
                        {lead.assignedTo.name} · {formatBdtCompact(lead.expectedAmount)}
                      </span>
                    </span>
                    <WaitingBadge days={lead.daysSinceActivity} />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Recent leads */}
        <section style={{ marginTop: 'var(--space-6)' }} className="card">
          <div className="card-pad section-head" style={{ marginBottom: 0 }}>
            <h2 className="display section-title">Recent leads</h2>
            <Link href="/leads" className="section-link row" style={{ gap: 4 }}>
              All leads
              <ArrowRight size={14} aria-hidden />
            </Link>
          </div>

          {loading ? (
            <div className="table-wrap">
              <table className="table">
                <tbody>
                  {[0, 1, 2, 3].map((index) => (
                    <tr key={index}>
                      <td>
                        <div className="skeleton" style={{ height: 14, width: '60%' }} />
                      </td>
                      <td>
                        <div className="skeleton" style={{ height: 14, width: '40%' }} />
                      </td>
                      <td>
                        <div className="skeleton" style={{ height: 14, width: '30%' }} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : recent.length === 0 ? (
            <EmptyState
              icon={<Clock size={22} />}
              title="No leads yet"
              description="When a customer calls, by Facebook or through the website, record them here."
              action={
                <Link href="/leads/new" className="btn btn-primary">
                  <Plus size={16} aria-hidden />
                  Record the first lead
                </Link>
              }
            />
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th className="hide-sm">Source</th>
                    <th>Amount</th>
                    <th>Stage</th>
                    <th className="hide-sm">Salesperson</th>
                    <th>Came in</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((lead) => (
                    <tr key={lead.id}>
                      <td>
                        <div className="customer-cell">
                          <LeadLink id={lead.id} name={lead.customerName} />
                          {lead.note !== '' && <span className="customer-note">{lead.note}</span>}
                        </div>
                      </td>
                      <td className="hide-sm">
                        <SourceBadge source={lead.source} />
                      </td>
                      <td>
                        <span className="amount">{formatBdt(lead.expectedAmount)}</span>
                      </td>
                      <td>
                        <div className="row wrap" style={{ gap: 6 }}>
                          <StatusBadge status={lead.status} />
                          {lead.isWaiting && <WaitingBadge days={lead.daysSinceActivity} />}
                        </div>
                      </td>
                      <td className="hide-sm">
                        <span className="assignee">{lead.assignedTo.name}</span>
                      </td>
                      <td>
                        <span className="muted">{formatRelative(lead.createdAt)}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
