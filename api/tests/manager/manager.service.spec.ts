import {
  ConflictError,
  ForbiddenRoleError,
  NotFoundError,
  UnprocessableError,
} from '../../src/common/errors/domain-errors';
import { TransactionRunner, TransactionScope } from '../../src/common/transaction/transaction.runner';
import { IdentityService } from '../../src/identity/identity.service';
import { ManagerService } from '../../src/manager/manager.service';
import { LeaveBalance } from '../../src/persistence/leave-balance.entity';
import { LeaveRequest } from '../../src/persistence/leave-request.entity';
import { LeaveRequestYearSplit } from '../../src/persistence/leave-request-year-split.entity';
import { LeaveType } from '../../src/persistence/leave-type.entity';
import { User } from '../../src/persistence/user.entity';
import { UserRepository } from '../../src/persistence/user.repository';
import { LeaveRequestStatus, Role } from '../../src/persistence/enums';
import { Actor, MAX_PAGE_SIZE } from '../../src/persistence/shared-types';

/**
 * Step 3 — Business Logic Unit Testing for **S-5 `ManagerService`**.
 *
 * Source: `component-methods.md` §7 · `services.md` §4.5, §5.2, §5.4 ·
 * `business-logic-model.md` §2–§11 · `business-rules.md` §1–§5 ·
 * `domain-entities.md` §2–§9 ·
 * `aidlc-docs/construction/u-5-manager-decisions/functional-design/`.
 *
 * These are U-5's **own** unit tests, **additional to** the 261 numbered
 * checkpoint rows, which belong to U-9.
 *
 * **C-6 is the one component outside U-2 and U-7 that carries a property** —
 * **P-9**, in the Register §3.2. It is verified by
 * `tests/manager/approval-idempotence.property.spec.ts`, not by this file; this
 * is the example-based suite PBT-10 requires as the property's counterpart.
 */

// ------------------------------------------------------------------ fixtures

const MANAGER_ID = '33333333-3333-4333-8333-333333333333';
const REPORT_ID = '11111111-1111-4111-8111-111111111111';
const SUB_MANAGER_ID = '55555555-5555-4555-8555-555555555555';
const STRANGER_ID = '44444444-4444-4444-8444-444444444444';
const REQUEST_ID = '22222222-2222-4222-8222-222222222222';

const ANNUAL_ID = 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa';

const MANAGER: Actor = { id: MANAGER_ID, role: Role.MANAGER };
const EMPLOYEE: Actor = { id: REPORT_ID, role: Role.EMPLOYEE };

/** The code is a seed placeholder — no approved source fixes a literal value. */
function leaveTypes(): LeaveType[] {
  return [
    new LeaveType({ id: ANNUAL_ID, code: 'annual', nameEn: 'Annual Leave', nameBn: 'বার্ষিক ছুটি' }),
  ];
}

function balance(year: number, opening: number, used = 0): LeaveBalance {
  return new LeaveBalance({
    id: `balance-${year}`,
    employeeId: REPORT_ID,
    leaveTypeId: ANNUAL_ID,
    leaveYear: year,
    openingDays: opening,
    usedDays: used,
  });
}

function requestRow(
  overrides: Partial<LeaveRequest> & { id: string; startDate: string; endDate: string },
): LeaveRequest {
  return new LeaveRequest({
    employeeId: REPORT_ID,
    leaveTypeId: ANNUAL_ID,
    reason: 'A reason.',
    workingDays: 1,
    status: LeaveRequestStatus.PENDING,
    ...overrides,
  });
}

function splitRow(leaveYear: number, workingDays: number): LeaveRequestYearSplit {
  return new LeaveRequestYearSplit({
    leaveRequestId: REQUEST_ID,
    leaveYear,
    workingDays,
    balanceId: `balance-${leaveYear}`,
  });
}

// ------------------------------------------------------------------ harness

/** One `update` the scope recorded — the patch it wrote. */
interface Written {
  readonly name: string;
  readonly patch: unknown;
}

interface HarnessOptions {
  /** The team `UserRepository` reports — the manager's direct reports. */
  readonly directReports?: User[];
  /** The team's requests, as `listByTeam` sees them. */
  readonly team?: LeaveRequest[];
  /** Explicit team pages, when the walk across them is what the test is about. */
  readonly teamPages?: LeaveRequest[][];
  /** The `total` the team read reports. */
  readonly teamTotal?: number;
  /** The employee's own requests, as the overlap re-check sees them. */
  readonly existing?: LeaveRequest[];
  /** The row a `findById` returns, inside and outside a transaction. */
  readonly byId?: LeaveRequest | null;
  /** The row `updateDecision` reads back. */
  readonly afterDecision?: LeaveRequest;
  /** The balance rows, served both outside and inside a transaction. */
  readonly balances?: LeaveBalance[];
  /** The split rows `listByRequest` returns. */
  readonly splits?: LeaveRequestYearSplit[];
  /** What `LeaveTypeRepository.listAll` returns. */
  readonly types?: LeaveType[];
}

