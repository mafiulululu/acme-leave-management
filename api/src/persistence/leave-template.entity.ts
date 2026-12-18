import { Column, Entity, Index, PrimaryColumn, Unique } from 'typeorm';
import { Locale, LOCALE_ENUM } from './enums';
import { newId } from './shared-types';

/**
 * `LeaveTemplate` — SRS §3.6, `domain-entities.md` §1.6.
 *
 * Uniqueness is `(locale, leave_type_id)`. A null `leave_type_id` means the
 * generic template for that locale.
 *
 * The null half is a separate constraint, on purpose: a plain unique index over
 * `(locale, leave_type_id)` treats NULL as distinct from every other value, so it
 * would permit several generic templates for one locale — and then the render
 * would have no defined way to choose between them. `business-logic-model.md`
 * §4.3 states the constraint; the migration that enforces it is the user's.
 */
@Entity('leave_templates')
@Unique('leave_templates_locale_leave_type_unique', ['locale', 'leaveTypeId'])
export class LeaveTemplate {
  @PrimaryColumn({ type: 'uuid' })
  id: string;

  /** The language chosen by the employee at generation time — D-P1-14. */
  @Index('leave_templates_locale_idx')
  @Column({ type: 'enum', enum: Locale, enumName: LOCALE_ENUM, nullable: false })
  locale: Locale;

  /** When set, the leave-type-specific template; when null, the generic one. */
  @Column({ name: 'leave_type_id', type: 'uuid', nullable: true })
  leaveTypeId: string | null;

  /**
   * Contains placeholders for the seven fields. The placeholders are the source,
   * and the render substitutes every one of them — that is U-7's.
   */
  @Column({ type: 'text', nullable: false })
  body: string;

  @Column({ name: 'is_active', type: 'boolean', nullable: false, default: true })
  isActive: boolean;

  constructor(partial: Partial<LeaveTemplate> = {}) {
    this.id = partial.id ?? newId();
    this.locale = partial.locale as Locale;
    this.leaveTypeId = partial.leaveTypeId ?? null;
    this.body = partial.body as string;
    this.isActive = partial.isActive ?? true;
  }
}
