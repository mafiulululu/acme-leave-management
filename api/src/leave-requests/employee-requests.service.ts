import { Injectable } from '@nestjs/common';
import { ConflictError, NotFoundError } from '../common/errors/domain-errors';
import { TransactionRunner } from '../common/transaction/transaction.runner';
import { IdentityService } from '../identity/identity.service';
import { assertSufficient, project, remaining } from '../domain/balance-rules';
import { assertCancellable } from '../domain/lifecycle-rules';
import { assertNoOverlap } from '../domain/overlap-rules';
import type { BalanceProjection, BalanceSnapshot, DateRange, YearSplit } from '../domain/value-types';
import { count } from '../domain/working-days';
import { splitByYear } from '../domain/year-split';
import { LeaveRequestStatus } from '../persistence/enums';
import { LeaveBalance } from '../persistence/leave-balance.entity';
import { LeaveBalanceRepository } from '../persistence/leave-balance.repository';
import { LeaveRequest } from '../persistence/leave-request.entity';
import { LeaveRequestQuery, LeaveRequestRepository } from '../persistence/leave-request.repository';
import { LeaveRequestYearSplit } from '../persistence/leave-request-year-split.entity';
import { LeaveRequestYearSplitRepository } from '../persistence/leave-request-year-split.repository';
import { LeaveTypeRepository } from '../persistence/leave-type.repository';
import {
  Actor,
  Instant,
  MAX_PAGE_SIZE,
  PagedQuery,
  PagedResult,
  RequestId,
  UserId,
} from '../persistence/shared-types';

/**
 * S-3 — `EmployeeRequestsService`. Five methods, five endpoints, and no sixth.
 *
 * Source: `component-methods.md` §5 · `services.md` §4.3, §5.1, §5.3 ·
 * `business-logic-model.md` §2–§6 · `business-rules.md` §1–§6 ·
 * `domain-entities.md` §2–§5, §7–§10 ·
 * `aidlc-docs/construction/plans/u-4-employee-leave-code-generation-plan.md`
 * §4.1, §4.5, §6.1–§6.13.
 *
 * **The one write this unit must never make is `used_days`.** It reads the
 * balance; the only write in the system is U-5's `incrementUsedDays`
 * (`business-rules.md` §1 row 14 · SR-03 · D-P1-09).
 *
 * **No status code is chosen here.** Every refusal is one of the six typed
 * domain errors, and C-15 maps them (`component-methods.md` convention 2).
 *
 * **No subclass of the six typed errors is defined.** `status-map.ts` looks an
 * error up by exact constructor, so a subclass would fall through to the
 * generic 500 (plan §2.4).
 */

// ---------------------------------------------------------------- the wire

/** `domain-entities.md` §2 — the submit input, all four fields. */
export interface LeaveRequestDraft {
  readonly leaveTypeId: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly reason: string;
}

/** `domain-entities.md` §4 — the list row. It carries no `reason` (D-P1-22). */
export interface LeaveRequestSummary {
  readonly id: RequestId;
  readonly leaveTypeCode: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly workingDays: number;
  readonly status: LeaveRequestStatus;
  readonly decidedAt?: Instant;
}

/** `domain-entities.md` §5 — the detail view. It carries no `balances` field. */
export interface LeaveRequestDetail {
  readonly id: RequestId;
  readonly leaveTypeCode: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly workingDays: number;
  readonly status: LeaveRequestStatus;
  readonly reason: string;
  readonly decidedById: UserId | null;
  readonly decidedAt: Instant | null;
  readonly managerComment: string | null;
  readonly yearSplits: YearSplit[];
}

/** `domain-entities.md` §3 — the preview output. It is not request-scoped. */
export interface LeaveRequestPreview {
  readonly workingDays: number;
  readonly yearSplits: YearSplit[];
  readonly balances: BalanceProjection[];
}

// -------------------------------------------------------- the query readers

/**
 * The approved signature takes `PagedQuery`, whose index signature types every
 * filter as `unknown` (`persistence/shared-types.ts`). The boundary's DTO has
 * already refused a malformed filter with 422, so a value that is not one of
 * the approved shapes cannot reach these readers over HTTP — they narrow rather
 * than re-validate, and a value they do not recognise becomes an absent filter
 * (`LeaveRequestRepository.#filters` only turns a *supplied* filter into a
 * predicate).
 */

/**
 * The boundary's `ListLeaveRequestsQueryDto` validates `status` with U-1's own
 * `@IsEnum(LeaveRequestStatus)`, so the filter this reader narrows is already
 * one of U-1's four members — the same source the repository's predicate takes.
 */
function statusOf(value: unknown): LeaveRequestStatus | undefined {
  return Object.values(LeaveRequestStatus).find((status) => status === value);
}

function numberOf(value: unknown): number | undefined {
  return typeof value === 'number' ? value : undefined;
}