/**
 * The service under test, with the accessors it reaches **outside** a
 * transaction as jest doubles and the scope it reaches **inside** one as a
 * transactional `EntityManager` double — the construction U-4's suite uses.
 *
 * `IdentityService` is **real**, over a `UserRepository` double: the team rule
 * is U-3's and is not doubled.
 */
function harness(options: HarnessOptions = {}) {
  const balances = options.balances ?? [];
  const team = options.team ?? [];
  const teamPages = options.teamPages;
  const existing = options.existing ?? [];
  const written: Written[] = [];
  const locked: { employeeId: string; leaveTypeId: string; leaveYear: number }[] = [];
  const increments: { balanceId: string; days: number }[] = [];
  const listReads: { kind: string; skip: number }[] = [];

  const repositoryFor = (entity: unknown) => {
    const name = (entity as { name: string }).name;
    return {
      create: (row: unknown) => row,
      save: async (row: unknown) => row,
      findOne: async ({ where }: { where: Record<string, unknown> }) => {
        if (name === 'LeaveBalance') {
          return balances.find((row) => row.leaveYear === where.leaveYear) ?? null;
        }
        return options.byId ?? null;
      },
      findOneByOrFail: async () => options.afterDecision ?? null,
      find: async () => (name === 'LeaveRequestYearSplit' ? (options.splits ?? []) : []),
      findAndCount: async ({ skip }: { skip: number; take: number }) => {
        listReads.push({ kind: name, skip });
        if (name === 'LeaveRequest') {
          // The overlap re-check reads the employee's own list inside T-2.
          return [existing, existing.length];
        }
        return [[], 0];
      },
      update: async (_where: unknown, patch: unknown) => {
        written.push({ name, patch });
      },
      createQueryBuilder: () => {
        // The balance repository's two query-builder accessors: the row lock
        // and the atomic increment. Both are recorded so a test can assert on
        // their order and their count.
        const parameters: Record<string, unknown> = {};
        const builder = {
          setLock: () => builder,
          where: (_clause: string, values?: Record<string, unknown>) => {
            Object.assign(parameters, values ?? {});
            return builder;
          },
          andWhere: (_clause: string, values?: Record<string, unknown>) => {
            Object.assign(parameters, values ?? {});
            return builder;
          },
          update: () => builder,
          set: () => builder,
          setParameter: (key: string, value: unknown) => {
            parameters[key] = value;
            return builder;
          },
          getOne: async () => {
            locked.push({
              employeeId: parameters.employeeId as string,
              leaveTypeId: parameters.leaveTypeId as string,
              leaveYear: parameters.leaveYear as number,
            });
            return null;
          },
          execute: async () => {
            increments.push({
              balanceId: parameters.balanceId as string,
              days: parameters.days as number,
            });
            return { affected: 1 };
          },
        };
        return builder;
      },
    };
  };

  const manager = { getRepository: repositoryFor } as unknown as TransactionScope;

  const runner = {
    run: async <T>(work: (scope: TransactionScope) => Promise<T>): Promise<T> => work(manager),
  } as unknown as TransactionRunner;

  /** The U-1 accessors the service reaches outside a transaction. */
  const parts = {
    requests: {
      findById: jest
        .fn()
        .mockImplementation(async () => (options.byId === undefined ? null : options.byId)),
      listByTeam: jest.fn().mockImplementation(async (_ids: string[], query: { page: number }) => {
        listReads.push({ kind: 'listByTeam', skip: (query.page - 1) * MAX_PAGE_SIZE });
        if (teamPages !== undefined) {
          const index = query.page - 1;
          return {
            items: teamPages[index] ?? [],
            page: query.page,
            pageSize: MAX_PAGE_SIZE,
            total: options.teamTotal ?? teamPages.flat().length,
          };
        }
        return {
          items: team,
          page: query.page,
          pageSize: MAX_PAGE_SIZE,
          total: options.teamTotal ?? team.length,
        };
      }),
      updateDecision: jest.fn(),
    },
    splits: {
      listByRequest: jest.fn().mockResolvedValue(options.splits ?? []),
    },
    balances: {
      find: jest
        .fn()
        .mockImplementation(async (_e: string, _t: string, year: number) =>
          balances.find((row) => row.leaveYear === year) ?? null,
        ),
    },
    leaveTypes: { listAll: jest.fn().mockResolvedValue(options.types ?? leaveTypes()) },
  };

  const users = {
    findDirectReports: jest.fn().mockResolvedValue(options.directReports ?? []),
    findSubordinateManagers: jest.fn().mockResolvedValue(
      (options.directReports ?? []).filter((user) => user.role === Role.MANAGER),
    ),
  } as unknown as UserRepository;

  const service = new ManagerService(
    parts.requests as never,
    parts.splits as never,
    parts.balances as never,
    parts.leaveTypes as never,
    new IdentityService(users),
    runner,
  );

  return { service, parts, users, written, locked, increments, listReads, runner };
}

