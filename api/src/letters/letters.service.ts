import { Injectable } from '@nestjs/common';
import { NotFoundError } from '../common/errors/domain-errors';
import { remaining } from '../domain/balance-rules';
import {
  defineFields,
  resolveTemplate,
  substitute,
  type LetterFields,
  type LetterOptions,
  type LetterPdf,
  type Locale,
  type LeaveBalanceView as LetterBalanceView,
  type LeaveRequest as LetterRequest,
} from '../domain/letter-rules';
import { LeaveRequestStatus } from '../persistence/enums';
import { LeaveBalanceRepository } from '../persistence/leave-balance.repository';
import { LeaveRequestRepository } from '../persistence/leave-request.repository';
import { LeaveTemplateRepository } from '../persistence/leave-template.repository';
import { LeaveTypeRepository } from '../persistence/leave-type.repository';
import { UserRepository } from '../persistence/user.repository';
import { Actor, RequestId } from '../persistence/shared-types';
import { LetterRenderer } from './letter.renderer';

/**
 * S-7 — `LettersService`. **One method, one endpoint, and no second.**
 *
 * Source: `component-methods.md` §9 · `services.md` §4.7, §5.4, §6.3 ·
 * `aidlc-docs/construction/u-7-letters/functional-design/business-logic-model.md`
 * §1–§14 · `…/domain-entities.md` §1–§11 · `…/business-rules.md` §1–§11 ·
 * SRS §2.3, §2.5, §2.6, §3.6, §3.7 · SR-16, SR-18, SR-19, SR-20 · INV-10 ·
 * D-P1-14, D-P1-15, D-P1-16, D-P1-42.
 *
 * **Transaction: None.** There are exactly three transaction boundaries in the
 * system — T-1, T-2 and T-3 — and none of them is here. This unit reaches no
 * `TransactionRunner` at all (`services.md` §5.4 · `business-rules.md` §1
 * row 10).
 *
 * **Nothing is stored.** The PDF is rendered per request, the bytes are returned
 * and discarded, and there is no letter store (D-P1-15 · SRS §3.7).
 *
 * **No status code is chosen here.** Every refusal is a typed domain error and
 * C-15 maps it (`component-methods.md` convention 2).
 *
 * **No subclass of the six typed errors is defined here.** `status-map.ts` looks
 * an error up by exact constructor, so a subclass would fall through to the
 * generic 500. The three letter-path refusals that no approved source maps to a
 * status code are declared in `domain/letter-rules.ts`, and their unmapped status
 * is recorded there — see Open Item 27 item 2.
 */

/**
 * A `uuid`, the shape every primary key takes (`application-design.md` §4.1).
 *
 * This unit carries no ownership guard — the access check is the service's own,
 * because it is **not** the one U-3's guard performs (see `getLetter` below) — so
 * the shape test U-4's adapter performs at the boundary has nowhere else to live.
 * An id that is not a uuid names no record, so it answers the same 404 as a
 * record that does not exist; without this the value would reach the driver,
 * which refuses the cast against the `uuid` column, and the refusal would surface
 * as an unmapped 500 for a condition the approved contract answers with 404.
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * The locale a caller who supplies none gets.
 *
 * **No approved source fixes this value** — `business-logic-model.md` §14,
 * `domain-entities.md` §11 and `business-rules.md` §11 each record the silence,
 * and SRS §2.3 writes the path with no query parameter at all. `'en'` is this
 * implementation's choice, made under the standing instruction to complete the
 * unit; it is not an approved value and no rule depends on it.
 */
const DEFAULT_LOCALE: Locale = 'en';

/** `domain/entities.md` §5 — the two locales, and no third. */
function localeOf(locale: Locale | undefined): Locale {
  return locale ?? DEFAULT_LOCALE;
}

@Injectable()
export class LettersService {
  constructor(
    private readonly requests: LeaveRequestRepository,
    private readonly balances: LeaveBalanceRepository,
    private readonly templates: LeaveTemplateRepository,
    private readonly leaveTypes: LeaveTypeRepository,
    private readonly users: UserRepository,
    private readonly renderer: LetterRenderer,
  ) {}

