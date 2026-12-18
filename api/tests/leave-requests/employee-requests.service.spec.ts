import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from '../../src/common/errors/domain-errors';
import { TransactionRunner, TransactionScope } from '../../src/common/transaction/transaction.runner';
import { IdentityService } from '../../src/identity/identity.service';
import { LeaveBalance } from '../../src/persistence/leave-balance.entity';
import { LeaveRequest } from '../../src/persistence/leave-request.entity';
import { LeaveRequestYearSplit } from '../../src/persistence/leave-request-year-split.entity';
import { LeaveType } from '../../src/persistence/leave-type.entity';
import { LeaveRequestStatus, Role } from '../../src/persistence/enums';
import { Actor, MAX_PAGE_SIZE } from '../../src/persistence/shared-types';
import {
  EmployeeRequestsService,
  LeaveRequestDraft,
} from '../../src/leave-requests/employee-requests.service';

/**
 * Step 3 — Business Logic Unit Testing for **S-3 `EmployeeRequestsService`**.
 *
 * Source: `component-methods.md` §5 · `services.md` §4.3, §5.1, §5.3 ·
 * `business-logic-model.md` §2–§6, §9 · `business-rules.md` §1–§6 ·
 * `domain-entities.md` §2–§5, §7–§8 ·
 * `aidlc-docs/construction/plans/u-4-employee-leave-code-generation-plan.md`
 * §1.5, §3.1 Step 3.
 *
 * These are U-4's **own** unit tests, **additional to** the 261 numbered
 * checkpoint rows, which belong to U-9. They create no checkpoint, renumber
 * none and redefine none.
 *
 * **C-4 carries a "No PBT properties identified" marker** in the Register §4 —
 * *"It orchestrates… Every property it exercises is owned by a domain rule it
 * calls (C-9, C-10, C-11)… A service that delegates every decision holds no
 * property of its own."* This file is that example-based suite, and the marker
 * is carried forward unchanged (plan §7.2). The two properties U-4's path
 * exercises — **P-3** and **P-8** — are already verified by U-2's
 * `tests/domain/properties.spec.ts`, and U-4 modifies no file under `domain/`.
 *
 * **The fourteen boundary conditions** (`business-rules.md` §1) are named in the
 * `describe` blocks below.
 */

// ------------------------------------------------------------------ fixtures

const EMPLOYEE_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_ID = '44444444-4444-4444-8444-444444444444';

const ANNUAL_ID = 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa';

const EMPLOYEE: Actor = { id: EMPLOYEE_ID, role: Role.EMPLOYEE };
const MANAGER: Actor = { id: EMPLOYEE_ID, role: Role.MANAGER };

/** The code is a seed placeholder — no approved source fixes a literal value. */
function leaveTypes(): LeaveType[] {
  return [
    new LeaveType({ id: ANNUAL_ID, code: 'annual', nameEn: 'Annual Leave', nameBn: 'বার্ষিক ছুটি' }),
  ];
}

function balance(year: number, opening: number, used = 0): LeaveBalance {
  return new LeaveBalance({
    id: `balance-${year}`,
    employeeId: EMPLOYEE_ID,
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
    employeeId: EMPLOYEE_ID,
    leaveTypeId: ANNUAL_ID,
    reason: 'A reason.',
    workingDays: 1,
    status: LeaveRequestStatus.PENDING,
    ...overrides,
  });
}

function splitRow(leaveYear: number, workingDays: number): LeaveRequestYearSplit {
  return new LeaveRequestYearSplit({
    leaveRequestId: 'r1',
    leaveYear,
    workingDays,
    balanceId: `balance-${leaveYear}`,
  });
}

function draft(overrides: Partial<LeaveRequestDraft> = {}): LeaveRequestDraft {
  return {
    leaveTypeId: ANNUAL_ID,
    startDate: '2028-01-10',
    endDate: '2028-01-10',
    reason: 'A reason.',
    ...overrides,
  };
}

// ------------------------------------------------------------------ harness

/** One `save` the scope recorded — the entity it went to, and the row it wrote. */
interface Saved {
  readonly name: string;
  readonly row: unknown;
}

/** One read the scope served — the entity, and the predicate it was asked for. */
interface Read {
  readonly name: string;
  readonly where: Record<string, unknown>;
}

