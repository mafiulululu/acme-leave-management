import { DomainError } from '../common/errors/domain-errors';
import type { Instant, LeaveRequestStatus, WorkingDate } from './value-types';

/**
 * C-13 Letter Rendering — the letter's content, its template resolution and its
 * placeholder substitution.
 *
 * Source: `components.md` C-13 · `component-methods.md` §14 · SRS §3.6 ·
 * `aidlc-docs/construction/u-7-letters/functional-design/business-logic-model.md`
 * §3–§5 · `…/domain-entities.md` §2–§8 · `…/business-rules.md` §2–§4 ·
 * SR-18, SR-19, SR-20 · INV-10 · D-P1-14, D-P1-15.
 *
 * **The file path is fixed** by `components.md` C-13: `domain/letter-rules.ts`.
 *
 * **This module imports exactly one module outside `domain/`** —
 * `common/errors/domain-errors.ts` — which is what `component-dependency.md`
 * §11 constraint 2 permits: no file under `domain/` may import the framework,
 * the database or a repository. That is also why **every type below is declared
 * here** rather than borrowed from U-1's persistence layer: the shapes are the
 * *fields these rules read*, and TypeScript's structural typing is what makes
 * U-1's entities assignable to them without a cast. U-2 established the same
 * pattern in `domain/value-types.ts`.
 *
 * **No status code is chosen here.** Each refusal raises a concrete subclass of
 * `DomainError`; C-15 maps it (`component-methods.md` conventions 2, 3).
 *
 * **`DomainError` is abstract**, with an abstract `code` and a protected
 * constructor, so raising "a `DomainError`" requires a concrete subclass and
 * **no approved source names one**. The three below follow the precedent U-2 set
 * with `DecidedFieldsInconsistentError`: a public constructor and a reason code.
 * **No status code is chosen.** `statusForTypedError` returns `undefined` for
 * each, so C-15 falls through to its existing fail-closed generic failure.
 * **Open Item 27 item 2 — what `DomainError` maps to — remains open and is not
 * decided here**, and `TYPED_ERROR_CLASSES` stays at the six the map owns.
 */

/** The two locales, and no third — SRS §3.6 · D-P1-14. */
export type Locale = 'en' | 'bn';

/** `application-design.md` §4.1 — every primary key is `uuid`. */
export type LeaveTypeId = string;

/**
 * The request **as `defineFields` receives it** — `domain-entities.md` §1 names
 * this exact shape: *"the request as `defineFields` receives it"*.
 *
 * It carries the seven values the letter needs and nothing else. Two of them —
 * the employee name and the leave type — are **not on the request row**
 * (`business-logic-model.md` §10), so the service supplies them; this module
 * stays pure and reaches nothing.
 */
export interface LeaveRequest {
  readonly employeeName: string;
  readonly leaveType: string;
  readonly startDate: WorkingDate;
  readonly endDate: WorkingDate;
  readonly workingDays: number;
  readonly status: LeaveRequestStatus;
  readonly decidedAt: Instant | null;
}

/**
 * The balance view `defineFields` accepts — `component-methods.md` §6's shape,
 * declared here because `domain/` cannot import the service that owns it.
 *
 * **None of the seven fields is a balance figure**, so no field consumes it
 * (`business-rules.md` §10). The parameter is preserved as approved and an
 * eighth field is not added.
 */
export interface LeaveBalanceView {
  readonly leaveTypeCode: string;
  readonly leaveYear: number;
  readonly openingDays: number;
  readonly usedDays: number;
  readonly remainingDays: number;
}

/**
 * The template, as these rules read it — SRS §3.6's five columns minus the
 * identifier, which no rule consults.
 *
 * `leaveTypeId` is **nullable, and null means the generic template for that
 * locale** (SRS §3.6 · REL-9).
 */
export interface LeaveTemplate {
  readonly locale: Locale;
  readonly leaveTypeId: LeaveTypeId | null;
  readonly body: string;
  readonly isActive: boolean;
}

/**
 * The narrow lookup `resolveTemplate` takes as a **parameter** rather than
 * importing a repository — `component-methods.md` §14 · `business-logic-model.md`
 * §4.3.
 *
 * This is **the one place a domain-side function is given a narrow interface
 * instead of reaching a repository**, and it is what reconciles this file's
 * `domain/` location with constraint 2. The two methods mirror the two
 * accessors `LeaveTemplateRepository` declares; no accessor is added.
 */
export interface TemplateLookup {
  findForType(leaveTypeId: LeaveTypeId, locale: Locale): Promise<LeaveTemplate | null>;
  findGeneric(locale: Locale): Promise<LeaveTemplate | null>;
}

