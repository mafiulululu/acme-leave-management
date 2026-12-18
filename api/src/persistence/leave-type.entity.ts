import { Column, Entity, Index, PrimaryColumn } from 'typeorm';
import { newId } from './shared-types';

/**
 * `LeaveType` — SRS §3.2, `domain-entities.md` §1.2.
 *
 * Exactly three rows — Annual, Sick, Casual — fixed at runtime. No route creates,
 * renames or modifies one (SR-11 · FR-09 · D-P1-06, D-P1-12).
 */
@Entity('leave_types')
export class LeaveType {
  @PrimaryColumn({ type: 'uuid' })
  id: string;

  /**
   * Unique and not null. The literal code strings are a seed value with no
   * approved value, so none is fixed here.
   */
  @Index('leave_types_code_unique', { unique: true })
  @Column({ type: 'text', nullable: false })
  code: string;

  @Column({ name: 'name_en', type: 'text', nullable: false })
  nameEn: string;

  /** Bangla name — NFR-14. */
  @Column({ name: 'name_bn', type: 'text', nullable: false })
  nameBn: string;

  constructor(partial: Partial<LeaveType> = {}) {
    this.id = partial.id ?? newId();
    this.code = partial.code as string;
    this.nameEn = partial.nameEn as string;
    this.nameBn = partial.nameBn as string;
  }
}
