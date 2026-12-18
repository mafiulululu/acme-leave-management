import { NotFoundError } from '../../src/common/errors/domain-errors';
import { LeaveBalance } from '../../src/persistence/leave-balance.entity';
import { LeaveType } from '../../src/persistence/leave-type.entity';
import { Role } from '../../src/persistence/enums';
import { Actor } from '../../src/persistence/shared-types';
import { EmployeeBalancesService } from '../../src/balances/employee-balances.service';

/**
 * Step 3 — Business Logic Unit Testing for **S-4 `EmployeeBalancesService`**.
 *
 * Source: `component-methods.md` §6 · `services.md` §4.4 ·
 * `business-logic-model.md` §7 · `domain-entities.md` §6, §8.2 ·
 * `business-rules.md` §1 rows 11, 12, 14 ·
 * `aidlc-docs/construction/plans/u-4-employee-leave-code-generation-plan.md`
 * §1.5, §3.1 Step 3, §6.11, §6.12.
 *
 * These are U-4's **own** unit tests, **additional to** the 261 numbered
 * checkpoint rows, which belong to U-9.
 *
 * **C-5 carries a "No PBT properties identified" marker** in the Register §4 —
 * *"It returns the caller's own balance rows and restricts the result to the
 * caller. It computes nothing — the remaining-balance arithmetic is C-10's, and
 * that property is P-3."* This file is that example-based suite, and the marker
 * is carried forward unchanged (plan §7.2).
 *
 * **The one arithmetic rule this unit touches is `BalanceEngine.remaining`**,
 * and it is asserted here only as the delegation it is — P-3 itself is verified
 * by U-2's `tests/domain/properties.spec.ts`.
 */

const EMPLOYEE_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_ID = '44444444-4444-4444-8444-444444444444';

const ANNUAL_ID = 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa';
const CASUAL_ID = 'cccccccc-3333-4333-8333-cccccccccccc';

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
  leaveTypeId: string,
  leaveYear: number,
  openingDays: number,
  usedDays = 0,
): LeaveBalance {
  return new LeaveBalance({
    id: `balance-${leaveTypeId}-${leaveYear}`,
    employeeId: EMPLOYEE_ID,
    leaveTypeId,
    leaveYear,
    openingDays,
    usedDays,
  });
}

/** A repository double that records the query it was called with. */
function repositoryWith(rows: LeaveBalance[]) {
  return {
    listByEmployee: jest
      .fn()
      .mockImplementation(async () => ({ items: rows, page: 1, pageSize: 20, total: rows.length })),
  };
}

function service(rows: LeaveBalance[], types: LeaveType[] = leaveTypes()) {
  const balances = repositoryWith(rows);
  const leaveTypesDouble = { listAll: jest.fn().mockResolvedValue(types) };
  return {
    service: new EmployeeBalancesService(balances as never, leaveTypesDouble as never),
    balances,
    leaveTypes: leaveTypesDouble,
  };
}

// ------------------------------------------------- E-01-S2 · the approved row

describe('E-01-S2 — the balance per leave type per leave year', () => {
  it('returns one entry per balance the employee holds — AC-1', async () => {
    const { service: sut } = service([balance(ANNUAL_ID, 2028, 10), balance(CASUAL_ID, 2028, 5)]);

    const result = await sut.listOwn(EMPLOYEE, {});

    expect(result.items).toHaveLength(2);
    expect(result.items.map((item) => item.leaveTypeCode).sort()).toEqual(['annual', 'casual']);
    expect(result.items.every((item) => item.leaveYear === 2028)).toBe(true);
  });

  it('the remaining value is opening days minus used days — AC-2 / QA-006', async () => {
    const { service: sut } = service([balance(ANNUAL_ID, 2028, 10, 3)]);

    const result = await sut.listOwn(EMPLOYEE, {});

    expect(result.items[0]).toEqual({
      leaveTypeCode: 'annual',
      leaveYear: 2028,
      openingDays: 10,
      usedDays: 3,
      remainingDays: 7,
    });
  });

  it('shows no row for a leave type and year the employee does not hold — AC-5 / QA-009', async () => {
    const { service: sut } = service([balance(ANNUAL_ID, 2028, 10)]);

    const result = await sut.listOwn(EMPLOYEE, {});

    expect(result.items.map((item) => item.leaveTypeCode)).toEqual(['annual']);
  });

  it('answers 200-shaped paged output — AC-3 / QA-007', async () => {
    const { service: sut } = service([balance(ANNUAL_ID, 2028, 10)]);

    const result = await sut.listOwn(EMPLOYEE, {});

    expect(Object.keys(result).sort()).toEqual(['items', 'page', 'pageSize', 'total']);
  });
});