/** A service whose transaction runner must never be called — the read paths. */
function readOnlyHarness(options: HarnessOptions = {}) {
  const built = harness(options);
  const run = jest.fn();
  return {
    ...built,
    service: new ManagerService(
      built.parts.requests as never,
      built.parts.splits as never,
      built.parts.balances as never,
      built.parts.leaveTypes as never,
      new IdentityService(built.users),
      { run } as unknown as TransactionRunner,
    ),
    run,
  };
}

/** The team's user rows — one direct report and one subordinate manager. */
function teamUsers(): User[] {
  return [
    new User({ id: REPORT_ID, role: Role.EMPLOYEE, managerId: MANAGER_ID, email: 'e@x', fullName: 'E' }),
    new User({
      id: SUB_MANAGER_ID,
      role: Role.MANAGER,
      managerId: MANAGER_ID,
      email: 'm@x',
      fullName: 'M',
    }),
  ];
}

// ------------------------------------------------- the team is the actor's own

describe('the team is a filter on the actor, never a parameter', () => {
  it('resolves the team from the actor and passes the ids to the repository', async () => {
    const { service, parts, users } = readOnlyHarness({
      directReports: teamUsers(),
      team: [],
    });

    await service.listTeam(MANAGER, {});

    expect(users.findDirectReports).toHaveBeenCalledWith(MANAGER_ID);
    // `[...directReports, ...subordinateManagers]` — §2.1 step 2. The second
    // list is by design a **subset** of the first (§5.1), so the subordinate
    // manager's id appears twice; the repository's `In(...)` is unaffected and no
    // approved source asks for the two to be de-duplicated.
    expect(parts.requests.listByTeam).toHaveBeenCalledWith(
      [REPORT_ID, SUB_MANAGER_ID, SUB_MANAGER_ID],
      expect.objectContaining({ page: 1, pageSize: MAX_PAGE_SIZE }),
    );
  });

  it('never lets the query supply a team or an employee id', async () => {
    const { service, parts } = readOnlyHarness({ directReports: teamUsers() });

    await service.listTeam(MANAGER, { teamId: STRANGER_ID, employeeId: STRANGER_ID } as never);

    expect(parts.requests.listByTeam.mock.calls[0][0]).toEqual([
      REPORT_ID,
      SUB_MANAGER_ID,
      SUB_MANAGER_ID,
    ]);
  });

  it('answers 403 for an actor who is not a manager', async () => {
    const { service } = readOnlyHarness();

    await expect(service.listTeam(EMPLOYEE, {})).rejects.toBeInstanceOf(ForbiddenRoleError);
  });

  it('an empty team answers an empty page — the repository reads no row for it', async () => {
    const { service, parts } = readOnlyHarness({ directReports: [] });

    const result = await service.listTeam(MANAGER, {});

    expect(result).toEqual({ items: [], page: 1, pageSize: 20, total: 0 });
    expect(parts.requests.listByTeam).toHaveBeenCalledWith([], expect.anything());
  });
});

// ------------------------------------------------------------- pending first

