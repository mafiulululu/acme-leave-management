'use client';

/** The small pieces repeated across the lead list, the dashboard and the details page. */

import Link from 'next/link';
import {
  Clock,
  Facebook,
  Globe,
  Phone,
  ArrowUpRight,
  User as UserIcon,
} from 'lucide-react';
import type { LeadSource, LeadStatus } from '@/lib/types';
import { SOURCE_LABEL, STATUS_LABEL } from '@/lib/types';
import { formatRelative, statusClass } from '@/lib/format';

/** The pipeline stage. Colour is the only thing that changes between stages. */
export function StatusBadge({ status }: { status: LeadStatus }) {
  return (
    <span className={statusClass(status)}>
      <span className="dot" aria-hidden />
      {STATUS_LABEL[status]}
    </span>
  );
}

/**
 * The Waiting indicator — FR-06.
 *
 * It is deliberately not a stage badge: it sits beside one, in amber, and says
 * how long the lead has been untouched. A closed lead never shows it, because
 * the API does not compute it for one.
 */
export function WaitingBadge({ days }: { days: number }) {
  return (
    <span className="badge badge-waiting" title={`No activity for ${days} days`}>
      <Clock size={12} aria-hidden />
      Waiting · {days}d
    </span>
  );
}

export function SourceBadge({ source }: { source: LeadSource }) {
  const Icon = source === 'PHONE' ? Phone : source === 'FACEBOOK' ? Facebook : Globe;
  return (
    <span className="badge badge-neutral">
      <Icon size={12} aria-hidden />
      {SOURCE_LABEL[source]}
    </span>
  );
}

export function Assignee({ name }: { name: string }) {
  return (
    <span className="assignee">
      <UserIcon size={13} aria-hidden />
      {name}
    </span>
  );
}

/** A lead's name, linked to its details page. */
export function LeadLink({ id, name }: { id: string; name: string }) {
  return (
    <Link href={`/leads/${id}`} className="lead-link">
      <span>{name}</span>
      <ArrowUpRight size={14} className="lead-link-arrow" aria-hidden />
    </Link>
  );
}

/** "Came in 3 days ago" — the received date FR-06 asks for on every lead. */
export function ReceivedAt({ iso }: { iso: string }) {
  return <span className="muted">{formatRelative(iso)}</span>;
}

/** A loading placeholder shaped like a table row. */
export function RowSkeleton({ columns }: { columns: number }) {
  return (
    <tr>
      {Array.from({ length: columns }).map((_, index) => (
        <td key={index}>
          <div className="skeleton" style={{ height: 14, width: index === 0 ? '70%' : '50%' }} />
        </td>
      ))}
    </tr>
  );
}

/** The empty state, with an action so the screen is never a dead end. */
export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="empty fade-up">
      <div className="empty-icon">{icon}</div>
      <h3 className="display empty-title">{title}</h3>
      <p className="empty-text">{description}</p>
      {action}
    </div>
  );
}
