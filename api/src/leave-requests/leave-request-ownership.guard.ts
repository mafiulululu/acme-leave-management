import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { OwnershipGuard, OwnableRequest } from '../common/guards/ownership.guard';
import { AuthenticatedRequest } from '../common/guards/role.guard';
import { LeaveRequestRepository } from '../persistence/leave-request.repository';

/**
 * The `CanActivate` adapter over U-3's `OwnershipGuard.resolveOwner`.
 *
 * Source: `component-methods.md` §3 · `business-logic-model.md` §9 ·
 * `business-rules.md` §1 rows 7, 8, §3.2 · `domain-entities.md` §1.3 ·
 * `aidlc-docs/construction/plans/u-4-employee-leave-code-generation-plan.md`
 * §2.2, §4.4.
 *
 * **U-3 exports `OwnershipGuard` unapplied**, because the loader belongs to the
 * unit that owns the record. U-4 owns the leave request, so this unit supplies
 * the loader and applies the guard to the two routes that address a record by
 * id — `GET /api/leave-requests/:id` and `POST /api/leave-requests/:id/cancel`.
 *
 * **The other three routes carry no object-level check**, because none of them
 * addresses a record: `listOwn` filters by the actor's own id, `submit` creates
 * a record for the actor, and `preview` addresses nothing at all
 * (`business-logic-model.md` §9).
 *
 * **No team ids are passed.** The route-role map gives a manager their *own*
 * records on `/api/leave-requests`; the team surface is U-5's
 * `/api/manager/leave-requests` (`components.md` C-2). The default empty list is
 * therefore the correct one here.
 *
 * **This guard is the boundary half of Q1's "Both" answer.** `IdentityService
 * .assertOwns` re-checks inside the service, immediately before the read is
 * returned and immediately before the write — that is the check that cannot be
 * skipped. This one keeps a caller who guesses an id away from the business
 * rules.
 *
 * **No status code is chosen here.** `resolveOwner` raises `NotFoundError` and
 * C-15 maps it.
 */

/**
 * A `uuid`, the shape every primary key takes (`application-design.md` §4.1).
 *
 * An id that is not a uuid names no record, so it answers the same 404 as a
 * record that does not exist. Without this the value would reach the driver,
 * which refuses the cast against the `uuid` column, and the refusal would
 * surface as an unmapped database error — a generic 500 for a condition the
 * approved contract answers with 404.
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

@Injectable()
export class LeaveRequestOwnershipGuard implements CanActivate {
  constructor(
    private readonly ownership: OwnershipGuard,
    private readonly requests: LeaveRequestRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest & OwnableRequest>();

    await this.ownership.resolveOwner(request, async (id) => {
      if (!UUID.test(id)) {
        return null;
      }
      const row = await this.requests.findById(id);
      return row === null ? null : { ownerId: row.employeeId };
    });

    return true;
  }
}