function sortByOf(value: unknown): 'createdAt' | 'startDate' | undefined {
  return value === 'createdAt' || value === 'startDate' ? value : undefined;
}

function sortOrderOf(value: unknown): 'ASC' | 'DESC' | undefined {
  return value === 'ASC' || value === 'DESC' ? value : undefined;
}

@Injectable()
export class EmployeeRequestsService {
  constructor(
    private readonly requests: LeaveRequestRepository,
    private readonly splits: LeaveRequestYearSplitRepository,
    private readonly balances: LeaveBalanceRepository,
    private readonly leaveTypes: LeaveTypeRepository,
    private readonly identity: IdentityService,
    private readonly transactions: TransactionRunner,
  ) {}

  /**
   * `listOwn(actor, query): Promise<PagedResult<LeaveRequestSummary>>` —
   * `component-methods.md` §5 · `business-logic-model.md` §2.
   *
   * **The actor's id is the only source of the filter, never the query**, so a
   * caller cannot widen the result by asking (`business-rules.md` §5.1 ·
   * `services.md` §4.3).
   *
   * **Transaction: none.** It reads one accessor and calls no domain rule.
   */
  async listOwn(actor: Actor, query: PagedQuery): Promise<PagedResult<LeaveRequestSummary>> {
    const codes = await this.#leaveTypeCodes();
    const page = await this.requests.listByEmployee(actor.id, this.#requestQuery(query));

    return {
      ...page,
      items: page.items.map((row) => ({
        id: row.id,
        leaveTypeCode: this.#codeOf(codes, row.leaveTypeId),
        startDate: row.startDate,
        endDate: row.endDate,
        workingDays: row.workingDays,
        status: row.status,
        // Present only once decided — a PENDING or CANCELLED request carries none.
        ...(row.decidedAt !== null ? { decidedAt: row.decidedAt } : {}),
      })),
    };
  }

  /**
   * `getOwn(actor, requestId): Promise<LeaveRequestDetail>` —
   * `component-methods.md` §5 · `business-logic-model.md` §3.
   *
   * **The record belonging to another employee answers 404, never 403**, and
   * "does not exist" answers the same 404, so the system does not confirm that
   * the record exists (NFR-13 · SR-14 · `business-rules.md` §5.3).
   *
   * **Transaction: none.**
   */
  async getOwn(actor: Actor, requestId: RequestId): Promise<LeaveRequestDetail> {
    const row = await this.requests.findById(requestId);
    if (row === null) {
      throw new NotFoundError();
    }

    // The service-level check is the one that cannot be skipped — it runs
    // immediately before the read is returned (Q1's answer · `services.md` §3.3).
    this.identity.assertOwns(actor, { ownerId: row.employeeId });

    const [splitRows, codes] = await Promise.all([
      this.splits.listByRequest(requestId),
      this.#leaveTypeCodes(),
    ]);
    return this.#detail(row, splitRows, codes);
  }

  /**
   * `preview(actor, draft): Promise<LeaveRequestPreview>` —
   * `component-methods.md` §5 · `business-logic-model.md` §4.
   *
   * **Read-only, and it creates nothing** — no request, no split row, no
   * balance write, and no transaction (`business-rules.md` §1 row 7).
   *
   * **It refuses on neither overlap nor an insufficient balance.** A refusal
   * with a status code inside a preview would make the preview a second
   * submission path — the exact thing the user's Q4 answer rules out. It
   * *reports* the figures, and `projected` may be negative on purpose
   * (D-P1-17).
   *
   * **The figures are the same figures the submission produces**, because both
   * call the same `domain/` functions — one rule, not two copies
   * (`business-rules.md` §1 row 8 · NFR-19).
   *
   * **The unexplained `LeaveRequestRepository.listByEmployee` read in
   * `services.md` §4.3's Reads row is not performed** — no approved source
   * states what it is for, and the preview fires on every date pick (plan
   * §6.10).
   */
  async preview(actor: Actor, draft: LeaveRequestDraft): Promise<LeaveRequestPreview> {
    // `count` raises `ValidationError(..., 'end_date')` when the end date
    // precedes the start date (SRS §3.3), and `splitByYear` delegates to the
    // same `count`, so both raise exactly what the approved signature names.
    const workingDays = count(draft.startDate, draft.endDate);
    const yearSplits = splitByYear(draft.startDate, draft.endDate);

    const balanceRows = await this.#readBalances(
      this.balances,
      actor.id,
      draft.leaveTypeId,
      yearSplits,
    );

    // A year with no balance row is absent from the snapshot list, and
    // `project` emits `current = 0` for it — it reports, it never refuses.
    return {
      workingDays,
      yearSplits,
      balances: project(yearSplits, this.#snapshots(balanceRows, yearSplits)),
    };
  }

  /**
   * `submit(actor, draft): Promise<LeaveRequestDetail>` —
   * `component-methods.md` §5 · `business-logic-model.md` §5 · **T-1**.
   *
   * The nine steps of `services.md` §3.1, in order. **Both refusals run before
   * the first write**, so a refused submission writes nothing at all — not even
   * a row to roll back (`business-rules.md` §1 row 2).
   *
   * **T-1 encloses** the overlap test, the per-year sufficiency test, the
   * request insert and the split-row inserts — and nothing else. The validation
   * and the working-day count run before the transaction
   * (`business-logic-model.md` §5.2).
   *
   * **No balance row is touched.** Nothing is reserved at submission (SR-03).
   */
  async submit(actor: Actor, draft: LeaveRequestDraft): Promise<LeaveRequestDetail> {
    // Steps 2 and 3 — pure, before the transaction.
    const workingDays = count(draft.startDate, draft.endDate);
    const yearSplits = splitByYear(draft.startDate, draft.endDate);

    // The leave-type map is a read of a fixed three-row table, taken outside
    // T-1 so the transaction encloses exactly the four operations §5.2 names.
    const codes = await this.#leaveTypeCodes();

    return this.transactions.run(async (scope) => {
      const requests = new LeaveRequestRepository(scope.getRepository(LeaveRequest));
      const splitRepository = new LeaveRequestYearSplitRepository(
        scope.getRepository(LeaveRequestYearSplit),
      );
      const balanceRepository = new LeaveBalanceRepository(scope.getRepository(LeaveBalance));

      // Step 4 — the employee's existing requests. The list is paged, so the
      // whole list is walked; SR-07 says *any* of the employee's other requests.
      const existing = await this.#allOwnRequests(requests, actor.id);

      // Step 5 — the overlap test. PENDING and APPROVED both block; a REJECTED
      // or CANCELLED request is retained but no longer represents an absence
      // (plan §6.6 · Open Item 27 item 7, which stays open).
      const blocking: DateRange[] = existing
        .filter(
          (row) =>
            row.status === LeaveRequestStatus.PENDING || row.status === LeaveRequestStatus.APPROVED,
        )
        .map((row) => ({ start: row.startDate, end: row.endDate }));
      assertNoOverlap({ start: draft.startDate, end: draft.endDate }, blocking);

      // Step 6 — the balances for the affected years. This read is also where
      // each split row's `balance_id` comes from (`business-logic-model.md` §5.3).
      const balanceRows = await this.#readBalances(
        balanceRepository,
        actor.id,
        draft.leaveTypeId,
        yearSplits,
      );

      // INV-2's executable check. `assertSufficient` already refuses a year with
      // no snapshot whose portion is non-zero; this makes the rule uniform for a
      // touched year whose entire portion falls on the weekend, which would
      // otherwise reach the split row's NOT NULL `balance_id` and surface as a
      // database error rather than the approved 409 (E-06-S15 AC-4 · plan §6.7).
      const missing = yearSplits.find((_split, index) => balanceRows[index] === null);
      if (missing !== undefined) {
        throw new ConflictError(
          `The employee holds no ${missing.year} balance for this leave type.`,
          'INSUFFICIENT_BALANCE',
        );
      }

      // Step 7 — the per-year sufficiency test. A request spanning two years
      // must have enough in each year it touches; there is no partial approval
      // (SR-04, SR-05 · `business-rules.md` §3.2).
      assertSufficient(yearSplits, this.#snapshots(balanceRows, yearSplits));

      // Step 8 — the request insert.
      const created = await requests.insert({
        employeeId: actor.id,
        leaveTypeId: draft.leaveTypeId,
        startDate: draft.startDate,
        endDate: draft.endDate,
        reason: draft.reason,
        workingDays,
        status: LeaveRequestStatus.PENDING,
      });

      // Step 9 — the split-row inserts. The request never exists without its
      // splits (INV-1 · `business-rules.md` §1 row 4).
      const inserted = await splitRepository.insertMany(
        yearSplits.map((split, index) => ({
          leaveRequestId: created.id,
          leaveYear: split.year,
          workingDays: split.workingDays,
          balanceId: balanceRows[index]!.id,
        })),
      );

      return this.#detail(created, inserted, codes);
    });
  }

  /**
   * `cancel(actor, requestId): Promise<LeaveRequestDetail>` —
   * `component-methods.md` §5 · `business-logic-model.md` §6 · **T-3**.
   *
   * **T-3 encloses the pending check and the status write — and nothing else.**
   * No balance row is touched, and because nothing was reserved at submission
   * there is nothing to release (`business-rules.md` §2.2 · SR-03, SR-08).
   *
   * **Cancellation is a status change, not a deletion.** The record is retained
   * with status `CANCELLED` (INV-9 · SR-12).
   */
  async cancel(actor: Actor, requestId: RequestId): Promise<LeaveRequestDetail> {
    const codes = await this.#leaveTypeCodes();

    const updated = await this.transactions.run(async (scope) => {
      const requests = new LeaveRequestRepository(scope.getRepository(LeaveRequest));

      const row = await requests.findById(requestId);
      if (row === null) {
        throw new NotFoundError();
      }

      // The check that cannot be skipped — immediately before the write
      // (Q1's answer · `services.md` §3.3).
      this.identity.assertOwns(actor, { ownerId: row.employeeId });

      assertCancellable(row.status);

      return requests.updateStatus(requestId, LeaveRequestStatus.CANCELLED);
    });

    // The split rows are read outside T-3, which encloses the pending check and
    // the status write and nothing else (`business-logic-model.md` §6.2).
    const splitRows = await this.splits.listByRequest(requestId);
    return this.#detail(updated, splitRows, codes);
  }

  // ------------------------------------------------------------- internals

  /**
   * The whole of the employee's request list.
   *
   * `listByEmployee` is paged (default 20, maximum 100 — D-CG-07) and SR-07
   * requires the overlap test to consider **every** one of the employee's
   * requests, so the service walks pages at the maximum size until it holds the
   * `total` the repository itself reports. The bound is `total`, not an invented
   * ceiling (plan §6.5).
   */
  async #allOwnRequests(
    repository: LeaveRequestRepository,
    employeeId: UserId,
  ): Promise<LeaveRequest[]> {
    const rows: LeaveRequest[] = [];
    let page = 1;
    for (;;) {
      const result = await repository.listByEmployee(employeeId, { page, pageSize: MAX_PAGE_SIZE });
      rows.push(...result.items);
      // An empty page ends the walk: without it a `total` that grew mid-read
      // would leave `rows.length` short of it and the loop would never end.
      if (result.items.length === 0 || rows.length >= result.total) {
        return rows;
      }
      page += 1;
    }
  }

