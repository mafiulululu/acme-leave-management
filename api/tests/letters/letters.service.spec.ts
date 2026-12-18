import { NotFoundError } from '../../src/common/errors/domain-errors';
import {
  LetterFieldUnavailableError,
  LetterTemplateMissingError,
  type LetterPdf,
} from '../../src/domain/letter-rules';
import { LettersService } from '../../src/letters/letters.service';
import { LeaveBalance } from '../../src/persistence/leave-balance.entity';
import { LeaveRequest } from '../../src/persistence/leave-request.entity';
import { LeaveTemplate } from '../../src/persistence/leave-template.entity';
import { LeaveType } from '../../src/persistence/leave-type.entity';
import { User } from '../../src/persistence/user.entity';
import { LeaveRequestStatus, Locale, Role } from '../../src/persistence/enums';
import { Actor } from '../../src/persistence/shared-types';

/**
 * Step 3 — Business Logic Unit Testing for **S-7 `LettersService`**.
 *
 * Source: `component-methods.md` §9 · `services.md` §4.7, §5.4, §6.3 ·
 * `aidlc-docs/construction/u-7-letters/functional-design/business-logic-model.md`
 * §1–§14 · `…/business-rules.md` §1–§11 · SRS §2.3, §2.5, §3.6, §3.7 ·
 * SR-16, SR-18, SR-19, SR-20 · INV-10 · D-P1-14, D-P1-15, D-P1-16.
 *
 * These are U-7's **own** unit tests, **additional to** the numbered checkpoints,
 * which belong to U-9.
 *
 * **No database and no renderer are reached** — the service's readings are jest
 * doubles and the renderer is a double that returns fixed bytes, so a failure
 * here is the service's alone.
 */

// ------------------------------------------------------------------ fixtures

const EMPLOYEE_ID = '11111111-1111-4111-8111-111111111111';
const OTHER_ID = '44444444-4444-4444-8444-444444444444';
const MANAGER_ID = '55555555-5555-4555-8555-555555555555';
const HR_ID = '66666666-6666-4666-8666-666666666666';
const REQUEST_ID = '22222222-2222-4222-8222-222222222222';
const ANNUAL_ID = 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa';

const EMPLOYEE: Actor = { id: EMPLOYEE_ID, role: Role.EMPLOYEE };
const OTHER_EMPLOYEE: Actor = { id: OTHER_ID, role: Role.EMPLOYEE };
const MANAGER: Actor = { id: MANAGER_ID, role: Role.MANAGER };
const HR: Actor = { id: HR_ID, role: Role.HR_OFFICER };

const PDF_BYTES = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d]); // %PDF-

function requestRow(overrides: Partial<LeaveRequest> = {}): LeaveRequest {
  return new LeaveRequest({
    id: REQUEST_ID,
    employeeId: EMPLOYEE_ID,
    leaveTypeId: ANNUAL_ID,
    startDate: '2028-01-05',
    endDate: '2028-01-09',
    reason: 'Family visit.',
    workingDays: 3,
    status: LeaveRequestStatus.APPROVED,
    decidedById: MANAGER_ID,
    decidedAt: new Date('2028-01-02T09:15:00Z'),
    managerComment: 'Approved — enjoy.',
    ...overrides,
  });
}

function leaveTypes(): LeaveType[] {
  return [
    new LeaveType({
      id: ANNUAL_ID,
      code: 'annual',
      nameEn: 'Annual Leave',
      nameBn: 'বার্ষিক ছুটি',
    }),
  ];
}

function templateRow(overrides: Partial<LeaveTemplate> = {}): LeaveTemplate {
  return new LeaveTemplate({
    locale: Locale.EN,
    leaveTypeId: null,
    body: [
      'Employee: {{employeeName}}',
      'Leave type: {{leaveType}}',
      'From {{startDate}} to {{endDate}}',
      'Total working days: {{totalWorkingDays}}',
      'Status: {{approvalStatus}}',
      'Approved on {{approvalDate}}',
    ].join('\n'),
    isActive: true,
    ...overrides,
  });
}

