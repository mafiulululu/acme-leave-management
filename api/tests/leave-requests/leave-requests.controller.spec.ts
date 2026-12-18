import 'reflect-metadata';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { HttpStatus, RequestMethod, UnprocessableEntityException, ValidationPipe } from '@nestjs/common';
import type { ArgumentMetadata, ExecutionContext } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import type { Request } from 'express';
import { BalancesController } from '../../src/balances/balances.controller';
import { ListBalancesQueryDto } from '../../src/balances/balance-query.dto';
import { EmployeeBalancesService } from '../../src/balances/employee-balances.service';
import { OwnershipGuard } from '../../src/common/guards/ownership.guard';
import { REQUIRED_ROLE, RoleGuard } from '../../src/common/guards/role.guard';
import { NotFoundError } from '../../src/common/errors/domain-errors';
import { EmployeeRequestsService } from '../../src/leave-requests/employee-requests.service';
import {
  ListLeaveRequestsQueryDto,
  PreviewLeaveRequestDto,
  SubmitLeaveRequestDto,
  isRealIsoDate,
} from '../../src/leave-requests/leave-request.dto';
import { LeaveRequestOwnershipGuard } from '../../src/leave-requests/leave-request-ownership.guard';
import { LeaveRequestsController } from '../../src/leave-requests/leave-requests.controller';
import { LeaveRequestStatus, Role } from '../../src/persistence/enums';
import { Actor } from '../../src/persistence/shared-types';

/**
 * Step 6 — API Layer Unit Testing for **C-4, C-5, the ownership adapter and the
 * DTOs**.
 *
 * Source: `components.md` C-2, C-4, C-5 · `components.md` §5 endpoint map rows
 * C-4, C-5 · `component-methods.md` §3, §5, §6 · `business-logic-model.md`
 * §8, §9 · `business-rules.md` §1 rows 9, 10, 11 · `domain-entities.md` §2, §8 ·
 * `nfr-requirements.md` (NFR-07) ·
 * `aidlc-docs/construction/plans/u-4-employee-leave-code-generation-plan.md`
 * §1.5, §2.2, §4.3, §6.1, §6.2.
 *
 * These are U-4's **own** unit tests, **additional to** the 261 numbered
 * checkpoint rows, which belong to U-9.
 *
 * No database is reached — both services are stubs, and the guards are real.
 */

const EMPLOYEE_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_ID = '44444444-4444-4444-8444-444444444444';

/**
 * The adapter refuses a path id that is not a uuid before it reaches the
 * driver — an id the driver cannot bind would surface as an unmapped 500 rather
 * than the approved 404 — so the fixture has to carry a real one.
 */
const REQUEST_ID = '22222222-2222-4222-8222-222222222222';

const EMPLOYEE: Actor = { id: EMPLOYEE_ID, role: Role.EMPLOYEE };

function requestWith(actor: Actor | undefined): Request {
  return { actor, params: {} } as unknown as Request;
}

