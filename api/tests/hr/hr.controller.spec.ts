import 'reflect-metadata';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { HttpStatus, RequestMethod, UnprocessableEntityException, ValidationPipe } from '@nestjs/common';
import type { ArgumentMetadata } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import type { Request } from 'express';
import { REQUIRED_ROLE, RoleGuard } from '../../src/common/guards/role.guard';
import { HrController } from '../../src/hr/hr.controller';
import { ListAllBalancesQueryDto, ListAllRequestsQueryDto } from '../../src/hr/hr.dto';
import { HrService } from '../../src/hr/hr.service';
import { LeaveRequestStatus, Role } from '../../src/persistence/enums';
import { Actor } from '../../src/persistence/shared-types';

/**
 * Step 6 — API Layer Unit Testing for **C-7 and its DTOs**.
 *
 * Source: `components.md` C-2, C-7 · `components.md` §5 endpoint map row C-7 ·
 * `component-methods.md` §3, §8 · `business-logic-model.md` §1, §5, §8, §10 ·
 * `domain-entities.md` §5, §8 · `business-rules.md` §1, §2, §3 ·
 * `nfr-requirements.md` (NFR-07) ·
 * `aidlc-docs/construction/u-6-hr-records/functional-design/`.
 *
 * These are U-6's **own** unit tests, **additional to** the 261 numbered
 * checkpoint rows, which belong to U-9.
 *
 * No database is reached — the service is a stub.
 */

const HR_ID = '66666666-6666-4666-8666-666666666666';
const EMPLOYEE_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_ID = '44444444-4444-4444-8444-444444444444';
const REQUEST_ID = '22222222-2222-4222-8222-222222222222';
const ANNUAL_ID = 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa';

const HR: Actor = { id: HR_ID, role: Role.HR_OFFICER };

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

