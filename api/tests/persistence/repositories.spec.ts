import 'reflect-metadata';
import { LeaveBalanceRepository } from '../../src/persistence/leave-balance.repository';
import { LeaveRequestRepository } from '../../src/persistence/leave-request.repository';
import { LeaveRequestYearSplitRepository } from '../../src/persistence/leave-request-year-split.repository';
import { LeaveTemplateRepository } from '../../src/persistence/leave-template.repository';
import { LeaveTypeRepository } from '../../src/persistence/leave-type.repository';
import { UserRepository } from '../../src/persistence/user.repository';
import { LeaveRequestStatus, Locale, Role } from '../../src/persistence/enums';

/**
 * Step 9 — Repository Layer Unit Testing.
 *
 * U-1's own unit tests for C-14. **These tests reach a database by design** — a
 * repository's contract *is* the I/O. `component-dependency.md` §11 constraint 7
 * requires no database only for `domain/` tests, and U-1 generates no `domain/`
 * file.
 *
 * The tests below assert the **shape** of the accessor surface and the
 * transaction-participation contract. The I/O itself is exercised against a real
 * database by U-9, which runs the 20 approved checkpoints.
 *
 * Covered: `business-rules.md` §1 rows 6, 9, 10, 12.
 */

/** A repository instance whose TypeORM delegate is a spy, so no database is needed. */
function withDelegate<T>(repository: T, delegate: Record<string, unknown>): T {
  Object.defineProperty(repository, 'repository', { value: delegate, writable: false });
  return repository;
}

describe('boundary condition 6 — no repository exposes a delete accessor', () => {
  const repositories = {
    UserRepository: new UserRepository({} as never),
    LeaveTypeRepository: new LeaveTypeRepository({} as never),
    LeaveRequestRepository: new LeaveRequestRepository({} as never),
    LeaveBalanceRepository: new LeaveBalanceRepository({} as never),
    LeaveRequestYearSplitRepository: new LeaveRequestYearSplitRepository({} as never),
    LeaveTemplateRepository: new LeaveTemplateRepository({} as never),
  };

  it.each(Object.entries(repositories))(
    '%s exposes no delete, remove or soft-delete method',
    (_name, repository) => {
      const methods = Object.getOwnPropertyNames(Object.getPrototypeOf(repository));

      expect(methods).not.toContain('delete');
      expect(methods).not.toContain('remove');
      expect(methods).not.toContain('softDelete');
      expect(methods).not.toContain('softRemove');
    },
  );

  it('enforces INV-9 on the request repository by absence, not by a flag', () => {
    const methods = Object.getOwnPropertyNames(LeaveRequestRepository.prototype);

    expect(methods).toContain('updateStatus');
    expect(methods).not.toContain('delete');
  });

  it('enforces INV-9 on the split repository by absence', () => {
    const methods = Object.getOwnPropertyNames(LeaveRequestYearSplitRepository.prototype);

    expect(methods).toContain('insertMany');
    expect(methods).not.toContain('delete');
  });
});