interface HarnessOptions {
  /** The employee's existing requests, as the overlap read sees them. */
  readonly existing?: LeaveRequest[];
  /** Explicit pages, when the walk across them is what the test is about. */
  readonly pages?: LeaveRequest[][];
  /** The `total` the paged read reports. */
  readonly total?: number;
  /** The row a `findById` inside a transaction returns. */
  readonly byId?: LeaveRequest | null;
  /** The row `updateStatus` reads back. */
  readonly afterUpdate?: LeaveRequest;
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
 * transactional `EntityManager` double.
 *
 * The service constructs U-1's own repository classes against the scope, so a
 * scope is an `EntityManager` — the same construction U-1's own tests use
 * (`new LeaveRequestRepository({} as never)`). Both halves therefore serve the
 * same fixtures, and a test can assert on either.
 */
function harness(options: HarnessOptions = {}) {
  const balances = options.balances ?? [];
  const existing = options.existing ?? [];
  const pages = options.pages;
  const writes: { saved: Saved[]; updated: unknown[] } = { saved: [], updated: [] };
  const reads: Read[] = [];
  const listReads: number[] = [];

  const repositoryFor = (entity: unknown) => {
    const name = (entity as { name: string }).name;
    return {
      create: (row: unknown) => row,
      save: async (row: unknown) => {
        writes.saved.push({ name, row });
        return row;
      },
      findOne: async ({ where }: { where: Record<string, unknown> }) => {
        reads.push({ name, where });
        if (name === 'LeaveBalance') {
          return balances.find((row) => row.leaveYear === where.leaveYear) ?? null;
        }
        return options.byId === undefined ? null : options.byId;
      },
      findOneByOrFail: async () => options.afterUpdate ?? null,
      find: async () => [],
      findAndCount: async ({ skip, take }: { skip: number; take: number }) => {
        listReads.push(skip);
        if (pages !== undefined) {
          return [pages[Math.floor(skip / take)] ?? [], options.total ?? pages.flat().length];
        }
        return [existing, options.total ?? existing.length];
      },
      update: async (_where: unknown, patch: unknown) => {
        writes.updated.push(patch);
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
        .mockImplementation(async (id: string) =>
          options.byId === undefined ? null : { ...options.byId, id },
        ),
      listByEmployee: jest.fn().mockImplementation(async () => {
        listReads.push(0);
        return {
          items: existing,
          page: 1,
          pageSize: MAX_PAGE_SIZE,
          total: options.total ?? existing.length,
        };
      }),
      insert: jest.fn(),
      updateStatus: jest.fn(),
    },
    splits: {
      listByRequest: jest.fn().mockResolvedValue(options.splits ?? []),
      insertMany: jest.fn(),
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

  // A real `IdentityService` — the ownership rule is U-3's and is not doubled.
  const service = new EmployeeRequestsService(
    parts.requests as never,
    parts.splits as never,
    parts.balances as never,
    parts.leaveTypes as never,
    new IdentityService({} as never),
    runner,
  );

  return { service, parts, writes, reads, listReads, runner };
}

/** A service whose transaction runner must never be called — the read paths. */
function readOnlyHarness(options: HarnessOptions = {}) {
  const built = harness(options);
  const run = jest.fn();
  return {
    ...built,
    service: new EmployeeRequestsService(
      built.parts.requests as never,
      built.parts.splits as never,
      built.parts.balances as never,
      built.parts.leaveTypes as never,
      new IdentityService({} as never),
      { run } as unknown as TransactionRunner,
    ),
    run,
  };
}

// ---------------------------------------------------------- conditions 1 and 4

describe('boundary conditions 1 and 4 — T-1 encloses the request row and its split rows, together', () => {
  it('writes the request row and one split row per touched year', async () => {
    const { service, writes } = harness({ balances: [balance(2028, 10)] });

    const result = await service.submit(EMPLOYEE, draft());

    expect(writes.saved.map((entry) => entry.name)).toEqual([
      'LeaveRequest',
      'LeaveRequestYearSplit',
    ]);
    expect(result.status).toBe(LeaveRequestStatus.PENDING);
    expect(result.yearSplits).toEqual([{ year: 2028, workingDays: 1 }]);
  });

  it('a request spanning two years produces two split rows summing to the working days — E-01-S6', async () => {
    // 28 Dec 2028 … 3 Jan 2029 is 2 + 3 = 5 working days.
    const { service, writes } = harness({ balances: [balance(2028, 10), balance(2029, 10)] });

    const result = await service.submit(
      EMPLOYEE,
      draft({ startDate: '2028-12-28', endDate: '2029-01-03' }),
    );

    expect(result.workingDays).toBe(5);
    expect(result.yearSplits).toEqual([
      { year: 2028, workingDays: 2 },
      { year: 2029, workingDays: 3 },
    ]);

    const splitRows = writes.saved[1].row as { leaveYear: number; balanceId: string }[];
    expect(splitRows.map((row) => row.leaveYear)).toEqual([2028, 2029]);
    // Each split row names the balance it deducts from — T-1 step 6.
    expect(splitRows.map((row) => row.balanceId)).toEqual(['balance-2028', 'balance-2029']);
  });

  it('the request insert and the split inserts are the only writes', async () => {
    const { service, writes } = harness({ balances: [balance(2028, 10)] });

    await service.submit(EMPLOYEE, draft());

    expect(writes.updated).toHaveLength(0);
    expect(writes.saved).toHaveLength(2);
  });
});

// ---------------------------------------------------------- conditions 2 and 9

describe('boundary conditions 2 and 9 — both refusals run before the first write', () => {
  it('an approved request blocks an overlap with 409 OVERLAP and writes nothing — E-02-S5', async () => {
    const { service, writes } = harness({
      balances: [balance(2028, 10)],
      existing: [
        requestRow({
          id: 'existing',
          startDate: '2028-01-10',
          endDate: '2028-01-10',
          status: LeaveRequestStatus.APPROVED,
        }),
      ],
    });

    await expect(service.submit(EMPLOYEE, draft())).rejects.toMatchObject({
      constructor: ConflictError,
      code: 'OVERLAP',
    });
    expect(writes.saved).toHaveLength(0);
  });

  it('a pending request also blocks — E-03-S9', async () => {
    const { service } = harness({
      balances: [balance(2028, 10)],
      existing: [
        requestRow({
          id: 'existing',
          startDate: '2028-01-10',
          endDate: '2028-01-10',
          status: LeaveRequestStatus.PENDING,
        }),
      ],
    });

    await expect(service.submit(EMPLOYEE, draft())).rejects.toMatchObject({ code: 'OVERLAP' });
  });

  it('a request that merely touches the dates without overlapping is admitted', async () => {
    const { service } = harness({
      balances: [balance(2028, 10)],
      existing: [requestRow({ id: 'existing', startDate: '2028-01-05', endDate: '2028-01-09' })],
    });

    await expect(service.submit(EMPLOYEE, draft())).resolves.toBeDefined();
  });

  it.each([LeaveRequestStatus.REJECTED, LeaveRequestStatus.CANCELLED])(
    'a %s request does not block — it no longer represents an absence',
    async (status) => {
      const { service, writes } = harness({
        balances: [balance(2028, 10)],
        existing: [
          requestRow({ id: 'existing', startDate: '2028-01-10', endDate: '2028-01-10', status }),
        ],
      });

      await expect(service.submit(EMPLOYEE, draft())).resolves.toBeDefined();
      expect(writes.saved).toHaveLength(2);
    },
  );

  it('an insufficient balance answers 409 INSUFFICIENT_BALANCE and writes nothing', async () => {
    const { service, writes } = harness({ balances: [balance(2028, 1)] });

    await expect(
      service.submit(EMPLOYEE, draft({ startDate: '2028-01-10', endDate: '2028-01-12' })),
    ).rejects.toMatchObject({ constructor: ConflictError, code: 'INSUFFICIENT_BALANCE' });
    expect(writes.saved).toHaveLength(0);
  });

  it('the sufficiency test is per year, not on a total — SR-05', async () => {
    const { service, writes } = harness({ balances: [balance(2028, 10), balance(2029, 1)] });

    await expect(
      service.submit(EMPLOYEE, draft({ startDate: '2028-12-28', endDate: '2029-01-03' })),
    ).rejects.toMatchObject({ code: 'INSUFFICIENT_BALANCE' });
    expect(writes.saved).toHaveLength(0);
  });

  it('a touched year with no balance row is refused with the approved 409 — E-06-S15 AC-4', async () => {
    const { service, writes } = harness({ balances: [] });

    await expect(service.submit(EMPLOYEE, draft())).rejects.toMatchObject({
      constructor: ConflictError,
      code: 'INSUFFICIENT_BALANCE',
    });
    expect(writes.saved).toHaveLength(0);
  });

  it('an end date before the start date answers 422 naming end_date — E-02-S1 AC-7', async () => {
    const { service } = readOnlyHarness();

    await expect(
      service.preview(EMPLOYEE, draft({ startDate: '2028-01-12', endDate: '2028-01-10' })),
    ).rejects.toMatchObject({ constructor: ValidationError, field: 'end_date' });
  });
});

// --------------------------------------------------------- conditions 3 and 14

describe('boundary conditions 3 and 14 — no balance row is touched and used_days is never written', () => {
  it('the balance double exposes only the read accessor', () => {
    expect(Object.keys(harness().parts.balances)).toEqual(['find']);
  });

  it('submission reads the balance and issues no update against it', async () => {
    const { service, reads, writes } = harness({ balances: [balance(2028, 10)] });

    await service.submit(EMPLOYEE, draft());

    expect(reads.filter((read) => read.name === 'LeaveBalance')).toHaveLength(1);
    expect(writes.updated).toHaveLength(0);
    expect(writes.saved.every((entry) => entry.name !== 'LeaveBalance')).toBe(true);
  });
});

// ---------------------------------------------------------------- condition 5

describe('boundary condition 5 — T-3 encloses the pending check and the status write', () => {
  it('a pending request is cancelled and its decided fields stay null', async () => {
    const { service, writes } = harness({
      byId: requestRow({ id: 'r1', startDate: '2028-01-10', endDate: '2028-01-10' }),
      afterUpdate: requestRow({
        id: 'r1',
        startDate: '2028-01-10',
        endDate: '2028-01-10',
        status: LeaveRequestStatus.CANCELLED,
      }),
    });

    const result = await service.cancel(EMPLOYEE, 'r1');

    expect(result.status).toBe(LeaveRequestStatus.CANCELLED);
    expect(result.decidedById).toBeNull();
    expect(result.decidedAt).toBeNull();
    expect(writes.updated).toEqual([{ status: LeaveRequestStatus.CANCELLED }]);
  });

  it.each([LeaveRequestStatus.APPROVED, LeaveRequestStatus.REJECTED])(
    'cancelling a %s request answers 409 ALREADY_DECIDED — E-03-S7',
    async (status) => {
      const { service, writes } = harness({
        byId: requestRow({ id: 'r1', startDate: '2028-01-10', endDate: '2028-01-10', status }),
      });

      await expect(service.cancel(EMPLOYEE, 'r1')).rejects.toMatchObject({
        constructor: ConflictError,
        code: 'ALREADY_DECIDED',
      });
      expect(writes.updated).toHaveLength(0);
    },
  );

  it('cancelling a request that does not exist answers 404', async () => {
    const { service } = harness({ byId: null });

    await expect(service.cancel(EMPLOYEE, 'r1')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('cancelling another employee’s request answers the same 404', async () => {
    const { service, writes } = harness({
      byId: requestRow({
        id: 'r1',
        startDate: '2028-01-10',
        endDate: '2028-01-10',
        employeeId: OTHER_ID,
      }),
    });

    await expect(service.cancel(EMPLOYEE, 'r1')).rejects.toBeInstanceOf(NotFoundError);
    expect(writes.updated).toHaveLength(0);
  });
});

// ---------------------------------------------------------------- condition 6

describe('boundary condition 6 — a cancelled request is retained, never deleted', () => {
  it('the request double exposes no delete accessor', () => {
    expect(Object.keys(harness().parts.requests).sort()).toEqual([
      'findById',
      'insert',
      'listByEmployee',
      'updateStatus',
    ]);
  });
});

// ---------------------------------------------------------- conditions 7 and 8

describe('boundary conditions 7 and 8 — the preview creates nothing and calls the same rules', () => {
  it('writes nothing and opens no transaction', async () => {
    const { service, run, parts, writes } = readOnlyHarness({
      balances: [balance(2028, 10, 3)],
    });

    const result = await service.preview(EMPLOYEE, draft());

    expect(run).not.toHaveBeenCalled();
    expect(parts.requests.insert).not.toHaveBeenCalled();
    expect(parts.splits.insertMany).not.toHaveBeenCalled();
    expect(writes.saved).toHaveLength(0);
    expect(result).toEqual({
      workingDays: 1,
      yearSplits: [{ year: 2028, workingDays: 1 }],
      balances: [{ year: 2028, current: 7, projected: 6 }],
    });
  });

  it('produces the same figures the submission produces — one rule, not two copies', async () => {
    const range = draft({ startDate: '2028-12-28', endDate: '2029-01-03' });
    const balances = [balance(2028, 10), balance(2029, 10)];

    const previewed = await readOnlyHarness({ balances }).service.preview(EMPLOYEE, range);
    const submitted = await harness({ balances }).service.submit(EMPLOYEE, range);

    expect(submitted.workingDays).toBe(previewed.workingDays);
    expect(submitted.yearSplits).toEqual(previewed.yearSplits);
  });

  it('reports rather than refuses — a projected figure may be negative', async () => {
    const { service } = readOnlyHarness({ balances: [balance(2028, 1)] });

    const result = await service.preview(
      EMPLOYEE,
      draft({ startDate: '2028-01-10', endDate: '2028-01-12' }),
    );

    expect(result.balances[0].projected).toBeLessThan(0);
  });

  it('never reads the employee request list — the unexplained read is not performed', async () => {
    const { service, parts } = readOnlyHarness({ balances: [balance(2028, 10)] });

    await service.preview(EMPLOYEE, draft());

    expect(parts.requests.listByEmployee).not.toHaveBeenCalled();
  });

  it('a year with no balance row projects current = 0 and never refuses', async () => {
    const { service } = readOnlyHarness({ balances: [] });

    const result = await service.preview(EMPLOYEE, draft());

    expect(result.balances).toEqual([{ year: 2028, current: 0, projected: -1 }]);
  });
});

// --------------------------------------------------------------- condition 10

describe('boundary condition 10 — another employee’s request and a missing one answer the same 404', () => {
  it('a request that does not exist answers 404', async () => {
    const { service } = readOnlyHarness();

    await expect(service.getOwn(EMPLOYEE, 'missing')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('another employee’s request answers the same 404, never 403', async () => {
    const { service } = readOnlyHarness({
      byId: requestRow({
        id: 'r1',
        startDate: '2028-01-10',
        endDate: '2028-01-10',
        employeeId: OTHER_ID,
      }),
    });

    await expect(service.getOwn(EMPLOYEE, 'r1')).rejects.toBeInstanceOf(NotFoundError);
  });

  it('the owner reads it', async () => {
    const { service } = readOnlyHarness({
      byId: requestRow({ id: 'r1', startDate: '2028-01-10', endDate: '2028-01-10' }),
      splits: [splitRow(2028, 1)],
    });

    const result = await service.getOwn(EMPLOYEE, 'r1');

    expect(result.id).toBe('r1');
    expect(result.leaveTypeCode).toBe('annual');
    expect(result.yearSplits).toEqual([{ year: 2028, workingDays: 1 }]);
  });

  it('a manager reads their own request — the route role is MANAGER too', async () => {
    const { service } = readOnlyHarness({
      byId: requestRow({ id: 'r1', startDate: '2028-01-10', endDate: '2028-01-10' }),
    });

    await expect(service.getOwn(MANAGER, 'r1')).resolves.toBeDefined();
  });
});

// --------------------------------------------------------------- condition 11

describe('boundary condition 11 — the list is paged, sortable and filterable', () => {
  it('returns the four paged fields and forwards the paging', async () => {
    const { service, parts } = readOnlyHarness();

    const result = await service.listOwn(EMPLOYEE, { page: 2, pageSize: 5 });

    expect(Object.keys(result).sort()).toEqual(['items', 'page', 'pageSize', 'total']);
    expect(parts.requests.listByEmployee).toHaveBeenCalledWith(EMPLOYEE_ID, {
      page: 2,
      pageSize: 5,
    });
  });

  it('never lets the query supply an employee id', async () => {
    const { service, parts } = readOnlyHarness();

    await service.listOwn(EMPLOYEE, { employeeId: OTHER_ID } as never);

    expect(parts.requests.listByEmployee).toHaveBeenCalledWith(EMPLOYEE_ID, {});
  });

  it('maps the status, year and sort filters onto the repository query', async () => {
    const { service, parts } = readOnlyHarness();

    await service.listOwn(EMPLOYEE, {
      status: 'APPROVED',
      year: 2028,
      sortBy: 'startDate',
      sortOrder: 'ASC',
    });

    expect(parts.requests.listByEmployee).toHaveBeenCalledWith(EMPLOYEE_ID, {
      status: LeaveRequestStatus.APPROVED,
      year: 2028,
      sort: { by: 'startDate', order: 'ASC' },
    });
  });

  it('ignores a filter it does not recognise rather than inventing a predicate', async () => {
    const { service, parts } = readOnlyHarness();

    await service.listOwn(EMPLOYEE, { status: 'NOT_A_STATUS' });

    expect(parts.requests.listByEmployee).toHaveBeenCalledWith(EMPLOYEE_ID, {});
  });

  it('a half sort falls back to the repository default rather than inventing a half', async () => {
    const { service, parts } = readOnlyHarness();

    await service.listOwn(EMPLOYEE, { sortBy: 'startDate' });

    expect(parts.requests.listByEmployee).toHaveBeenCalledWith(EMPLOYEE_ID, {});
  });

  it('the list row carries no reason and no decidedAt while undecided — D-P1-22', async () => {
    const { service } = readOnlyHarness({
      existing: [requestRow({ id: 'r1', startDate: '2028-01-10', endDate: '2028-01-10' })],
    });

    const result = await service.listOwn(EMPLOYEE, {});

    expect(Object.keys(result.items[0]).sort()).toEqual([
      'endDate',
      'id',
      'leaveTypeCode',
      'startDate',
      'status',
      'workingDays',
    ]);
  });

  it('the list row carries decidedAt once decided', async () => {
    const decidedAt = new Date('2028-01-05T00:00:00.000Z');
    const { service } = readOnlyHarness({
      existing: [
        requestRow({
          id: 'r1',
          startDate: '2028-01-10',
          endDate: '2028-01-10',
          status: LeaveRequestStatus.APPROVED,
          decidedAt,
        }),
      ],
    });

    const result = await service.listOwn(EMPLOYEE, {});

    expect(result.items[0].decidedAt).toEqual(decidedAt);
  });
});

// ------------------------------------------------------ the wire and inventory

describe('the wire shapes and the method inventory', () => {
  it('the service exposes exactly the five approved methods', () => {
    const methods = Object.getOwnPropertyNames(EmployeeRequestsService.prototype).filter(
      (name) => name !== 'constructor',
    );

    expect(methods.sort()).toEqual(['cancel', 'getOwn', 'listOwn', 'preview', 'submit']);
  });

  it('the detail carries the eleven approved fields and no balances field', async () => {
    const { service } = readOnlyHarness({
      byId: requestRow({ id: 'r1', startDate: '2028-01-10', endDate: '2028-01-10' }),
    });

    const result = await service.getOwn(EMPLOYEE, 'r1');

    expect(Object.keys(result).sort()).toEqual([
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

  it('sorts the year splits ascending', async () => {
    const { service } = readOnlyHarness({
      byId: requestRow({ id: 'r1', startDate: '2028-12-28', endDate: '2029-01-03' }),
      splits: [splitRow(2029, 3), splitRow(2028, 2)],
    });

    const result = await service.getOwn(EMPLOYEE, 'r1');

    expect(result.yearSplits).toEqual([
      { year: 2028, workingDays: 2 },
      { year: 2029, workingDays: 3 },
    ]);
  });

  it('a leave type that no longer exists answers 404, not a database error', async () => {
    const { service } = readOnlyHarness({
      byId: requestRow({ id: 'r1', startDate: '2028-01-10', endDate: '2028-01-10' }),
      types: [],
    });

    await expect(service.getOwn(EMPLOYEE, 'r1')).rejects.toBeInstanceOf(NotFoundError);
  });
});

// ------------------------------------------------------ the paged overlap read

describe('the overlap read walks the whole paged list', () => {
  it('reads every page until it holds the total', async () => {
    const { service, listReads } = harness({
      balances: [balance(2028, 10)],
      pages: [
        [requestRow({ id: 'a', startDate: '2028-01-01', endDate: '2028-01-01' })],
        [requestRow({ id: 'b', startDate: '2028-02-01', endDate: '2028-02-01' })],
      ],
      total: 2,
    });

    await expect(service.submit(EMPLOYEE, draft())).resolves.toBeDefined();
    // The first page is read at offset 0, the second at the maximum page size.
    expect(listReads).toEqual([0, MAX_PAGE_SIZE]);
  });

  it('an empty page ends the walk even when the reported total is larger', async () => {
    const { service, listReads } = harness({
      balances: [balance(2028, 10)],
      pages: [[]],
      total: 999,
    });

    await expect(service.submit(EMPLOYEE, draft())).resolves.toBeDefined();
    expect(listReads).toEqual([0]);
  });
});
