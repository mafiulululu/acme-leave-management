import 'reflect-metadata';
import { createHmac } from 'node:crypto';
import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import {
  AuthenticatedRequest,
  IS_PUBLIC,
  Public,
  REQUIRED_ROLE,
  RequireRole,
  RoleGuard,
} from '../../src/common/guards/role.guard';
import { ID_PARAM, OwnableRequest, OwnershipGuard } from '../../src/common/guards/ownership.guard';
import { ForbiddenRoleError, NotFoundError, UnauthenticatedError } from '../../src/common/errors/domain-errors';
import { issue } from '../../src/auth/token';
import { Role } from '../../src/persistence/enums';
import { Actor, UserId } from '../../src/persistence/shared-types';
import type { OwnedResource } from '../../src/identity/identity.service';

/**
 * Step 6 — API Layer Unit Testing for **C-2's two guards**.
 *
 * Source: `components.md` C-2 · `component-methods.md` §3 ·
 * `business-logic-model.md` §5.1, §5.2 · `business-rules.md` §1 rows 6, 7, 8,
 * §3.1, §3.2 · `nfr-requirements.md` §5.4 (SECURITY-06, SECURITY-08) ·
 * `aidlc-docs/construction/plans/u-3-access-and-accounts-code-generation-plan.md`
 * §1.5, §2.2 row 16.
 *
 * These are U-3's **own** unit tests, **additional to** the 261 numbered
 * checkpoint rows, which belong to U-9.
 *
 * **Boundary condition owned here:** 6 — the check is server-side and denies by
 * default. Row 5 (the cookie contract) is the controller suite's; rows 7 and 8
 * are exercised here on the guard half, and again on the service half by
 * `identity.service.spec.ts`.
 *
 * **C-2 carries a "No PBT properties identified" marker** in the Register §4 —
 * an ownership comparison is an example-based test, not a property. This file
 * is that example-based suite.
 */

const SECRET = 'unit-test-secret-not-a-real-credential';
const ISSUER = 'https://leave.acme.test';
const AUDIENCE = 'https://leave.acme.test/api';
const LIFETIME_SECONDS = 3600;

const EMPLOYEE_ID = '11111111-1111-4111-8111-111111111111';
const MANAGER_ID = '22222222-2222-4222-8222-222222222222';
const OTHER_ID = '44444444-4444-4444-8444-444444444444';

const TOKEN_OPTIONS = {
  secret: SECRET,
  issuer: ISSUER,
  audience: AUDIENCE,
  lifetimeSeconds: LIFETIME_SECONDS,
};

beforeEach(() => {
  process.env.AUTH_TOKEN_SECRET = SECRET;
  process.env.AUTH_TOKEN_ISSUER = ISSUER;
  process.env.AUTH_TOKEN_AUDIENCE = AUDIENCE;
  delete process.env.AUTH_COOKIE_NAME;
  delete process.env.AUTH_COOKIE_DOMAIN;
});

afterEach(() => {
  delete process.env.AUTH_TOKEN_SECRET;
  delete process.env.AUTH_TOKEN_ISSUER;
  delete process.env.AUTH_TOKEN_AUDIENCE;
  delete process.env.AUTH_COOKIE_NAME;
  delete process.env.AUTH_COOKIE_DOMAIN;
});

/** A token the verifier accepts, for the account described. */
function tokenFor(id: UserId, role: Role, lifetimeSeconds = LIFETIME_SECONDS): string {
  return issue({ id, role, fullName: `User ${id.slice(0, 8)}` }, { ...TOKEN_OPTIONS, lifetimeSeconds })
    .token;
}

/** base64url without padding, as `token.ts` encodes. */
function encode(value: string): string {
  return Buffer.from(value, 'utf8').toString('base64url');
}

/**
 * Build a token with an **arbitrary header or claim set**, correctly signed, so
 * the tests below reach the checks that run *after* the signature comparison.
 */