function balanceRow(overrides: Partial<LeaveBalance> = {}): LeaveBalance {
  return new LeaveBalance({
    id: 'balance-1',
    employeeId: EMPLOYEE_ID,
    leaveTypeId: ANNUAL_ID,
    leaveYear: 2028,
    openingDays: 10,
    usedDays: 3,
    ...overrides,
  });
}

function userRow(overrides: Partial<User> = {}): User {
  return new User({
    id: EMPLOYEE_ID,
    email: 'rina@acme.example',
    passwordHash: 'hash',
    fullName: 'Rina Akter',
    role: Role.EMPLOYEE,
    managerId: MANAGER_ID,
    ...overrides,
  });
}

// ------------------------------------------------------------------ harness

interface HarnessOptions {
  /** What `LeaveRequestRepository.findById` returns. */
  readonly row?: LeaveRequest | null;
  /** What `LeaveBalanceRepository.find` returns. */
  readonly balance?: LeaveBalance | null;
  /** What `LeaveTypeRepository.listAll` returns. */
  readonly types?: LeaveType[];
  /** What `UserRepository.findById` returns. */
  readonly user?: User | null;
  /** What `LeaveTemplateRepository.findForType` returns. */
  readonly specific?: LeaveTemplate | null;
  /** What `LeaveTemplateRepository.findGeneric` returns. */
  readonly generic?: LeaveTemplate | null;
  /** What the renderer returns. */
  readonly pdf?: LetterPdf;
}

function harness(options: HarnessOptions = {}) {
  const pdf: LetterPdf = options.pdf ?? {
    bytes: PDF_BYTES,
    contentType: 'application/pdf',
    locale: 'en',
  };

  const requests = {
    findById: jest.fn().mockResolvedValue(options.row === undefined ? requestRow() : options.row),
  };
  const balances = {
    find: jest.fn().mockResolvedValue(options.balance === undefined ? balanceRow() : options.balance),
  };
  const templates = {
    findForType: jest
      .fn()
      .mockResolvedValue(
        options.specific === undefined ? templateRow({ leaveTypeId: ANNUAL_ID }) : options.specific,
      ),
    findGeneric: jest
      .fn()
      .mockResolvedValue(options.generic === undefined ? templateRow() : options.generic),
  };
  const types = { listAll: jest.fn().mockResolvedValue(options.types ?? leaveTypes()) };
  const users = {
    findById: jest
      .fn()
      .mockResolvedValue(options.user === undefined ? userRow() : options.user),
  };
  const renderer = { render: jest.fn().mockResolvedValue(pdf) };

  const service = new LettersService(
    requests as never,
    balances as never,
    templates as never,
    types as never,
    users as never,
    renderer as never,
  );

  return { service, requests, balances, templates, types, users, renderer, pdf };
}

function refusalOf(promise: Promise<unknown>): Promise<unknown> {
  return promise.then(
    () => {
      throw new Error('the call was expected to refuse but resolved');
    },
    (error: unknown) => error,
  );
}

// ------------------------------------------------------- boundary 1 — the 404