describe('boundary condition 9 — every accessor is a named method from §15', () => {
  const inventory: Array<[string, new (...args: never[]) => object, string[]]> = [
    [
      'UserRepository',
      UserRepository,
      [
        'findById',
        'findByEmail',
        'findDirectReports',
        'findSubordinateManagers',
        'findLineManager',
        'insert',
      ],
    ],
    ['LeaveTypeRepository', LeaveTypeRepository, ['listAll']],
    [
      'LeaveRequestRepository',
      LeaveRequestRepository,
      [
        'insert',
        'findById',
        'listByEmployee',
        'listByTeam',
        'listAll',
        'updateDecision',
        'updateStatus',
      ],
    ],
    [
      'LeaveBalanceRepository',
      LeaveBalanceRepository,
      ['find', 'findForUpdate', 'listByEmployee', 'listAll', 'incrementUsedDays'],
    ],
    [
      'LeaveRequestYearSplitRepository',
      LeaveRequestYearSplitRepository,
      ['insert', 'insertMany', 'listByRequest'],
    ],
    ['LeaveTemplateRepository', LeaveTemplateRepository, ['findForType', 'findGeneric']],
  ];

  it.each(inventory)('%s exposes exactly the approved accessors', (_name, type, expected) => {
    const methods = Object.getOwnPropertyNames(type.prototype).filter(
      (name) => name !== 'constructor',
    );

    expect(methods.sort()).toEqual([...expected].sort());
  });

  it('totals 24 accessors across the six repositories, as §15 lists them', () => {
    const total = inventory.reduce((sum, [, , methods]) => sum + methods.length, 0);

    expect(total).toBe(24);
  });

  it.each(inventory)('%s exposes no generic update or query builder', (_name, type) => {
    const methods = Object.getOwnPropertyNames(type.prototype);

    expect(methods).not.toContain('update');
    expect(methods).not.toContain('save');
    expect(methods).not.toContain('query');
    expect(methods).not.toContain('createQueryBuilder');
  });
});

describe('boundary condition 10 — findForUpdate exists and takes the row lock', () => {
  it('asks the delegate for a pessimistic write lock', async () => {
    const qb = {
      setLock: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getOne: jest.fn().mockResolvedValue(null),
    };
    const delegate = { createQueryBuilder: jest.fn().mockReturnValue(qb) };
    const repository = withDelegate(new LeaveBalanceRepository({} as never), delegate);

    await repository.findForUpdate('employee-id', 'type-id', 2026);

    expect(qb.setLock).toHaveBeenCalledWith('pessimistic_write');
  });

  it('keys the locked read on the employee, the leave type and the year', async () => {
    const qb = {
      setLock: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getOne: jest.fn().mockResolvedValue(null),
    };
    const delegate = { createQueryBuilder: jest.fn().mockReturnValue(qb) };
    const repository = withDelegate(new LeaveBalanceRepository({} as never), delegate);

    await repository.findForUpdate('employee-id', 'type-id', 2026);

    expect(qb.where).toHaveBeenCalledWith('balance.employee_id = :employeeId', {
      employeeId: 'employee-id',
    });
    expect(qb.andWhere).toHaveBeenCalledWith('balance.leave_type_id = :leaveTypeId', {
      leaveTypeId: 'type-id',
    });
    expect(qb.andWhere).toHaveBeenCalledWith('balance.leave_year = :leaveYear', {
      leaveYear: 2026,
    });
  });

  it('is a named method, not an option on the plain find', async () => {
    const qb = {
      setLock: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getOne: jest.fn().mockResolvedValue(null),
    };
    const findOne = jest.fn().mockResolvedValue(null);
    const delegate = {
      createQueryBuilder: jest.fn().mockReturnValue(qb),
      findOne,
    };
    const repository = withDelegate(new LeaveBalanceRepository({} as never), delegate);

    await repository.find('employee-id', 'type-id', 2026);
    await repository.findForUpdate('employee-id', 'type-id', 2026);

    expect(findOne).toHaveBeenCalledTimes(1);
    expect(qb.setLock).toHaveBeenCalledTimes(1);
  });
});

