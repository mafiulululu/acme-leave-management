'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Clock,
  History,
  Loader2,
  Lock,
  Pencil,
  Phone,
  Send,
  XCircle,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import { SourceBadge, StatusBadge, WaitingBadge } from '@/components/Badges';
import { api, ApiError } from '@/lib/api';
import { useToast } from '@/lib/toast';
import { displayPhone, formatBdt, formatDate, formatDateTime } from '@/lib/format';
import { SOURCE_LABEL, STATUS_LABEL, type HistoryEntry, type Lead, type LeadStatus } from '@/lib/types';

/**
 * The three stages a lead walks along. The fourth — Lost — is a branch off
 * Proposal sent, drawn beside Won rather than after it, because a lead does not
 * pass through Won on its way to Lost.
 */
const MAIN_LINE: readonly LeadStatus[] = ['NEW', 'PROPOSAL_SENT', 'WON'];

/** Where a lead stands on the main line, or `null` when it branched to Lost. */
function lineIndex(status: LeadStatus): number {
  if (status === 'LOST') {
    return -1;
  }
  return MAIN_LINE.indexOf(status);
}

export default function LeadDetailPage() {
  const params = useParams<{ id: string }>();
  const toast = useToast();
  const id = params.id;

  const [lead, setLead] = useState<Lead | null>(null);
  const [history, setHistory] = useState<readonly HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [missing, setMissing] = useState(false);

  const [moving, setMoving] = useState<LeadStatus | null>(null);
  const [lostDialogOpen, setLostDialogOpen] = useState(false);
  const [lostReason, setLostReason] = useState('');
  const [lostError, setLostError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setMissing(false);
    try {
      const [loadedLead, loadedHistory] = await Promise.all([
        api.getLead(id),
        api.leadHistory(id),
      ]);
      setLead(loadedLead);
      setHistory(loadedHistory);
    } catch (caught) {
      if (caught instanceof ApiError && (caught.status === 404 || caught.status === 403)) {
        setMissing(true);
        setError(caught.message);
      } else {
        setError(caught instanceof ApiError ? caught.message : 'Could not load this lead.');
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void load();
  }, [load]);

  async function moveTo(status: LeadStatus, reason?: string) {
    setMoving(status);
    setError(null);
    try {
      const updated = await api.changeStatus(id, status, reason);
      setLead(updated);
      setHistory(await api.leadHistory(id));
      toast.push('success', `Moved to ${STATUS_LABEL[status]}.`);
      setLostDialogOpen(false);
      setLostReason('');
      setLostError(null);
    } catch (caught) {
      const message = caught instanceof ApiError ? caught.message : 'Could not change the stage.';
      if (status === 'LOST') {
        setLostError(message);
      } else {
        setError(message);
      }
      toast.push('error', message);
    } finally {
      setMoving(null);
    }
  }

  function confirmLost(event: React.FormEvent) {
    event.preventDefault();
    if (lostReason.trim() === '') {
      setLostError('A reason is required when a lead is marked Lost.');
      return;
    }
    void moveTo('LOST', lostReason.trim());
  }

  if (loading) {
    return (
      <AppShell>
        <div className="page">
          <div className="skeleton" style={{ height: 24, width: 140 }} />
          <div className="skeleton" style={{ height: 48, width: 320, marginTop: 20 }} />
          <div className="skeleton" style={{ height: 340, marginTop: 28 }} />
        </div>
      </AppShell>
    );
  }

  if (missing || lead === null) {
    return (
      <AppShell>
        <div className="page" style={{ maxWidth: 640 }}>
          <div className="card card-pad">
            <div className="alert alert-error" role="alert">
              <AlertCircle size={18} aria-hidden style={{ flex: 'none', marginTop: 1 }} />
              <span>{error ?? 'That lead could not be found.'}</span>
            </div>
            <p className="muted" style={{ marginTop: 'var(--space-4)', whiteSpace: 'normal' }}>
              It may have been removed, or it may belong to another salesperson. Every lead has
              exactly one owner, and only that person and the shop owner can open it.
            </p>
            <div className="form-actions" style={{ justifyContent: 'flex-start' }}>
              <Link href="/leads" className="btn btn-secondary">
                <ArrowLeft size={15} aria-hidden />
                Back to leads
              </Link>
            </div>
          </div>
        </div>
      </AppShell>
    );
  }

  const closed = lead.allowedNextStatuses.length === 0;
  const current = lineIndex(lead.status);

  return (
    <AppShell>
      <div className="page">
        <Link
          href="/leads"
          className="btn btn-ghost btn-sm"
          style={{ marginBottom: 'var(--space-4)' }}
        >
          <ArrowLeft size={15} aria-hidden />
          Back to leads
        </Link>

        <div className="card card-pad">
          <div className="detail-header">
            <div>
              <p className="eyebrow">Lead</p>
              <h1 className="display detail-name">{lead.customerName}</h1>
              <div className="detail-meta">
                <StatusBadge status={lead.status} />
                {lead.isWaiting && <WaitingBadge days={lead.daysSinceActivity} />}
                <SourceBadge source={lead.source} />
                <span className="muted">Came in {formatDate(lead.createdAt)}</span>
              </div>
            </div>

            <div className="amount-hero">
              <span className="amount-hero-label">Expected amount</span>
              <p className="display amount-hero-value">{formatBdt(lead.expectedAmount)}</p>
              {!closed && (
                <Link href={`/leads/${lead.id}/edit`} className="btn btn-ghost btn-sm">
                  <Pencil size={14} aria-hidden />
                  Edit details
                </Link>
              )}
            </div>
          </div>

          {/* The pipeline progression — FR-03. */}
          <div className="stepper" aria-label="Pipeline stage">
            {MAIN_LINE.map((status, index) => {
              // A Lost lead got as far as Proposal sent before it branched.
              const done = current === -1 ? index < 2 : index < current;
              const isCurrent = current === index;
              return (
                <div
                  key={status}
                  className={`step ${done ? 'step-done' : ''} ${isCurrent ? 'step-current' : ''}`}
                >
                  <span className="step-dot">
                    {done ? <Check size={15} aria-hidden /> : <span>{index + 1}</span>}
                  </span>
                  <span className="step-label">{STATUS_LABEL[status]}</span>
                </div>
              );
            })}

            {lead.status === 'LOST' && (
              <div className="step step-lost">
                <span className="step-dot">
                  <XCircle size={16} aria-hidden />
                </span>
                <span className="step-label">Lost</span>
              </div>
            )}
          </div>

          {/* The status actions — FR-03. */}
          {closed ? (
            <p className="muted row" style={{ gap: 6, whiteSpace: 'normal', margin: 0 }}>
              <Lock size={14} aria-hidden />
              This lead is closed. A Won or Lost lead never moves again.
            </p>
          ) : (
            <div className="status-actions">
              {lead.allowedNextStatuses.map((next) =>
                next === 'LOST' ? (
                  <button
                    key={next}
                    type="button"
                    className="btn btn-danger"
                    onClick={() => {
                      setLostError(null);
                      setLostDialogOpen(true);
                    }}
                    disabled={moving !== null}
                  >
                    <XCircle size={15} aria-hidden />
                    Mark Lost
                  </button>
                ) : (
                  <button
                    key={next}
                    type="button"
                    className="btn btn-primary"
                    onClick={() => void moveTo(next)}
                    disabled={moving !== null}
                  >
                    {moving === next ? (
                      <Loader2 size={15} className="spin" aria-hidden />
                    ) : (
                      <Send size={15} aria-hidden />
                    )}
                    {next === 'PROPOSAL_SENT' ? 'Send proposal' : `Mark ${STATUS_LABEL[next]}`}
                  </button>
                ),
              )}
            </div>
          )}

          {error !== null && (
            <div className="alert alert-error" role="alert" style={{ marginTop: 'var(--space-4)' }}>
              <AlertCircle size={17} aria-hidden style={{ flex: 'none', marginTop: 1 }} />
              <span>{error}</span>
            </div>
          )}
        </div>

        <div className="grid-main-aside" style={{ marginTop: 'var(--space-6)' }}>
          <div className="stack" style={{ gap: 'var(--space-6)' }}>
            <section className="card card-pad">
              <div className="section-head">
                <h2 className="display section-title">Customer</h2>
              </div>
              <dl className="definition-list">
                <dt>Name</dt>
                <dd>{lead.customerName}</dd>

                <dt>Phone</dt>
                <dd>
                  <span className="row" style={{ gap: 6 }}>
                    <Phone size={14} aria-hidden />
                    <span className="phone">{displayPhone(lead.phone)}</span>
                  </span>
                </dd>

                <dt>Source</dt>
                <dd>{SOURCE_LABEL[lead.source]}</dd>

                <dt>Salesperson</dt>
                <dd>{lead.assignedTo.name}</dd>

                <dt>Came in</dt>
                <dd>{formatDate(lead.createdAt)}</dd>

                <dt>Last activity</dt>
                <dd>
                  <span className="row wrap" style={{ gap: 6 }}>
                    <Clock size={14} aria-hidden />
                    {formatDateTime(lead.updatedAt)}
                    {lead.isWaiting && (
                      <span className="muted">· {lead.daysSinceActivity} days ago</span>
                    )}
                  </span>
                </dd>
              </dl>
            </section>

            <section className="card card-pad">
              <div className="section-head">
                <h2 className="display section-title">Note</h2>
              </div>
              {lead.note === '' ? (
                <p className="muted" style={{ margin: 0, whiteSpace: 'normal' }}>
                  No note was recorded for this lead.
                </p>
              ) : (
                <p className="note-block" style={{ margin: 0 }}>
                  {lead.note}
                </p>
              )}

              {lead.lostReason !== null && (
                <div className="lost-reason" style={{ marginTop: 'var(--space-5)' }}>
                  <strong style={{ display: 'block', marginBottom: 4 }}>Why this was lost</strong>
                  {lead.lostReason}
                </div>
              )}
            </section>
          </div>

          {/* The history timeline — FR-08. */}
          <section className="card card-pad">
            <div className="section-head">
              <h2 className="display section-title row" style={{ gap: 8 }}>
                <History size={18} aria-hidden />
                History
              </h2>
              <span className="muted">
                {history.length} {history.length === 1 ? 'entry' : 'entries'}
              </span>
            </div>

            {history.length === 0 ? (
              <p className="muted" style={{ margin: 0, whiteSpace: 'normal' }}>
                No history yet.
              </p>
            ) : (
              <ol className="timeline">
                {history.map((entry) => (
                  <li key={entry.id} className="timeline-item">
                    <span
                      className={`timeline-marker ${
                        entry.newStatus === 'WON'
                          ? 'timeline-marker-won'
                          : entry.newStatus === 'LOST'
                            ? 'timeline-marker-lost'
                            : ''
                      }`}
                      aria-hidden
                    >
                      {entry.newStatus === 'WON' ? (
                        <Check size={11} />
                      ) : entry.newStatus === 'LOST' ? (
                        <XCircle size={11} />
                      ) : (
                        <span className="dot" style={{ width: 6, height: 6 }} />
                      )}
                    </span>
                    <p className="timeline-text">
                      {entry.previousStatus === null ? (
                        <>
                          <strong>{entry.changedBy.name}</strong> recorded this lead
                        </>
                      ) : (
                        <>
                          <strong>{entry.changedBy.name}</strong> moved {lead.customerName} to{' '}
                          <strong>{STATUS_LABEL[entry.newStatus]}</strong>
                        </>
                      )}
                    </p>
                    <span className="timeline-time">{formatDateTime(entry.changedAt)}</span>
                  </li>
                ))}
              </ol>
            )}
          </section>
        </div>
      </div>

      {/* Lost needs a reason — FR-03. */}
      {lostDialogOpen && (
        <div
          className="dialog-backdrop"
          role="dialog"
          aria-modal="true"
          aria-labelledby="lost-title"
        >
          <form className="dialog" onSubmit={confirmLost}>
            <h2 id="lost-title" className="display dialog-title">
              Mark this lead Lost?
            </h2>
            <p className="dialog-text">
              A Lost lead is closed and cannot be reopened, so this cannot be undone. Record why —
              it is the only way to learn what the shop is losing to.
            </p>

            <div className="field">
              <label className="label" htmlFor="lostReason">
                Reason
              </label>
              <textarea
                id="lostReason"
                className={`textarea ${lostError !== null ? 'input-error' : ''}`}
                value={lostReason}
                onChange={(event) => {
                  setLostReason(event.target.value);
                  setLostError(null);
                }}
                placeholder="Too expensive"
                autoFocus
              />
              {lostError !== null && <span className="field-error">{lostError}</span>}
            </div>

            <div className="dialog-actions">
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setLostDialogOpen(false)}
                disabled={moving !== null}
              >
                Cancel
              </button>
              <button type="submit" className="btn btn-danger" disabled={moving !== null}>
                {moving === 'LOST' && <Loader2 size={15} className="spin" aria-hidden />}
                Mark Lost
              </button>
            </div>
          </form>
        </div>
      )}
    </AppShell>
  );
}
