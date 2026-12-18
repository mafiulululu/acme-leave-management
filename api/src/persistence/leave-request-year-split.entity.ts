import { Column, Entity, Index, PrimaryColumn, Unique } from 'typeorm';
import { newId } from './shared-types';

/**
 * `LeaveRequestYearSplit` — SRS §3.5, `domain-entities.md` §1.5.
 *
 * `balance_id` is not null and comes from T-1's step 6 — the per-year
 * `LeaveBalanceRepository.find(employeeId, leaveTypeId, leaveYear)`. The split
 * row points at the balance its year would be deducted from, and the approval
 * later deducts from exactly that row (REL-7).
 */
@Entity('leave_request_year_splits')
@Unique('leave_request_year_splits_request_year_unique', [
  'leaveRequestId',
  'leaveYear',
])
export class LeaveRequestYearSplit {
  @PrimaryColumn({ type: 'uuid' })
  id: string;

  @Index('leave_request_year_splits_request_id_idx')
  @Column({ name: 'leave_request_id', type: 'uuid', nullable: false })
  leaveRequestId: string;

  /** The calendar year this portion falls in. */
  @Column({ name: 'leave_year', type: 'integer', nullable: false })
  leaveYear: number;

  /** Working days in this portion. The rows' sum equals the request's (INV-1). */
  @Column({ name: 'working_days', type: 'integer', nullable: false })
  workingDays: number;

  /** The balance this portion is deducted from. */
  @Column({ name: 'balance_id', type: 'uuid', nullable: false })
  balanceId: string;

  constructor(partial: Partial<LeaveRequestYearSplit> = {}) {
    this.id = partial.id ?? newId();
    this.leaveRequestId = partial.leaveRequestId as string;
    this.leaveYear = partial.leaveYear as number;
    this.workingDays = partial.workingDays as number;
    this.balanceId = partial.balanceId as string;
  }
}
