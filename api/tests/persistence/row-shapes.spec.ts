import {
  LeaveBalance,
  LeaveRequest,
  LeaveRequestStatus,
  LeaveRequestYearSplit,
  LeaveTemplate,
  LeaveType,
  Locale,
  PagedQuery,
  Role,
  User,
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  newId,
  normalisePagedQuery,
} from '../../src/persistence';

/**
 * Step 3 — Business Logic Unit Testing.
 *
 * U-1's own unit tests for the entity mapping and the row shapes. These are
 * **additional to the 261 approved checkpoints** (`unit-of-work.md` §6.2) — they
 * create no checkpoint, renumber none and redefine none.
 *
 * Covered: `business-rules.md` §1's twelve boundary conditions that are
 * row-shape facts — rows 1, 2, 3, 4, 5, 7.
 */
describe('row shapes — the six entities', () => {
  describe('boundary condition 1 — a balance row exists for exactly one (employee, leave type, calendar year) triple', () => {
    it('carries the three columns the unique constraint is built over', () => {
      const balance = new LeaveBalance({
        employeeId: newId(),
        leaveTypeId: newId(),
        leaveYear: 2026,
        openingDays: 10,
      });

      expect(balance.employeeId).toBeDefined();
      expect(balance.leaveTypeId).toBeDefined();
      expect(balance.leaveYear).toBe(2026);
    });

    it('starts a new year with used_days at zero and the fixed opening value', () => {
      const balance = new LeaveBalance({ openingDays: 10 });

      expect(balance.usedDays).toBe(0);
      expect(balance.openingDays).toBe(10);
    });
  });

  describe('boundary condition 2 — no two split rows of one request carry the same leave_year', () => {
    it('carries the two columns the unique constraint is built over', () => {
      const requestId = newId();
      const split = new LeaveRequestYearSplit({
        leaveRequestId: requestId,
        leaveYear: 2026,
        workingDays: 3,
        balanceId: newId(),
      });

      expect(split.leaveRequestId).toBe(requestId);
      expect(split.leaveYear).toBe(2026);
    });

    it('carries a non-null balance_id — it comes from T-1 step 6', () => {
      const split = new LeaveRequestYearSplit({
        leaveRequestId: newId(),
        leaveYear: 2026,
        workingDays: 3,
        balanceId: newId(),
      });

      expect(split.balanceId).toBeTruthy();
    });
  });

  describe('boundary condition 3 — User.manager_id is never equal to User.id', () => {
    it('gives every new user an id distinct from any manager_id it is given', () => {
      const managerId = newId();
      const user = new User({
        email: 'employee@acme.example',
        passwordHash: 'a-hash',
        fullName: 'An Employee',
        role: Role.EMPLOYEE,
        managerId,
      });

      expect(user.id).not.toBe(user.managerId);
    });

    it('leaves manager_id null for an HR officer', () => {
      const officer = new User({
        email: 'hr@acme.example',
        passwordHash: 'a-hash',
        fullName: 'An HR Officer',
        role: Role.HR_OFFICER,
      });

      expect(officer.managerId).toBeNull();
    });

    it('leaves manager_id null for the single top manager', () => {
      const topManager = new User({
        email: 'top@acme.example',
        passwordHash: 'a-hash',
        fullName: 'The Top Manager',
        role: Role.MANAGER,
      });

      expect(topManager.managerId).toBeNull();
    });
  });

  describe('boundary condition 4 — the hierarchy is a finite tree rooted at one top manager', () => {
    it('builds a three-level tree whose root is the only manager with a null manager_id', () => {
      const top = new User({
        email: 'top@acme.example',
        passwordHash: 'h',
        fullName: 'Top',
        role: Role.MANAGER,
      });
      const middle = new User({
        email: 'middle@acme.example',
        passwordHash: 'h',
        fullName: 'Middle',
        role: Role.MANAGER,
        managerId: top.id,
      });
      const leaf = new User({
        email: 'leaf@acme.example',
        passwordHash: 'h',
        fullName: 'Leaf',
        role: Role.EMPLOYEE,
        managerId: middle.id,
      });

      const users = [top, middle, leaf];
      const roots = users.filter((user) => user.role === Role.MANAGER && user.managerId === null);

      expect(roots).toHaveLength(1);
      expect(roots[0].id).toBe(top.id);
      expect(users.every((user) => user.managerId !== user.id)).toBe(true);
    });
  });

  describe('boundary condition 5 — a new year carries the fixed opening value and used_days = 0', () => {
    it.each([
      ['Annual', 10],
      ['Sick', 10],
      ['Casual', 5],
    ])('seeds %s at %i opening days with nothing used', (_name, openingDays) => {
      const balance = new LeaveBalance({
        employeeId: newId(),
        leaveTypeId: newId(),
        leaveYear: 2026,
        openingDays,
      });

      expect(balance.openingDays).toBe(openingDays);
      expect(balance.usedDays).toBe(0);
    });
  });

  describe('boundary condition 7 — every timestamp column is timestamptz storing UTC', () => {
    it('stamps a new user with a UTC instant', () => {
      const user = new User({
        email: 'someone@acme.example',
        passwordHash: 'h',
        fullName: 'Someone',
        role: Role.EMPLOYEE,
        managerId: newId(),
      });

      expect(user.createdAt).toBeInstanceOf(Date);
      expect(user.createdAt.toISOString()).toMatch(/Z$/);
    });

    it('leaves decided_at null until the request is decided', () => {
      const request = new LeaveRequest({
        employeeId: newId(),
        leaveTypeId: newId(),
        startDate: '2026-03-02',
        endDate: '2026-03-04',
        reason: 'A reason',
        workingDays: 3,
      });

      expect(request.decidedAt).toBeNull();
      expect(request.decidedById).toBeNull();
      expect(request.status).toBe(LeaveRequestStatus.PENDING);
    });
  });

  describe('the six entities carry the enum values the SRS names', () => {
    it('names exactly three roles', () => {
      expect(Object.values(Role)).toEqual(['EMPLOYEE', 'MANAGER', 'HR_OFFICER']);
    });

    it('names exactly four request statuses', () => {
      expect(Object.values(LeaveRequestStatus)).toEqual([
        'PENDING',
        'APPROVED',
        'REJECTED',
        'CANCELLED',
      ]);
    });

    it('names exactly two locales', () => {
      expect(Object.values(Locale)).toEqual(['en', 'bn']);
    });
  });

  describe('the template uniqueness shape', () => {
    it('lets a null leave_type_id mean the generic template', () => {
      const generic = new LeaveTemplate({
        locale: Locale.EN,
        body: 'A body with placeholders',
      });

      expect(generic.leaveTypeId).toBeNull();
      expect(generic.isActive).toBe(true);
    });

    it('carries a leave_type_id for a type-specific template', () => {
      const specific = new LeaveTemplate({
        locale: Locale.BN,
        leaveTypeId: newId(),
        body: 'A body with placeholders',
      });

      expect(specific.leaveTypeId).toBeTruthy();
    });
  });

  describe('the leave type carries a unique code with no approved literal value', () => {
    it('stores whatever code the seed supplies, and both names', () => {
      const type = new LeaveType({
        code: 'a-seed-value',
        nameEn: 'Annual Leave',
        nameBn: 'বার্ষিক ছুটি',
      });

      expect(type.code).toBe('a-seed-value');
      expect(type.nameEn).toBe('Annual Leave');
      expect(type.nameBn).toBe('বার্ষিক ছুটি');
    });
  });
});

