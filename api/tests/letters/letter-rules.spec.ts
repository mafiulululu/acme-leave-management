import { DomainError } from '../../src/common/errors/domain-errors';
import { statusForTypedError } from '../../src/common/errors/status-map';
import {
  LETTER_PLACEHOLDERS,
  LetterFieldUnavailableError,
  LetterPlaceholderUnresolvedError,
  LetterTemplateMissingError,
  defineFields,
  resolveTemplate,
  substitute,
  type LeaveRequest,
  type LeaveTemplate,
  type TemplateLookup,
} from '../../src/domain/letter-rules';

/**
 * Step 3 — Business Logic Unit Testing for **C-13 `LetterRules`**.
 *
 * Source: `component-methods.md` §14 · SRS §3.6 ·
 * `aidlc-docs/construction/u-7-letters/functional-design/business-logic-model.md`
 * §3–§5 · `…/business-rules.md` §2–§4 · SR-18 · INV-10 · D-P1-14, D-P1-16.
 *
 * These are U-7's **own** unit tests, **additional to** the numbered checkpoint
 * rows, which belong to U-9.
 *
 * PBT-10 — the property tests (`letter-roundtrip.property.spec.ts`) complement
 * this file and never replace it: every rule below is pinned here by example.
 */

// ------------------------------------------------------------------ fixtures

const ANNUAL_ID = 'aaaaaaaa-1111-4111-8111-aaaaaaaaaaaa';

const REQUEST: LeaveRequest = {
  employeeName: 'Rina Akter',
  leaveType: 'Annual Leave',
  startDate: '2028-01-05',
  endDate: '2028-01-09',
  workingDays: 3,
  status: 'APPROVED',
  decidedAt: new Date('2028-01-02T09:15:00Z'),
};

function template(overrides: Partial<LeaveTemplate> = {}): LeaveTemplate {
  return {
    locale: 'en',
    leaveTypeId: null,
    body: 'Body',
    isActive: true,
    ...overrides,
  };
}

function lookup(
  specific: LeaveTemplate | null,
  generic: LeaveTemplate | null,
): TemplateLookup & { findForType: jest.Mock; findGeneric: jest.Mock } {
  return {
    findForType: jest.fn().mockResolvedValue(specific),
    findGeneric: jest.fn().mockResolvedValue(generic),
  };
}

// --------------------------------------------------------- rule 1 — the fields

describe('defineFields — the seven approved fields and nothing else', () => {
  it('produces exactly the seven approved fields', () => {
    const fields = defineFields(REQUEST, null);

    expect(Object.keys(fields).sort()).toEqual([
      'approvalDate',
      'approvalStatus',
      'employeeName',
      'endDate',
      'leaveType',
      'startDate',
      'totalWorkingDays',
    ]);
  });

  it('carries the request values unchanged — the total is the request’s working_days', () => {
    const fields = defineFields(REQUEST, null);

    expect(fields).toEqual({
      employeeName: 'Rina Akter',
      leaveType: 'Annual Leave',
      startDate: '2028-01-05',
      endDate: '2028-01-09',
      totalWorkingDays: 3,
      approvalStatus: 'APPROVED',
      approvalDate: REQUEST.decidedAt,
    });
  });

  it('declares the seven approved placeholder names, and no eighth', () => {
    expect([...LETTER_PLACEHOLDERS]).toEqual([
      'employeeName',
      'leaveType',
      'startDate',
      'endDate',
      'totalWorkingDays',
      'approvalStatus',
      'approvalDate',
    ]);
  });

  it('does not consume the balance — the result is identical with and without one', () => {
    const without = defineFields(REQUEST, null);
    const withBalance = defineFields(REQUEST, {
      leaveTypeCode: ANNUAL_ID,
      leaveYear: 2028,
      openingDays: 10,
      usedDays: 3,
      remainingDays: 7,
    });

    expect(withBalance).toEqual(without);
  });

  it('refuses a blank employee name with LetterFieldUnavailableError', () => {
    for (const employeeName of ['', '   ']) {
      expect(() => defineFields({ ...REQUEST, employeeName }, null)).toThrow(
        LetterFieldUnavailableError,
      );
    }
  });

  it('refuses a blank leave type with LetterFieldUnavailableError', () => {
    expect(() => defineFields({ ...REQUEST, leaveType: '' }, null)).toThrow(
      LetterFieldUnavailableError,
    );
  });

  it('refuses a missing approval date with LetterFieldUnavailableError', () => {
    expect(() => defineFields({ ...REQUEST, decidedAt: null }, null)).toThrow(
      LetterFieldUnavailableError,
    );
  });

  it('raises a DomainError whose code names the refusal', () => {
    const refusal = (() => {
      try {
        defineFields({ ...REQUEST, employeeName: '' }, null);
        return undefined;
      } catch (error: unknown) {
        return error;
      }
    })();

    expect(refusal).toBeInstanceOf(DomainError);
    expect((refusal as LetterFieldUnavailableError).code).toBe('LETTER_FIELD_UNAVAILABLE');
  });

  it('the letter-path refusals stay outside the six-class status map — Open Item 27 item 2', () => {
    expect(statusForTypedError(new LetterFieldUnavailableError('x'))).toBeUndefined();
    expect(statusForTypedError(new LetterTemplateMissingError('x'))).toBeUndefined();
    expect(statusForTypedError(new LetterPlaceholderUnresolvedError('x'))).toBeUndefined();
  });
});

// --------------------------------------------------------- rule 2 — the template