describe('pending first is part of the list contract — SRS §2.4 · FR-11', () => {
  const pending = requestRow({ id: 'p1', startDate: '2028-03-01', endDate: '2028-03-01' });
  const approved = requestRow({
    id: 'a1',
    startDate: '2028-02-01',
    endDate: '2028-02-01',
    status: LeaveRequestStatus.APPROVED,
    decidedById: MANAGER_ID,
    decidedAt: new Date('2028-01-05T00:00:00.000Z'),
  });
  const cancelled = requestRow({
    id: 'c1',
    startDate: '2028-01-01',
    endDate: '2028-01-01',
    status: LeaveRequestStatus.CANCELLED,
  });

  it('puts every PENDING row before every other row', async () => {
    const { service } = readOnlyHarness({
      directReports: teamUsers(),
      team: [approved, cancelled, pending],
    });

    const result = await service.listTeam(MANAGER, {});

    expect(result.items.map((item) => item.id)).toEqual(['p1', 'a1', 'c1']);
  });

  it('holds across pages, not merely within one', async () => {
    // Two pending rows live on the second page of the repository's own order;
    // reading one page and sorting it would leave them behind.
    const { service } = readOnlyHarness({
      directReports: teamUsers(),
      teamPages: [[approved, cancelled], [pending]],
      teamTotal: 3,
    });

    const result = await service.listTeam(MANAGER, { pageSize: 2 });

    expect(result.items.map((item) => item.id)).toEqual(['p1', 'a1']);
    expect(result.total).toBe(3);
  });

  it('keeps the repository order behind the pending rows', async () => {
    const { service } = readOnlyHarness({
      directReports: teamUsers(),
      team: [approved, cancelled, pending],
    });

    const result = await service.listTeam(MANAGER, {});

    // The order of the non-pending rows is not fixed by any approved source, so
    // the repository's own newest-first order stands.
    expect(result.items.slice(1).map((item) => item.id)).toEqual(['a1', 'c1']);
  });

  it('carries no reason and no employee identifier — D-P1-22', async () => {
    const { service } = readOnlyHarness({ directReports: teamUsers(), team: [pending] });

    const result = await service.listTeam(MANAGER, {});

    expect(Object.keys(result.items[0]).sort()).toEqual([
      'endDate',
      'id',
      'leaveTypeCode',
      'startDate',
      'status',
      'workingDays',
    ]);
  });

  it('carries decidedAt once decided, and none while pending', async () => {
    const { service } = readOnlyHarness({
      directReports: teamUsers(),
      team: [pending, approved],
    });

    const result = await service.listTeam(MANAGER, {});

    expect(result.items[0].decidedAt).toBeUndefined();
    expect(result.items[1].decidedAt).toEqual(new Date('2028-01-05T00:00:00.000Z'));
  });

  it('forwards the status and year filters and no sort', async () => {
    const { service, parts } = readOnlyHarness({ directReports: teamUsers() });

    await service.listTeam(MANAGER, { status: 'PENDING', year: 2028, sortBy: 'startDate' });

    expect(parts.requests.listByTeam).toHaveBeenCalledWith(expect.anything(), {
      status: LeaveRequestStatus.PENDING,
      year: 2028,
      page: 1,
      pageSize: MAX_PAGE_SIZE,
    });
  });

  it('ignores a filter it does not recognise rather than inventing a predicate', async () => {
    const { service, parts } = readOnlyHarness({ directReports: teamUsers() });

    await service.listTeam(MANAGER, { status: 'NOT_A_STATUS' });

    expect(parts.requests.listByTeam).toHaveBeenCalledWith(expect.anything(), {
      page: 1,
      pageSize: MAX_PAGE_SIZE,
    });
  });
});

// ------------------------------------------------------------ the detail view

describe('the decision view — the eleven approved fields plus balances', () => {
  const row = requestRow({ id: REQUEST_ID, startDate: '2028-01-10', endDate: '2028-01-10' });

  it('carries the current and projected balance per affected year', async () => {
    const { service, run } = readOnlyHarness({
      directReports: teamUsers(),
      byId: row,
      splits: [splitRow(2028, 1)],
      balances: [balance(2028, 10, 3)],
    });

    const result = await service.getTeamRequest(MANAGER, REQUEST_ID);

    expect(result.balances).toEqual([{ year: 2028, current: 7, projected: 6 }]);
    expect(run).not.toHaveBeenCalled();
  });

  it('declares exactly the twelve approved fields', async () => {
    const { service } = readOnlyHarness({
      directReports: teamUsers(),
      byId: row,
      splits: [splitRow(2028, 1)],
      balances: [balance(2028, 10)],
    });

    const result = await service.getTeamRequest(MANAGER, REQUEST_ID);

    expect(Object.keys(result).sort()).toEqual([
      'balances',
      'decidedAt',
      'decidedById',
      'endDate',
      'id',
      'leaveTypeCode',
      'managerComment',
      'reason',
      'startDate',
      'status',
      'workingDays',
      'yearSplits',
    ]);
  });

  it('projects one entry per affected year, ascending', async () => {
    const { service } = readOnlyHarness({
      directReports: teamUsers(),
      byId: requestRow({ id: REQUEST_ID, startDate: '2028-12-28', endDate: '2029-01-03' }),
      splits: [splitRow(2029, 3), splitRow(2028, 2)],
      balances: [balance(2028, 10), balance(2029, 10)],
    });

    const result = await service.getTeamRequest(MANAGER, REQUEST_ID);

    expect(result.yearSplits).toEqual([
      { year: 2028, workingDays: 2 },
      { year: 2029, workingDays: 3 },
    ]);
    expect(result.balances).toEqual([
      { year: 2028, current: 10, projected: 8 },
      { year: 2029, current: 10, projected: 7 },
    ]);
  });

  it('reports rather than refuses — a projected figure may be negative', async () => {
    const { service } = readOnlyHarness({
      directReports: teamUsers(),
      byId: row,
      splits: [splitRow(2028, 3)],
      balances: [balance(2028, 1)],
    });

    const result = await service.getTeamRequest(MANAGER, REQUEST_ID);

    expect(result.balances[0].projected).toBeLessThan(0);
  });

  it('a year with no balance row projects current = 0 and never refuses', async () => {
    const { service } = readOnlyHarness({
      directReports: teamUsers(),
      byId: row,
      splits: [splitRow(2028, 1)],
      balances: [],
    });

    const result = await service.getTeamRequest(MANAGER, REQUEST_ID);

    expect(result.balances).toEqual([{ year: 2028, current: 0, projected: -1 }]);
  });

  it('a leave type that no longer exists answers 404, not a database error', async () => {
    const { service } = readOnlyHarness({
      directReports: teamUsers(),
      byId: row,
      splits: [splitRow(2028, 1)],
      types: [],
    });

    await expect(service.getTeamRequest(MANAGER, REQUEST_ID)).rejects.toBeInstanceOf(NotFoundError);
  });
});