function forgedToken(header: unknown, claims: Record<string, unknown>): string {
  const signingInput = `${encode(JSON.stringify(header))}.${encode(JSON.stringify(claims))}`;
  const signature = createHmac('sha256', SECRET).update(signingInput).digest('base64url');
  return `${signingInput}.${signature}`;
}

function requestWith(headers: Record<string, string>): AuthenticatedRequest {
  return { headers } as unknown as AuthenticatedRequest;
}

/** A request carrying the credential in the cookie the API actually issues. */
function requestWithCookie(token: string): AuthenticatedRequest {
  return requestWith({ cookie: `access_token=${token}` });
}

class Routes {
  @RequireRole(Role.MANAGER)
  managerOnly(): void {}

  @RequireRole(Role.HR_OFFICER)
  hrOnly(): void {}

  @RequireRole(Role.EMPLOYEE, Role.MANAGER, Role.HR_OFFICER)
  anyRole(): void {}

  undeclared(): void {}

  @Public()
  open(): void {}
}

@RequireRole(Role.HR_OFFICER)
class HrRoutes {
  inheritsTheClassRole(): void {}

  @RequireRole(Role.MANAGER)
  overridesTheClassRole(): void {}
}

function contextFor(handler: (...args: never[]) => unknown, cls: unknown = Routes): ExecutionContext {
  return {
    switchToHttp: () => ({ getRequest: () => current }),
    getHandler: () => handler,
    getClass: () => cls,
  } as unknown as ExecutionContext;
}

let current: AuthenticatedRequest = requestWith({});

function activate(handler: (...args: never[]) => unknown, cls?: unknown): boolean {
  return new RoleGuard(new Reflector()).canActivate(contextFor(handler, cls));
}

