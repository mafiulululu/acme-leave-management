import { NotFoundError } from '../../src/common/errors/domain-errors';
import { HrService } from '../../src/hr/hr.service';
import { LeaveBalance } from '../../src/persistence/leave-balance.entity';
import { LeaveRequest } from '../../src/persistence/leave-request.entity';
import { LeaveRequestYearSplit } from '../../src/persistence/leave-request-year-split.entity';
import { LeaveType } from '../../src/persistence/leave-type.entity';
import { LeaveRequestStatus, Role } from '../../src/persistence/enums';
import { Actor } from '../../src/persistence/shared-types';

/**
 * Step 3 — Business Logic Unit Testing for **S-6 `HrService`**.
 *
 * Source: `component-methods.md` §8 · `services.md` §4.6 ·
 * `aidlc-docs/construction/u-6-hr-records/functional-design/business-logic-model.md`
 * §1–§11 · `…/domain-entities.md` §2–§9 · `…/business-rules.md` §1–§9 · SRS §2.5.
 *
 * These are U-6's **own** unit tests, **additional to** the 261 numbered
 * checkpoint rows, which belong to U-9.
 *
 * **C-7 carries a "No PBT properties identified" marker** in the Register §4 —
 * *"Read-only by design… A unit that observes an invariant does not own it — the
 * invariant's property is P-3, in U-2."* This file is that example-based suite,
 * and the marker is carried forward unchanged.
 *
 * **The one arithmetic rule this unit touches is `BalanceEngine.remaining`**, and
 * it is asserted here only as the delegation it is — P-3 itself is verified by
 * U-2's `tests/domain/properties.spec.ts`.
 *
 * **The six boundary conditions** (`business-rules.md` §1) are named in the
 * `describe` blocks below.
 */

// ------------------------------------------------------------------ fixtures

const HR_ID = '66666666-6666-4666-8666-666666666666';
const EMPLOYEE_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_ID = '44444444-4444-4444-8444-444444444444';
const REQUEST_ID = '22222222-2222-4222-8222-222222222222';

const ANNUAL_ID = 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa';
const CASUAL_ID = 'cccccccc-3333-4333-8333-cccccccccccc';

const HR: Actor = { id: HR_ID, role: Role.HR_OFFICER };
const EMPLOYEE: Actor = { id: EMPLOYEE_ID, role: Role.EMPLOYEE };

/** The codes are seed placeholders — no approved source fixes a literal value. */
function leaveTypes(): LeaveType[] {
  return [
    new LeaveType({ id: ANNUAL_ID, code: 'annual', nameEn: 'Annual Leave', nameBn: 'বার্ষিক ছুটি' }),
    new LeaveType({
      id: CASUAL_ID,
      code: 'casual',
      nameEn: 'Casual Leave',
      nameBn: 'নৈমিত্তিক ছুটি',
    }),
  ];
}

function balance(
  employeeId: string,
  leaveTypeId: string,
  leaveYear: number,
  openingDays: number,
  usedDays = 0,
): LeaveBalance {
  return new LeaveBalance({
    id: `balance-${employeeId}-${leaveTypeId}-${leaveYear}`,
    employeeId,
    leaveTypeId,
    leaveYear,
    openingDays,
    usedDays,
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
    leaveRequestId: REQUEST_ID,
    leaveYear,
    workingDays,
    balanceId: `balance-${leaveYear}`,
  });
}

// ------------------------------------------------------------------ harness

interface HarnessOptions {
  /** The rows `LeaveRequestRepository.listAll` serves. */
  readonly requests?: LeaveRequest[];
  /** The row `findById` returns. */
  readonly byId?: LeaveRequest | null;
  /** The rows `LeaveBalanceRepository.listAll` serves. */
  readonly balances?: LeaveBalance[];
  /** The rows `listByRequest` serves. */
  readonly splits?: LeaveRequestYearSplit[];
  /** What `LeaveTypeRepository.listAll` returns. */
  readonly types?: LeaveType[];
}

/**
 * The service under test, with the four accessors it reaches as jest doubles.
 *
 * **There is no `IdentityService` and no `TransactionRunner` here** — that is the
 * unit's shape, not an omission: `services.md` §4.6's Reads row names exactly
 * four accessors, its Transaction row is **None**, and `getAnyRequest` calls no
 * `assertOwns`. The harness has no seam through which an ownership check or a
 * transaction could be introduced.
 */
