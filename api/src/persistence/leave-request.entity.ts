import { Column, Entity, Index, PrimaryColumn } from 'typeorm';
import { LeaveRequestStatus, LEAVE_REQUEST_STATUS_ENUM } from './enums';
import { newId } from './shared-types';

/**
 * `LeaveRequest` — SRS §3.3, `domain-entities.md` §1.3.
 *
 * The record is never deleted through the application (D-P1-08, D-P1-24), which
 * the repository layer enforces by exposing no delete accessor (INV-9).
 */
@Entity('leave_requests')
export class LeaveRequest {
  @PrimaryColumn({ type: 'uuid' })
  id: string;

  /** The requester — the object's owner, for access checks. */
  @Index('leave_requests_employee_id_idx')
  @Column({ name: 'employee_id', type: 'uuid', nullable: false })
  employeeId: string;

  @Index('leave_requests_leave_type_id_idx')
  @Column({ name: 'leave_type_id', type: 'uuid', nullable: false })
  leaveTypeId: string;

  /** A working date is a `date` — a leave day has no time-of-day. */
  @Column({ name: 'start_date', type: 'date', nullable: false })
  startDate: string;

  /** Must be on or after `start_date`; otherwise 422 naming `end_date`. */
  @Column({ name: 'end_date', type: 'date', nullable: false })
  endDate: string;

  /**
   * Visible to the requester and the HR officer. Not shown in the manager's
   * pending list — only in the details view (D-P1-22).
   */
  @Column({ type: 'text', nullable: false })
  reason: string;

  /** The computed working-day count, excluding Friday and Saturday (NFR-11). */
  @Column({ name: 'working_days', type: 'integer', nullable: false })
  workingDays: number;

  @Index('leave_requests_status_idx')
  @Column({
    type: 'enum',
    enum: LeaveRequestStatus,
    enumName: LEAVE_REQUEST_STATUS_ENUM,
    nullable: false,
  })
  status: LeaveRequestStatus;

  /**
   * The manager who decided. Not null once the status is APPROVED or REJECTED.
   * The manager's own request may not be decided by them — the server refuses it.
   */
  @Column({ name: 'decided_by_id', type: 'uuid', nullable: true })
  decidedById: string | null;

  /** Not null once decided. Stored in UTC — NFR-08. */
  @Column({ name: 'decided_at', type: 'timestamptz', nullable: true })
  decidedAt: Date | null;

  /**
   * Required when the status is REJECTED; optional when approved. Never included
   * in the approval letter (D-P1-16).
   */
  @Column({ name: 'manager_comment', type: 'text', nullable: true })
  managerComment: string | null;

  @Column({ name: 'created_at', type: 'timestamptz', nullable: false })
  createdAt: Date;

  constructor(partial: Partial<LeaveRequest> = {}) {
    this.id = partial.id ?? newId();
    this.employeeId = partial.employeeId as string;
    this.leaveTypeId = partial.leaveTypeId as string;
    this.startDate = partial.startDate as string;
    this.endDate = partial.endDate as string;
    this.reason = partial.reason as string;
    this.workingDays = partial.workingDays as number;
    this.status = partial.status ?? LeaveRequestStatus.PENDING;
    this.decidedById = partial.decidedById ?? null;
    this.decidedAt = partial.decidedAt ?? null;
    this.managerComment = partial.managerComment ?? null;
    this.createdAt = partial.createdAt ?? new Date();
  }
}