describe('RoleGuard — step 1, authenticate', () => {
  it('admits a public route with no credential at all', () => {
    current = requestWith({});

    expect(activate(Routes.prototype.open)).toBe(true);
  });

  it('attaches no actor on a public route — no actor was established', () => {
    current = requestWith({});

    activate(Routes.prototype.open);

    expect(current.actor).toBeUndefined();
  });

  it('refuses a route with no credential', () => {
    current = requestWith({});

    expect(() => activate(Routes.prototype.anyRole)).toThrow(UnauthenticatedError);
  });

  it('refuses a malformed credential with the same error as no credential', () => {
    current = requestWithCookie('not-a-token');

    expect(() => activate(Routes.prototype.anyRole)).toThrow(UnauthenticatedError);
  });

  it('refuses a credential whose signature was tampered with', () => {
    const token = tokenFor(EMPLOYEE_ID, Role.EMPLOYEE);
    current = requestWithCookie(`${token.slice(0, -1)}${token.endsWith('A') ? 'B' : 'A'}`);

    expect(() => activate(Routes.prototype.anyRole)).toThrow(UnauthenticatedError);
  });

  it('refuses an expired credential', () => {
    current = requestWithCookie(tokenFor(EMPLOYEE_ID, Role.EMPLOYEE, -10));

    expect(() => activate(Routes.prototype.anyRole)).toThrow(UnauthenticatedError);
  });

  it('refuses a credential signed for a different issuer', () => {
    current = requestWithCookie(
      issue(
        { id: EMPLOYEE_ID, role: Role.EMPLOYEE, fullName: 'Rina Akter' },
        { ...TOKEN_OPTIONS, issuer: 'https://someone-else.test' },
      ).token,
    );

    expect(() => activate(Routes.prototype.anyRole)).toThrow(UnauthenticatedError);
  });

  it('refuses a credential signed for a different audience', () => {
    current = requestWithCookie(
      issue(
        { id: EMPLOYEE_ID, role: Role.EMPLOYEE, fullName: 'Rina Akter' },
        { ...TOKEN_OPTIONS, audience: 'https://someone-else.test/api' },
      ).token,
    );

    expect(() => activate(Routes.prototype.anyRole)).toThrow(UnauthenticatedError);
  });

  it('refuses an alg:none credential even when the signature is valid', () => {
    const now = Math.floor(Date.now() / 1000);
    current = requestWithCookie(
      forgedToken(
        { alg: 'none', typ: 'JWT' },
        {
          sub: EMPLOYEE_ID,
          role: Role.HR_OFFICER,
          fullName: 'Rina Akter',
          iat: now,
          exp: now + LIFETIME_SECONDS,
          iss: ISSUER,
          aud: AUDIENCE,
        },
      ),
    );

    expect(() => activate(Routes.prototype.anyRole)).toThrow(UnauthenticatedError);
  });

  it('refuses a credential whose role is not one of the three', () => {
    const now = Math.floor(Date.now() / 1000);
    current = requestWithCookie(
      forgedToken(
        { alg: 'HS256', typ: 'JWT' },
        {
          sub: EMPLOYEE_ID,
          role: 'ADMIN',
          fullName: 'Rina Akter',
          iat: now,
          exp: now + LIFETIME_SECONDS,
          iss: ISSUER,
          aud: AUDIENCE,
        },
      ),
    );

    expect(() => activate(Routes.prototype.anyRole)).toThrow(UnauthenticatedError);
  });

  it('answers the same refusal for every failure — the caller learns nothing about which', () => {
    const refusals: string[] = [];
    const expired = tokenFor(EMPLOYEE_ID, Role.EMPLOYEE, -10);

    const presented: Record<string, string>[] = [
      {},
      { cookie: 'access_token=not-a-token' },
      { cookie: `access_token=${expired}` },
    ];

    for (const headers of presented) {
      current = requestWith(headers);
      try {
        activate(Routes.prototype.anyRole);
        refusals.push('admitted');
      } catch (error) {
        refusals.push((error as Error).constructor.name);
      }
    }

    expect(new Set(refusals)).toEqual(new Set(['UnauthenticatedError']));
  });

  it('reads the credential from the cookie the API issues', () => {
    current = requestWithCookie(tokenFor(EMPLOYEE_ID, Role.EMPLOYEE));

    expect(activate(Routes.prototype.anyRole)).toBe(true);
  });

  it('falls back to an Authorization: Bearer header when no cookie is present', () => {
    current = requestWith({ authorization: `Bearer ${tokenFor(EMPLOYEE_ID, Role.EMPLOYEE)}` });

    expect(activate(Routes.prototype.anyRole)).toBe(true);
  });

  it('prefers the cookie when both are presented', () => {
    current = requestWith({
      cookie: `access_token=${tokenFor(EMPLOYEE_ID, Role.EMPLOYEE)}`,
      authorization: `Bearer ${tokenFor(OTHER_ID, Role.HR_OFFICER)}`,
    });

    activate(Routes.prototype.anyRole);

    expect(current.actor).toEqual({ id: EMPLOYEE_ID, role: Role.EMPLOYEE });
  });

  it('refuses an empty Bearer value rather than admitting a blank credential', () => {
    current = requestWith({ authorization: 'Bearer   ' });

    expect(() => activate(Routes.prototype.anyRole)).toThrow(UnauthenticatedError);
  });

  it('reads the configured cookie name, not a hardcoded one', () => {
    process.env.AUTH_COOKIE_NAME = 'acme_session';
    current = requestWith({ cookie: `acme_session=${tokenFor(EMPLOYEE_ID, Role.EMPLOYEE)}` });

    expect(activate(Routes.prototype.anyRole)).toBe(true);
  });

  it('refuses to construct without a token secret — no default credential', () => {
    delete process.env.AUTH_TOKEN_SECRET;

    expect(() => new RoleGuard(new Reflector())).toThrow(/AUTH_TOKEN_SECRET is not set/);
  });
});