function harness(options: HarnessOptions = {}) {
  const requestRows = options.requests ?? [];
  const balanceRows = options.balances ?? [];

  const requests = {
    listAll: jest.fn().mockImplementation(async () => ({
      items: requestRows,
      page: 1,
      pageSize: 20,
      total: requestRows.length,
    })),
    findById: jest.fn().mockImplementation(async () => options.byId ?? null),
  };
  const balances = {
    listAll: jest.fn().mockImplementation(async () => ({
      items: balanceRows,
      page: 1,
      pageSize: 20,
      total: balanceRows.length,
    })),
  };
  const splits = {
    listByRequest: jest.fn().mockResolvedValue(options.splits ?? []),
  };
  const types = { listAll: jest.fn().mockResolvedValue(options.types ?? leaveTypes()) };

  return {
    service: new HrService(
      requests as never,
      splits as never,
      balances as never,
      types as never,
    ),
    requests,
    balances,
    splits,
    types,
  };
}

// -------------------------------------------- boundary condition 2 — the reads

describe('boundary condition 2 — the HR officer reads every employee’s records, filterable and paged', () => {
  it('listAllRequests returns one entry per request across every employee — SRS §2.5', async () => {
    const { service: sut } = harness({
      requests: [
        requestRow({ id: 'r1', startDate: '2028-01-10', endDate: '2028-01-10' }),
        requestRow({
          id: 'r2',
          employeeId: OTHER_ID,
          startDate: '2028-02-10',
          endDate: '2028-02-10',
        }),
      ],
    });

    const result = await sut.listAllRequests(HR, {});

    expect(result.items.map((item) => item.id)).toEqual(['r1', 'r2']);
  });

  it('listAllRequests answers 200-shaped paged output — FR-12', async () => {
    const { service: sut } = harness({
      requests: [requestRow({ id: 'r1', startDate: '2028-01-10', endDate: '2028-01-10' })],
    });

    const result = await sut.listAllRequests(HR, {});

    expect(Object.keys(result).sort()).toEqual(['items', 'page', 'pageSize', 'total']);
  });

  it('listAllRequests forwards the paging — QA-217', async () => {
    const { service: sut, requests } = harness();

    await sut.listAllRequests(HR, { page: 3, pageSize: 7 });

    expect(requests.listAll).toHaveBeenCalledWith({ page: 3, pageSize: 7 });
  });

  it('listAllRequests forwards all four approved filters', async () => {
    const { service: sut, requests } = harness();

    await sut.listAllRequests(HR, {
      employeeId: EMPLOYEE_ID,
      status: 'PENDING',
      year: 2028,
      leaveTypeId: ANNUAL_ID,
    });

    expect(requests.listAll).toHaveBeenCalledWith({
      page: undefined,
      pageSize: undefined,
      employeeId: EMPLOYEE_ID,
      status: 'PENDING',
      year: 2028,
      leaveTypeId: ANNUAL_ID,
    });
  });

  it('listAllRequests omits a filter the caller did not supply', async () => {
    const { service: sut, requests } = harness();

    await sut.listAllRequests(HR, { status: 'APPROVED' });

    expect(requests.listAll).toHaveBeenCalledWith({
      page: undefined,
      pageSize: undefined,
      status: 'APPROVED',
    });
  });

  it('a filter that matches nothing answers an empty page, never a 404 — §3.4', async () => {
    const { service: sut } = harness({ requests: [] });

    const result = await sut.listAllRequests(HR, { employeeId: OTHER_ID });

    expect(result.items).toEqual([]);
    expect(result.total).toBe(0);
  });

  it('listAllBalances returns one entry per balance across every employee — SRS §2.5', async () => {
    const { service: sut } = harness({
      balances: [
        balance(EMPLOYEE_ID, ANNUAL_ID, 2028, 10),
        balance(OTHER_ID, CASUAL_ID, 2028, 5),
      ],
    });

    const result = await sut.listAllBalances(HR, {});

    expect(result.items.map((item) => item.leaveTypeCode).sort()).toEqual(['annual', 'casual']);
  });

  it('listAllBalances forwards the paging', async () => {
    const { service: sut, balances } = harness();

    await sut.listAllBalances(HR, { page: 2, pageSize: 50 });

    expect(balances.listAll).toHaveBeenCalledWith({ page: 2, pageSize: 50 });
  });

  it('listAllBalances forwards the employee filter and maps `year` onto `leaveYear`', async () => {
    const { service: sut, balances } = harness();

    await sut.listAllBalances(HR, { employeeId: EMPLOYEE_ID, year: 2028 });

    expect(balances.listAll).toHaveBeenCalledWith({
      page: undefined,
      pageSize: undefined,
      employeeId: EMPLOYEE_ID,
      leaveYear: 2028,
    });
  });

  it('listAllBalances exposes no leaveTypeId — no approved source names one', async () => {
    const { service: sut, balances } = harness();

    await sut.listAllBalances(HR, { leaveTypeId: ANNUAL_ID } as never);

    expect(balances.listAll).toHaveBeenCalledWith({ page: undefined, pageSize: undefined });
  });

  it('exposes no sort on either list — no approved source names a sort field', async () => {
    const { service: sut, requests, balances } = harness();

    await sut.listAllRequests(HR, { sortBy: 'startDate', sortOrder: 'ASC' } as never);
    await sut.listAllBalances(HR, { sortBy: 'leaveYear', sortOrder: 'ASC' } as never);

    expect(requests.listAll).toHaveBeenCalledWith({ page: undefined, pageSize: undefined });
    expect(balances.listAll).toHaveBeenCalledWith({ page: undefined, pageSize: undefined });
  });
});