describe('boundary 1 — the indistinguishable 404', () => {
  it('answers NotFoundError when the request does not exist', async () => {
    const { service } = harness({ row: null });

    expect(await refusalOf(service.getLetter(EMPLOYEE, REQUEST_ID, { locale: 'en' }))).toBeInstanceOf(
      NotFoundError,
    );
  });

  it('answers NotFoundError for a request that is not approved', async () => {
    for (const status of [
      LeaveRequestStatus.PENDING,
      LeaveRequestStatus.REJECTED,
      LeaveRequestStatus.CANCELLED,
    ]) {
      const { service } = harness({ row: requestRow({ status }) });

      expect(
        await refusalOf(service.getLetter(EMPLOYEE, REQUEST_ID, { locale: 'en' })),
      ).toBeInstanceOf(NotFoundError);
    }
  });

  it('answers NotFoundError for another employee’s request', async () => {
    const { service, renderer } = harness();

    expect(
      await refusalOf(service.getLetter(OTHER_EMPLOYEE, REQUEST_ID, { locale: 'en' })),
    ).toBeInstanceOf(NotFoundError);
    expect(renderer.render).not.toHaveBeenCalled();
  });

  it('answers NotFoundError for the HR officer — the HR officer has no letter', async () => {
    const { service } = harness();

    expect(await refusalOf(service.getLetter(HR, REQUEST_ID, { locale: 'en' }))).toBeInstanceOf(
      NotFoundError,
    );
  });

  it('answers NotFoundError for a manager who is not the owner — owner-only, per the SRS', async () => {
    const { service } = harness();

    expect(await refusalOf(service.getLetter(MANAGER, REQUEST_ID, { locale: 'en' }))).toBeInstanceOf(
      NotFoundError,
    );
  });

  it('answers NotFoundError for a request id that is not a uuid, before any read', async () => {
    const { service, requests } = harness();

    expect(
      await refusalOf(service.getLetter(EMPLOYEE, 'not-a-uuid', { locale: 'en' })),
    ).toBeInstanceOf(NotFoundError);
    expect(requests.findById).not.toHaveBeenCalled();
  });

  it('answers NotFoundError when the leave type row is absent', async () => {
    const { service } = harness({ types: [] });

    expect(await refusalOf(service.getLetter(EMPLOYEE, REQUEST_ID, { locale: 'en' }))).toBeInstanceOf(
      NotFoundError,
    );
  });

  it('answers LetterFieldUnavailableError when the employee row is absent — not a 404', async () => {
    const { service } = harness({ user: null });

    expect(
      await refusalOf(service.getLetter(EMPLOYEE, REQUEST_ID, { locale: 'en' })),
    ).toBeInstanceOf(LetterFieldUnavailableError);
  });
});

// ----------------------------------------------------- boundary 2 — the reads

describe('boundary 2 — the six steps read exactly what the design names', () => {
  it('reads the request by its id', async () => {
    const { service, requests } = harness();

    await service.getLetter(EMPLOYEE, REQUEST_ID, { locale: 'en' });

    expect(requests.findById).toHaveBeenCalledWith(REQUEST_ID);
  });

  it('reads the balance for the start date’s leave year', async () => {
    const { service, balances } = harness();

    await service.getLetter(EMPLOYEE, REQUEST_ID, { locale: 'en' });

    expect(balances.find).toHaveBeenCalledWith(EMPLOYEE_ID, ANNUAL_ID, 2028);
  });

  it('reads the employee name through UserRepository.findById', async () => {
    const { service, users } = harness();

    await service.getLetter(EMPLOYEE, REQUEST_ID, { locale: 'en' });

    expect(users.findById).toHaveBeenCalledWith(EMPLOYEE_ID);
  });

  it('reads the leave type through LeaveTypeRepository.listAll', async () => {
    const { service, types } = harness();

    await service.getLetter(EMPLOYEE, REQUEST_ID, { locale: 'en' });

    expect(types.listAll).toHaveBeenCalledTimes(1);
  });

  it('tolerates an absent balance — the letter is still produced', async () => {
    const { service, renderer } = harness({ balance: null });

    await expect(
      service.getLetter(EMPLOYEE, REQUEST_ID, { locale: 'en' }),
    ).resolves.toMatchObject({ contentType: 'application/pdf' });
    expect(renderer.render).toHaveBeenCalledTimes(1);
  });

  it('opens no transaction and reaches no write — nothing is stored', () => {
    const surface = Object.getOwnPropertyNames(LettersService.prototype).filter(
      (name) => name !== 'constructor',
    );

    expect(surface).toEqual(['getLetter']);
  });
});