describe('RoleGuard — steps 2 to 4, the role check', () => {
  it('attaches the actor the token names', () => {
    current = requestWithCookie(tokenFor(MANAGER_ID, Role.MANAGER));

    activate(Routes.prototype.anyRole);

    expect(current.actor).toEqual({ id: MANAGER_ID, role: Role.MANAGER });
  });

  it('admits a role the route declares', () => {
    current = requestWithCookie(tokenFor(MANAGER_ID, Role.MANAGER));

    expect(activate(Routes.prototype.managerOnly)).toBe(true);
  });

  it('refuses a valid token whose role the route does not declare — 403, not 401', () => {
    current = requestWithCookie(tokenFor(EMPLOYEE_ID, Role.EMPLOYEE));

    expect(() => activate(Routes.prototype.managerOnly)).toThrow(ForbiddenRoleError);
  });

  it('refuses an HR officer on a manager-only route', () => {
    current = requestWithCookie(tokenFor(OTHER_ID, Role.HR_OFFICER));

    expect(() => activate(Routes.prototype.managerOnly)).toThrow(ForbiddenRoleError);
  });

  it('admits all three roles where all three are declared', () => {
    for (const role of [Role.EMPLOYEE, Role.MANAGER, Role.HR_OFFICER]) {
      current = requestWithCookie(tokenFor(EMPLOYEE_ID, role));

      expect(activate(Routes.prototype.anyRole)).toBe(true);
    }
  });

  it('denies by default — a route declaring no role is refused', () => {
    current = requestWithCookie(tokenFor(EMPLOYEE_ID, Role.EMPLOYEE));

    expect(() => activate(Routes.prototype.undeclared)).toThrow(ForbiddenRoleError);
  });

  it('denies by default — a route declaring an empty role list is refused', () => {
    class EmptyRoutes {
      @RequireRole()
      noRoles(): void {}
    }
    current = requestWithCookie(tokenFor(EMPLOYEE_ID, Role.EMPLOYEE));

    expect(() => activate(EmptyRoutes.prototype.noRoles, EmptyRoutes)).toThrow(ForbiddenRoleError);
  });

  it('reads the class role when the handler declares none', () => {
    current = requestWithCookie(tokenFor(OTHER_ID, Role.HR_OFFICER));

    expect(activate(HrRoutes.prototype.inheritsTheClassRole, HrRoutes)).toBe(true);
  });

  it('lets the handler role override the class role', () => {
    current = requestWithCookie(tokenFor(OTHER_ID, Role.HR_OFFICER));

    expect(() => activate(HrRoutes.prototype.overridesTheClassRole, HrRoutes)).toThrow(
      ForbiddenRoleError,
    );
  });

  it('authenticates before checking the role — a caller with no credential never learns the role was wrong', () => {
    current = requestWith({});

    // A manager-only route with no credential answers 401, not 403.
    expect(() => activate(Routes.prototype.managerOnly)).toThrow(UnauthenticatedError);
  });

  it('carries the fixed guard order 401 → 403', () => {
    const guard = new RoleGuard(new Reflector());
    const order: string[] = [];

    current = requestWith({});
    try {
      guard.canActivate(contextFor(Routes.prototype.managerOnly));
    } catch (error) {
      order.push((error as Error).constructor.name);
    }

    current = requestWithCookie(tokenFor(EMPLOYEE_ID, Role.EMPLOYEE));
    try {
      guard.canActivate(contextFor(Routes.prototype.managerOnly));
    } catch (error) {
      order.push((error as Error).constructor.name);
    }

    expect(order).toEqual(['UnauthenticatedError', 'ForbiddenRoleError']);
  });

  it('uses the two metadata keys the guards share', () => {
    expect(REQUIRED_ROLE).toBe('requiredRole');
    expect(IS_PUBLIC).toBe('isPublic');
  });
});