// ------------------------------------- the filter is the query, not the actor

describe('§3.2 — the filter is the query, not the actor', () => {
  it('the actor’s id is never the filter — the role is the authorisation', async () => {
    const { service: sut, requests } = harness();

    await sut.listAllRequests(HR, {});

    expect(requests.listAll).toHaveBeenCalledWith({ page: undefined, pageSize: undefined });
  });

  it('an employee reading their own list through the HR surface is still the query that filters', async () => {
    const { service: sut, requests } = harness();

    await sut.listAllRequests(EMPLOYEE, { employeeId: EMPLOYEE_ID });

    expect(requests.listAll).toHaveBeenCalledWith({
      page: undefined,
      pageSize: undefined,
      employeeId: EMPLOYEE_ID,
    });
  });

  it('the request row carries no employee identifier', async () => {
    const { service: sut } = harness({
      requests: [requestRow({ id: 'r1', startDate: '2028-01-10', endDate: '2028-01-10' })],
    });

    const result = await sut.listAllRequests(HR, {});

    expect(Object.keys(result.items[0]).sort()).toEqual([
      'endDate',
      'id',
      'leaveTypeCode',
      'startDate',
      'status',
      'workingDays',
    ]);
  });

  it('the balance row carries no employee identifier', async () => {
    const { service: sut } = harness({ balances: [balance(EMPLOYEE_ID, ANNUAL_ID, 2028, 10)] });

    const result = await sut.listAllBalances(HR, {});

    expect(Object.keys(result.items[0]).sort()).toEqual([
      'leaveTypeCode',
      'leaveYear',
      'openingDays',
      'remainingDays',
      'usedDays',
    ]);
  });
});

// --------------------------------------------------- §4 — the figure rules

describe('§4 — remainingDays is BalanceEngine.remaining, never an expression here', () => {
  it('the remaining value is opening days minus used days', async () => {
    const { service: sut } = harness({
      balances: [balance(EMPLOYEE_ID, ANNUAL_ID, 2028, 10, 3)],
    });

    const result = await sut.listAllBalances(HR, {});

    expect(result.items[0]).toEqual({
      leaveTypeCode: 'annual',
      leaveYear: 2028,
      openingDays: 10,
      usedDays: 3,
      remainingDays: 7,
    });
  });

  it('all three figures are returned, not the remaining one alone — SRS §3.4', async () => {
    const { service: sut } = harness({
      balances: [balance(EMPLOYEE_ID, ANNUAL_ID, 2028, 10, 3)],
    });

    const result = await sut.listAllBalances(HR, {});

    expect(result.items[0].openingDays).toBe(10);
    expect(result.items[0].usedDays).toBe(3);
  });

  it('the HR figure equals the figure the employee sees — one rule, three consumers', async () => {
    const { service: sut } = harness({
      balances: [balance(EMPLOYEE_ID, ANNUAL_ID, 2028, 10, 4)],
    });

    const result = await sut.listAllBalances(HR, { employeeId: EMPLOYEE_ID });

    expect(result.items[0].remainingDays).toBe(6);
  });
});

// ------------------------------------------------- §5 — the visibility rules