  /** One `LeaveBalanceRepository.find` per touched year, in ascending order. */
  async #readBalances(
    repository: LeaveBalanceRepository,
    employeeId: UserId,
    leaveTypeId: string,
    splits: readonly YearSplit[],
  ): Promise<(LeaveBalance | null)[]> {
    const rows: (LeaveBalance | null)[] = [];
    for (const split of splits) {
      rows.push(await repository.find(employeeId, leaveTypeId, split.year));
    }
    return rows;
  }

  /**
   * The `BalanceSnapshot` list C-10 takes. `remainingDays` comes from
   * `BalanceEngine.remaining`, never from an arithmetic expression here, so the
   * figure the sufficiency test uses is the figure the employee sees
   * (`component-methods.md` §6, §11).
   *
   * A year whose row is absent contributes no snapshot — `project` emits
   * `current = 0` for it and `assertSufficient` treats it as insufficient.
   */
  #snapshots(rows: readonly (LeaveBalance | null)[], splits: readonly YearSplit[]): BalanceSnapshot[] {
    const snapshots: BalanceSnapshot[] = [];
    rows.forEach((row, index) => {
      if (row !== null) {
        snapshots.push({
          year: splits[index].year,
          remainingDays: remaining(row.openingDays, row.usedDays),
        });
      }
    });
    return snapshots;
  }

  /** The `LeaveRequestQuery` the approved `{ page, pageSize, status?, year? }` shape maps to. */
  #requestQuery(query: PagedQuery): LeaveRequestQuery {
    const status = statusOf(query.status);
    const year = numberOf(query.year);
    const by = sortByOf(query.sortBy);
    const order = sortOrderOf(query.sortOrder);

    return {
      page: query.page,
      pageSize: query.pageSize,
      ...(status !== undefined ? { status } : {}),
      ...(year !== undefined ? { year } : {}),
      // U-1's own `sort` is the only ordering the repository accepts, and it
      // takes both halves; a partial sort falls back to the repository's
      // newest-first default rather than inventing a half (plan §6.11).
      ...(by !== undefined && order !== undefined ? { sort: { by, order } } : {}),
    };
  }

  /** The id → code map, built from the one approved `LeaveTypeRepository` accessor (plan §6.12). */
  async #leaveTypeCodes(): Promise<ReadonlyMap<string, string>> {
    const types = await this.leaveTypes.listAll();
    return new Map(types.map((type) => [type.id, type.code]));
  }

  /**
   * The leave type's code. A persisted request's `leave_type_id` names a row of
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

  /** `domain-entities.md` §5 — the eleven fields, and no twelfth. */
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
      // One entry per touched year, ascending — `listByRequest` carries no
      // order of its own, so the sort is applied here.
      yearSplits: [...splitRows]
        .sort((left, right) => left.leaveYear - right.leaveYear)
        .map((split) => ({ year: split.leaveYear, workingDays: split.workingDays })),
    };
  }
}