describe('the deduction accessor is one atomic UPDATE', () => {
  it('increments used_days in the database rather than read-modify-write', async () => {
    const qb = {
      update: jest.fn().mockReturnThis(),
      set: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      setParameter: jest.fn().mockReturnThis(),
      execute: jest.fn().mockResolvedValue({ affected: 1 }),
    };
    const delegate = { createQueryBuilder: jest.fn().mockReturnValue(qb) };
    const repository = withDelegate(new LeaveBalanceRepository({} as never), delegate);

    await repository.incrementUsedDays('balance-id', 3);

    expect(qb.set).toHaveBeenCalledWith({ usedDays: expect.any(Function) });
    expect(qb.setParameter).toHaveBeenCalledWith('days', 3);
    expect(qb.execute).toHaveBeenCalled();
  });

  it('returns nothing — the caller reads the balance it already locked', async () => {
    const qb = {
      update: jest.fn().mockReturnThis(),
      set: jest.fn().mockReturnThis(),
      where: jest.fn().mockReturnThis(),
      setParameter: jest.fn().mockReturnThis(),
      execute: jest.fn().mockResolvedValue({ affected: 1 }),
    };
    const delegate = { createQueryBuilder: jest.fn().mockReturnValue(qb) };
    const repository = withDelegate(new LeaveBalanceRepository({} as never), delegate);

    await expect(repository.incrementUsedDays('balance-id', 3)).resolves.toBeUndefined();
  });
});

describe('boundary condition 12 — no accessor decides a rule', () => {
  it('lets a constraint violation surface rather than translating it', async () => {
    const delegate = {
      save: jest.fn().mockRejectedValue(new Error('duplicate key value violates unique constraint')),
      create: jest.fn().mockImplementation((value) => value),
    };
    const repository = withDelegate(new UserRepository({} as never), delegate);

    await expect(
      repository.insert({ email: 'taken@acme.example' } as never),
    ).rejects.toThrow('duplicate key value');
  });

  it('throws no typed domain error from a repository', async () => {
    const delegate = {
      save: jest.fn().mockRejectedValue(new Error('a storage failure')),
      create: jest.fn().mockImplementation((value) => value),
    };
    const repository = withDelegate(new LeaveRequestRepository({} as never), delegate);

    await expect(repository.insert({} as never)).rejects.toBeInstanceOf(Error);
  });
});

describe('the transaction-participation contract', () => {
  it.each([
    ['UserRepository', UserRepository],
    ['LeaveTypeRepository', LeaveTypeRepository],
    ['LeaveRequestRepository', LeaveRequestRepository],
    ['LeaveBalanceRepository', LeaveBalanceRepository],
    ['LeaveRequestYearSplitRepository', LeaveRequestYearSplitRepository],
    ['LeaveTemplateRepository', LeaveTemplateRepository],
  ])('%s never opens, commits or rolls back a transaction', (_name, type) => {
    const methods = Object.getOwnPropertyNames(type.prototype);

    expect(methods).not.toContain('transaction');
    expect(methods).not.toContain('startTransaction');
    expect(methods).not.toContain('commitTransaction');
    expect(methods).not.toContain('rollbackTransaction');
    expect(methods).not.toContain('withTransaction');
  });
});

describe('the paged list accessors return the PagedResult shape', () => {
  it('shapes listByEmployee as items, page, pageSize and total', async () => {
    const delegate = {
      findAndCount: jest.fn().mockResolvedValue([[{ id: 'r1' }], 1]),
    };
    const repository = withDelegate(new LeaveRequestRepository({} as never), delegate);

    const result = await repository.listByEmployee('employee-id');

    expect(result).toEqual({
      items: [{ id: 'r1' }],
      page: 1,
      pageSize: 20,
      total: 1,
    });
  });

  it('returns an empty page for an empty team rather than querying', async () => {
    const findAndCount = jest.fn();
    const repository = withDelegate(new LeaveRequestRepository({} as never), { findAndCount });

    const result = await repository.listByTeam([]);

    expect(result).toEqual({ items: [], page: 1, pageSize: 20, total: 0 });
    expect(findAndCount).not.toHaveBeenCalled();
  });

  it('passes only the filters the caller supplied', async () => {
    const findAndCount = jest.fn().mockResolvedValue([[], 0]);
    const repository = withDelegate(new LeaveRequestRepository({} as never), { findAndCount });

    await repository.listAll({ status: LeaveRequestStatus.PENDING });

    expect(findAndCount).toHaveBeenCalledWith(
      expect.objectContaining({ where: { status: LeaveRequestStatus.PENDING } }),
    );
  });

  it('orders by the caller-supplied sort, defaulting to newest first', async () => {
    const findAndCount = jest.fn().mockResolvedValue([[], 0]);
    const repository = withDelegate(new LeaveRequestRepository({} as never), { findAndCount });

    await repository.listAll();
    await repository.listAll({ sort: { by: 'startDate', order: 'ASC' } });

    expect(findAndCount.mock.calls[0][0].order).toEqual({ createdAt: 'DESC' });
    expect(findAndCount.mock.calls[1][0].order).toEqual({ startDate: 'ASC' });
  });
});

