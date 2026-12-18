import type { JSX } from 'react';
import type { LeaveRequestStatus } from '@/lib/api/types';
import { statusLabel } from '@/lib/format';

const STATUS_CLASS: Record<LeaveRequestStatus, string> = {
  PENDING: 'badge badge-pending',
  APPROVED: 'badge badge-approved',
  REJECTED: 'badge badge-rejected',
  CANCELLED: 'badge badge-cancelled',
};

export function StatusBadge({ status }: { status: LeaveRequestStatus }): JSX.Element {
  return <span className={STATUS_CLASS[status] ?? 'badge'}>{statusLabel(status)}</span>;
}
