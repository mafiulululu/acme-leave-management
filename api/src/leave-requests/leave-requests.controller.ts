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
  EmployeeRequestsService,
  LeaveRequestDetail,
  LeaveRequestDraft,
  LeaveRequestPreview,
  LeaveRequestSummary,
} from './employee-requests.service';
import {
  ListLeaveRequestsQueryDto,
  PreviewLeaveRequestDto,
  SubmitLeaveRequestDto,
} from './leave-request.dto';
import { LeaveRequestOwnershipGuard } from './leave-request-ownership.guard';

/**
 * C-4 — `LeaveRequestsController`. Five endpoints, and no sixth.
 *
 * Source: `components.md` C-4 · `components.md` §5 endpoint map row C-4 ·
 * `component-methods.md` §5 · `business-logic-model.md` §2–§6, §8, §9 ·
 * `domain-entities.md` §2–§5, §8.1, §8.3, §10 · SRS §2.3 ·
 * `aidlc-docs/construction/plans/u-4-employee-leave-code-generation-plan.md`
 * §2.2, §4.1, §4.3, §4.4, §6.1, §6.2.
 *
 * **This controller and C-15 are the only two places a status code is chosen.**
 * The service and the domain rules choose none (`component-methods.md`
 * conventions 2, 3).
 *
 * **The route-role map is fixed and not negotiable at the component level**
 * (`components.md` C-2 · SRS §2). Every route here declares `EMPLOYEE` and
 * `MANAGER` and does **not** declare `HR_OFFICER`, so an HR officer calling any
 * of the five is refused with **403** — the HR officer's surfaces are
 * `/api/hr/...` (U-6). The guard denies by default, so a route declaring no role
 * would be refused for everyone.
 *
 * **The object-level check is applied on exactly two routes** — the two that
 * address a record by id (`business-logic-model.md` §9). The other three
 * address nothing: `listOwn` filters by the actor's own id, `submit` creates a
 * record for the actor, and `preview` addresses no record at all.
 *
 * **The guard order is 401 → 403 → 404.** `RoleGuard` sits on the class, so it
 * authenticates and checks the role before the ownership guard ever reads the
 * id (`business-rules.md` §3.1).
 */
@Controller('leave-requests')
@UseGuards(RoleGuard)
@RequireRole(Role.EMPLOYEE, Role.MANAGER)
export class LeaveRequestsController {
  constructor(private readonly requests: EmployeeRequestsService) {}

  /**
   * `GET /api/leave-requests` — **200**, the caller's own requests, paged.
   *
   * The actor's id is the only source of the filter; the query carries no
   * employee id, so a caller cannot widen the result by asking (NFR-13 ·
   * `business-rules.md` §5.1).
   */
  @Get()
  async listOwn(
    @Req() request: AuthenticatedRequest,
    @Query() query: ListLeaveRequestsQueryDto,
  ): Promise<{ items: LeaveRequestSummary[]; page: number; pageSize: number; total: number }> {
    return this.requests.listOwn(request.actor!, pagedQueryOf(query));
  }

  /**
   * `POST /api/leave-requests` — **201**, the created request with its year
   * splits.
   *
   * **409** for an overlap and for an insufficient balance — both raised before
   * the first write, so a refused submission writes nothing at all. **422** for
   * a malformed body or an end date that precedes the start date, naming the
   * offending field in snake_case (SRS §2.3 · plan §6.1, §6.2).
   *
   * `reason` is required here and absent from the preview — the two bodies are
   * different approved types (`domain-entities.md` §2).
   */
  @Post()
  async submit(
    @Req() request: AuthenticatedRequest,
    @Body() body: SubmitLeaveRequestDto,
  ): Promise<LeaveRequestDetail> {
    return this.requests.submit(request.actor!, draftOf(body));
  }

  /**
   * `POST /api/leave-requests/preview` — **200**, the working days, the year
   * split and the balance effect, **creating nothing**.
   *
   * It is **not request-scoped**, so the path carries no `{id}` (SRS §2.3). It
   * refuses on neither overlap nor an insufficient balance — it reports, and
   * `projected` may be negative on purpose (D-P1-17).
   *
   * **200, not 201** — nothing is created.
   */
  @Post('preview')
  @HttpCode(HttpStatus.OK)
  async preview(
    @Req() request: AuthenticatedRequest,
    @Body() body: PreviewLeaveRequestDto,
  ): Promise<LeaveRequestPreview> {
    return this.requests.preview(request.actor!, {
      leaveTypeId: body.leaveTypeId,
      startDate: body.startDate,
      endDate: body.endDate,
      // The preview body has no `reason` — SRS §2.3 says the reason is not
      // needed to compute the figures, and the service reads it for no purpose.
      reason: '',
    });
  }

  /**
   * `GET /api/leave-requests/:id` — **200**, one of the caller's own requests.
   *
   * Another employee's record answers **404, never 403**, and a record that
   * does not exist answers the same 404, so the system does not confirm that
   * the record exists (NFR-13 · SR-14 · SECURITY-06).
   */
  @UseGuards(LeaveRequestOwnershipGuard)
  @Get(':id')
  async getOwn(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: RequestId,
  ): Promise<LeaveRequestDetail> {
    return this.requests.getOwn(request.actor!, id);
  }

  /**
   * `POST /api/leave-requests/:id/cancel` — **200**, the request with status
   * `CANCELLED`.
   *
   * **409** once a decision exists (FR-05). The record is **retained** — this
   * route changes the status, it never removes the row (INV-9 · SR-12 ·
   * D-P1-08, D-P1-24).
   */
  @UseGuards(LeaveRequestOwnershipGuard)
  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  async cancel(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: RequestId,
  ): Promise<LeaveRequestDetail> {
    return this.requests.cancel(request.actor!, id);
  }
}

/**
 * The boundary's validated query, mapped onto the `PagedQuery` the approved
 * signature names.
 *
 * The DTO is a class, so it carries no index signature and TypeScript will not
 * assign it to `PagedQuery`; the fields are therefore copied into a literal.
 * The pipe has already refused anything outside the DTO with 422, so the copy
 * is a shape conversion and not a second validation.
 */
function pagedQueryOf(query: ListLeaveRequestsQueryDto): PagedQuery {
  return {
    ...(query.page !== undefined ? { page: query.page } : {}),
    ...(query.pageSize !== undefined ? { pageSize: query.pageSize } : {}),
    ...(query.status !== undefined ? { status: query.status } : {}),
    ...(query.year !== undefined ? { year: query.year } : {}),
    ...(query.sortBy !== undefined ? { sortBy: query.sortBy } : {}),
    ...(query.sortOrder !== undefined ? { sortOrder: query.sortOrder } : {}),
  };
}

/** The submit body, mapped onto `LeaveRequestDraft` — all four fields. */
function draftOf(body: SubmitLeaveRequestDto): LeaveRequestDraft {
  return {
    leaveTypeId: body.leaveTypeId,
    startDate: body.startDate,
    endDate: body.endDate,
    reason: body.reason,
  };
}