// ------------------------------------------------------- boundary condition 12

describe('boundary condition 12 — the read is the actor’s own and never another employee’s', () => {
  it('filters on the actor id, never on the query', async () => {
    const { service: sut, balances } = service([]);

    await sut.listOwn(EMPLOYEE, { employeeId: OTHER_ID } as never);

    expect(balances.listByEmployee).toHaveBeenCalledWith(EMPLOYEE_ID, {});
  });

  it('the row carries no employee identifier', async () => {
    const { service: sut } = service([balance(ANNUAL_ID, 2028, 10)]);

    const result = await sut.listOwn(EMPLOYEE, {});

    expect(Object.keys(result.items[0]).sort()).toEqual([
      'leaveTypeCode',
      'leaveYear',
      'openingDays',
      'remainingDays',
      'usedDays',
    ]);
  });
});

// ------------------------------------------------------- boundary condition 11

describe('boundary condition 11 — the list is paged and filterable', () => {
  it('forwards the paging — QA-217', async () => {
    const { service: sut, balances } = service([]);

    await sut.listOwn(EMPLOYEE, { page: 3, pageSize: 7 });

    expect(balances.listByEmployee).toHaveBeenCalledWith(EMPLOYEE_ID, { page: 3, pageSize: 7 });
  });

  it('maps the query’s `year` onto the repository’s `leaveYear`', async () => {
    const { service: sut, balances } = service([]);

    await sut.listOwn(EMPLOYEE, { year: 2028 });

    expect(balances.listByEmployee).toHaveBeenCalledWith(EMPLOYEE_ID, { leaveYear: 2028 });
  });

  it('exposes no sort — the repository orders by leaveYear DESC fixed', async () => {
    const { service: sut, balances } = service([]);

    await sut.listOwn(EMPLOYEE, { sortBy: 'leaveYear', sortOrder: 'ASC' } as never);

    expect(balances.listByEmployee).toHaveBeenCalledWith(EMPLOYEE_ID, {});
  });
});

// ------------------------------------------------------- boundary condition 14

describe('boundary condition 14 — this unit reads the balance and never writes it', () => {
  it('the repository double exposes only the read accessor', () => {
    expect(Object.keys(repositoryWith([]))).toEqual(['listByEmployee']);
  });

  it('the service exposes exactly the one approved method', () => {
    const methods = Object.getOwnPropertyNames(EmployeeBalancesService.prototype).filter(
      (name) => name !== 'constructor',
    );

    expect(methods).toEqual(['listOwn']);
  });
});

// -------------------------------------------------------------- the code mapping

describe('the leave type code is mapped through the one approved accessor', () => {
  it('reads the three fixed types once', async () => {
    const { service: sut, leaveTypes: types } = service([balance(ANNUAL_ID, 2028, 10)]);

    await sut.listOwn(EMPLOYEE, {});

    expect(types.listAll).toHaveBeenCalledTimes(1);
  });

  it('a leave type that no longer exists answers 404, not a database error', async () => {
    const { service: sut } = service([balance(ANNUAL_ID, 2028, 10)], []);

    await expect(sut.listOwn(EMPLOYEE, {})).rejects.toBeInstanceOf(NotFoundError);
  });
});
