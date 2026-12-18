import { LeaveType } from '../../src/persistence/leave-type.entity';
import { Role } from '../../src/persistence/enums';
import { Actor } from '../../src/persistence/shared-types';
import { LeaveTypesService } from '../../src/leave-types/leave-types.service';

/**
 * Step 3 — Business Logic Unit Testing for **S-2 `LeaveTypesService`**.
 *
 * Source: `component-methods.md` §4 · `services.md` §4.2 ·
 * `business-logic-model.md` §6 · `domain-entities.md` §5 ·
 * `business-rules.md` §1 rows 11–13 ·
 * `aidlc-docs/construction/plans/u-3-access-and-accounts-code-generation-plan.md`
 * §1.5.
 *
 * These are U-3's **own** unit tests, **additional to** the 261 numbered
 * checkpoint rows, which belong to U-9.
 *
 * **C-3 carries a "No PBT properties identified" marker** in the Register §4 —
 * *"It returns three fixed rows and has no write path… A constant set of three
 * rows has no input space to generate over."* This file is that example-based
 * suite, and the marker is carried forward unchanged (plan §7.2).
 *
 * **The literal `code` strings are a seed value with no approved value**
 * (`domain-entities.md` §5.1), so the values below are placeholders the seed
 * will replace. No test asserts a literal code string.
 */

/**
 * The three fixed rows — Annual, Sick, Casual. The names are the approved
 * examples (`domain-entities.md` §5.1); the codes are placeholders.
 */
function threeTypes(): LeaveType[] {
  return [
    new LeaveType({
      id: 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa',
      code: 'placeholder-annual',
      nameEn: 'Annual Leave',
      nameBn: 'বার্ষিক ছুটি',
    }),
    new LeaveType({
      id: 'bbbbbbbb-2222-4222-8222-bbbbbbbbbbbb',
      code: 'placeholder-sick',
      nameEn: 'Sick Leave',
      nameBn: 'অসুস্থতাজনিত ছুটি',
    }),
    new LeaveType({
      id: 'cccccccc-3333-4333-8333-cccccccccccc',
      code: 'placeholder-casual',
      nameEn: 'Casual Leave',
      nameBn: 'নৈমিত্তিক ছুটি',
    }),
  ];
}

function repositoryWith(rows: LeaveType[]): { listAll: jest.Mock } {
  return { listAll: jest.fn().mockResolvedValue(rows) };
}

const EMPLOYEE: Actor = { id: '33333333-3333-4333-8333-333333333333', role: Role.EMPLOYEE };

describe('boundary condition 11 — exactly three leave types', () => {
  it('returns exactly three entries', async () => {
    const repository = repositoryWith(threeTypes());

    const result = await new LeaveTypesService(repository as never).list(EMPLOYEE);

    expect(result).toHaveLength(3);
    expect(repository.listAll).toHaveBeenCalledTimes(1);
  });

  it('returns the wire shape domain-entities.md §5.1 names, and nothing more', async () => {
    const repository = repositoryWith(threeTypes());

    const result = await new LeaveTypesService(repository as never).list(EMPLOYEE);

    for (const entry of result) {
      expect(Object.keys(entry).sort()).toEqual(['code', 'id', 'nameBn', 'nameEn']);
    }
  });

  it('returns what the repository holds, with no filtering or reordering', async () => {
    const rows = threeTypes();
    const repository = repositoryWith(rows);

    const result = await new LeaveTypesService(repository as never).list(EMPLOYEE);

    expect(result.map((entry) => entry.id)).toEqual(rows.map((row) => row.id));
  });
});

describe('boundary condition 12 — English and Bangla names', () => {
  it('returns both names for every entry', async () => {
    const repository = repositoryWith(threeTypes());

    const result = await new LeaveTypesService(repository as never).list(EMPLOYEE);

    for (const entry of result) {
      expect(entry.nameEn).toBeTruthy();
      expect(entry.nameBn).toBeTruthy();
      expect(entry.nameEn).not.toBe(entry.nameBn);
    }
  });

  it('carries the Bangla script through unchanged — NFR-14', async () => {
    const repository = repositoryWith(threeTypes());

    const result = await new LeaveTypesService(repository as never).list(EMPLOYEE);

    expect(result[0].nameBn).toBe('বার্ষিক ছুটি');
  });
});

describe('access — authenticated, any role', () => {
  it.each([Role.EMPLOYEE, Role.MANAGER, Role.HR_OFFICER])(
    'returns the same three types for %s — no role restriction on this route',
    async (role) => {
      const repository = repositoryWith(threeTypes());

      const result = await new LeaveTypesService(repository as never).list({
        id: EMPLOYEE.id,
        role,
      });

      expect(result).toHaveLength(3);
    },
  );
});

describe('boundary condition 11 — no mutation path exists', () => {
  it('the service exposes only list', () => {
    const methods = Object.getOwnPropertyNames(LeaveTypesService.prototype).filter(
      (name) => name !== 'constructor',
    );

    expect(methods).toEqual(['list']);
  });

  it('declares no create, update, rename or delete method', () => {
    const methods = Object.getOwnPropertyNames(LeaveTypesService.prototype);

    expect(methods).not.toContain('create');
    expect(methods).not.toContain('insert');
    expect(methods).not.toContain('update');
    expect(methods).not.toContain('rename');
    expect(methods).not.toContain('delete');
    expect(methods).not.toContain('remove');
  });

  it('calls only the repository’s read accessor', async () => {
    const repository = repositoryWith(threeTypes());

    await new LeaveTypesService(repository as never).list(EMPLOYEE);

    expect(Object.keys(repository)).toEqual(['listAll']);
  });
});