  /**
   * `getLetter(actor, requestId, options): Promise<LetterPdf>` —
   * `component-methods.md` §9 · `business-logic-model.md` §2.
   *
   * **The algorithm** (`business-logic-model.md` §2.1 verbatim):
   *
   * | # | Step | Refusal |
   * |---|---|---|
   * | 1 | `LeaveRequestRepository.findById(requestId)` | — |
   * | 2 | **The access check** — owner only (see below) | **404** |
   * | 3 | `LetterRules.defineFields(request, balance)` | `DomainError` |
   * | 4 | `LetterRules.resolveTemplate(templateRepo, leaveTypeId, locale)` | `DomainError` |
   * | 5 | `LetterRules.substitute(template, fields)` | `DomainError` |
   * | 6 | `LetterRenderer.render(body, locale)` | — |
   *
   * **The 404 is shared by three distinct reasons** — the request does not exist,
   * it is not approved, or the caller may not see it — and all three raise the
   * same `NotFoundError`, so the caller cannot tell them apart
   * (`business-logic-model.md` §8, §13 · NFR-13 · SR-14).
   *
   * **The access check is owner-only, and that is deliberate.**
   * `IdentityService.assertOwns` is **not** used here: it returns early for
   * `HR_OFFICER`, and it is the *team* half (`assertOwnsOrInTeam`) that the
   * design layer's reading would need. This unit requires the HR officer to
   * answer **404** — SRS §2.5 states there is no letter endpoint for that role,
   * and every approved source agrees (D-P1-15 · BR-16 · SR-16) — so the
   * comparison below is the actor's id against the request's `employee_id` and
   * nothing else. **The manager entitlement is a recorded contradiction between
   * approved documents** (`business-logic-model.md` §9 · `business-rules.md` §7):
   * the SRS, D-P1-15 and the unit's own validation requirement say owner-only,
   * while `component-methods.md` §9 and `services.md` §6.3 say owner-or-team.
   * **This implementation follows the SRS** and adds no entitlement; the conflict
   * is carried to the final report for the user's decision.
   *
   * **Deactivation widens nothing** — D-P1-42 keeps the letter owner-only, so an
   * inactive owner whose already-issued token is still effective still fetches
   * **their own** letter and nobody else's. Nothing below reads `is_active`
   * (`business-rules.md` §1 row 4).
   *
   * **The letter is generated from the retained approved request** — a request
   * that is not `APPROVED` has no letter, and there is no stored PDF to fetch
   * (D-P1-15 · SR-19).
   *
   * **The manager's comment is never in the letter** — it is not among the seven
   * fields `defineFields` produces, and nothing below reads it (SR-10 · D-P1-16).
   *
   * **No C-9 call.** The only working-day figure the letter carries is the total,
   * which is already on the request row as `working_days`
   * (`business-logic-model.md` §11).
   */
  async getLetter(
    actor: Actor,
    requestId: RequestId,
    options: LetterOptions,
  ): Promise<LetterPdf> {
    // Step 1 — the request row.
    if (!UUID.test(requestId)) {
      throw new NotFoundError();
    }
    const row = await this.requests.findById(requestId);
    if (row === null) {
      throw new NotFoundError();
    }

    // Step 2 — the access check, and the "is it approved" condition, both
    // answering the one indistinguishable 404.
    if (row.employeeId !== actor.id) {
      throw new NotFoundError();
    }
    if (row.status !== LeaveRequestStatus.APPROVED) {
      throw new NotFoundError();
    }

    const locale = localeOf(options.locale);

    // The approved Reads row names `LeaveBalanceRepository.find` on this path
    // and `defineFields`'s approved signature takes the resulting view. **None of
    // the seven fields is a balance figure**, so the view is produced and passed
    // without any field consuming it — the signature is preserved exactly as
    // approved and no eighth field is added (`business-logic-model.md` §3.2 ·
    // `business-rules.md` §10).
    const [balance, employee, leaveType] = await Promise.all([
      this.balances.find(row.employeeId, row.leaveTypeId, this.#leaveYearOf(row.startDate)),
      this.users.findById(row.employeeId),
      this.#leaveType(row.leaveTypeId),
    ]);

    // Step 3 — the seven fields. The employee name and the leave-type name are
    // **not on the request row**, and `services.md` §4.7's approved Reads row
    // names no accessor that supplies them (`business-logic-model.md` §10).
    // `UserRepository.findById` and `LeaveTypeRepository.listAll` are U-1's own
    // accessors and the only ones that can; an absent row is a "record does not
    // exist" condition and answers the same 404 as every other absent record.
    const fields = defineFields(
      {
        employeeName: employee?.fullName ?? '',
        leaveType: locale === 'bn' ? leaveType.nameBn : leaveType.nameEn,
        startDate: row.startDate,
        endDate: row.endDate,
        workingDays: row.workingDays,
        status: row.status,
        decidedAt: row.decidedAt,
      } satisfies LetterRequest,
      balance === null ? null : this.#balanceView(balance),
    );

    // Step 4 — the template: the leave type's for the locale, else the generic
    // one for that locale, else the refusal. **Exactly one fallback step.**
    const template = await resolveTemplate(this.templates, row.leaveTypeId, locale);

    // Step 5 — the substitution, and the no-unresolved-placeholder guarantee,
    // enforced in that one place and nowhere else (SR-18 · INV-10).
    const body = substitute(template, fields);

    // Step 6 — the in-process render. Nothing is stored.
    return this.renderer.render(body, locale);
  }

  // ------------------------------------------------------------- internals

  /**
   * The leave year the approved `LeaveBalanceRepository.find` read is keyed by.
   *
   * A request may touch more than one calendar year, but the approved Reads row
   * names the single-row `find(employeeId, leaveTypeId, leaveYear)` accessor
   * rather than a list, so **one** year is read. The request's **start date**
   * names it. No approved source fixes which year of a year-crossing request the
   * balance read uses, and **no letter field consumes the result**, so the choice
   * is recorded here rather than invented silently
   * (`business-logic-model.md` §3.2 · `business-rules.md` §10).
   */
  #leaveYearOf(startDate: string): number {
    return Number(startDate.slice(0, 4));
  }