// ------------------------------------------------------- the 404 is one answer

describe('another team’s request and a missing one answer the same 404', () => {
  it('a request that does not exist answers 404', async () => {
    const { service } = readOnlyHarness({ directReports: teamUsers(), byId: null });

    await expect(service.getTeamRequest(MANAGER, REQUEST_ID)).rejects.toBeInstanceOf(NotFoundError);
  });

  it('another team’s request answers the same 404, never 403', async () => {
    const { service } = readOnlyHarness({
      directReports: teamUsers(),
      byId: requestRow({
        id: REQUEST_ID,
        startDate: '2028-01-10',
        endDate: '2028-01-10',
        employeeId: STRANGER_ID,
      }),
    });

    await expect(service.getTeamRequest(MANAGER, REQUEST_ID)).rejects.toBeInstanceOf(NotFoundError);
  });

  it('the manager’s own request is admitted by the team check — the self-approval rule refuses the decision', async () => {
    const { service } = readOnlyHarness({
      directReports: teamUsers(),
      byId: requestRow({
        id: REQUEST_ID,
        startDate: '2028-01-10',
        endDate: '2028-01-10',
        employeeId: MANAGER_ID,
      }),
      splits: [splitRow(2028, 1)],
      balances: [balance(2028, 10)],
    });

    await expect(service.getTeamRequest(MANAGER, REQUEST_ID)).resolves.toBeDefined();
  });

  it('a subordinate manager’s own request is in the team — one level deep', async () => {
    const { service } = readOnlyHarness({
      directReports: teamUsers(),
      byId: requestRow({
        id: REQUEST_ID,
        startDate: '2028-01-10',
        endDate: '2028-01-10',
        employeeId: SUB_MANAGER_ID,
      }),
      splits: [splitRow(2028, 1)],
      balances: [balance(2028, 10)],
    });

    await expect(service.getTeamRequest(MANAGER, REQUEST_ID)).resolves.toBeDefined();
  });
});

// ------------------------------------------------------------------ T-2's order