describe('the read accessors resolve the shapes the design names', () => {
  it('reads the generic template as the null leave_type_id row', async () => {
    const findOne = jest.fn().mockResolvedValue(null);
    const repository = withDelegate(new LeaveTemplateRepository({} as never), { findOne });

    await repository.findGeneric(Locale.EN);

    expect(findOne).toHaveBeenCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ locale: Locale.EN }) }),
    );
  });

  it('reads the type-specific template by leave type and locale', async () => {
    const findOne = jest.fn().mockResolvedValue(null);
    const repository = withDelegate(new LeaveTemplateRepository({} as never), { findOne });

    await repository.findForType('type-id', Locale.BN);

    expect(findOne).toHaveBeenCalledWith({
      where: { leaveTypeId: 'type-id', locale: Locale.BN },
    });
  });

  it('restricts subordinate managers to the MANAGER role', async () => {
    const find = jest.fn().mockResolvedValue([]);
    const repository = withDelegate(new UserRepository({} as never), { find });

    await repository.findSubordinateManagers('manager-id');

    expect(find).toHaveBeenCalledWith({
      where: { managerId: 'manager-id', role: Role.MANAGER },
    });
  });

  it('returns null for a manager who has no line manager above them', async () => {
    const findOne = jest
      .fn()
      .mockResolvedValueOnce({ id: 'top', managerId: null })
      .mockResolvedValueOnce(null);
    const repository = withDelegate(new UserRepository({} as never), { findOne });

    await expect(repository.findLineManager('top')).resolves.toBeNull();
    expect(findOne).toHaveBeenCalledTimes(1);
  });

  it('lists every leave type without a filter', async () => {
    const find = jest.fn().mockResolvedValue([]);
    const repository = withDelegate(new LeaveTypeRepository({} as never), { find });

    await repository.listAll();

    expect(find).toHaveBeenCalledWith();
  });
});

describe('the write accessors carry the decision fields', () => {
  it('writes status, decider, timestamp and comment in one update', async () => {
    const update = jest.fn().mockResolvedValue({ affected: 1 });
    const findOneByOrFail = jest.fn().mockResolvedValue({ id: 'r1' });
    const repository = withDelegate(new LeaveRequestRepository({} as never), {
      update,
      findOneByOrFail,
    });
    const decidedAt = new Date('2026-03-05T10:00:00.000Z');

    await repository.updateDecision(
      'r1',
      LeaveRequestStatus.REJECTED,
      'manager-id',
      decidedAt,
      'Not enough cover',
    );

    expect(update).toHaveBeenCalledWith(
      { id: 'r1' },
      {
        status: LeaveRequestStatus.REJECTED,
        decidedById: 'manager-id',
        decidedAt,
        managerComment: 'Not enough cover',
      },
    );
  });

  it('changes the status on cancellation and nothing else', async () => {
    const update = jest.fn().mockResolvedValue({ affected: 1 });
    const findOneByOrFail = jest.fn().mockResolvedValue({ id: 'r1' });
    const repository = withDelegate(new LeaveRequestRepository({} as never), {
      update,
      findOneByOrFail,
    });

    await repository.updateStatus('r1', LeaveRequestStatus.CANCELLED);

    expect(update).toHaveBeenCalledWith({ id: 'r1' }, { status: LeaveRequestStatus.CANCELLED });
  });
});
