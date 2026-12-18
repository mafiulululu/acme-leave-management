import { User } from '../../src/persistence/user.entity';
import { Role } from '../../src/persistence/enums';
import { Actor } from '../../src/persistence/shared-types';
import { IdentityService } from '../../src/identity/identity.service';
import { ForbiddenRoleError, NotFoundError } from '../../src/common/errors/domain-errors';

/**
 * Step 3 — Business Logic Unit Testing for **C-2 `IdentityService`**.
 *
 * Source: `component-methods.md` §3 · `business-logic-model.md` §5.3, §5.4 ·
 * `business-rules.md` §1 rows 7–10, §3.2, §3.3, §3.4 · `components.md` C-2 ·
 * `aidlc-docs/construction/plans/u-3-access-and-accounts-code-generation-plan.md`
 * §1.5.
 *
 * These are U-3's **own** unit tests, **additional to** the 261 numbered
 * checkpoint rows, which belong to U-9.
 *
 * **C-2 carries a "No PBT properties identified" marker** in the Register §4 —
 * *"It computes no transformation… An ownership comparison is an example-based
 * test, not a property."* This file is that example-based suite, and the marker
 * is carried forward unchanged (plan §7.2).
 */

const MANAGER_ID = '22222222-2222-4222-8222-222222222222';
const EMPLOYEE_ID = '33333333-3333-4333-8333-333333333333';
const OTHER_ID = '44444444-4444-4444-8444-444444444444';
const SUBORDINATE_MANAGER_ID = '55555555-5555-4555-8555-555555555555';

function actor(role: Role, id = MANAGER_ID): Actor {
  return { id, role };
}

function user(id: string, role: Role): User {
  return new User({
    id,
    email: `${id.slice(0, 8)}@acme.test`,
    passwordHash: 'unused',
    fullName: `User ${id.slice(0, 8)}`,
    role,
    managerId: MANAGER_ID,
    isActive: true,
    createdAt: new Date('2026-01-01T00:00:00Z'),
  });
}

/** A `UserRepository` stub exposing the two team accessors `resolveTeam` calls. */
function repositoryWith(directReports: User[], subordinateManagers: User[]) {
  return {
    findDirectReports: jest.fn().mockResolvedValue(directReports),
    findSubordinateManagers: jest.fn().mockResolvedValue(subordinateManagers),
  };
}

describe('boundary condition 9 — the team is one level deep', () => {
  it('returns directReports and subordinateManagers as id lists', async () => {
    const users = repositoryWith(
      [user(EMPLOYEE_ID, Role.EMPLOYEE), user(SUBORDINATE_MANAGER_ID, Role.MANAGER)],
      [user(SUBORDINATE_MANAGER_ID, Role.MANAGER)],
    );

    const team = await new IdentityService(users as never).resolveTeam(actor(Role.MANAGER));

    expect(team.directReports).toEqual([EMPLOYEE_ID, SUBORDINATE_MANAGER_ID]);
    expect(team.subordinateManagers).toEqual([SUBORDINATE_MANAGER_ID]);
  });

  it('resolves with a single query per accessor — never a recursive traversal', async () => {
    const users = repositoryWith([], []);

    await new IdentityService(users as never).resolveTeam(actor(Role.MANAGER));

    expect(users.findDirectReports).toHaveBeenCalledTimes(1);
    expect(users.findSubordinateManagers).toHaveBeenCalledTimes(1);
    expect(users.findDirectReports).toHaveBeenCalledWith(MANAGER_ID);
    expect(users.findSubordinateManagers).toHaveBeenCalledWith(MANAGER_ID);
  });

  it('does not traverse a subordinate manager’s own team', async () => {
    // The subordinate manager's own reports are never requested: resolveTeam
    // asks only for users whose manager_id is the acting manager.
    const users = repositoryWith([user(SUBORDINATE_MANAGER_ID, Role.MANAGER)], [
      user(SUBORDINATE_MANAGER_ID, Role.MANAGER),
    ]);

    await new IdentityService(users as never).resolveTeam(actor(Role.MANAGER));

    for (const call of users.findDirectReports.mock.calls) {
      expect(call).toEqual([MANAGER_ID]);
    }
  });

  it('returns empty lists for a manager with no reports, not an error', async () => {
    const users = repositoryWith([], []);

    const team = await new IdentityService(users as never).resolveTeam(actor(Role.MANAGER));

    expect(team).toEqual({ directReports: [], subordinateManagers: [] });
  });

  it('raises ForbiddenRoleError when the actor is not a MANAGER', async () => {
    const users = repositoryWith([], []);

    await expect(
      new IdentityService(users as never).resolveTeam(actor(Role.EMPLOYEE, EMPLOYEE_ID)),
    ).rejects.toBeInstanceOf(ForbiddenRoleError);
    await expect(
      new IdentityService(users as never).resolveTeam(actor(Role.HR_OFFICER, OTHER_ID)),
    ).rejects.toBeInstanceOf(ForbiddenRoleError);
  });
});