describe('the HR request list query — the one query in the system that carries an employee id', () => {
  it('accepts the approved shape and coerces the numbers', async () => {
    const result = await validate(
      {
        page: '2',
        pageSize: '50',
        employeeId: EMPLOYEE_ID,
        status: 'PENDING',
        year: '2028',
        leaveTypeId: ANNUAL_ID,
      },
      ListAllRequestsQueryDto,
      'query',
    );

    expect(result).toBeInstanceOf(ListAllRequestsQueryDto);
    expect(result).toMatchObject({
      page: 2,
      pageSize: 50,
      employeeId: EMPLOYEE_ID,
      status: 'PENDING',
      year: 2028,
      leaveTypeId: ANNUAL_ID,
    });
  });

  it('accepts an empty query — D-CG-07 supplies the default and the maximum', async () => {
    await expect(validate({}, ListAllRequestsQueryDto, 'query')).resolves.toBeInstanceOf(
      ListAllRequestsQueryDto,
    );
  });

  it('declares exactly the six approved fields', () => {
    expect(Object.keys(new ListAllRequestsQueryDto()).sort()).toEqual([
      'employeeId',
      'leaveTypeId',
      'page',
      'pageSize',
      'status',
      'year',
    ]);
  });

  it('refuses an employee id that is not a uuid with 422 naming employee_id', async () => {
    const refusal = await refusalOf({ employeeId: 'not-a-uuid' }, ListAllRequestsQueryDto, 'query');

    expect(refusal.getStatus()).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
    expect(JSON.stringify(refusal.getResponse())).toContain('employee_id');
  });

  it('refuses a leave type id that is not a uuid with 422 naming leave_type_id', async () => {
    const refusal = await refusalOf(
      { leaveTypeId: 'not-a-uuid' },
      ListAllRequestsQueryDto,
      'query',
    );

    expect(refusal.getStatus()).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
    expect(JSON.stringify(refusal.getResponse())).toContain('leave_type_id');
  });

  it('refuses a status outside the four', async () => {
    await expect(
      validate({ status: 'DECIDED' }, ListAllRequestsQueryDto, 'query'),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('refuses a year outside 1…9999 — SRS §3.4', async () => {
    await expect(
      validate({ year: '0' }, ListAllRequestsQueryDto, 'query'),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
    await expect(
      validate({ year: '10000' }, ListAllRequestsQueryDto, 'query'),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('refuses a sort — no approved source names a sort field for this list', async () => {
    await expect(
      validate({ sortBy: 'startDate' }, ListAllRequestsQueryDto, 'query'),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('refuses a team id — that is U-5’s surface, not this one', async () => {
    await expect(
      validate({ teamId: OTHER_ID }, ListAllRequestsQueryDto, 'query'),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });
});

describe('the HR balance list query — four fields and no fifth', () => {
  it('accepts the approved shape and coerces the numbers', async () => {
    const result = await validate(
      { page: '2', pageSize: '50', employeeId: EMPLOYEE_ID, year: '2028' },
      ListAllBalancesQueryDto,
      'query',
    );

    expect(result).toBeInstanceOf(ListAllBalancesQueryDto);
    expect(result).toMatchObject({ page: 2, pageSize: 50, employeeId: EMPLOYEE_ID, year: 2028 });
  });

  it('accepts an empty query', async () => {
    await expect(validate({}, ListAllBalancesQueryDto, 'query')).resolves.toBeInstanceOf(
      ListAllBalancesQueryDto,
    );
  });

  it('declares exactly the four approved fields', () => {
    expect(Object.keys(new ListAllBalancesQueryDto()).sort()).toEqual([
      'employeeId',
      'page',
      'pageSize',
      'year',
    ]);
  });

  it('refuses a leave type id — no approved source exposes one here', async () => {
    await expect(
      validate({ leaveTypeId: ANNUAL_ID }, ListAllBalancesQueryDto, 'query'),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('refuses a status — a balance carries no status', async () => {
    await expect(
      validate({ status: 'PENDING' }, ListAllBalancesQueryDto, 'query'),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('refuses an employee id that is not a uuid with 422 naming employee_id', async () => {
    const refusal = await refusalOf({ employeeId: 'not-a-uuid' }, ListAllBalancesQueryDto, 'query');

    expect(refusal.getStatus()).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
    expect(JSON.stringify(refusal.getResponse())).toContain('employee_id');
  });

  it('refuses a sort — the repository orders by leaveYear DESC fixed', async () => {
    await expect(
      validate({ sortBy: 'leaveYear' }, ListAllBalancesQueryDto, 'query'),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });
});

// ------------------------------------------------------------- C-7's routes

describe('C-7 — the three routes and their status codes', () => {
  function controller(overrides: Partial<Record<string, jest.Mock>> = {}) {
    const service = {
      listAllRequests: jest.fn().mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 }),
      listAllBalances: jest.fn().mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 }),
      getAnyRequest: jest.fn().mockResolvedValue({ id: REQUEST_ID }),
      ...overrides,
    };
    return {
      service,
      controller: new HrController(service as unknown as HrService),
    };
  }

  it('passes the actor and the query through to listAllRequests', async () => {
    const { service, controller: sut } = controller();

    await sut.listAllRequests(requestWith(HR), {
      page: 2,
      status: LeaveRequestStatus.PENDING,
    });

    expect(service.listAllRequests).toHaveBeenCalledWith(HR, { page: 2, status: 'PENDING' });
  });

  it('omits a filter the caller did not supply rather than sending undefined', async () => {
    const { service, controller: sut } = controller();

    await sut.listAllRequests(requestWith(HR), {});

    expect(service.listAllRequests).toHaveBeenCalledWith(HR, {});
  });

  it('passes the path id to getAnyRequest', async () => {
    const { service, controller: sut } = controller();

    await sut.getAnyRequest(requestWith(HR), REQUEST_ID);

    expect(service.getAnyRequest).toHaveBeenCalledWith(HR, REQUEST_ID);
  });

  it('passes the actor and the query through to listAllBalances', async () => {
    const { service, controller: sut } = controller();

    await sut.listAllBalances(requestWith(HR), { employeeId: EMPLOYEE_ID });

    expect(service.listAllBalances).toHaveBeenCalledWith(HR, { employeeId: EMPLOYEE_ID });
  });

  it('exposes exactly the three approved methods', () => {
    const methods = Object.getOwnPropertyNames(HrController.prototype).filter(
      (name) => name !== 'constructor',
    );

    expect(methods.sort()).toEqual(['getAnyRequest', 'listAllBalances', 'listAllRequests']);
  });

  it('every route is a GET — the HR surface exposes no write route at all', () => {
    for (const name of ['listAllRequests', 'getAnyRequest', 'listAllBalances']) {
      const handler = (HrController.prototype as unknown as Record<string, object>)[name];

      expect(Reflect.getMetadata(METHOD_METADATA, handler)).toBe(RequestMethod.GET);
    }
  });
});

// ------------------------------------------------- the route-role map and inventory

describe('the route-role map — HR_OFFICER, and neither EMPLOYEE nor MANAGER', () => {
  it('declares exactly HR_OFFICER', () => {
    const required = Reflect.getMetadata(REQUIRED_ROLE, HrController) as Role[];

    expect(required).toEqual([Role.HR_OFFICER]);
    expect(required).not.toContain(Role.EMPLOYEE);
    expect(required).not.toContain(Role.MANAGER);
  });

  it('every one of the three routes declares a role, so the guard does not deny by default', () => {
    for (const name of Object.getOwnPropertyNames(HrController.prototype)) {
      if (name === 'constructor') {
        continue;
      }
      const handler = (HrController.prototype as unknown as Record<string, unknown>)[name];
      if (typeof handler !== 'function') {
        continue;
      }
      if (Reflect.getMetadata(METHOD_METADATA, handler) === undefined) {
        continue;
      }
      const required = (Reflect.getMetadata(REQUIRED_ROLE, handler) ??
        Reflect.getMetadata(REQUIRED_ROLE, HrController)) as Role[] | undefined;

      expect((required ?? []).length).toBeGreaterThan(0);
    }
  });

  it('RoleGuard is applied on the class, so the 401 and the 403 precede any read', () => {
    const guardsOf = (target: object) => Reflect.getMetadata('__guards__', target) as unknown[];

    expect(guardsOf(HrController)).toContain(RoleGuard);
  });

  /**
   * `business-logic-model.md` §10 fixes this unit's guard column as **route
   * role** for all three routes, and the service check as **not needed** — the
   * role itself is the authorisation (SR-16). This is the only unit in the nine
   * whose object-level check is uniformly absent.
   */
  it('no route carries an ownership guard — the role is the authorisation', () => {
    const guardsOf = (target: object) =>
      (Reflect.getMetadata('__guards__', target) as unknown[] | undefined) ?? [];

    for (const name of ['listAllRequests', 'getAnyRequest', 'listAllBalances']) {
      const handler = (HrController.prototype as unknown as Record<string, object>)[name];

      expect(guardsOf(handler)).toEqual([]);
    }
  });
});

describe('the route inventory — three U-6 routes and no fourth', () => {
  const SRC = join(__dirname, '..', '..', 'src', 'hr');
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

  it('exposes exactly the three approved U-6 routes', () => {
    expect(declaredRoutesIn([SRC])).toEqual([
      'GET /api/hr/balances',
      'GET /api/hr/leave-requests',
      'GET /api/hr/leave-requests/:id',
    ]);
  });

  it('exposes no write route — the HR officer has no approval authority (D-P1-39)', () => {
    const routes = declaredRoutesIn([SRC]).join('\n');

    expect(routes).not.toMatch(/^(POST|PUT|PATCH|DELETE)/m);
  });

  it('exposes no letter route — the HR access does not extend to letters (D-P1-15)', () => {
    const routes = declaredRoutesIn([SRC]).join('\n');

    expect(routes).not.toMatch(/letter/);
  });

  it('exposes no delete route — records are retained (INV-9)', () => {
    const routes = declaredRoutesIn([SRC]).join('\n');

    expect(routes).not.toMatch(/^DELETE/m);
  });
});
