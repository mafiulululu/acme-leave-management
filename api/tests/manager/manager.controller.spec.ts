import 'reflect-metadata';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { HttpStatus, RequestMethod, UnprocessableEntityException, ValidationPipe } from '@nestjs/common';
import type { ArgumentMetadata } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import type { Request } from 'express';
import { REQUIRED_ROLE, RoleGuard } from '../../src/common/guards/role.guard';
import { ManagerController } from '../../src/manager/manager.controller';
import { ManagerService } from '../../src/manager/manager.service';
import {
  ApprovalDto,
  ListTeamRequestsQueryDto,
  RejectionDto,
} from '../../src/manager/manager.dto';
import { LeaveRequestStatus, Role } from '../../src/persistence/enums';
import { Actor } from '../../src/persistence/shared-types';

/**
 * Step 6 — API Layer Unit Testing for **C-6 and its DTOs**.
 *
 * Source: `components.md` C-2, C-6 · `components.md` §5 endpoint map row C-6 ·
 * `component-methods.md` §3, §7 · `business-logic-model.md` §8, §9 ·
 * `domain-entities.md` §2–§4, §6 · `nfr-requirements.md` (NFR-07) ·
 * `aidlc-docs/construction/u-5-manager-decisions/functional-design/`.
 *
 * These are U-5's **own** unit tests, **additional to** the 261 numbered
 * checkpoint rows, which belong to U-9.
 *
 * No database is reached — the service is a stub.
 */

const MANAGER_ID = '33333333-3333-4333-8333-333333333333';
const REQUEST_ID = '22222222-2222-4222-8222-222222222222';
const OTHER_ID = '44444444-4444-4444-8444-444444444444';

const MANAGER: Actor = { id: MANAGER_ID, role: Role.MANAGER };

function requestWith(actor: Actor | undefined): Request {
  return { actor, params: {} } as unknown as Request;
}

/**
 * U-1's global pipe, configured exactly as `main.ts` configures it, **with the
 * metatype the framework supplies at the route**.
 */
function globalPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
    exceptionFactory: (errors) =>
      new UnprocessableEntityException(
        errors.map((error) => Object.values(error.constraints ?? {}).join('; ')),
      ),
  });
}

/** Run the global pipe over a value, exactly as the route's parameter binding would. */
function validate(
  value: unknown,
  metatype: new () => object,
  type: 'body' | 'query' = 'body',
): Promise<object> {
  const metadata: ArgumentMetadata = { type, metatype };
  return globalPipe().transform(value, metadata);
}

/**
 * The refusal the pipe raises for a value it will not accept.
 *
 * A resolution is a failure of the test, not a silent pass — hence the thrown
 * error rather than a resolved `undefined`.
 */
function refusalOf(
  value: unknown,
  metatype: new () => object,
  type: 'body' | 'query' = 'body',
): Promise<UnprocessableEntityException> {
  return validate(value, metatype, type).then(
    () => {
      throw new Error('the pipe accepted a value it was expected to refuse');
    },
    (error: UnprocessableEntityException) => error,
  );
}

// ------------------------------------------------------------ the DTO shapes

