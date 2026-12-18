import { Column, Entity, Index, PrimaryColumn, Unique } from 'typeorm';
import { newId } from './shared-types';

/**
 * `LeaveBalance` — SRS §3.4, `domain-entities.md` §1.4.
 *
 * The remaining balance is `opening_days - used_days` and may never be below
 * zero. There is no runtime insert path for a balance row (SR-06) — the
 * repository exposes no insert accessor, which is how that is enforced.
 */
@Entity('leave_balances')
@Unique('leave_balances_employee_type_year_unique', [
  'employeeId',
  'leaveTypeId',
  'leaveYear',
])
export class LeaveBalance {
  @PrimaryColumn({ type: 'uuid' })
  id: string;

  @Index('leave_balances_employee_id_idx')
  @Column({ name: 'employee_id', type: 'uuid', nullable: false })
  employeeId: string;

  @Column({ name: 'leave_type_id', type: 'uuid', nullable: false })
  leaveTypeId: string;

  /** The calendar year, 1…9999 — D-P1-10. */
  @Column({ name: 'leave_year', type: 'integer', nullable: false })
  leaveYear: number;

  /**
   * Seed-loaded. Annual 10, Sick 10, Casual 5 are illustrative demo values, not
   * confirmed Acme Textiles HR policy (D-P1-07).
   */
  @Column({ name: 'opening_days', type: 'integer', nullable: false })
  openingDays: number;

  /** Moves only on approval — D-P1-09. */
  @Column({ name: 'used_days', type: 'integer', nullable: false, default: 0 })
  usedDays: number;

  constructor(partial: Partial<LeaveBalance> = {}) {
    this.id = partial.id ?? newId();
    this.employeeId = partial.employeeId as string;
    this.leaveTypeId = partial.leaveTypeId as string;
    this.leaveYear = partial.leaveYear as number;
    this.openingDays = partial.openingDays as number;
    this.usedDays = partial.usedDays ?? 0;
  }
}
