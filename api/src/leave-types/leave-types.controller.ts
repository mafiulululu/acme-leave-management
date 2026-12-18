import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { LeaveTypesService, LeaveTypeView } from './leave-types.service';
import { Role } from '../persistence/enums';
import { AuthenticatedRequest, RequireRole, RoleGuard } from '../common/guards/role.guard';

/**
 * C-3 — `LeaveTypesController`. One endpoint, and no other.
 *
 * Source: `components.md` C-3 · `components.md` §5 endpoint map row 3 ·
 * `component-methods.md` §4 · SRS §2.3 · `domain-entities.md` §5.2 ·
 * `business-logic-model.md` §6.
 *
 * **This is not a CRUD component.** `components.md` C-3: *"There is no create,
 * update or delete method."* No such endpoint exists, and the absence is the
 * enforcement (SR-11 · FR-09 · D-P1-06, D-P1-12 · `business-rules.md` §1 row 11).
 *
 * **Access: authenticated, any role.** QA-003 proves only the 401 for no valid
 * token — there is no role restriction on this route (`domain-entities.md` §5.2).
 * All three roles are therefore declared, which is what makes the guard admit
 * them; a route declaring none would be refused, because the guard denies by
 * default.
 */
@Controller('leave-types')
@UseGuards(RoleGuard)
export class LeaveTypesController {
  constructor(private readonly leaveTypes: LeaveTypesService) {}

  /**
   * `GET /api/leave-types` — **200**, exactly three rows, each with its English
   * and Bangla name (SRS §3.2 · NFR-14).
   *
   * **401** when no valid credential is presented — raised by the guard, so the
   * method is never reached.
   */
  @RequireRole(Role.EMPLOYEE, Role.MANAGER, Role.HR_OFFICER)
  @Get()
  async list(@Req() request: AuthenticatedRequest): Promise<LeaveTypeView[]> {
    // The guard has authenticated the caller and attached the actor, so the
    // declared role is already satisfied. The actor is passed because the
    // approved signature names it (`component-methods.md` §4).
    return this.leaveTypes.list(request.actor!);
  }
}
