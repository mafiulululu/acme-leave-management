import { Injectable } from '@nestjs/common';
import { NotFoundError } from '../common/errors/domain-errors';
import { remaining } from '../domain/balance-rules';
import type { YearSplit } from '../domain/value-types';
import type { LeaveBalanceView } from '../balances/employee-balances.service';
import type {
  LeaveRequestDetail,
  LeaveRequestSummary,
} from '../leave-requests/employee-requests.service';
import { LeaveRequestStatus } from '../persistence/enums';
import { LeaveBalanceQuery, LeaveBalanceRepository } from '../persistence/leave-balance.repository';
import { LeaveRequest } from '../persistence/leave-request.entity';
import { LeaveRequestQuery, LeaveRequestRepository } from '../persistence/leave-request.repository';
import { LeaveRequestYearSplit } from '../persistence/leave-request-year-split.entity';
import { LeaveRequestYearSplitRepository } from '../persistence/leave-request-year-split.repository';
import { LeaveTypeRepository } from '../persistence/leave-type.repository';
import { Actor, PagedQuery, PagedResult, RequestId } from '../persistence/shared-types';

/**
 * S-6 — `HrService`. Three methods, three endpoints, and no fourth.
 *
 * Source: `component-methods.md` §8 · `services.md` §4.6 ·
 * `aidlc-docs/construction/u-6-hr-records/functional-design/business-logic-model.md`
 * §1–§11 · `…/domain-entities.md` §2–§9 · `…/business-rules.md` §1–§9 · SRS §2.5.
 *
 * **The absence that is a design fact:** there is no `approve`, no `reject`, no
 * `create`, no `cancel` and no `modify` method here. D-P1-39 grants HR no
 * approval authority and SRS §2.5 exposes no write endpoint to that role, so
 * "observer" is enforced at the server rather than hidden in a UI
 * (`business-rules.md` §1 row 1, §2).
 *
 * **This is the only unit in the nine whose object-level check is uniformly
 * absent** — and it is absent because the role itself is the authorisation.
 * SR-16 grants the HR officer read access to every employee's request records,
 * so there is no ownership restriction for this role to enforce and no
 * `IdentityService.assertOwns` on any of the three paths
 * (`business-logic-model.md` §10 · `business-rules.md` §3.1).
 *
 * **The filter is the query, not the actor** — the one list in the system where
 * that is true. The role already permits everything the query could ask for, so
 * the query narrows what the role permits rather than widening what it grants
 * (`business-logic-model.md` §2.2 · `business-rules.md` §3.2).
 *
 * **Transaction: None.** There are exactly three transaction boundaries in the
 * system — T-1, T-2 and T-3 — and none of them is here (`services.md` §4.6).
 *
 * **No balance write.** `LeaveBalanceRepository.incrementUsedDays` is called
 * from exactly one place in the system, U-5's `approve`; this unit observes
 * INV-8 and cannot move `used_days` (`business-logic-model.md` §7).
 *
 * **No status code is chosen here.** The boundary and C-15 choose them
 * (`component-methods.md` conventions 2, 3).
 */

/**
 * A `uuid`, the shape every primary key takes (`application-design.md` §4.1).
 *
 * This unit carries no ownership guard, so the shape test U-4's adapter performs
 * at the boundary has nowhere else to live. An id that is not a uuid names no
 * record, so it answers the same 404 as a record that does not exist — without
 * this the value would reach the driver, which refuses the cast against the
 * `uuid` column, and the refusal would surface as an unmapped 500 for a
 * condition the approved contract answers with 404.
 */
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// -------------------------------------------------------- the query readers

/**
 * The approved signature takes `PagedQuery`, whose index signature types every
 * filter as `unknown`. The boundary's DTO has already refused a malformed filter
 * with 422, so these readers narrow rather than re-validate, and a value they do
 * not recognise becomes an absent filter — `LeaveRequestRepository.#filters`
 * and `LeaveBalanceRepository.#page` only turn a *supplied* filter into a
 * predicate.
 */
function statusOf(value: unknown): LeaveRequestStatus | undefined {
  return Object.values(LeaveRequestStatus).find((status) => status === value);
}

function numberOf(value: unknown): number | undefined {
  return typeof value === 'number' ? value : undefined;
}