describe('boundary condition 4 — deactivation changes no visibility', () => {
  it('does not filter on is_active — an inactive report stays in the team', async () => {
    const inactive = new User({
      id: EMPLOYEE_ID,
      email: 'inactive@acme.test',
      passwordHash: 'unused',
      fullName: 'Inactive Report',
      role: Role.EMPLOYEE,
      managerId: MANAGER_ID,
      isActive: false,
      createdAt: new Date('2026-01-01T00:00:00Z'),
    });
    const users = repositoryWith([inactive], []);

    const team = await new IdentityService(users as never).resolveTeam(actor(Role.MANAGER));

    expect(team.directReports).toEqual([EMPLOYEE_ID]);
  });
});

describe('boundary condition 7 — another user’s record answers 404, never 403', () => {
  const service = new IdentityService(repositoryWith([], []) as never);

  it('passes when the actor owns the resource', () => {
    expect(() => service.assertOwns(actor(Role.EMPLOYEE, EMPLOYEE_ID), { ownerId: EMPLOYEE_ID })).not.toThrow();
  });

  it('raises NotFoundError — not ForbiddenRoleError — for another user’s record', () => {
    expect(() => service.assertOwns(actor(Role.EMPLOYEE, EMPLOYEE_ID), { ownerId: OTHER_ID })).toThrow(
      NotFoundError,
    );
  });

  it('raises the same NotFoundError the guard raises, so the two are indistinguishable', () => {
    const fromService = (): unknown => {
      try {
        service.assertOwns(actor(Role.EMPLOYEE, EMPLOYEE_ID), { ownerId: OTHER_ID });
        return null;
      } catch (error) {
        return error;
      }
    };

    const raised = fromService() as NotFoundError;

    expect(raised).toBeInstanceOf(NotFoundError);
    expect(raised.code).toBe('NOT_FOUND');
  });

  it('lets the HR officer read any record — the route-role map gives HR every employee', () => {
    expect(() =>
      service.assertOwns(actor(Role.HR_OFFICER, OTHER_ID), { ownerId: EMPLOYEE_ID }),
    ).not.toThrow();
  });

  it('refuses a manager another manager’s record', () => {
    expect(() => service.assertOwns(actor(Role.MANAGER, MANAGER_ID), { ownerId: OTHER_ID })).toThrow(
      NotFoundError,
    );
  });
});

describe('boundary condition 8 — the object check is two-layer', () => {
  const service = new IdentityService(repositoryWith([], []) as never);

  it('the team half passes for a direct report', () => {
    const team = { directReports: [EMPLOYEE_ID], subordinateManagers: [] };

    expect(() =>
      service.assertOwnsOrInTeam(actor(Role.MANAGER, MANAGER_ID), { ownerId: EMPLOYEE_ID }, team),
    ).not.toThrow();
  });

  it('the team half passes for a directly subordinate manager', () => {
    const team = { directReports: [], subordinateManagers: [SUBORDINATE_MANAGER_ID] };

    expect(() =>
      service.assertOwnsOrInTeam(
        actor(Role.MANAGER, MANAGER_ID),
        { ownerId: SUBORDINATE_MANAGER_ID },
        team,
      ),
    ).not.toThrow();
  });

  it('the team half answers the same 404 for a record outside the team', () => {
    const team = { directReports: [EMPLOYEE_ID], subordinateManagers: [] };

    expect(() =>
      service.assertOwnsOrInTeam(actor(Role.MANAGER, MANAGER_ID), { ownerId: OTHER_ID }, team),
    ).toThrow(NotFoundError);
  });

  it('the team half passes for the actor’s own record', () => {
    const team = { directReports: [], subordinateManagers: [] };

    expect(() =>
      service.assertOwnsOrInTeam(actor(Role.MANAGER, MANAGER_ID), { ownerId: MANAGER_ID }, team),
    ).not.toThrow();
  });

  it('the team half does not traverse — a report of a subordinate manager is not in the team', () => {
    // The subordinate manager is in the team; someone reporting to that
    // subordinate manager is not. One level deep, no propagation (Q2).
    const team = {
      directReports: [SUBORDINATE_MANAGER_ID],
      subordinateManagers: [SUBORDINATE_MANAGER_ID],
    };

    expect(() =>
      service.assertOwnsOrInTeam(actor(Role.MANAGER, MANAGER_ID), { ownerId: EMPLOYEE_ID }, team),
    ).toThrow(NotFoundError);
  });
});

describe('boundary condition 10 — manager_id required, optional or null', () => {
  it('a top manager with no reports resolves an empty team, not an error', async () => {
    const users = repositoryWith([], []);

    const team = await new IdentityService(users as never).resolveTeam(actor(Role.MANAGER));

    expect(team.directReports).toEqual([]);
    expect(team.subordinateManagers).toEqual([]);
  });
});