// ----------------------------------------------------- boundary 3 — the locale

describe('boundary 3 — the locale the caller supplies', () => {
  it('uses the English leave-type name and the type’s English template for locale en', async () => {
    const { service, templates, renderer } = harness();

    await service.getLetter(EMPLOYEE, REQUEST_ID, { locale: 'en' });

    expect(templates.findForType).toHaveBeenCalledWith(ANNUAL_ID, 'en');
    expect(renderer.render).toHaveBeenCalledWith(expect.stringContaining('Annual Leave'), 'en');
  });

  it('uses the Bangla leave-type name and the type’s Bangla template for locale bn', async () => {
    const enSpecific = templateRow({ leaveTypeId: ANNUAL_ID, locale: Locale.EN });
    const bnSpecific = templateRow({ leaveTypeId: ANNUAL_ID, locale: Locale.BN });
    const { service, templates, renderer } = harness({ specific: bnSpecific });
    const pdf: LetterPdf = { bytes: PDF_BYTES, contentType: 'application/pdf', locale: 'bn' };
    renderer.render.mockResolvedValue(pdf);

    await service.getLetter(EMPLOYEE, REQUEST_ID, { locale: 'bn' });

    expect(templates.findForType).toHaveBeenCalledWith(ANNUAL_ID, 'bn');
    expect(renderer.render).toHaveBeenCalledWith(expect.stringContaining('বার্ষিক ছুটি'), 'bn');
    expect(enSpecific.locale).toBe('en'); // fixture sanity
  });

  it('falls back to the generic template when the type-specific lookup returns null', async () => {
    const generic = templateRow({ leaveTypeId: null, body: 'Generic {{employeeName}}' });
    const { service, templates, renderer } = harness({ specific: null, generic });

    await service.getLetter(EMPLOYEE, REQUEST_ID, { locale: 'en' });

    expect(templates.findGeneric).toHaveBeenCalledWith('en');
    expect(renderer.render).toHaveBeenCalledWith('Generic Rina Akter', 'en');
  });

  it('refuses with LetterTemplateMissingError when neither template exists', async () => {
    const { service } = harness({ specific: null, generic: null });

    expect(
      await refusalOf(service.getLetter(EMPLOYEE, REQUEST_ID, { locale: 'en' })),
    ).toBeInstanceOf(LetterTemplateMissingError);
  });
});

// --------------------------------------------------- boundary 4 — the render

describe('boundary 4 — the substitution, the render and the response shape', () => {
  it('renders the substituted body — the seven fields, and no manager comment', async () => {
    const { service, renderer } = harness();

    await service.getLetter(EMPLOYEE, REQUEST_ID, { locale: 'en' });

    const [body, locale] = renderer.render.mock.calls[0] as [string, string];
    expect(locale).toBe('en');
    expect(body).toContain('Employee: Rina Akter');
    expect(body).toContain('Leave type: Annual Leave');
    expect(body).toContain('From 2028-01-05 to 2028-01-09');
    expect(body).toContain('Total working days: 3');
    expect(body).toContain('Status: APPROVED');
    expect(body).toContain('Approved on 2028-01-02');
    expect(body).not.toContain('Approved — enjoy.');
    expect(body).not.toMatch(/\{\{[^{}]*\}\}/);
  });

  it('returns the renderer’s LetterPdf unchanged', async () => {
    const { service, pdf } = harness();

    const result = await service.getLetter(EMPLOYEE, REQUEST_ID, { locale: 'en' });

    expect(result).toBe(pdf);
  });

  it('does not call the renderer when a refusal fires earlier', async () => {
    const { service, renderer } = harness({ row: null });

    await refusalOf(service.getLetter(EMPLOYEE, REQUEST_ID, { locale: 'en' }));

    expect(renderer.render).not.toHaveBeenCalled();
  });
});