function stringOf(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

@Injectable()
export class HrService {
  constructor(
    private readonly requests: LeaveRequestRepository,
    private readonly splits: LeaveRequestYearSplitRepository,
    private readonly balances: LeaveBalanceRepository,
    private readonly leaveTypes: LeaveTypeRepository,
  ) {}

  /**
   * `listAllRequests(actor, query): Promise<PagedResult<LeaveRequestSummary>>` —
   * `component-methods.md` §8 · `business-logic-model.md` §2.
   *
   * **The algorithm** (`business-logic-model.md` §2.1 verbatim):
   *
   * 1. Take `query: { page, pageSize, employeeId?, status?, year?, leaveTypeId? }`
   * 2. Call `LeaveRequestRepository.listAll(query)`
   * 3. Map each row to `LeaveRequestSummary`
   * 4. Return `PagedResult<LeaveRequestSummary>`
   *
   * **The summary carries no `reason` and no employee identifier.** SRS §3.3
   * keeps the reason out of the list and shows it in the detail (D-P1-22), and
   * the approved shape is the same type C-4's `listOwn` declares — nothing is
   * added to it (`domain-entities.md` §2).
   *
   * **No 404 is possible here.** A filter that matches nothing answers 200 with
   * an empty `items` array (`business-logic-model.md` §8).
   *
   * **Transaction: none.** It reads one accessor and calls no domain rule.
   */
  async listAllRequests(
    actor: Actor,
    query: PagedQuery,
  ): Promise<PagedResult<LeaveRequestSummary>> {
    const [page, codes] = await Promise.all([
      this.requests.listAll(this.#requestQuery(query)),
      this.#leaveTypeCodes(),
    ]);

    return {
      items: page.items.map((row) => this.#summary(row, codes)),
      page: page.page,
      pageSize: page.pageSize,
      total: page.total,
    };
  }

  /**
   * `listAllBalances(actor, query): Promise<PagedResult<LeaveBalanceView>>` —
   * `component-methods.md` §8 · `business-logic-model.md` §3.
   *
   * **The algorithm** (`business-logic-model.md` §3.1 verbatim):
   *
   * 1. Take `query: { page, pageSize, employeeId?, year? }`
   * 2. Call `LeaveBalanceRepository.listAll(query)`
   * 3. For each row, `BalanceEngine.remaining(openingDays, usedDays)` → `remainingDays`
   * 4. Return `PagedResult<LeaveBalanceView>`
   *
   * **`remainingDays` is never an expression here.** It comes from
   * `BalanceEngine.remaining`, so the figure the HR officer reads is produced by
   * the same rule the employee's own list uses and the same rule the sufficiency
   * test refuses against — one rule, three consumers (`business-rules.md` §4).
   *
   * **Transaction: none.**
   */
  async listAllBalances(
    actor: Actor,
    query: PagedQuery,
  ): Promise<PagedResult<LeaveBalanceView>> {
    const [page, codes] = await Promise.all([
      this.balances.listAll(this.#balanceQuery(query)),
      this.#leaveTypeCodes(),
    ]);

    return {
      items: page.items.map((row) => ({
        leaveTypeCode: this.#codeOf(codes, row.leaveTypeId),
        leaveYear: row.leaveYear,
        openingDays: row.openingDays,
        usedDays: row.usedDays,
        remainingDays: remaining(row.openingDays, row.usedDays),
      })),
      page: page.page,
      pageSize: page.pageSize,
      total: page.total,
    };
  }

  /**
   * `getAnyRequest(actor, requestId): Promise<LeaveRequestDetail>` —
   * `component-methods.md` §8 · `business-logic-model.md` §4.
   *
   * **The algorithm** (`business-logic-model.md` §4.1 verbatim):
   *
   * | # | Step | Refusal |
   * |---|---|---|
   * | 1 | `LeaveRequestRepository.findById(requestId)` | — |
   * | 2 | If the request does not exist | **404** |
   * | 3 | `LeaveRequestYearSplitRepository.listByRequest(requestId)` | — |
   * | 4 | Return `LeaveRequestDetail` | — |
   *
   * **It calls no `IdentityService.assertOwns`** — SR-16 grants this role read
   * access to every employee's records, so there is no ownership restriction to
   * enforce. **The 404 here means one thing only: the request does not exist**
   * (`business-logic-model.md` §4.2 · `business-rules.md` §3.4).
   *
   * **It returns `LeaveRequestDetail`, not `TeamRequestDetail`** — the HR view
   * carries no `balances`; that field belongs to U-5's decision view
   * (`domain-entities.md` §4). The `reason` and the `managerComment` are visible
   * here, which SRS §3.3 fixes for the requester and the HR officer (D-P1-22).
   *
   * **Transaction: none.**
   */
  async getAnyRequest(actor: Actor, requestId: RequestId): Promise<LeaveRequestDetail> {
    if (!UUID.test(requestId)) {
      throw new NotFoundError();
    }

    const row = await this.requests.findById(requestId);
    if (row === null) {
      throw new NotFoundError();
    }

    const [splitRows, codes] = await Promise.all([
      this.splits.listByRequest(requestId),
      this.#leaveTypeCodes(),
    ]);
    return this.#detail(row, splitRows, codes);
  }

  // ------------------------------------------------------------- internals

  /**
   * The `LeaveRequestQuery` the approved
   * `{ page, pageSize, employeeId?, status?, year?, leaveTypeId? }` shape maps to
   * (`domain-entities.md` §5.1).
   *
   * **It carries no sort.** `domain-entities.md` §5.4 records that no approved
   * source names a sort field or a default order for the HR lists, so the
   * repository's own newest-first order stands and no parameter is invented.
   */
  #requestQuery(query: PagedQuery): LeaveRequestQuery {
    const employeeId = stringOf(query.employeeId);
    const status = statusOf(query.status);
    const year = numberOf(query.year);
    const leaveTypeId = stringOf(query.leaveTypeId);

    return {
      page: query.page,
      pageSize: query.pageSize,
      ...(employeeId !== undefined ? { employeeId } : {}),
      ...(status !== undefined ? { status } : {}),
      ...(year !== undefined ? { year } : {}),
      ...(leaveTypeId !== undefined ? { leaveTypeId } : {}),
    };
  }

  /**
   * The `LeaveBalanceQuery` the approved `{ page, pageSize, employeeId?, year? }`
   * shape maps to (`domain-entities.md` §5.2).
   *
   * **The approved query's `year` maps onto the repository's `leaveYear`** — the
   * same calendar year, under the name the balance table gives it.
   */
  #balanceQuery(query: PagedQuery): LeaveBalanceQuery {
    const employeeId = stringOf(query.employeeId);
    const year = numberOf(query.year);

    return {
      page: query.page,
      pageSize: query.pageSize,
      ...(employeeId !== undefined ? { employeeId } : {}),
      ...(year !== undefined ? { leaveYear: year } : {}),
    };
  }

  /** The id → code map, built from the one approved `LeaveTypeRepository` accessor. */
  async #leaveTypeCodes(): Promise<ReadonlyMap<string, string>> {
    const types = await this.leaveTypes.listAll();
    return new Map(types.map((type) => [type.id, type.code]));
  }

  /**
   * The leave type's code. A persisted row's `leave_type_id` names a row of
   * `leave_types` — no route creates, renames or removes one (SR-11), so the
   * lookup cannot miss for a record this unit maps. Reaching the refusal would
   * mean the referenced row is absent, which is a "record does not exist"
   * condition and answers the same 404 as every other absent record.
   */
  #codeOf(codes: ReadonlyMap<string, string>, leaveTypeId: string): string {
    const code = codes.get(leaveTypeId);
    if (code === undefined) {
      throw new NotFoundError();
    }
    return code;
  }

  /** `domain-entities.md` §2 — the list row. No `reason`, no employee identifier. */
  #summary(row: LeaveRequest, codes: ReadonlyMap<string, string>): LeaveRequestSummary {
    return {
      id: row.id,
      leaveTypeCode: this.#codeOf(codes, row.leaveTypeId),
      startDate: row.startDate,
      endDate: row.endDate,
      workingDays: row.workingDays,
      status: row.status,
      // Present only once decided — a PENDING or CANCELLED request carries none.
      ...(row.decidedAt !== null ? { decidedAt: row.decidedAt } : {}),
    };
  }

  /** `domain-entities.md` §4 — the eleven fields, and no twelfth. */
  #detail(
    row: LeaveRequest,
    splitRows: readonly LeaveRequestYearSplit[],
    codes: ReadonlyMap<string, string>,
  ): LeaveRequestDetail {
    return {
      id: row.id,
      leaveTypeCode: this.#codeOf(codes, row.leaveTypeId),
      startDate: row.startDate,
      endDate: row.endDate,
      workingDays: row.workingDays,
      status: row.status,
      reason: row.reason,
      decidedById: row.decidedById,
      decidedAt: row.decidedAt,
      managerComment: row.managerComment,
      // One entry per touched year, ascending — `listByRequest` carries no order
      // of its own, so the sort is applied here.
      yearSplits: this.#yearSplits(splitRows),
    };
  }

  /** One entry per touched year, ascending. */
  #yearSplits(splitRows: readonly LeaveRequestYearSplit[]): YearSplit[] {
    return [...splitRows]
      .sort((left, right) => left.leaveYear - right.leaveYear)
      .map((split) => ({ year: split.leaveYear, workingDays: split.workingDays }));
  }
}
