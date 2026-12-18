import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { Locale } from './enums';
import { LeaveTemplate } from './leave-template.entity';
import { LeaveTypeId } from './shared-types';

/**
 * C-14 — `LeaveTemplateRepository`. Two accessors.
 *
 * Source: `component-methods.md` §15 · `domain-entities.md` §3.6.
 *
 * There is no insert, update or delete accessor. The template set is seed-written
 * (SRS §3.6 · REL-9 · D-P1-14), and no route creates or modifies one.
 *
 * Which template to use when both a type-specific and a generic one exist is
 * C-13's decision, not the repository's — this layer only reads the two shapes
 * the approved design named.
 */
@Injectable()
export class LeaveTemplateRepository {
  constructor(
    @InjectRepository(LeaveTemplate)
    private readonly repository: Repository<LeaveTemplate>,
  ) {}

  /** The type's template for the locale. */
  async findForType(
    leaveTypeId: LeaveTypeId,
    locale: Locale,
  ): Promise<LeaveTemplate | null> {
    return this.repository.findOne({ where: { leaveTypeId, locale } });
  }

  /** The generic template for the locale — the null `leave_type_id` row. */
  async findGeneric(locale: Locale): Promise<LeaveTemplate | null> {
    return this.repository.findOne({ where: { leaveTypeId: IsNull(), locale } });
  }
}