describe('OwnershipGuard — 404, never 403', () => {
  const guard = new OwnershipGuard();

  function ownable(actor: Actor | undefined, id: string | undefined): OwnableRequest {
    return { actor, params: id === undefined ? {} : { [ID_PARAM]: id } };
  }

  const RECORD: OwnedResource = { ownerId: EMPLOYEE_ID };

  it('reads the id from the route parameter named id', () => {
    expect(ID_PARAM).toBe('id');
  });

  it('returns the resource to its owner', async () => {
    await expect(
      guard.resolveOwner(
        ownable({ id: EMPLOYEE_ID, role: Role.EMPLOYEE }, 'record-1'),
        async () => RECORD,
      ),
    ).resolves.toBe(RECORD);
  });

  it('returns the resource to an HR officer without an ownership comparison', async () => {
    await expect(
      guard.resolveOwner(
        ownable({ id: OTHER_ID, role: Role.HR_OFFICER }, 'record-1'),
        async () => RECORD,
      ),
    ).resolves.toBe(RECORD);
  });

  it('returns the resource when the owner is in the actor’s team', async () => {
    await expect(
      guard.resolveOwner(
        ownable({ id: MANAGER_ID, role: Role.MANAGER }, 'record-1'),
        async () => RECORD,
        [EMPLOYEE_ID],
      ),
    ).resolves.toBe(RECORD);
  });

  it('passes the id the caller supplied to the loader', async () => {
    const load = jest.fn().mockResolvedValue(RECORD);

    await guard.resolveOwner(ownable({ id: EMPLOYEE_ID, role: Role.EMPLOYEE }, 'record-1'), load);

    expect(load).toHaveBeenCalledWith('record-1');
  });

  it('answers 404 when the record does not exist', async () => {
    await expect(
      guard.resolveOwner(ownable({ id: EMPLOYEE_ID, role: Role.EMPLOYEE }, 'record-1'), async () => null),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('answers 404 when the record belongs to someone outside the team', async () => {
    await expect(
      guard.resolveOwner(
        ownable({ id: MANAGER_ID, role: Role.MANAGER }, 'record-1'),
        async () => RECORD,
        [OTHER_ID],
      ),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('answers 404 when no id is supplied', async () => {
    await expect(
      guard.resolveOwner(ownable({ id: EMPLOYEE_ID, role: Role.EMPLOYEE }, undefined), async () => RECORD),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('answers 404 when the id is blank', async () => {
    await expect(
      guard.resolveOwner(ownable({ id: EMPLOYEE_ID, role: Role.EMPLOYEE }, '   '), async () => RECORD),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('answers 404 when no actor is attached, so the refusal never confirms the record exists', async () => {
    await expect(
      guard.resolveOwner(ownable(undefined, 'record-1'), async () => RECORD),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('never answers 403 — the existence of another user’s record is not confirmed', async () => {
    const refusals: string[] = [];

    for (const load of [async () => null, async () => RECORD]) {
      try {
        await guard.resolveOwner(ownable({ id: MANAGER_ID, role: Role.MANAGER }, 'record-1'), load);
        refusals.push('admitted');
      } catch (error) {
        refusals.push(`${(error as Error).constructor.name}|${(error as NotFoundError).code}`);
      }
    }

    expect(new Set(refusals)).toEqual(new Set(['NotFoundError|NOT_FOUND']));
  });

  it('defaults the team to empty, so an undeclared team admits nobody', async () => {
    await expect(
      guard.resolveOwner(
        ownable({ id: MANAGER_ID, role: Role.MANAGER }, 'record-1'),
        async () => RECORD,
      ),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('does not read the request beyond the actor and the id parameter', async () => {
    // The guard owns no record and no repository; the loader is the owning
    // unit's, and nothing else about the request may influence the answer.
    const request = ownable({ id: EMPLOYEE_ID, role: Role.EMPLOYEE }, 'record-1') as OwnableRequest & {
      body?: unknown;
      query?: unknown;
    };
    request.body = { ownerId: OTHER_ID };
    request.query = { ownerId: OTHER_ID };

    await expect(guard.resolveOwner(request, async () => RECORD)).resolves.toBe(RECORD);
  });
});

describe('the guard files sit where components.md fixes them', () => {
  it('are the two fixed paths, and the request type the role guard attaches to is exported', () => {
    expect(typeof RoleGuard).toBe('function');
    expect(typeof OwnershipGuard).toBe('function');

    const request: AuthenticatedRequest = { headers: {} } as unknown as Request;
    expect(request.actor).toBeUndefined();
  });
});