describe('resolveTemplate — the type’s template, else the generic one, else the refusal', () => {
  it('returns the active type-specific template and reads no generic one', async () => {
    const specific = template({ leaveTypeId: ANNUAL_ID, body: 'Specific {{employeeName}}' });
    const repo = lookup(specific, template({ body: 'Generic' }));

    const chosen = await resolveTemplate(repo, ANNUAL_ID, 'en');

    expect(chosen).toBe(specific);
    expect(repo.findForType).toHaveBeenCalledWith(ANNUAL_ID, 'en');
    expect(repo.findGeneric).not.toHaveBeenCalled();
  });

  it('falls back to the generic template when no type-specific one exists', async () => {
    const generic = template({ body: 'Generic {{employeeName}}' });
    const repo = lookup(null, generic);

    const chosen = await resolveTemplate(repo, ANNUAL_ID, 'en');

    expect(chosen).toBe(generic);
    expect(repo.findForType.mock.invocationCallOrder[0]).toBeLessThan(
      repo.findGeneric.mock.invocationCallOrder[0],
    );
    expect(repo.findGeneric).toHaveBeenCalledWith('en');
  });

  it('treats an inactive type-specific template as absent and falls back', async () => {
    const generic = template({ body: 'Generic' });
    const repo = lookup(template({ leaveTypeId: ANNUAL_ID, isActive: false }), generic);

    await expect(resolveTemplate(repo, ANNUAL_ID, 'en')).resolves.toBe(generic);
  });

  it('refuses when the type-specific template is absent and the generic one is inactive', async () => {
    const repo = lookup(null, template({ isActive: false }));

    await expect(resolveTemplate(repo, ANNUAL_ID, 'en')).rejects.toBeInstanceOf(
      LetterTemplateMissingError,
    );
  });

  it('refuses when neither template exists', async () => {
    const repo = lookup(null, null);

    await expect(resolveTemplate(repo, ANNUAL_ID, 'en')).rejects.toMatchObject({
      constructor: LetterTemplateMissingError,
      code: 'LETTER_TEMPLATE_MISSING',
    });
  });

  it('is exactly one fallback step — the leave type stays fixed across both lookups', async () => {
    const generic = template({ body: 'Generic' });
    const repo = lookup(null, generic);

    await resolveTemplate(repo, ANNUAL_ID, 'bn');

    expect(repo.findForType).toHaveBeenCalledTimes(1);
    expect(repo.findGeneric).toHaveBeenCalledTimes(1);
    expect(repo.findForType).toHaveBeenCalledWith(ANNUAL_ID, 'bn');
    expect(repo.findGeneric).toHaveBeenCalledWith('bn');
  });
});

// -------------------------------------------------------- rule 3 — substitution

describe('substitute — every placeholder replaced, and none may survive', () => {
  const FIELDS = defineFields(REQUEST, null);

  const ALL_SEVEN = [
    'Employee: {{employeeName}}',
    'Leave type: {{leaveType}}',
    'From {{startDate}} to {{endDate}}',
    'Total working days: {{totalWorkingDays}}',
    'Status: {{approvalStatus}}',
    'Approved on {{approvalDate}}',
  ].join('\n');

  it('replaces all seven placeholders with the field values', () => {
    const body = substitute(template({ body: ALL_SEVEN }), FIELDS);

    expect(body).toBe(
      [
        'Employee: Rina Akter',
        'Leave type: Annual Leave',
        'From 2028-01-05 to 2028-01-09',
        'Total working days: 3',
        'Status: APPROVED',
        'Approved on 2028-01-02',
      ].join('\n'),
    );
  });

  it('renders the approval instant as an ISO calendar date', () => {
    const body = substitute(template({ body: '{{approvalDate}}' }), FIELDS);

    expect(body).toBe('2028-01-02');
  });

  it('replaces every occurrence of a repeated placeholder', () => {
    const body = substitute(
      template({ body: '{{employeeName}} — {{employeeName}}' }),
      FIELDS,
    );

    expect(body).toBe('Rina Akter — Rina Akter');
  });

  it('leaves a body with no placeholder unchanged', () => {
    const body = substitute(template({ body: 'A fixed letter.' }), FIELDS);

    expect(body).toBe('A fixed letter.');
  });

  it('never returns a body carrying placeholder syntax — SR-18 · INV-10', () => {
    const body = substitute(template({ body: ALL_SEVEN }), FIELDS);

    expect(body).not.toMatch(/\{\{[^{}]*\}\}/);
  });

  it('refuses a body containing a placeholder this unit does not know', () => {
    expect(() => substitute(template({ body: 'Hello {{unknownField}}' }), FIELDS)).toThrow(
      LetterPlaceholderUnresolvedError,
    );
  });

  it('refuses a placeholder that arrived inside a field value', () => {
    const hostile = defineFields({ ...REQUEST, employeeName: 'Rina {{employeeName}}' }, null);

    expect(() => substitute(template({ body: 'Employee: {{employeeName}}' }), hostile)).toThrow(
      LetterPlaceholderUnresolvedError,
    );
  });

  it('raises a DomainError whose code names the refusal', () => {
    const refusal = (() => {
      try {
        substitute(template({ body: '{{nope}}' }), FIELDS);
        return undefined;
      } catch (error: unknown) {
        return error;
      }
    })();

    expect(refusal).toBeInstanceOf(DomainError);
    expect((refusal as LetterPlaceholderUnresolvedError).code).toBe(
      'LETTER_PLACEHOLDER_UNRESOLVED',
    );
  });

  it('is stable across repeated calls — the placeholder test is not stateful', () => {
    const first = substitute(template({ body: ALL_SEVEN }), FIELDS);
    const second = substitute(template({ body: ALL_SEVEN }), FIELDS);

    expect(second).toBe(first);
  });
});