/**
 * The seven fields the letter carries — SRS §3.6 · SR-18 ·
 * `domain-entities.md` §2.
 *
 * Employee name · leave type · start date · end date · **total** working days ·
 * approval status · approval date. **Identical in both locales**, and no eighth
 * field: no letterhead, no address, no signature line (D-P1-14) and **no manager
 * comment** (D-P1-16 · SR-10).
 */
export interface LetterFields {
  readonly employeeName: string;
  readonly leaveType: string;
  readonly startDate: WorkingDate;
  readonly endDate: WorkingDate;
  readonly totalWorkingDays: number;
  readonly approvalStatus: LeaveRequestStatus;
  readonly approvalDate: Instant;
}

/** The caller's language choice — `domain-entities.md` §3 · `component-methods.md` §9. */
export interface LetterOptions {
  readonly locale: Locale;
}

/**
 * The response shape — `domain-entities.md` §4 · `component-methods.md` §9, §14.
 *
 * **The only non-JSON body in the system** (SRS §2.3). Nothing is stored: the
 * bytes are returned and discarded (D-P1-15 · SRS §3.7).
 */
export interface LetterPdf {
  readonly bytes: Uint8Array;
  readonly contentType: 'application/pdf';
  readonly locale: Locale;
}

// ------------------------------------------------------------- the refusals

/**
 * A field the letter requires cannot be produced — `component-methods.md` §14's
 * `Raises` row for `defineFields`.
 *
 * **No status code is chosen.** See this file's header.
 */
export class LetterFieldUnavailableError extends DomainError {
  readonly code = 'LETTER_FIELD_UNAVAILABLE';

  /** Public, because the base class's constructor is protected. */
  constructor(message: string) {
    super(message);
  }
}

/**
 * No template exists for the locale, generic or specific —
 * `component-methods.md` §14's `Raises` row for `resolveTemplate`.
 */
export class LetterTemplateMissingError extends DomainError {
  readonly code = 'LETTER_TEMPLATE_MISSING';

  /** Public, because the base class's constructor is protected. */
  constructor(message: string) {
    super(message);
  }
}

/**
 * A placeholder survived substitution, so the letter can never be served with a
 * raw `{{...}}` in it — SR-18 · INV-10 · `component-methods.md` §14.
 */
export class LetterPlaceholderUnresolvedError extends DomainError {
  readonly code = 'LETTER_PLACEHOLDER_UNRESOLVED';

  /** Public, because the base class's constructor is protected. */
  constructor(message: string) {
    super(message);
  }
}

// ---------------------------------------------------------- the placeholders

/**
 * The placeholder token for each of the seven fields — `{{<fieldName>}}`.
 *
 * **No approved source fixes a placeholder spelling.** SRS §3.6 fixes the seven
 * field *names* in prose and says the template body *"contains placeholders for
 * the seven fields"*; the token below is this implementation's spelling of those
 * approved names, and **no field is added, removed or renamed**.
 */
export const LETTER_PLACEHOLDERS = [
  'employeeName',
  'leaveType',
  'startDate',
  'endDate',
  'totalWorkingDays',
  'approvalStatus',
  'approvalDate',
] as const;

/** One of the seven approved placeholders. */
export type LetterPlaceholder = (typeof LETTER_PLACEHOLDERS)[number];

/**
 * Any placeholder syntax at all — `{{` … `}}`.
 *
 * **Deliberately not global.** A `g` flag would make `test` stateful through
 * `lastIndex`, so the same body would answer differently on successive calls.
 */
const PLACEHOLDER_SYNTAX = /{{[^{}]*}}/;

/** The rendered form of one field value. */
function renderValue(value: string | number | LeaveRequestStatus | Instant): string {
  if (value instanceof Date) {
    // A calendar date with no time component, matching `WorkingDate`. No
    // approved source fixes a date format for the letter; the ISO date is this
    // implementation's choice and it round-trips through the parser below.
    return value.toISOString().slice(0, 10);
  }
  return String(value);
}

// ------------------------------------------------------------------- rule 1

/**
 * `defineFields(request, balance): LetterFields` — `component-methods.md` §14.
 *
 * **The algorithm.** Produce the seven approved values, and refuse when one of
 * the three that can genuinely be absent — the employee name, the leave type
 * and the approval date — cannot be produced.
 *
 * **The `balance` parameter is part of the approved signature and is drawn on by
 * none of the seven fields.** It is preserved exactly as approved; it is not
 * removed and an eighth field is not added (`business-rules.md` §10).
 *
 * **The manager's comment is not among the fields** — D-P1-16 · SR-10.
 *
 * **No C-9 call.** The only working-day figure the letter carries is the
 * **total**, which is already on the request row as `working_days`
 * (`business-logic-model.md` §11).
 */
