'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Clock,
  Plus,
  Search,
  Users,
  X,
} from 'lucide-react';
import { AppShell } from '@/components/AppShell';
import {
  EmptyState,
  LeadLink,
  RowSkeleton,
  SourceBadge,
  StatusBadge,
  WaitingBadge,
} from '@/components/Badges';
import { api, ApiError } from '@/lib/api';
import { useSession } from '@/lib/session';
import { displayPhone, formatBdt, formatRelative } from '@/lib/format';
import {
  SOURCE_LABEL,
  STATUS_LABEL,
  STATUS_ORDER,
  type Lead,
  type LeadSource,
  type LeadStatus,
  type Salesperson,
} from '@/lib/types';

/**
 * The lead list — FR-04.
 *
 * The search box is debounced so a keystroke does not become a request, and
 * every filter is mirrored into the URL, so a filtered view can be shared and
 * survives a reload.
 */
function LeadsContent() {
  const router = useRouter();
  const params = useSearchParams();
  const { actor } = useSession();

  const [search, setSearch] = useState(params.get('search') ?? '');
  const [debounced, setDebounced] = useState(search);
  const [status, setStatus] = useState<LeadStatus | ''>((params.get('status') as LeadStatus) ?? '');
  const [source, setSource] = useState<LeadSource | ''>((params.get('source') as LeadSource) ?? '');
  const [assignedTo, setAssignedTo] = useState(params.get('assignedToId') ?? '');
  const [waitingOnly, setWaitingOnly] = useState(params.get('waiting') === 'true');
  const [page, setPage] = useState(Number(params.get('page') ?? 1));

  const [leads, setLeads] = useState<readonly Lead[]>([]);
  const [total, setTotal] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [salespeople, setSalespeople] = useState<readonly Salesperson[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Debounce the search so typing does not fire a request per keystroke.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebounced(search);
      setPage(1);
    }, 280);
    return () => window.clearTimeout(timer);
  }, [search]);

  // The owner's assignment filter needs the list of salespeople.
  useEffect(() => {
    if (actor?.role !== 'OWNER') {
      return;
    }
    void api
      .salespeople()
      .then(setSalespeople)
      .catch(() => undefined);
  }, [actor?.role]);

  // Keep the URL in step with the filters, without a navigation.
  useEffect(() => {
    const next = new URLSearchParams();
    if (debounced !== '') next.set('search', debounced);
    if (status !== '') next.set('status', status);
    if (source !== '') next.set('source', source);
    if (assignedTo !== '') next.set('assignedToId', assignedTo);
    if (waitingOnly) next.set('waiting', 'true');
    if (page > 1) next.set('page', String(page));
    const query = next.toString();
    router.replace(query === '' ? '/leads' : `/leads?${query}`, { scroll: false });
  }, [debounced, status, source, assignedTo, waitingOnly, page, router]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await api.listLeads({
        ...(debounced === '' ? {} : { search: debounced }),
        ...(status === '' ? {} : { status }),
        ...(source === '' ? {} : { source }),
        ...(assignedTo === '' ? {} : { assignedToId: assignedTo }),
        ...(waitingOnly ? { waiting: true } : {}),
        page,
        limit: 10,
      });
      setLeads(result.items);
      setTotal(result.total);
      setTotalPages(result.totalPages);
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : 'Could not load the leads.');
    } finally {
      setLoading(false);
    }
  }, [debounced, status, source, assignedTo, waitingOnly, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const hasFilters =
    search !== '' || status !== '' || source !== '' || assignedTo !== '' || waitingOnly;

  function clearFilters() {
    setSearch('');
    setDebounced('');
    setStatus('');
    setSource('');
    setAssignedTo('');
    setWaitingOnly(false);
    setPage(1);
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow">Enquiries</p>
          <h1 className="display page-title">Leads</h1>
          <p className="page-subtitle">
            {actor?.role === 'OWNER'
              ? 'Every enquiry in the shop, newest first.'
              : 'The enquiries assigned to you, newest first.'}
          </p>
        </div>
        <Link href="/leads/new" className="btn btn-primary">
          <Plus size={16} aria-hidden />
          New lead
        </Link>
      </div>

      <div className="card">
        <div className="card-pad" style={{ paddingBottom: 'var(--space-4)' }}>
          <div className="toolbar">
            <div className="search">
              <Search size={16} className="search-icon" aria-hidden />
              <input
                className="input"
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search by customer name or phone…"
                aria-label="Search leads by name or phone"
              />
              {search !== '' && (
                <button
                  type="button"
                  className="search-clear"
                  onClick={() => setSearch('')}
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            <select
              className="select select-compact"
              value={status}
              onChange={(event) => {
                setStatus(event.target.value as LeadStatus | '');
                setPage(1);
              }}
              aria-label="Filter by stage"
            >
              <option value="">All stages</option>
              {STATUS_ORDER.map((value) => (
                <option key={value} value={value}>
                  {STATUS_LABEL[value]}
                </option>
              ))}
            </select>

            <select
              className="select select-compact"
              value={source}
              onChange={(event) => {
                setSource(event.target.value as LeadSource | '');
                setPage(1);
              }}
              aria-label="Filter by source"
            >
              <option value="">All sources</option>
              {(Object.keys(SOURCE_LABEL) as LeadSource[]).map((value) => (
                <option key={value} value={value}>
                  {SOURCE_LABEL[value]}
                </option>
              ))}
            </select>

            {actor?.role === 'OWNER' && salespeople.length > 0 && (
              <select
                className="select select-compact"
                value={assignedTo}
                onChange={(event) => {
                  setAssignedTo(event.target.value);
                  setPage(1);
                }}
                aria-label="Filter by salesperson"
              >
                <option value="">Everyone</option>
                {salespeople.map((person) => (
                  <option key={person.id} value={person.id}>
                    {person.name}
                  </option>
                ))}
              </select>
            )}

            <button
              type="button"
              className={`chip-toggle ${waitingOnly ? 'chip-toggle-on' : ''}`}
              onClick={() => {
                setWaitingOnly((value) => !value);
                setPage(1);
              }}
              aria-pressed={waitingOnly}
            >
              <Clock size={14} aria-hidden />
              Waiting only
            </button>

            {hasFilters && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={clearFilters}>
                Clear
              </button>
            )}
          </div>
        </div>

        {error !== null && (
          <div className="alert alert-error" role="alert" style={{ margin: '0 var(--space-6) var(--space-4)' }}>
            <AlertCircle size={17} aria-hidden style={{ flex: 'none', marginTop: 1 }} />
            <span className="grow">{error}</span>
            <button type="button" className="btn btn-sm btn-ghost" onClick={() => void load()}>
              Try again
            </button>
          </div>
        )}

        {loading ? (
          <div className="table-wrap">
            <table className="table">
              <tbody>
                {[0, 1, 2, 3, 4, 5].map((index) => (
                  <RowSkeleton key={index} columns={6} />
                ))}
              </tbody>
            </table>
          </div>
        ) : leads.length === 0 ? (
          <EmptyState
            icon={hasFilters ? <Search size={22} /> : <Users size={22} />}
            title={hasFilters ? 'Nothing matches those filters' : 'No leads yet'}
            description={
              hasFilters
                ? 'Try a shorter search, or clear the filters to see everything you have access to.'
                : 'When a customer calls, messages on Facebook or fills in the website form, record them here.'
            }
            action={
              hasFilters ? (
                <button type="button" className="btn btn-secondary" onClick={clearFilters}>
                  Clear filters
                </button>
              ) : (
                <Link href="/leads/new" className="btn btn-primary">
                  <Plus size={16} aria-hidden />
                  Record the first lead
                </Link>
              )
            }
          />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Customer</th>
                    <th>Phone</th>
                    <th className="hide-sm">Source</th>
                    <th>Amount</th>
                    <th className="hide-sm">Salesperson</th>
                    <th>Stage</th>
                    <th>Came in</th>
                    <th aria-label="Actions" />
                  </tr>
                </thead>
                <tbody>
                  {leads.map((lead) => (
                    <tr key={lead.id}>
                      <td>
                        <div className="customer-cell">
                          <LeadLink id={lead.id} name={lead.customerName} />
                          {lead.note !== '' && <span className="customer-note">{lead.note}</span>}
                        </div>
                      </td>
                      <td>
                        <span className="phone">{displayPhone(lead.phone)}</span>
                      </td>
                      <td className="hide-sm">
                        <SourceBadge source={lead.source} />
                      </td>
                      <td>
                        <span className="amount">{formatBdt(lead.expectedAmount)}</span>
                      </td>
                      <td className="hide-sm">
                        <span className="assignee">{lead.assignedTo.name}</span>
                      </td>
                      <td>
                        <div className="row wrap" style={{ gap: 6 }}>
                          <StatusBadge status={lead.status} />
                          {lead.isWaiting && <WaitingBadge days={lead.daysSinceActivity} />}
                        </div>
                      </td>
                      <td>
                        <span className="muted">{formatRelative(lead.createdAt)}</span>
                      </td>
                      <td>
                        <div className="cell-actions">
                          <Link href={`/leads/${lead.id}`} className="btn btn-ghost btn-sm">
                            Open
                          </Link>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pagination">
              <span>
                {total} {total === 1 ? 'lead' : 'leads'}
                {totalPages > 1 ? ` · page ${page} of ${totalPages}` : ''}
              </span>
              <div className="pagination-controls">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  disabled={page <= 1}
                >
                  <ChevronLeft size={15} aria-hidden />
                  Previous
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                  disabled={page >= totalPages}
                >
                  Next
                  <ChevronRight size={15} aria-hidden />
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function LeadsPage() {
  // `useSearchParams` needs a Suspense boundary during a static build.
  return (
    <AppShell>
      <Suspense
        fallback={
          <div className="page">
            <div className="skeleton" style={{ height: 44, width: 220 }} />
            <div className="skeleton" style={{ height: 420, marginTop: 24 }} />
          </div>
        }
      >
        <LeadsContent />
      </Suspense>
    </AppShell>
  );
}