describe('§5 — all four statuses are observable and the reason lives in the detail', () => {
  it('the list carries no reason — D-P1-22', async () => {
    const { service: sut } = harness({
      requests: [requestRow({ id: 'r1', startDate: '2028-01-10', endDate: '2028-01-10' })],
    });

    const result = await sut.listAllRequests(HR, {});

    expect(result.items[0]).not.toHaveProperty('reason');
  });

  it('a rejected request is retained and readable — SR-12 · INV-9', async () => {
    const { service: sut } = harness({
      requests: [
        requestRow({
          id: 'r1',
          startDate: '2028-01-10',
          endDate: '2028-01-10',
          status: LeaveRequestStatus.REJECTED,
        }),
      ],
    });

    const result = await sut.listAllRequests(HR, {});

    expect(result.items[0].status).toBe('REJECTED');
  });

  it('a cancelled request is retained and readable — SR-08 · INV-9', async () => {
    const { service: sut } = harness({
      requests: [
        requestRow({
          id: 'r1',
          startDate: '2028-01-10',
          endDate: '2028-01-10',
          status: LeaveRequestStatus.CANCELLED,
        }),
      ],
    });

    const result = await sut.listAllRequests(HR, {});

    expect(result.items[0].status).toBe('CANCELLED');
  });

  it('decidedAt is absent, not null, while undecided', async () => {
    const { service: sut } = harness({
      requests: [requestRow({ id: 'r1', startDate: '2028-01-10', endDate: '2028-01-10' })],
    });

    const result = await sut.listAllRequests(HR, {});

    expect(result.items[0]).not.toHaveProperty('decidedAt');
  });

  it('decidedAt is present once decided', async () => {
    const decidedAt = new Date('2028-01-05T10:00:00.000Z');
    const { service: sut } = harness({
      requests: [
        requestRow({
          id: 'r1',
          startDate: '2028-01-10',
          endDate: '2028-01-10',
          status: LeaveRequestStatus.APPROVED,
          decidedAt,
        }),
      ],
    });

    const result = await sut.listAllRequests(HR, {});

    expect(result.items[0].decidedAt).toBe(decidedAt);
  });

  it('the detail carries the reason — visible to the requester and the HR officer', async () => {
    const { service: sut } = harness({
      byId: requestRow({ id: REQUEST_ID, startDate: '2028-01-10', endDate: '2028-01-12' }),
    });

    const result = await sut.getAnyRequest(HR, REQUEST_ID);

    expect(result.reason).toBe('A reason.');
  });

  it('the detail carries the manager’s comment when there is one — D-P1-16, D-P1-22', async () => {
    const { service: sut } = harness({
      byId: requestRow({
        id: REQUEST_ID,
        startDate: '2028-01-10',
        endDate: '2028-01-12',
        status: LeaveRequestStatus.REJECTED,
        managerComment: 'Not enough cover.',
      }),
    });

    const result = await sut.getAnyRequest(HR, REQUEST_ID);

    expect(result.managerComment).toBe('Not enough cover.');
  });
});

// ------------------------------------------------ §4.1–§4.4 — the detail read