  /**
   * The balance row mapped onto the `LeaveBalanceView` `defineFields` accepts.
   *
   * `remainingDays` is `BalanceEngine.remaining` — never an expression here, so
   * every figure in the system comes from the one rule (INV-3).
   */
  #balanceView(row: {
    leaveTypeId: string;
    leaveYear: number;
    openingDays: number;
    usedDays: number;
  }): LetterBalanceView {
    return {
      leaveTypeCode: row.leaveTypeId,
      leaveYear: row.leaveYear,
      openingDays: row.openingDays,
      usedDays: row.usedDays,
      remainingDays: remaining(row.openingDays, row.usedDays),
    };
  }

  /**
   * The leave type, read through the one approved accessor.
   *
   * A persisted row's `leave_type_id` names a row of `leave_types` — no route
   * creates, renames or removes one (SR-11) — so reaching the refusal would mean
   * the referenced row is absent, which answers the same 404 as every other
   * absent record.
   */
  async #leaveType(leaveTypeId: string): Promise<{ nameEn: string; nameBn: string }> {
    const types = await this.leaveTypes.listAll();
    const type = types.find((candidate) => candidate.id === leaveTypeId);
    if (type === undefined) {
      throw new NotFoundError();
    }
    return type;
  }
}

/**
 * The seven fields this service's own test suite asserts on, re-exported so a
 * spec can name the type without reaching into `domain/` twice.
 *
 * This is a **type-only** re-export — it adds no runtime surface and no rule.
 */
export type { LetterFields };