/**
 * U-1's global pipe, configured exactly as `main.ts` configures it, **with the
 * metatype the framework supplies at the route**.
 *
 * `ValidationPipe.transform` reads the target class from `metadata.metatype`;
 * without it the pipe has no class to validate against and returns the plain
 * object, so a body would be neither refused nor transformed. The framework
 * derives the metatype from the route handler's parameter type, which is what
 * `validate` supplies here.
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

describe('the submit DTO — all four fields, and no fifth', () => {
  const VALID = {
    leaveTypeId: 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa',
    startDate: '2028-01-10',
    endDate: '2028-01-12',
    reason: 'A reason.',
  };

  it('accepts a well-formed body', async () => {
    await expect(validate(VALID, SubmitLeaveRequestDto)).resolves.toBeInstanceOf(
      SubmitLeaveRequestDto,
    );
  });

  it('declares exactly the four approved fields', () => {
    expect(Object.keys(new SubmitLeaveRequestDto()).sort()).toEqual([
      'endDate',
      'leaveTypeId',
      'reason',
      'startDate',
    ]);
  });

  it('refuses a body carrying an employee id — the actor is the only source', async () => {
    await expect(
      validate({ ...VALID, employeeId: OTHER_ID }, SubmitLeaveRequestDto),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('refuses a missing reason with 422 naming reason', async () => {
    const refusal = await refusalOf({ ...VALID, reason: undefined }, SubmitLeaveRequestDto);

    expect(refusal.getStatus()).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
    expect(JSON.stringify(refusal.getResponse())).toContain('reason');
  });

  it('refuses an empty reason with 422', async () => {
    await expect(validate({ ...VALID, reason: '' }, SubmitLeaveRequestDto)).rejects.toBeInstanceOf(
      UnprocessableEntityException,
    );
  });

  it('refuses a leave type that is not a uuid with 422 naming leave_type_id', async () => {
    const refusal = await refusalOf({ ...VALID, leaveTypeId: 'annual' }, SubmitLeaveRequestDto);

    expect(JSON.stringify(refusal.getResponse())).toContain('leave_type_id');
  });
});

describe('the preview DTO — the draft without the reason', () => {
  const VALID = {
    leaveTypeId: 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa',
    startDate: '2028-01-10',
    endDate: '2028-01-12',
  };

  it('accepts a well-formed body', async () => {
    await expect(validate(VALID, PreviewLeaveRequestDto)).resolves.toBeInstanceOf(
      PreviewLeaveRequestDto,
    );
  });

  it('declares exactly three fields — the reason is not needed to compute the figures', () => {
    expect(Object.keys(new PreviewLeaveRequestDto()).sort()).toEqual([
      'endDate',
      'leaveTypeId',
      'startDate',
    ]);
  });

  it('refuses a body carrying a reason with 422', async () => {
    await expect(
      validate({ ...VALID, reason: 'A reason.' }, PreviewLeaveRequestDto),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });
});

// ------------------------------------------------------------ the date rule

describe('the date constraint — a malformed date is a 422 naming the field', () => {
  it.each([
    ['2028-01-10', true],
    ['2028-02-29', true], // 2028 is a leap year
    ['2029-02-29', false], // not a real calendar date
    ['2028-02-31', false],
    ['2028-13-01', false],
    ['2028-01-32', false],
    ['2028-1-10', false],
    ['10-01-2028', false],
    ['2028-01-10T00:00:00Z', false],
    ['', false],
    [20280110, false],
    [null, false],
  ])('%s → %s', (value, expected) => {
    expect(isRealIsoDate(value)).toBe(expected);
  });

  it('refuses an impossible date with 422 naming end_date — the round-trip check', async () => {
    const refusal = await refusalOf(
      {
        leaveTypeId: 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa',
        startDate: '2028-01-10',
        endDate: '2028-02-31',
        reason: 'A reason.',
      },
      SubmitLeaveRequestDto,
    );

    expect(refusal.getStatus()).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
    // C-15 derives `field` as the first token of the first constraint string.
    const messages = (refusal.getResponse() as { message: string[] }).message;
    expect(messages[0].split(' ')[0]).toBe('end_date');
  });

  it('refuses an impossible start date with 422 naming start_date', async () => {
    const refusal = await refusalOf(
      {
        leaveTypeId: 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa',
        startDate: '2029-02-29',
        endDate: '2029-03-02',
        reason: 'A reason.',
      },
      SubmitLeaveRequestDto,
    );

    const messages = (refusal.getResponse() as { message: string[] }).message;
    expect(messages[0].split(' ')[0]).toBe('start_date');
  });
});

// ------------------------------------------------------------ the query DTOs

describe('the list query DTO — paged, filterable, and carrying no employee id', () => {
  it('accepts the approved shape and coerces the numbers', async () => {
    const result = await validate(
      { page: '2', pageSize: '50', status: 'PENDING', year: '2028' },
      ListLeaveRequestsQueryDto,
      'query',
    );

    expect(result).toBeInstanceOf(ListLeaveRequestsQueryDto);
    expect(result).toMatchObject({ page: 2, pageSize: 50, status: 'PENDING', year: 2028 });
  });

  it('accepts an empty query — D-CG-07 supplies the default and the maximum', async () => {
    await expect(validate({}, ListLeaveRequestsQueryDto, 'query')).resolves.toBeInstanceOf(
      ListLeaveRequestsQueryDto,
    );
  });

  it('refuses a page that is not an integer', async () => {
    await expect(
      validate({ page: 'first' }, ListLeaveRequestsQueryDto, 'query'),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('refuses a status outside the four', async () => {
    await expect(
      validate({ status: 'DECIDED' }, ListLeaveRequestsQueryDto, 'query'),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('refuses a year outside 1…9999 — SRS §3.4', async () => {
    await expect(
      validate({ year: '0' }, ListLeaveRequestsQueryDto, 'query'),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
    await expect(
      validate({ year: '10000' }, ListLeaveRequestsQueryDto, 'query'),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('refuses a query carrying an employee id', async () => {
    await expect(
      validate({ employeeId: OTHER_ID }, ListLeaveRequestsQueryDto, 'query'),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('accepts the two sort fields U-1 already declares, and refuses a third', async () => {
    await expect(
      validate({ sortBy: 'startDate', sortOrder: 'ASC' }, ListLeaveRequestsQueryDto, 'query'),
    ).resolves.toBeInstanceOf(ListLeaveRequestsQueryDto);
    await expect(
      validate({ sortBy: 'reason' }, ListLeaveRequestsQueryDto, 'query'),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });
});

describe('the balances query DTO — paged, filterable by year, and unsortable', () => {
  it('accepts the approved shape', async () => {
    const result = await validate(
      { page: '1', pageSize: '20', year: '2028' },
      ListBalancesQueryDto,
      'query',
    );

    expect(result).toBeInstanceOf(ListBalancesQueryDto);
    expect(result).toMatchObject({ page: 1, pageSize: 20, year: 2028 });
  });

  it('refuses a sort — the repository orders by leaveYear DESC fixed', async () => {
    await expect(
      validate({ sortBy: 'leaveYear' }, ListBalancesQueryDto, 'query'),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('refuses a query carrying an employee id', async () => {
    await expect(
      validate({ employeeId: OTHER_ID }, ListBalancesQueryDto, 'query'),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });
});

// ------------------------------------------------------------- C-4's routes

describe('C-4 — the five routes and their status codes', () => {
  function controller(overrides: Partial<Record<string, jest.Mock>> = {}) {
    const service = {
      listOwn: jest.fn().mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 }),
      getOwn: jest.fn().mockResolvedValue({ id: 'r1' }),
      preview: jest.fn().mockResolvedValue({ workingDays: 1, yearSplits: [], balances: [] }),
      submit: jest.fn().mockResolvedValue({ id: 'r1' }),
      cancel: jest.fn().mockResolvedValue({ id: 'r1' }),
      ...overrides,
    };
    return {
      service,
      controller: new LeaveRequestsController(service as unknown as EmployeeRequestsService),
    };
  }

  it('passes the actor and the query through to listOwn', async () => {
    const { service, controller: sut } = controller();

    await sut.listOwn(requestWith(EMPLOYEE), { page: 2, status: LeaveRequestStatus.PENDING });

    expect(service.listOwn).toHaveBeenCalledWith(EMPLOYEE, { page: 2, status: 'PENDING' });
  });

  it('omits a filter the caller did not supply rather than sending undefined', async () => {
    const { service, controller: sut } = controller();

    await sut.listOwn(requestWith(EMPLOYEE), {});

    expect(service.listOwn).toHaveBeenCalledWith(EMPLOYEE, {});
  });

  it('passes all four draft fields to submit', async () => {
    const { service, controller: sut } = controller();

    await sut.submit(requestWith(EMPLOYEE), {
      leaveTypeId: 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa',
      startDate: '2028-01-10',
      endDate: '2028-01-12',
      reason: 'A reason.',
    });

    expect(service.submit).toHaveBeenCalledWith(EMPLOYEE, {
      leaveTypeId: 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa',
      startDate: '2028-01-10',
      endDate: '2028-01-12',
      reason: 'A reason.',
    });
  });

  it('passes no reason to preview — the body has none', async () => {
    const { service, controller: sut } = controller();

    await sut.preview(requestWith(EMPLOYEE), {
      leaveTypeId: 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa',
      startDate: '2028-01-10',
      endDate: '2028-01-12',
    });

    expect(service.preview).toHaveBeenCalledWith(EMPLOYEE, {
      leaveTypeId: 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa',
      startDate: '2028-01-10',
      endDate: '2028-01-12',
      reason: '',
    });
  });

  it('passes the path id to getOwn and cancel', async () => {
    const { service, controller: sut } = controller();

    await sut.getOwn(requestWith(EMPLOYEE), 'r1');
    await sut.cancel(requestWith(EMPLOYEE), 'r1');

    expect(service.getOwn).toHaveBeenCalledWith(EMPLOYEE, 'r1');
    expect(service.cancel).toHaveBeenCalledWith(EMPLOYEE, 'r1');
  });

  it('submit declares 201 — the NestJS default for a POST, so nothing overrides it', () => {
    expect(Reflect.getMetadata('__httpCode__', LeaveRequestsController.prototype.submit)).toBeUndefined();
  });

  it('preview declares 200, because it creates nothing', () => {
    expect(Reflect.getMetadata('__httpCode__', LeaveRequestsController.prototype.preview)).toBe(
      HttpStatus.OK,
    );
  });

  it('cancel declares 200, because it changes a status and deletes nothing', () => {
    expect(Reflect.getMetadata('__httpCode__', LeaveRequestsController.prototype.cancel)).toBe(
      HttpStatus.OK,
    );
  });
});

// ------------------------------------------------------------- C-5's route

describe('C-5 — the one route and its status code', () => {
  it('passes the actor and the query through to listOwn', async () => {
    const service = {
      listOwn: jest.fn().mockResolvedValue({ items: [], page: 1, pageSize: 20, total: 0 }),
    };
    const sut = new BalancesController(service as unknown as EmployeeBalancesService);

    await sut.listOwn(requestWith(EMPLOYEE), { year: 2028 });

    expect(service.listOwn).toHaveBeenCalledWith(EMPLOYEE, { year: 2028 });
  });

  it('omits a filter the caller did not supply', async () => {
    const service = { listOwn: jest.fn().mockResolvedValue({}) };
    const sut = new BalancesController(service as unknown as EmployeeBalancesService);

    await sut.listOwn(requestWith(EMPLOYEE), {});

    expect(service.listOwn).toHaveBeenCalledWith(EMPLOYEE, {});
  });

  it('exposes only the one approved method', () => {
    const methods = Object.getOwnPropertyNames(BalancesController.prototype).filter(
      (name) => name !== 'constructor',
    );

    expect(methods).toEqual(['listOwn']);
  });
});

// -------------------------------------------------------- the ownership adapter

describe('the ownership adapter over U-3’s resolveOwner', () => {
  function contextFor(actor: Actor | undefined, id: string | undefined): ExecutionContext {
    return {
      switchToHttp: () => ({
        getRequest: () => ({ actor, params: { id } }),
      }),
    } as unknown as ExecutionContext;
  }

  function adapter(rows: Record<string, { employeeId: string }>) {
    const requests = { findById: jest.fn().mockImplementation(async (id: string) => rows[id] ?? null) };
    return {
      requests,
      guard: new LeaveRequestOwnershipGuard(new OwnershipGuard(), requests as never),
    };
  }

  it('admits the owner', async () => {
    const { guard, requests } = adapter({ [REQUEST_ID]: { employeeId: EMPLOYEE_ID } });

    await expect(guard.canActivate(contextFor(EMPLOYEE, REQUEST_ID))).resolves.toBe(true);
    expect(requests.findById).toHaveBeenCalledWith(REQUEST_ID);
  });

  it('refuses another employee’s record with 404, never 403', async () => {
    const { guard } = adapter({ [REQUEST_ID]: { employeeId: OTHER_ID } });

    await expect(guard.canActivate(contextFor(EMPLOYEE, REQUEST_ID))).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it('refuses a record that does not exist with the same 404', async () => {
    const { guard, requests } = adapter({});

    await expect(guard.canActivate(contextFor(EMPLOYEE, REQUEST_ID))).rejects.toBeInstanceOf(
      NotFoundError,
    );
    expect(requests.findById).toHaveBeenCalledWith(REQUEST_ID);
  });

  it('refuses a missing id with 404', async () => {
    const { guard, requests } = adapter({});

    await expect(guard.canActivate(contextFor(EMPLOYEE, undefined))).rejects.toBeInstanceOf(
      NotFoundError,
    );
    expect(requests.findById).not.toHaveBeenCalled();
  });

  it('refuses an id that is not a uuid without reaching the driver', async () => {
    const { guard, requests } = adapter({});

    await expect(guard.canActivate(contextFor(EMPLOYEE, 'not-a-uuid'))).rejects.toBeInstanceOf(
      NotFoundError,
    );
    expect(requests.findById).not.toHaveBeenCalled();
  });

  it('refuses an unauthenticated request with the same 404', async () => {
    const { guard } = adapter({ [REQUEST_ID]: { employeeId: EMPLOYEE_ID } });

    await expect(guard.canActivate(contextFor(undefined, REQUEST_ID))).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it('passes no team ids — the team surface is U-5’s', async () => {
    const { guard } = adapter({ [REQUEST_ID]: { employeeId: OTHER_ID } });

    // A manager reaching another employee's record through `/api/leave-requests`
    // is refused: this route carries the actor's own records only.
    await expect(
      guard.canActivate(contextFor({ id: EMPLOYEE_ID, role: Role.MANAGER }, REQUEST_ID)),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});

// ------------------------------------------------- the route-role map and inventory

describe('the route-role map — EMPLOYEE and MANAGER, and not HR_OFFICER', () => {
  it.each([
    ['LeaveRequestsController', LeaveRequestsController],
    ['BalancesController', BalancesController],
  ])('%s declares exactly EMPLOYEE and MANAGER', (_name, controller) => {
    const required = Reflect.getMetadata(REQUIRED_ROLE, controller) as Role[];

    expect(required).toEqual([Role.EMPLOYEE, Role.MANAGER]);
    expect(required).not.toContain(Role.HR_OFFICER);
  });

  it('every one of the six routes declares a role, so the guard does not deny by default', () => {
    for (const controller of [LeaveRequestsController, BalancesController]) {
      for (const name of Object.getOwnPropertyNames(controller.prototype)) {
        if (name === 'constructor') {
          continue;
        }
        const handler = (controller.prototype as unknown as Record<string, unknown>)[name];
        if (typeof handler !== 'function') {
          continue;
        }
        if (Reflect.getMetadata(METHOD_METADATA, handler) === undefined) {
          continue;
        }
        const required = (Reflect.getMetadata(REQUIRED_ROLE, handler) ??
          Reflect.getMetadata(REQUIRED_ROLE, controller)) as Role[] | undefined;

        expect((required ?? []).length).toBeGreaterThan(0);
      }
    }
  });

  it('RoleGuard is applied on both classes, so the 401 precedes the ownership 404', () => {
    const guardsOf = (target: object) => Reflect.getMetadata('__guards__', target) as unknown[];

    expect(guardsOf(LeaveRequestsController)).toContain(RoleGuard);
    expect(guardsOf(BalancesController)).toContain(RoleGuard);
  });

  it('the ownership adapter is applied on exactly the two id-addressed routes', () => {
    const guardsOf = (target: object) => Reflect.getMetadata('__guards__', target) as unknown[];

    expect(guardsOf(LeaveRequestsController.prototype.getOwn)).toContain(LeaveRequestOwnershipGuard);
    expect(guardsOf(LeaveRequestsController.prototype.cancel)).toContain(LeaveRequestOwnershipGuard);
    expect(guardsOf(LeaveRequestsController.prototype.listOwn) ?? []).not.toContain(
      LeaveRequestOwnershipGuard,
    );
    expect(guardsOf(LeaveRequestsController.prototype.submit) ?? []).not.toContain(
      LeaveRequestOwnershipGuard,
    );
    expect(guardsOf(LeaveRequestsController.prototype.preview) ?? []).not.toContain(
      LeaveRequestOwnershipGuard,
    );
  });
});

describe('the route inventory — six U-4 routes and no seventh', () => {
  const SRC = join(__dirname, '..', '..', 'src', 'leave-requests');
  const BALANCES = join(__dirname, '..', '..', 'src', 'balances');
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

  it('exposes exactly the six approved U-4 routes', () => {
    expect(declaredRoutesIn([SRC, BALANCES])).toEqual([
      'GET /api/balances',
      'GET /api/leave-requests',
      'GET /api/leave-requests/:id',
      'POST /api/leave-requests',
      'POST /api/leave-requests/:id/cancel',
      'POST /api/leave-requests/preview',
    ]);
  });

  it('exposes no write route on balances — the balance moves only on approval', () => {
    const routes = declaredRoutesIn([BALANCES]);

    expect(routes).toEqual(['GET /api/balances']);
  });

  it('exposes no delete route anywhere — records are retained (INV-9)', () => {
    const routes = declaredRoutesIn([SRC, BALANCES]).join('\n');

    expect(routes).not.toMatch(/^DELETE/m);
  });
});
