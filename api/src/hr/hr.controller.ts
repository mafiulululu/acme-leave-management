import { Controller, Get, Param, Query, Req, UseGuards } from '@nestjs/common';
import { AuthenticatedRequest, RequireRole, RoleGuard } from '../common/guards/role.guard';
import { Role } from '../persistence/enums';
import { PagedQuery, PagedResult, RequestId } from '../persistence/shared-types';
import type { LeaveBalanceView } from '../balances/employee-balances.service';
import type {
  LeaveRequestDetail,
  LeaveRequestSummary,
} from '../leave-requests/employee-requests.service';
import { ListAllBalancesQueryDto, ListAllRequestsQueryDto } from './hr.dto';
import { HrService } from './hr.service';

/**
 * C-7 — `HrController`. Three endpoints, and no fourth.
 *
 * Source: `components.md` C-7 · `components.md` §5 endpoint map row C-7 ·
 * `component-methods.md` §8 · `business-logic-model.md` §1, §5, §8, §10 ·
 * `domain-entities.md` §8 · `business-rules.md` §1, §2, §3 · SRS §2.5.
 *
 * **This controller and C-15 are the only two places a status code is chosen.**
 * The service and the domain rules choose none (`component-methods.md`
 * conventions 2, 3).
 *
 * **The route-role map is fixed** (`components.md` C-2 · SRS §2): every route
 * here declares `HR_OFFICER` and **only** `HR_OFFICER`, so an employee and a
 * manager calling any of the three is refused with **403**. The guard denies by
 * default, so a route declaring no role would be refused for everyone.
 *
 * **No route here carries an ownership guard** — this is the only unit in the
 * nine whose object-level check is uniformly absent, and it is absent because
 * the role itself is the authorisation. SR-16 grants the HR officer read access
 * to every employee's request records, so there is no ownership restriction to
 * enforce (`business-logic-model.md` §10 · `business-rules.md` §3.1).
 *
 * **There is no write method.** The absence is the enforcement — no approve, no
 * reject, no cancel, no create, no modify, and no delete anywhere in the
 * application (D-P1-39 · D-P1-11 · SECURITY-08 · SRS §2.5 · INV-9).
 *
 * **The guard order is 401 → 403.** `RoleGuard` sits on the class, so it
 * authenticates and checks the role before the service ever reads the id.
 *
 * **`/balances` is declared before `:id` on a separate prefix**, so NestJS never
 * has to disambiguate the two — the HR paths are `hr/leave-requests`,
 * `hr/leave-requests/:id` and `hr/balances`, three distinct prefixes with no
 * overlap.
 */
@Controller('hr')
@UseGuards(RoleGuard)
@RequireRole(Role.HR_OFFICER)
export class HrController {
  constructor(private readonly hr: HrService) {}

  /**
   * `GET /api/hr/leave-requests` — **200**, every employee's request records,
   * paged and filterable by status, employee and leave type (SRS §2.5).
   *
   * **The filter is the query** — `employeeId`, `status`, `year` and
   * `leaveTypeId` — because the role is the authorisation. The actor's id is not
   * the filter here (`business-rules.md` §3.2).
   *
   * **No 404 is possible on this route.** A filter that matches nothing answers
   * 200 with an empty `items` array (`business-logic-model.md` §8).
   */
  @Get('leave-requests')
  async listAllRequests(
    @Req() request: AuthenticatedRequest,
    @Query() query: ListAllRequestsQueryDto,
  ): Promise<PagedResult<LeaveRequestSummary>> {
    return this.hr.listAllRequests(request.actor!, pagedRequestsQueryOf(query));
  }

  /**
   * `GET /api/hr/leave-requests/:id` — **200**, one employee's request record
   * with its decision history (SRS §2.5).
   *
   * **404 means one thing here — the request does not exist.** It is not the
   * "another user's record" 404 of U-4 and U-5, because for this role there is no
   * such thing as another user's record (`business-rules.md` §3.4).
   *
   * The `reason` and the `managerComment` are visible here, which SRS §3.3 fixes
   * for the requester and the HR officer (D-P1-22).
   */
  @Get('leave-requests/:id')
  async getAnyRequest(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: RequestId,
  ): Promise<LeaveRequestDetail> {
    return this.hr.getAnyRequest(request.actor!, id);
  }

  /**
   * `GET /api/hr/balances` — **200**, every employee's balances, per leave type
   * per leave year (SRS §2.5).
   *
   * `remainingDays` is the figure `BalanceEngine.remaining` produces — the same
   * rule the employee's own list uses and the sufficiency test refuses against
   * (`business-rules.md` §4).
   */
  @Get('balances')
  async listAllBalances(
    @Req() request: AuthenticatedRequest,
    @Query() query: ListAllBalancesQueryDto,
  ): Promise<PagedResult<LeaveBalanceView>> {
    return this.hr.listAllBalances(request.actor!, pagedBalancesQueryOf(query));
  }
}

/**
 * The boundary's validated query, mapped onto the `PagedQuery` the approved
 * signature names.
 *
 * The DTO is a class, so it carries no index signature and TypeScript will not
 * assign it to `PagedQuery`; the fields are therefore copied into a literal. The
 * pipe has already refused anything outside the DTO with 422, so the copy is a
 * shape conversion and not a second validation.
 */
function pagedRequestsQueryOf(query: ListAllRequestsQueryDto): PagedQuery {
  return {
    ...(query.page !== undefined ? { page: query.page } : {}),
    ...(query.pageSize !== undefined ? { pageSize: query.pageSize } : {}),
    ...(query.employeeId !== undefined ? { employeeId: query.employeeId } : {}),
    ...(query.status !== undefined ? { status: query.status } : {}),
    ...(query.year !== undefined ? { year: query.year } : {}),
    ...(query.leaveTypeId !== undefined ? { leaveTypeId: query.leaveTypeId } : {}),
  };
}

/** The balances query, mapped the same way. */
function pagedBalancesQueryOf(query: ListAllBalancesQueryDto): PagedQuery {
  return {
    ...(query.page !== undefined ? { page: query.page } : {}),
    ...(query.pageSize !== undefined ? { pageSize: query.pageSize } : {}),
    ...(query.employeeId !== undefined ? { employeeId: query.employeeId } : {}),
    ...(query.year !== undefined ? { year: query.year } : {}),
  };
}
