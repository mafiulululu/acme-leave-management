import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Req,
  UseGuards,
} from '@nestjs/common';
import { AuthenticatedRequest, RequireRole, RoleGuard } from '../common/guards/role.guard';
import { Role } from '../persistence/enums';
import { PagedQuery, RequestId } from '../persistence/shared-types';
import {
  ApprovalInput,
  ManagerService,
  RejectionInput,
  TeamRequestDetail,
  TeamRequestSummary,
} from './manager.service';
import { ApprovalDto, ListTeamRequestsQueryDto, RejectionDto } from './manager.dto';

/**
 * C-6 — `ManagerController`. Four endpoints, and no fifth.
 *
 * Source: `components.md` C-6 · `components.md` §5 endpoint map row C-6 ·
 * `component-methods.md` §7 · `business-logic-model.md` §2–§5, §8, §9 ·
 * `domain-entities.md` §2–§4, §9 · SRS §2.4.
 *
 * **This controller and C-15 are the only two places a status code is chosen.**
 * The service and the domain rules choose none (`component-methods.md`
 * conventions 2, 3).
 *
 * **The route-role map is fixed** (`components.md` C-2 · SRS §2): every route
 * here declares `MANAGER` and **only** `MANAGER`, so an employee and an HR
 * officer calling any of the four is refused with **403**. The guard denies by
 * default, so a route declaring no role would be refused for everyone.
 *
 * **No route here carries an ownership guard.** `business-logic-model.md` §9
 * fixes the guard column for all four as **route role**, with the team
 * membership check in the service — it is the check that cannot be skipped,
 * because it runs immediately before the read is returned and immediately
 * before the write. An ownership adapter would also admit the manager's *own*
 * request, which §6 says is not reachable through this surface.
 *
 * **The guard order is 401 → 403 → 404.** `RoleGuard` sits on the class, so it
 * authenticates and checks the role before the service ever reads the id.
 */
@Controller('manager/leave-requests')
@UseGuards(RoleGuard)
@RequireRole(Role.MANAGER)
export class ManagerController {
  constructor(private readonly manager: ManagerService) {}

  /**
   * `GET /api/manager/leave-requests` — **200**, the team's requests, paged,
   * **pending first**.
   *
   * The team comes from the actor alone; the query carries no team id and no
   * employee id, so a caller cannot widen the result by asking (NFR-13 ·
   * `domain-entities.md` §5.2).
   */
  @Get()
  async listTeam(
    @Req() request: AuthenticatedRequest,
    @Query() query: ListTeamRequestsQueryDto,
  ): Promise<{ items: TeamRequestSummary[]; page: number; pageSize: number; total: number }> {
    return this.manager.listTeam(request.actor!, pagedQueryOf(query));
  }

  /**
   * `GET /api/manager/leave-requests/:id` — **200**, one request from the team
   * with its working days, year splits, and the current and projected balances
   * per affected year.
   *
   * Another team's record answers **404, never 403**, and a record that does not
   * exist answers the same 404, so the system does not confirm that the record
   * exists (NFR-13 · SR-14 · SECURITY-06).
   */
  @Get(':id')
  async getTeamRequest(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: RequestId,
  ): Promise<TeamRequestDetail> {
    return this.manager.getTeamRequest(request.actor!, id);
  }

  /**
   * `POST /api/manager/leave-requests/:id/approve` — **200**, the approved
   * request with the balance deducted.
   *
   * **409** for an already-decided request, self-approval, an overlap at
   * approval, and an insufficient balance — all four raised inside T-2 before
   * the first write, so a refused approval writes nothing at all.
   *
   * **200, not 201** — nothing is created; the record's status changes.
   */
  @Post(':id/approve')
  @HttpCode(HttpStatus.OK)
  async approve(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: RequestId,
    @Body() body: ApprovalDto,
  ): Promise<TeamRequestDetail> {
    return this.manager.approve(request.actor!, id, approvalOf(body));
  }

  /**
   * `POST /api/manager/leave-requests/:id/reject` — **200**, the rejected
   * request with the comment.
   *
   * **409** for an already-decided request and for self-approval. **422 naming
   * `comment`** when the comment is missing or empty — a missing required field,
   * not a conflict (INV-6 · D-P1-16).
   *
   * **The record is retained** — this route changes the status, it never removes
   * the row (INV-9 · SR-12).
   */
  @Post(':id/reject')
  @HttpCode(HttpStatus.OK)
  async reject(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: RequestId,
    @Body() body: RejectionDto,
  ): Promise<TeamRequestDetail> {
    return this.manager.reject(request.actor!, id, rejectionOf(body));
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
function pagedQueryOf(query: ListTeamRequestsQueryDto): PagedQuery {
  return {
    ...(query.page !== undefined ? { page: query.page } : {}),
    ...(query.pageSize !== undefined ? { pageSize: query.pageSize } : {}),
    ...(query.status !== undefined ? { status: query.status } : {}),
    ...(query.year !== undefined ? { year: query.year } : {}),
  };
}

/**
 * The approve body, mapped onto `ApprovalInput`.
 *
 * An absent comment is **not** normalised away here — the service is where an
 * approval's comment is optional and a rejection's is not, so the boundary
 * forwards exactly what the caller sent.
 */
function approvalOf(body: ApprovalDto): ApprovalInput {
  return { ...(body.comment !== undefined ? { comment: body.comment } : {}) };
}

/** The reject body, mapped onto `RejectionInput` — the service owns the rule. */
function rejectionOf(body: RejectionDto): RejectionInput {
  return { ...(body.comment !== undefined ? { comment: body.comment } : {}) };
}