describe('the approve body — an optional comment, and nothing else', () => {
  it('accepts a well-formed body', async () => {
    await expect(validate({ comment: 'Approved.' }, ApprovalDto)).resolves.toBeInstanceOf(
      ApprovalDto,
    );
  });

  it('accepts an empty body — an approval may carry no comment', async () => {
    await expect(validate({}, ApprovalDto)).resolves.toBeInstanceOf(ApprovalDto);
  });

  it('declares exactly the one approved field', () => {
    expect(Object.keys(new ApprovalDto())).toEqual(['comment']);
  });

  it('refuses a comment that is not a string with 422 naming comment', async () => {
    const refusal = await refusalOf({ comment: 42 }, ApprovalDto);

    expect(refusal.getStatus()).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
    expect(JSON.stringify(refusal.getResponse())).toContain('comment');
  });

  it('refuses a body carrying a status — the decision is the route, not the body', async () => {
    await expect(
      validate({ comment: 'Approved.', status: 'APPROVED' }, ApprovalDto),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });
});

describe('the reject body — the comment is required by the service, not the pipe', () => {
  it('accepts a body with a comment', async () => {
    await expect(validate({ comment: 'Not enough cover.' }, RejectionDto)).resolves.toBeInstanceOf(
      RejectionDto,
    );
  });

  /**
   * **The pipe must NOT refuse an absent comment here.** The approved step order
   * is `findById` → team check 404 → `assertPending` 409 → `assertDecidableBy`
   * 409 → **comment check 422** → the write. A boundary DTO that refused an
   * absent comment would pre-empt that order and answer 422 where the approved
   * sequence answers 409 — for the one combination no criterion covers, an
   * already-decided request with no comment.
   */
  it('accepts an empty body — the service owns the missing-comment rule', async () => {
    await expect(validate({}, RejectionDto)).resolves.toBeInstanceOf(RejectionDto);
  });

  it('still refuses a comment that is not a string — that is a shape question', async () => {
    const refusal = await refusalOf({ comment: 42 }, RejectionDto);

    expect(refusal.getStatus()).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
    expect(JSON.stringify(refusal.getResponse())).toContain('comment');
  });
});

describe('the team list query DTO — paged, filterable, and carrying no team id', () => {
  it('accepts the approved shape and coerces the numbers', async () => {
    const result = await validate(
      { page: '2', pageSize: '50', status: 'PENDING', year: '2028' },
      ListTeamRequestsQueryDto,
      'query',
    );

    expect(result).toBeInstanceOf(ListTeamRequestsQueryDto);
    expect(result).toMatchObject({ page: 2, pageSize: 50, status: 'PENDING', year: 2028 });
  });

  it('accepts an empty query — D-CG-07 supplies the default and the maximum', async () => {
    await expect(validate({}, ListTeamRequestsQueryDto, 'query')).resolves.toBeInstanceOf(
      ListTeamRequestsQueryDto,
    );
  });

  it('refuses a query carrying a team id — the team is the actor’s alone', async () => {
    await expect(
      validate({ teamId: OTHER_ID }, ListTeamRequestsQueryDto, 'query'),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('refuses a query carrying an employee id', async () => {
    await expect(
      validate({ employeeId: OTHER_ID }, ListTeamRequestsQueryDto, 'query'),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('refuses a status outside the four', async () => {
    await expect(
      validate({ status: 'DECIDED' }, ListTeamRequestsQueryDto, 'query'),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('refuses a year outside 1…9999 — SRS §3.4', async () => {
    await expect(
      validate({ year: '0' }, ListTeamRequestsQueryDto, 'query'),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
    await expect(
      validate({ year: '10000' }, ListTeamRequestsQueryDto, 'query'),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('refuses a sort — no approved source names a sort field for this list', async () => {
    await expect(
      validate({ sortBy: 'startDate' }, ListTeamRequestsQueryDto, 'query'),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });
});

// ------------------------------------------------------------- C-6's routes

describe('C-6 — the four routes and their status codes', () => {
  function controller(overrides: Partial<Record<string, jest.Mock>> = {}) {
    const service = {
      listTeam: jest.fn().mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 }),
      getTeamRequest: jest.fn().mockResolvedValue({ id: REQUEST_ID }),
      approve: jest.fn().mockResolvedValue({ id: REQUEST_ID }),
      reject: jest.fn().mockResolvedValue({ id: REQUEST_ID }),
      ...overrides,
    };
    return {
      service,
      controller: new ManagerController(service as unknown as ManagerService),
    };
  }

  it('passes the actor and the query through to listTeam', async () => {
    const { service, controller: sut } = controller();

    await sut.listTeam(requestWith(MANAGER), { page: 2, status: LeaveRequestStatus.PENDING });

    expect(service.listTeam).toHaveBeenCalledWith(MANAGER, { page: 2, status: 'PENDING' });
  });

  it('omits a filter the caller did not supply rather than sending undefined', async () => {
    const { service, controller: sut } = controller();

    await sut.listTeam(requestWith(MANAGER), {});

    expect(service.listTeam).toHaveBeenCalledWith(MANAGER, {});
  });

  it('passes the path id to getTeamRequest', async () => {
    const { service, controller: sut } = controller();

    await sut.getTeamRequest(requestWith(MANAGER), REQUEST_ID);

    expect(service.getTeamRequest).toHaveBeenCalledWith(MANAGER, REQUEST_ID);
  });

  it('forwards an approval’s comment when one is supplied', async () => {
    const { service, controller: sut } = controller();

    await sut.approve(requestWith(MANAGER), REQUEST_ID, { comment: 'Approved.' });

    expect(service.approve).toHaveBeenCalledWith(MANAGER, REQUEST_ID, { comment: 'Approved.' });
  });

  it('forwards an approval with no comment as an empty input, not a null comment', async () => {
    const { service, controller: sut } = controller();

    await sut.approve(requestWith(MANAGER), REQUEST_ID, {});

    expect(service.approve).toHaveBeenCalledWith(MANAGER, REQUEST_ID, {});
  });

  it('forwards the rejection body unchanged — the service owns the rule', async () => {
    const { service, controller: sut } = controller();

    await sut.reject(requestWith(MANAGER), REQUEST_ID, {});

    expect(service.reject).toHaveBeenCalledWith(MANAGER, REQUEST_ID, {});
  });

  it('approve declares 200, because it changes a status and creates nothing', () => {
    expect(Reflect.getMetadata('__httpCode__', ManagerController.prototype.approve)).toBe(
      HttpStatus.OK,
    );
  });

  it('reject declares 200, because it changes a status and creates nothing', () => {
    expect(Reflect.getMetadata('__httpCode__', ManagerController.prototype.reject)).toBe(
      HttpStatus.OK,
    );
  });

  it('exposes exactly the four approved methods', () => {
    const methods = Object.getOwnPropertyNames(ManagerController.prototype).filter(
      (name) => name !== 'constructor',
    );

    expect(methods.sort()).toEqual(['approve', 'getTeamRequest', 'listTeam', 'reject']);
  });
});

// ------------------------------------------------- the route-role map and inventory

describe('the route-role map — MANAGER, and neither EMPLOYEE nor HR_OFFICER', () => {
  it('declares exactly MANAGER', () => {
    const required = Reflect.getMetadata(REQUIRED_ROLE, ManagerController) as Role[];

    expect(required).toEqual([Role.MANAGER]);
    expect(required).not.toContain(Role.EMPLOYEE);
    expect(required).not.toContain(Role.HR_OFFICER);
  });

  it('every one of the four routes declares a role, so the guard does not deny by default', () => {
    for (const name of Object.getOwnPropertyNames(ManagerController.prototype)) {
      if (name === 'constructor') {
        continue;
      }
      const handler = (ManagerController.prototype as unknown as Record<string, unknown>)[name];
      if (typeof handler !== 'function') {
        continue;
      }
      if (Reflect.getMetadata(METHOD_METADATA, handler) === undefined) {
        continue;
      }
      const required = (Reflect.getMetadata(REQUIRED_ROLE, handler) ??
        Reflect.getMetadata(REQUIRED_ROLE, ManagerController)) as Role[] | undefined;

      expect((required ?? []).length).toBeGreaterThan(0);
    }
  });

  it('RoleGuard is applied on the class, so the 401 and the 403 precede any read', () => {
    const guardsOf = (target: object) => Reflect.getMetadata('__guards__', target) as unknown[];

    expect(guardsOf(ManagerController)).toContain(RoleGuard);
  });

  /**
   * `business-logic-model.md` §9 fixes this unit's guard column as **route
   * role** for all four routes, with the team membership check in the service.
   * An ownership adapter here would also admit a record through ownership, which
   * is not the team half and is not this unit's.
   */
  it('no route carries an ownership guard — the team check lives in the service', () => {
    const guardsOf = (target: object) =>
      (Reflect.getMetadata('__guards__', target) as unknown[] | undefined) ?? [];

    for (const name of ['listTeam', 'getTeamRequest', 'approve', 'reject']) {
      const handler = (ManagerController.prototype as unknown as Record<string, object>)[name];

      expect(guardsOf(handler)).toEqual([]);
    }
  });
});

describe('the route inventory — four U-5 routes and no fifth', () => {
  const SRC = join(__dirname, '..', '..', 'src', 'manager');
  const load = createRequire(__filename);

  function declaredRoutesIn(directories: string[]): string[] {
    const files = directories.flatMap((directory) =>
      readdirSync(directory).flatMap((entry) => {
        const path = join(directory, entry);
        return statSync(path).isDirectory() ? [] : [path];
      }),
    );

    return files
      .filter((path) => readFileSync(path, 'utf8').includes('@Controller('))
      .flatMap((path) => {
        const module = load(path) as Record<string, unknown>;
        return Object.values(module).flatMap((exported) => {
          if (typeof exported !== 'function') {
            return [];
          }
          const prefix = Reflect.getMetadata(PATH_METADATA, exported) as string | undefined;
          if (prefix === undefined) {
            return [];
          }
          return Object.getOwnPropertyNames(exported.prototype).flatMap((name) => {
            if (name === 'constructor') {
              return [];
            }
            const handler = (exported.prototype as Record<string, unknown>)[name];
            if (typeof handler !== 'function') {
              return [];
            }
            const method = Reflect.getMetadata(METHOD_METADATA, handler);
            if (method === undefined) {
              return [];
            }
            const routePath = Reflect.getMetadata(PATH_METADATA, handler) as string | undefined;
            const segments = [prefix, routePath ?? '']
              .flatMap((part) => part.split('/'))
              .filter((segment) => segment !== '');
            return [`${RequestMethod[method as RequestMethod]} /api/${segments.join('/')}`];
          });
        });
      })
      .sort();
  }

  it('exposes exactly the four approved U-5 routes', () => {
    expect(declaredRoutesIn([SRC])).toEqual([
      'GET /api/manager/leave-requests',
      'GET /api/manager/leave-requests/:id',
      'POST /api/manager/leave-requests/:id/approve',
      'POST /api/manager/leave-requests/:id/reject',
    ]);
  });

  it('exposes no delete route — records are retained (INV-9)', () => {
    const routes = declaredRoutesIn([SRC]).join('\n');

    expect(routes).not.toMatch(/^DELETE/m);
  });
});