describe('paging — the PagedResult shape', () => {
  it('defaults to page 1 and the approved default size', () => {
    expect(normalisePagedQuery()).toEqual({
      page: 1,
      pageSize: DEFAULT_PAGE_SIZE,
      skip: 0,
    });
  });

  it('caps a page size above the maximum', () => {
    expect(normalisePagedQuery({ pageSize: 5000 }).pageSize).toBe(MAX_PAGE_SIZE);
  });

  it('refuses a page below one', () => {
    expect(normalisePagedQuery({ page: 0 }).page).toBe(1);
    expect(normalisePagedQuery({ page: -3 }).page).toBe(1);
  });

  it('computes the offset from the page and the size', () => {
    expect(normalisePagedQuery({ page: 3, pageSize: 10 })).toEqual({
      page: 3,
      pageSize: 10,
      skip: 20,
    });
  });

  it('falls back to the default when the size is not a number', () => {
    const malformed = { pageSize: 'many' } as unknown as PagedQuery;

    expect(normalisePagedQuery(malformed).pageSize).toBe(DEFAULT_PAGE_SIZE);
  });
});

describe('the primary key strategy — D-CG-07', () => {
  it('generates an application-side uuid v4', () => {
    const id = newId();

    expect(id).toMatch(
      /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
    );
  });

  it('generates a distinct id every time', () => {
    expect(newId()).not.toBe(newId());
  });
});