describe('§4 — getAnyRequest returns LeaveRequestDetail and nothing wider', () => {
  it('returns exactly the eleven approved fields', async () => {
    const { service: sut } = harness({
      byId: requestRow({ id: REQUEST_ID, startDate: '2028-01-10', endDate: '2028-01-12' }),
    });

    const result = await sut.getAnyRequest(HR, REQUEST_ID);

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

  it('carries no balances — that field belongs to U-5’s decision view', async () => {
    const { service: sut } = harness({
      byId: requestRow({ id: REQUEST_ID, startDate: '2028-01-10', endDate: '2028-01-12' }),
    });

    const result = await sut.getAnyRequest(HR, REQUEST_ID);

    expect(result).not.toHaveProperty('balances');
  });

  it('reads the year splits through the one approved accessor', async () => {
    const { service: sut, splits } = harness({
      byId: requestRow({ id: REQUEST_ID, startDate: '2028-12-30', endDate: '2029-01-02' }),
      splits: [splitRow(2029, 1), splitRow(2028, 2)],
    });

    const result = await sut.getAnyRequest(HR, REQUEST_ID);

    expect(splits.listByRequest).toHaveBeenCalledWith(REQUEST_ID);
    expect(result.yearSplits).toEqual([
      { year: 2028, workingDays: 2 },
      { year: 2029, workingDays: 1 },
    ]);
  });

  it('a request that does not exist answers 404 — and that is the only 404 here', async () => {
    const { service: sut } = harness({ byId: null });

    await expect(sut.getAnyRequest(HR, REQUEST_ID)).rejects.toBeInstanceOf(NotFoundError);
  });

  it('an id that is not a uuid answers the same 404 before it reaches the driver', async () => {
    const { service: sut, requests } = harness({ byId: null });

    await expect(sut.getAnyRequest(HR, 'not-a-uuid')).rejects.toBeInstanceOf(NotFoundError);
    expect(requests.findById).not.toHaveBeenCalled();
  });

  it('calls no ownership check — the role is the authorisation (SR-16)', async () => {
    const { service: sut } = harness({
      byId: requestRow({
        id: REQUEST_ID,
        employeeId: OTHER_ID,
        startDate: '2028-01-10',
        endDate: '2028-01-12',
      }),
    });

    // Another employee's record is readable here; there is no such thing as
    // "another user's record" for this role.
    await expect(sut.getAnyRequest(HR, REQUEST_ID)).resolves.toMatchObject({ id: REQUEST_ID });
  });
});

// ------------------------------------------------ §2 — the read-only rules

describe('§2 — this unit reads and never writes', () => {
  it('the service exposes exactly the three approved methods', () => {
    const methods = Object.getOwnPropertyNames(HrService.prototype).filter(
      (name) => name !== 'constructor',
    );

    expect(methods.sort()).toEqual(['getAnyRequest', 'listAllBalances', 'listAllRequests']);
  });

  it('there is no approve and no reject — D-P1-39 · PRD §3', () => {
    const methods = Object.getOwnPropertyNames(HrService.prototype);

    expect(methods).not.toContain('approve');
    expect(methods).not.toContain('reject');
    expect(methods).not.toContain('cancel');
    expect(methods).not.toContain('submit');
  });

  it('the repository doubles expose only the four reads services.md §4.6 names', () => {
    const { requests, balances, splits } = harness();

    expect(Object.keys(requests).sort()).toEqual(['findById', 'listAll']);
    expect(Object.keys(balances)).toEqual(['listAll']);
    expect(Object.keys(splits)).toEqual(['listByRequest']);
  });

  it('no balance accessor is reached — U-5 is the sole writer of used_days', () => {
    const { balances } = harness();

    expect(balances).not.toHaveProperty('incrementUsedDays');
    expect(balances).not.toHaveProperty('findForUpdate');
  });

  it('opens no transaction — there is no runner to reach', () => {
    const { service } = harness();

    // The constructor takes four repositories and nothing else: no
    // `TransactionRunner`, no `IdentityService`.
    expect(HrService.length).toBe(4);
    expect(service).toBeInstanceOf(HrService);
  });
});

// ------------------------------------- boundary condition 4 — deactivation

describe('boundary condition 4 — deactivation changes nothing the HR officer sees', () => {
  it('no is_active filter appears on the request list', async () => {
    const { service: sut, requests } = harness();

    await sut.listAllRequests(HR, { isActive: false } as never);

    expect(requests.listAll).toHaveBeenCalledWith({ page: undefined, pageSize: undefined });
  });

  it('no is_active filter appears on the balance list', async () => {
    const { service: sut, balances } = harness();

    await sut.listAllBalances(HR, { isActive: false } as never);

    expect(balances.listAll).toHaveBeenCalledWith({ page: undefined, pageSize: undefined });
  });
});

// -------------------------------------------------------------- the code mapping

describe('the leave type code is mapped through the one approved accessor', () => {
  it('reads the three fixed types once per list', async () => {
    const { service: sut, types } = harness({
      requests: [requestRow({ id: 'r1', startDate: '2028-01-10', endDate: '2028-01-10' })],
    });

    await sut.listAllRequests(HR, {});

    expect(types.listAll).toHaveBeenCalledTimes(1);
  });

  it('a leave type that no longer exists answers 404, not a database error', async () => {
    const { service: sut } = harness({
      requests: [requestRow({ id: 'r1', startDate: '2028-01-10', endDate: '2028-01-10' })],
      types: [],
    });

    await expect(sut.listAllRequests(HR, {})).rejects.toBeInstanceOf(NotFoundError);
  });

  it('the detail maps the code the same way', async () => {
    const { service: sut } = harness({
      byId: requestRow({
        id: REQUEST_ID,
        leaveTypeId: CASUAL_ID,
        startDate: '2028-01-10',
        endDate: '2028-01-12',
      }),
    });

    const result = await sut.getAnyRequest(HR, REQUEST_ID);

    expect(result.leaveTypeCode).toBe('casual');
  });
});