export function defineFields(
  request: LeaveRequest,
  balance: LeaveBalanceView | null,
): LetterFields {
  // The approved signature carries `balance`; none of the seven fields is a
  // balance figure, so it is accepted and not drawn on (business-rules.md §10).
  void balance;

  if (request.employeeName.trim() === '') {
    throw new LetterFieldUnavailableError('The employee name cannot be produced for this letter.');
  }
  if (request.leaveType.trim() === '') {
    throw new LetterFieldUnavailableError('The leave type cannot be produced for this letter.');
  }
  if (request.decidedAt === null) {
    throw new LetterFieldUnavailableError('The approval date cannot be produced for this letter.');
  }

  return {
    employeeName: request.employeeName,
    leaveType: request.leaveType,
    startDate: request.startDate,
    endDate: request.endDate,
    totalWorkingDays: request.workingDays,
    approvalStatus: request.status,
    approvalDate: request.decidedAt,
  };
}

// ------------------------------------------------------------------- rule 2

/**
 * `resolveTemplate(templateRepo, leaveTypeId, locale): Promise<LeaveTemplate>` —
 * `component-methods.md` §14.
 *
 * **The algorithm** — `business-logic-model.md` §4.1 verbatim:
 *
 * | # | Step | Refusal |
 * |---|------|---------|
 * | 1 | `templateRepo.findForType(leaveTypeId, locale)` | — |
 * | 2 | If it exists, return it | — |
 * | 3 | Otherwise `templateRepo.findGeneric(locale)` | — |
 * | 4 | If it exists, return it | — |
 * | 5 | Otherwise raise `DomainError` | `DomainError` |
 *
 * **The fallback is exactly one step** — no second fallback and no per-field
 * default (SRS §3.6 · `components.md` C-13).
 *
 * **The chosen template is active** — SRS §3.6. No approved source states
 * whether the accessor applies that filter or the caller does, so **the caller
 * does**: an inactive row is treated as absent, which keeps the repository's two
 * accessors exactly as U-1 wrote them and still enforces the rule. An inactive
 * type-specific template therefore falls through to the generic one, and an
 * inactive generic one leaves nothing to choose — the refusal.
 *
 * **The lookup is passed in, not imported** — see `TemplateLookup`.
 */
export async function resolveTemplate(
  templateRepo: TemplateLookup,
  leaveTypeId: LeaveTypeId,
  locale: Locale,
): Promise<LeaveTemplate> {
  const specific = await templateRepo.findForType(leaveTypeId, locale);
  if (specific !== null && specific.isActive) {
    return specific;
  }

  const generic = await templateRepo.findGeneric(locale);
  if (generic !== null && generic.isActive) {
    return generic;
  }

  throw new LetterTemplateMissingError(
    `No active ${locale} template exists for this leave type, generic or specific.`,
  );
}

// ------------------------------------------------------------------- rule 3

/**
 * `substitute(template, fields): string` — `component-methods.md` §14.
 *
 * **The template holds the placeholders — the source — and this function
 * substitutes every one of them.** The template carries no request data, no
 * letterhead, no address and no signature line (SRS §3.6, §4 REL-9 · D-P1-14).
 *
 * **The no-unresolved-placeholder guarantee is enforced here and nowhere else**,
 * which is what makes it testable (SR-18 · INV-10). A letter can never be served
 * with a raw `{{...}}` in it: the refusal fires on **any** placeholder syntax
 * left in the body, including a placeholder this unit does not know and
 * including one that arrived inside a field value.
 *
 * **No approved source states an escaping rule for a field value that itself
 * contains placeholder syntax, and none is invented** (`nfr-requirements.md`
 * §5.6). The fail-closed refusal is the consequence: a value carrying `{{…}}`
 * raises rather than producing a letter whose content is ambiguous.
 */
export function substitute(template: LeaveTemplate, fields: LetterFields): string {
  let body = template.body;

  for (const name of LETTER_PLACEHOLDERS) {
    body = body.replaceAll(`{{${name}}}`, renderValue(fields[name]));
  }

  if (PLACEHOLDER_SYNTAX.test(body)) {
    throw new LetterPlaceholderUnresolvedError(
      'A placeholder survived substitution, so the letter cannot be served.',
    );
  }

  return body;
}
