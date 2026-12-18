import { Injectable } from '@nestjs/common';
import { Actor, LeaveTypeId } from '../persistence/shared-types';
import { LeaveTypeRepository } from '../persistence/leave-type.repository';

/**
 * S-2 — `LeaveTypesService`. `list`.
 *
 * Source: `component-methods.md` §4 · `services.md` §4.2 ·
 * `business-logic-model.md` §6 · `domain-entities.md` §5 ·
 * `components.md` C-3.
 *
 * **Transaction: None.** Reads `LeaveTypeRepository.listAll`; calls no domain
 * rule; raises nothing (`services.md` §4.2).
 *
 * **There is no create, update or delete method**, because there is no such
 * endpoint. The three types are fixed at runtime — Annual, Sick, Casual — and
 * the absence of the methods is the enforcement (SR-11 · FR-09 · D-P1-06,
 * D-P1-12 · `business-rules.md` §1 row 11). The repository enforces the same
 * thing one layer down by exposing no write accessor.
 */

/** `domain-entities.md` §5.1 — the wire shape. The literal `code` strings are a seed value. */
export interface LeaveTypeView {
  readonly id: LeaveTypeId;
  readonly code: string;
  readonly nameEn: string;
  readonly nameBn: string;
}

@Injectable()
export class LeaveTypesService {
  constructor(private readonly leaveTypes: LeaveTypeRepository) {}

  /**
   * `list(actor): Promise<LeaveType[]>` — `component-methods.md` §4.
   *
   * **Authenticated, any role** — QA-003 proves only the 401 for no valid
   * token, and there is no role restriction on this route (`domain-entities.md`
   * §5.2). The `actor` is therefore accepted and not consulted for a role
   * decision; it is the parameter the approved signature names.
   *
   * **Exactly three entries**, and **both names** — English and Bangla
   * (SRS §3.2 · NFR-14 · `business-rules.md` §1 row 12).
   *
   * The entity is mapped to the wire shape rather than returned whole, so the
   * response carries exactly the four fields `domain-entities.md` §5.1 names
   * and no column a later entity change might add.
   */
  async list(actor: Actor): Promise<LeaveTypeView[]> {
    void actor;
    const rows = await this.leaveTypes.listAll();
    return rows.map((row) => ({
      id: row.id,
      code: row.code,
      nameEn: row.nameEn,
      nameBn: row.nameBn,
    }));
  }
}