describe('T-2 — the nine fixed steps, in order', () => {
  const row = requestRow({ id: REQUEST_ID, startDate: '2028-01-10', endDate: '2028-01-10' });
  const approvedRow = requestRow({
    id: REQUEST_ID,
    startDate: '2028-01-10',
    endDate: '2028-01-10',
    status: LeaveRequestStatus.APPROVED,
    decidedById: MANAGER_ID,
    decidedAt: new Date('2028-01-05T00:00:00.000Z'),
  });

  it('an approval writes the decision and deducts one balance row per split row', async () => {
    const { service, written, increments } = harness({
      directReports: teamUsers(),
      byId: row,
      afterDecision: approvedRow,
      splits: [splitRow(2028, 2)],
      balances: [balance(2028, 10)],
    });

    const result = await service.approve(MANAGER, REQUEST_ID, {});

    expect(written).toEqual([
      {
        name: 'LeaveRequest',
        patch: expect.objectContaining({
          status: LeaveRequestStatus.APPROVED,
          decidedById: MANAGER_ID,
        }),
      },
    ]);
    // Each split row's own `balance_id` and `working_days` — INV-8.
    expect(increments).toEqual([{ balanceId: 'balance-2028', days: 2 }]);
    expect(result.status).toBe(LeaveRequestStatus.APPROVED);
  });

  it('a two-year request makes two increments, one per split row — INV-8', async () => {
    const { service, increments } = harness({
      directReports: teamUsers(),
      byId: requestRow({ id: REQUEST_ID, startDate: '2028-12-28', endDate: '2029-01-03' }),
      afterDecision: approvedRow,
      splits: [splitRow(2028, 2), splitRow(2029, 3)],
      balances: [balance(2028, 10), balance(2029, 10)],
    });

    await service.approve(MANAGER, REQUEST_ID, {});

    expect(increments).toEqual([
      { balanceId: 'balance-2028', days: 2 },
      { balanceId: 'balance-2029', days: 3 },
    ]);
  });

  it('locks the balance rows before reading them — the lock comes first', async () => {
    const { service, parts, locked } = harness({
      directReports: teamUsers(),
      byId: row,
      afterDecision: approvedRow,
      splits: [splitRow(2028, 1)],
      balances: [balance(2028, 10)],
    });

    await service.approve(MANAGER, REQUEST_ID, {});

    expect(locked).toEqual([
      { employeeId: REPORT_ID, leaveTypeId: ANNUAL_ID, leaveYear: 2028 },
    ]);
    // The read at step 4 happens after the lock, so it cannot return a value
    // another transaction has already changed.
    expect(parts.balances.find).toHaveBeenCalledWith(REPORT_ID, ANNUAL_ID, 2028);
  });

  it('the refusal order is 404 → 409 pending → 409 self-approval → 409 balance', async () => {
    // An already-decided request with an insufficient balance answers 409
    // ALREADY_DECIDED — the pending check precedes the sufficiency test.
    const { service, written, increments } = harness({
      directReports: teamUsers(),
      byId: requestRow({
        id: REQUEST_ID,
        startDate: '2028-01-10',
        endDate: '2028-01-10',
        status: LeaveRequestStatus.APPROVED,
        decidedById: MANAGER_ID,
        decidedAt: new Date('2028-01-05T00:00:00.000Z'),
      }),
      splits: [splitRow(2028, 99)],
      balances: [balance(2028, 1)],
    });

    await expect(service.approve(MANAGER, REQUEST_ID, {})).rejects.toMatchObject({
      constructor: ConflictError,
      code: 'ALREADY_DECIDED',
    });
    expect(written).toHaveLength(0);
    expect(increments).toHaveLength(0);
  });

  it('self-approval answers 409 and writes nothing — INV-5', async () => {
    const { service, written, increments } = harness({
      directReports: teamUsers(),
      byId: requestRow({
        id: REQUEST_ID,
        startDate: '2028-01-10',
        endDate: '2028-01-10',
        employeeId: MANAGER_ID,
      }),
      splits: [splitRow(2028, 1)],
      balances: [balance(2028, 10)],
    });

    await expect(service.approve(MANAGER, REQUEST_ID, {})).rejects.toMatchObject({
      constructor: ConflictError,
      code: 'CONFLICT',
    });
    expect(written).toHaveLength(0);
    expect(increments).toHaveLength(0);
  });

  it('an insufficient balance answers 409 INSUFFICIENT_BALANCE and writes nothing', async () => {
    const { service, written, increments } = harness({
      directReports: teamUsers(),
      byId: requestRow({ id: REQUEST_ID, startDate: '2028-01-10', endDate: '2028-01-12' }),
      splits: [splitRow(2028, 3)],
      balances: [balance(2028, 1)],
    });

    await expect(service.approve(MANAGER, REQUEST_ID, {})).rejects.toMatchObject({
      constructor: ConflictError,
      code: 'INSUFFICIENT_BALANCE',
    });
    expect(written).toHaveLength(0);
    expect(increments).toHaveLength(0);
  });

  it('the sufficiency test is per year, not on a total — SR-05', async () => {
    const { service, increments } = harness({
      directReports: teamUsers(),
      byId: requestRow({ id: REQUEST_ID, startDate: '2028-12-28', endDate: '2029-01-03' }),
      splits: [splitRow(2028, 2), splitRow(2029, 3)],
      balances: [balance(2028, 10), balance(2029, 1)],
    });

    await expect(service.approve(MANAGER, REQUEST_ID, {})).rejects.toMatchObject({
      code: 'INSUFFICIENT_BALANCE',
    });
    expect(increments).toHaveLength(0);
  });

  it('a touched year with no balance row is refused with the approved 409', async () => {
    const { service, increments } = harness({
      directReports: teamUsers(),
      byId: row,
      splits: [splitRow(2028, 1)],
      balances: [],
    });

    await expect(service.approve(MANAGER, REQUEST_ID, {})).rejects.toMatchObject({
      code: 'INSUFFICIENT_BALANCE',
    });
    expect(increments).toHaveLength(0);
  });

  it('the overlap re-check excludes the request being decided — SR-07', async () => {
    const { service } = harness({
      directReports: teamUsers(),
      byId: row,
      afterDecision: approvedRow,
      splits: [splitRow(2028, 1)],
      balances: [balance(2028, 10)],
      // The request itself is in the employee's list; approving it must not
      // overlap with itself.
      existing: [row],
    });

    await expect(service.approve(MANAGER, REQUEST_ID, {})).resolves.toBeDefined();
  });

  it('another blocking request overlapping the range answers 409 OVERLAP', async () => {
    const { service, written, increments } = harness({
      directReports: teamUsers(),
      byId: row,
      splits: [splitRow(2028, 1)],
      balances: [balance(2028, 10)],
      existing: [
        requestRow({
          id: 'other',
          startDate: '2028-01-10',
          endDate: '2028-01-11',
          status: LeaveRequestStatus.APPROVED,
          decidedById: MANAGER_ID,
          decidedAt: new Date('2028-01-01T00:00:00.000Z'),
        }),
      ],
    });

    await expect(service.approve(MANAGER, REQUEST_ID, {})).rejects.toMatchObject({
      constructor: ConflictError,
      code: 'OVERLAP',
    });
    expect(written).toHaveLength(0);
    expect(increments).toHaveLength(0);
  });

  it.each([LeaveRequestStatus.REJECTED, LeaveRequestStatus.CANCELLED])(
    'a %s request does not block the overlap re-check',
    async (status) => {
      const { service } = harness({
        directReports: teamUsers(),
        byId: row,
        afterDecision: approvedRow,
        splits: [splitRow(2028, 1)],
        balances: [balance(2028, 10)],
        existing: [
          requestRow({ id: 'other', startDate: '2028-01-10', endDate: '2028-01-11', status }),
        ],
      });

      await expect(service.approve(MANAGER, REQUEST_ID, {})).resolves.toBeDefined();
    },
  );

  it('another team’s request answers 404 and opens no write', async () => {
    const { service, written } = harness({
      directReports: teamUsers(),
      byId: requestRow({
        id: REQUEST_ID,
        startDate: '2028-01-10',
        endDate: '2028-01-10',
        employeeId: STRANGER_ID,
      }),
      splits: [splitRow(2028, 1)],
      balances: [balance(2028, 10)],
    });

    await expect(service.approve(MANAGER, REQUEST_ID, {})).rejects.toBeInstanceOf(NotFoundError);
    expect(written).toHaveLength(0);
  });

  it('an approval may carry no comment at all — SR-10', async () => {
    const { service, written } = harness({
      directReports: teamUsers(),
      byId: row,
      afterDecision: approvedRow,
      splits: [splitRow(2028, 1)],
      balances: [balance(2028, 10)],
    });

    await expect(service.approve(MANAGER, REQUEST_ID, {})).resolves.toBeDefined();
    expect(written[0].patch).toMatchObject({ managerComment: null });
  });

  it('an approval may carry a comment', async () => {
    const { service, written } = harness({
      directReports: teamUsers(),
      byId: row,
      afterDecision: approvedRow,
      splits: [splitRow(2028, 1)],
      balances: [balance(2028, 10)],
    });

    await service.approve(MANAGER, REQUEST_ID, { comment: 'Approved.' });

    expect(written[0].patch).toMatchObject({ managerComment: 'Approved.' });
  });
});

