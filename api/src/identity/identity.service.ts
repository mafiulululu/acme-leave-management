import { Injectable } from '@nestjs/common';
import { ForbiddenRoleError, NotFoundError } from '../common/errors/domain-errors';
import { Role } from '../persistence/enums';
import { Actor, UserId } from '../persistence/shared-types';
import { UserRepository } from '../persistence/user.repository';

/**
 * C-2 — `IdentityService`. `resolveTeam` and `assertOwns`.
 *
 * Source: `component-methods.md` §3 · `business-logic-model.md` §5.3, §5.4 ·
 * `business-rules.md` §3 · `components.md` C-2.
 *
 * **This is the service-layer half of the user's Q1 answer — "Both".** The
 * guard answers 404 at the route boundary; `assertOwns` re-checks inside the
 * service, immediately before the write. The guard's job is to keep a caller
 * who guesses an id away from the business rules; this method's job is to make
 * the write itself safe. **The service's check is the one that cannot be
 * skipped** (`business-logic-model.md` §5.4).
 *
 * **No status code is chosen here.** A refusal is `NotFoundError` or
 * `ForbiddenRoleError`; C-15 maps them (`business-rules.md` §4).
 */

/** `component-methods.md` §3 · `domain-entities.md` §1.3 — the resource's owner, as the guard resolves it. */
export interface OwnedResource {
  readonly ownerId: UserId;
}

/** `component-methods.md` §3 · `domain-entities.md` §1.4. */
export interface TeamMembership {
  readonly directReports: UserId[];
  readonly subordinateManagers: UserId[];
}

@Injectable()
export class IdentityService {
  constructor(private readonly users: UserRepository) {}

  /**
   * `resolveTeam(actor): Promise<TeamMembership>` — `component-methods.md` §3.
   *
   * The algorithm (`business-logic-model.md` §5.3):
   *
   * | # | Step |
   * |---|------|
   * | 1 | `UserRepository.findDirectReports(actor.id)` — every user whose `manager_id` is this manager |
   * | 2 | `UserRepository.findSubordinateManagers(actor.id)` — the subset whose role is `MANAGER` |
   * | 3 | Return both lists |
   *
   * **The team is one level deep.** The subordinate managers' own teams are
   * **not** traversed — the subtree does not propagate. A single query on
   * `manager_id`, not a recursive traversal (Q2's answer · `business-rules.md`
   * §1 row 9).
   *
   * **It does not filter on `is_active`.** D-P1-42 fixes that visibility is
   * unchanged by deactivation — an inactive user remains visible in the
   * manager's pending list and in decider information (`business-rules.md` §1
   * row 4).
   *
   * **Raises `ForbiddenRoleError`** when the actor is not a `MANAGER`.
   */
  async resolveTeam(actor: Actor): Promise<TeamMembership> {
    if (actor.role !== Role.MANAGER) {
      throw new ForbiddenRoleError('Only a manager has a team.');
    }

    const [directReports, subordinateManagers] = await Promise.all([
      this.users.findDirectReports(actor.id),
      this.users.findSubordinateManagers(actor.id),
    ]);

    return {
      directReports: directReports.map((user) => user.id),
      subordinateManagers: subordinateManagers.map((user) => user.id),
    };
  }

  /**
   * `assertOwns(actor, resource): void` — `component-methods.md` §3.
   *
   * **The record belonging to another user answers 404, never 403** — the
   * system does not confirm that the record exists (NFR-13 · SR-14 ·
   * SECURITY-06 · `business-rules.md` §1 row 7, §3.2).
   *
   * An `HR_OFFICER` passes: the route-role map gives the HR officer read access
   * to every employee's records (`components.md` C-2). A manager passes for
   * their own records; the **team** half of the check is the caller's, because
   * only the caller knows which record is being reached and through which
   * route — `resolveTeam` supplies the ids and the caller compares.
   */
  assertOwns(actor: Actor, resource: OwnedResource): void {
    if (actor.role === Role.HR_OFFICER) {
      return;
    }
    if (resource.ownerId !== actor.id) {
      throw new NotFoundError();
    }
  }

  /**
   * The **team** half of the ownership check, for the routes that reach a
   * record through a team rather than through ownership.
   *
   * The route-role map gives a manager `/api/manager/leave-requests` for their
   * own team and `/api/leave-requests/:id/letter` for **owner or team**
   * (`components.md` C-2). This method is the team half, and it answers the
   * same 404 as `assertOwns` so the two are indistinguishable to the caller.
   */
  assertOwnsOrInTeam(actor: Actor, resource: OwnedResource, team: TeamMembership): void {
    if (actor.role === Role.HR_OFFICER || resource.ownerId === actor.id) {
      return;
    }
    const inTeam =
      team.directReports.includes(resource.ownerId) ||
      team.subordinateManagers.includes(resource.ownerId);
    if (!inTeam) {
      throw new NotFoundError();
    }
  }
}
