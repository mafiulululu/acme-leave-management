import { Injectable } from '@nestjs/common';
import { NotFoundError } from '../errors/domain-errors';
import { Actor, UserId } from '../../persistence/shared-types';
import { Role } from '../../persistence/enums';
import { OwnedResource } from '../../identity/identity.service';

/**
 * C-2 — `OwnershipGuard.resolveOwner(request): Promise<OwnedResource>`.
 *
 * **The file path is fixed** by `components.md`: `common/guards/ownership.guard.ts`
 * (`unit-of-work.md` §5.3).
 *
 * Source: `component-methods.md` §3 · `business-logic-model.md` §5.2 ·
 * `business-rules.md` §1 rows 7, 8, §3.2 · `domain-entities.md` §1.3, §6.2.
 *
 * **The record belonging to another user answers 404, never 403** — the system
 * does not confirm that the record exists (NFR-13 · SR-14 · SECURITY-06). The
 * two conditions are deliberately indistinguishable to the caller:
 *
 * | Condition | Answer |
 * |-----------|--------|
 * | The record does not exist | **404** |
 * | The actor may not see it | **404** — the same error, the same message |
 *
 * **The guard half and the service half are the user's Q1 answer — "Both".**
 * This class is the guard half: it keeps a caller who guesses an id away from
 * the business rules. `IdentityService.assertOwns` is the service half, and it
 * is the one that cannot be skipped, because it runs immediately before the
 * write (`business-logic-model.md` §5.4).
 *
 * **U-3 owns no request entity and no repository for one.** This guard
 * therefore resolves ownership from the route's own parameters — the id the
 * caller supplied — and delegates the *record lookup* to the unit that owns the
 * record. The resolution below is the shape the guard establishes; each owning
 * unit supplies its own loader, and the guard raises 404 whenever the loader
 * finds nothing or the actor may not see it.
 */

/** The route parameter carrying the record's id. */
export const ID_PARAM = 'id';

/**
 * A loader that reads the record's owner for an id — supplied by the unit that
 * owns the record. Returning `null` means the record does not exist, which the
 * guard turns into the same 404 as "the actor may not see it".
 */
export type OwnerLoader = (id: string) => Promise<OwnedResource | null>;

/**
 * The request shape this guard reads.
 *
 * Deliberately **not** `extends Request`: Express types `params` as
 * `ParamsDictionary` (`string`), and an id this guard must treat as possibly
 * absent is `string | undefined`. A structural interface keeps the guard
 * readable from an Express request while letting the id be absent.
 */
export interface OwnableRequest {
  actor?: Actor;
  params: Record<string, string | undefined>;
}

@Injectable()
export class OwnershipGuard {
  /**
   * `resolveOwner(request): Promise<OwnedResource>` — `component-methods.md` §3.
   *
   * The actor is read from the request, where `RoleGuard` attached it. **The
   * guard order is 401 → 403 → 403** (`business-rules.md` §3.1), so by the time
   * this runs the caller is authenticated and the role is already right; only
   * the object-level question is left.
   *
   * An `HR_OFFICER` passes without an ownership comparison — the route-role map
   * gives the HR officer read access to every employee's records
   * (`components.md` C-2).
   */
  async resolveOwner(
    request: OwnableRequest,
    load: OwnerLoader,
    teamIds: readonly UserId[] = [],
  ): Promise<OwnedResource> {
    const actor = request.actor;
    if (actor === undefined) {
      // The guard order means this cannot happen on a guarded route. Raising
      // 404 rather than 401 keeps the refusal indistinguishable from the
      // object-level one, and never confirms that the record exists.
      throw new NotFoundError();
    }

    const id = request.params[ID_PARAM];
    if (id === undefined || id.trim() === '') {
      throw new NotFoundError();
    }

    const resource = await load(id);
    if (resource === null) {
      throw new NotFoundError();
    }

    if (actor.role === Role.HR_OFFICER || resource.ownerId === actor.id) {
      return resource;
    }

    if (teamIds.includes(resource.ownerId)) {
      return resource;
    }

    // The record exists but the actor may not see it. The answer is the same
    // 404 as "it does not exist", so the caller cannot tell the two apart.
    throw new NotFoundError();
  }
}