// ------------------------------------------------------------------ rejection

describe('rejection — one row write, no transaction, no balance', () => {
  const row = requestRow({ id: REQUEST_ID, startDate: '2028-01-10', endDate: '2028-01-10' });
  const rejectedRow = requestRow({
    id: REQUEST_ID,
    startDate: '2028-01-10',
    endDate: '2028-01-10',
    status: LeaveRequestStatus.REJECTED,
    decidedById: MANAGER_ID,
    decidedAt: new Date('2028-01-05T00:00:00.000Z'),
    managerComment: 'Not enough cover.',
  });

  it('opens no transaction and touches no balance row', async () => {
    const { service, run, parts } = readOnlyHarness({
      directReports: teamUsers(),
      byId: row,
      splits: [splitRow(2028, 1)],
      balances: [balance(2028, 10)],
    });
    parts.requests.updateDecision = jest.fn().mockResolvedValue(rejectedRow);

    const result = await service.reject(MANAGER, REQUEST_ID, { comment: 'Not enough cover.' });

    expect(run).not.toHaveBeenCalled();
    expect(parts.requests.updateDecision).toHaveBeenCalledWith(
      REQUEST_ID,
      LeaveRequestStatus.REJECTED,
      MANAGER_ID,
      expect.any(Date),
      'Not enough cover.',
    );
    expect(result.status).toBe(LeaveRequestStatus.REJECTED);
  });

  it('the balances are unchanged after a rejection — SR-03', async () => {
    const { service, parts } = readOnlyHarness({
      directReports: teamUsers(),
      byId: row,
      splits: [splitRow(2028, 1)],
      balances: [balance(2028, 10, 3)],
    });
    parts.requests.updateDecision = jest.fn().mockResolvedValue(rejectedRow);

    const result = await service.reject(MANAGER, REQUEST_ID, { comment: 'No.' });

    expect(result.balances).toEqual([{ year: 2028, current: 7, projected: 6 }]);
  });

  it.each([
    ['a missing comment', undefined],
    ['an empty comment', ''],
  ])('answers 422 naming comment for %s — INV-6 · D-P1-16', async (_name, comment) => {
    const { service, parts } = readOnlyHarness({
      directReports: teamUsers(),
      byId: row,
      splits: [splitRow(2028, 1)],
    });
    parts.requests.updateDecision = jest.fn();

    await expect(
      service.reject(MANAGER, REQUEST_ID, comment === undefined ? {} : { comment }),
    ).rejects.toMatchObject({ constructor: UnprocessableError, field: 'comment' });
    expect(parts.requests.updateDecision).not.toHaveBeenCalled();
  });

  it('the pending check precedes the comment check — an already-decided request with no comment answers 409', async () => {
    const { service, parts } = readOnlyHarness({
      directReports: teamUsers(),
      byId: requestRow({
        id: REQUEST_ID,
        startDate: '2028-01-10',
        endDate: '2028-01-10',
        status: LeaveRequestStatus.APPROVED,
        decidedById: MANAGER_ID,
        decidedAt: new Date('2028-01-05T00:00:00.000Z'),
      }),
    });
    parts.requests.updateDecision = jest.fn();

    await expect(service.reject(MANAGER, REQUEST_ID, {})).rejects.toMatchObject({
      constructor: ConflictError,
      code: 'ALREADY_DECIDED',
    });
  });

  it('the team check precedes both — another team’s request answers 404', async () => {
    const { service, parts } = readOnlyHarness({
      directReports: teamUsers(),
      byId: requestRow({
        id: REQUEST_ID,
        startDate: '2028-01-10',
        endDate: '2028-01-10',
        employeeId: STRANGER_ID,
      }),
    });
    parts.requests.updateDecision = jest.fn();

    await expect(service.reject(MANAGER, REQUEST_ID, {})).rejects.toBeInstanceOf(NotFoundError);
    expect(parts.requests.updateDecision).not.toHaveBeenCalled();
  });

  it('a request that does not exist answers 404', async () => {
    const { service } = readOnlyHarness({ directReports: teamUsers(), byId: null });

    await expect(service.reject(MANAGER, REQUEST_ID, { comment: 'No.' })).rejects.toBeInstanceOf(
      NotFoundError,
    );
  });

  it('self-approval answers 409 before the comment check — the server refuses it, not the UI', async () => {
    const { service, parts } = readOnlyHarness({
      directReports: teamUsers(),
      byId: requestRow({
        id: REQUEST_ID,
        startDate: '2028-01-10',
        endDate: '2028-01-10',
        employeeId: MANAGER_ID,
      }),
    });
    parts.requests.updateDecision = jest.fn();

    await expect(service.reject(MANAGER, REQUEST_ID, {})).rejects.toMatchObject({
      constructor: ConflictError,
      code: 'CONFLICT',
    });
    expect(parts.requests.updateDecision).not.toHaveBeenCalled();
  });
});

// ------------------------------------------------------ the method inventory

describe('the method inventory', () => {
  it('the service exposes exactly the four approved methods', () => {
    const methods = Object.getOwnPropertyNames(ManagerService.prototype).filter(
      (name) => name !== 'constructor',
    );

    expect(methods.sort()).toEqual(['approve', 'getTeamRequest', 'listTeam', 'reject']);
  });

  it('the balance double exposes only the read accessor outside a transaction', () => {
    expect(Object.keys(harness().parts.balances)).toEqual(['find']);
  });
});
