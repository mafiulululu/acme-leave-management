import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { AuthenticatedRequest, RequireRole, RoleGuard } from '../common/guards/role.guard';
import { Role } from '../persistence/enums';
import { PagedQuery, PagedResult } from '../persistence/shared-types';
import { ListBalancesQueryDto } from './balance-query.dto';
import { EmployeeBalancesService, LeaveBalanceView } from './employee-balances.service';

/**
 * C-5 — `BalancesController`. One endpoint, and no second.
 *
 * Source: `components.md` C-5 · `components.md` §5 endpoint map row C-5 ·
 * `component-methods.md` §6 · `business-logic-model.md` §7 ·
 * `domain-entities.md` §6, §8.2 · SRS §2.4 ·
 * `aidlc-docs/construction/plans/u-4-employee-leave-code-generation-plan.md`
 * §2.2, §4.1, §4.3.
 *
 * **There is no write method.** The balance moves only on approval, and that
 * write is U-5's (`business-rules.md` §5 · SR-03 · D-P1-09). The absence of the
 * method is the enforcement.
 *
 * **The route-role map is fixed** (`components.md` C-2): `EMPLOYEE` and
 * `MANAGER` and **not** `HR_OFFICER`, so an HR officer calling this route is
 * refused with **403**. The HR officer's balance surface is U-6's
 * `/api/hr/balances`.
 *
 * **No object-level check exists to make.** The actor's id is the filter, so
 * there is no per-record check (`business-logic-model.md` §9).
 */
@Controller('balances')
@UseGuards(RoleGuard)
@RequireRole(Role.EMPLOYEE, Role.MANAGER)
export class BalancesController {
  constructor(private readonly balances: EmployeeBalancesService) {}

  /**
   * `GET /api/balances` — **200**, the caller's own balances per leave type per
   * leave year, paged (FR-12 · QA-217).
   *
   * **401** when no valid credential is presented — raised by the guard, so the
   * method is never reached.
   */
  @Get()
  async listOwn(
    @Req() request: AuthenticatedRequest,
    @Query() query: ListBalancesQueryDto,
  ): Promise<PagedResult<LeaveBalanceView>> {
    return this.balances.listOwn(request.actor!, pagedQueryOf(query));
  }
}

/**
 * The boundary's validated query, mapped onto the `PagedQuery` the approved
 * signature names. The pipe has already refused anything outside the DTO with
 * 422, so the copy is a shape conversion and not a second validation.
 */
function pagedQueryOf(query: ListBalancesQueryDto): PagedQuery {
  return {
    ...(query.page !== undefined ? { page: query.page } : {}),
    ...(query.pageSize !== undefined ? { pageSize: query.pageSize } : {}),
    ...(query.year !== undefined ? { year: query.year } : {}),
  };
}
