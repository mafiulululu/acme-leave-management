import { Injectable } from '@nestjs/common';
import { NotFoundError, UnprocessableError } from '../common/errors/domain-errors';
import { TransactionRunner } from '../common/transaction/transaction.runner';
import { IdentityService, TeamMembership } from '../identity/identity.service';
import { assertSufficient, project, remaining } from '../domain/balance-rules';
import { assertDecidableBy, assertDecidedFields, assertPending } from '../domain/lifecycle-rules';
import { assertNoOverlap } from '../domain/overlap-rules';
import type { BalanceProjection, BalanceSnapshot, DateRange, YearSplit } from '../domain/value-types';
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
  normalisePagedQuery,
} from '../persistence/shared-types';

/**
 * S-5 — `ManagerService`. Four methods, four endpoints, and no fifth.
 *
 * Source: `component-methods.md` §7 · `services.md` §4.5, §5.2, §5.4 ·
 * `business-logic-model.md` §2–§11 · `business-rules.md` §1–§5 ·
 * `domain-entities.md` §2–§9 · SRS §2.4 ·
 * `aidlc-docs/construction/u-5-manager-decisions/functional-design/`.
 *
 * **`LeaveBalanceRepository.incrementUsedDays` is called from exactly one place
 * in the system — this file's `approve`, step 8.** U-1 owns the accessor; U-5
 * owns the call (`services.md:248` · `unit-of-work.md` §6.3.5 row 14).
 *
 * **No status code is chosen here.** Every refusal is one of the six typed
 * domain errors, and C-15 maps them (`component-methods.md` convention 2).
 *
 * **No subclass of the six typed errors is defined.** `status-map.ts` looks an
 * error up by exact constructor, so a subclass would fall through to the
 * generic 500.
 */

// ---------------------------------------------------------------- the wire

/** `domain-entities.md` §2 — the team list row. It carries no `reason` (D-P1-22). */
export interface TeamRequestSummary {
  readonly id: RequestId;
  readonly leaveTypeCode: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly workingDays: number;
  readonly status: LeaveRequestStatus;
  readonly decidedAt?: Instant;
}

/**
 * `domain-entities.md` §3 — the decision view.
 *
 * The eleven approved `LeaveRequestDetail` fields **plus** `balances`, which is
 * what makes this type distinct: the **current** remaining balance and the
 * balance **projected** after approval, per affected year. Both figures come
 * from `BalanceEngine.project` — never from an arithmetic expression assembled
 * here and never from the browser (Q6's answer · D-P1-17).
 */
export interface TeamRequestDetail {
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
  readonly balances: BalanceProjection[];
}

/** `domain-entities.md` §4.1 — an approval may carry a comment, and may not. */
export interface ApprovalInput {
  readonly comment?: string;
}

/**
 * `domain-entities.md` §4.2 — a rejection **must** carry a comment (INV-6).
 *
 * **The property is declared optional here because the boundary DTO declares it
 * optional** — `manager.dto.ts` records why: the approved step order answers 409
 * for an already-decided request *before* the comment check answers 422, and a
 * boundary DTO that refused an absent comment would pre-empt that order. **The
 * service owns the missing-comment rule**, which is also where
 * `component-methods.md` §7's Raises row puts it.
 */
export interface RejectionInput {
  readonly comment?: string;
}

// -------------------------------------------------------- the query readers

/**
 * The approved signature takes `PagedQuery`, whose index signature types every
 * filter as `unknown`. The boundary's DTO has already refused a malformed filter
 * with 422, so these readers narrow rather than re-validate, and a value they do
 * not recognise becomes an absent filter.
 */
function statusOf(value: unknown): LeaveRequestStatus | undefined {
  return Object.values(LeaveRequestStatus).find((status) => status === value);
}

function numberOf(value: unknown): number | undefined {
  return typeof value === 'number' ? value : undefined;
}

@Injectable()
export class ManagerService {
  constructor(
    private readonly requests: LeaveRequestRepository,
    private readonly splits: LeaveRequestYearSplitRepository,
    private readonly balances: LeaveBalanceRepository,
    private readonly leaveTypes: LeaveTypeRepository,
    private readonly identity: IdentityService,
    private readonly transactions: TransactionRunner,
  ) {}

  /**
   * `listTeam(actor, query): Promise<PagedResult<TeamRequestSummary>>` —
   * `component-methods.md` §7 · `business-logic-model.md` §2.
   *
   * **The team is a filter on the actor, not a parameter.** The ids come from
   * `IdentityService.resolveTeam(actor)` alone — the query carries no `teamId`
   * and no employee id, so a caller cannot widen the result by asking
   * (`domain-entities.md` §5.2 · NFR-13).
   *
   * **Pending first is part of the endpoint's contract** (SRS §2.4 · FR-11), and
   * it holds across the whole result — not merely within one page. The
   * repository's own order is newest-first and it cannot express a status-first
   * order, so the service reads the whole filtered set, partitions it, and pages
   * the result. The order of the non-pending rows behind "pending first" is not
   * fixed by any approved source, so the repository's order is kept.
   *
   * **Transaction: none.**
   */
  async listTeam(actor: Actor, query: PagedQuery): Promise<PagedResult<TeamRequestSummary>> {
    const team = await this.#team(actor);
    const codes = await this.#leaveTypeCodes();

    const rows = await this.#allTeamRequests(
      [...team.directReports, ...team.subordinateManagers],
      this.#filters(query),
    );

    const ordered = [
      ...rows.filter((row) => row.status === LeaveRequestStatus.PENDING),
      ...rows.filter((row) => row.status !== LeaveRequestStatus.PENDING),
    ];

    const { page, pageSize, skip } = normalisePagedQuery(query);
    return {
      items: ordered.slice(skip, skip + pageSize).map((row) => this.#summary(row, codes)),
      page,
      pageSize,
      total: rows.length,
    };
  }

  /**
   * `getTeamRequest(actor, requestId): Promise<TeamRequestDetail>` —
   * `component-methods.md` §7 · `business-logic-model.md` §3.
   *
   * **Another team's request answers 404, never 403**, and "does not exist"
   * answers the same 404, so the system does not confirm that the record exists
   * (NFR-13 · SR-14 · `business-rules.md` §3.2).
   *
   * **Transaction: none.**
   */
  async getTeamRequest(actor: Actor, requestId: RequestId): Promise<TeamRequestDetail> {
    const team = await this.#team(actor);
    const codes = await this.#leaveTypeCodes();

    const row = await this.requests.findById(requestId);
    if (row === null) {
      throw new NotFoundError();
    }
    this.identity.assertOwnsOrInTeam(actor, { ownerId: row.employeeId }, team);

    const splitRows = await this.splits.listByRequest(requestId);
    return this.#detail(row, splitRows, codes);
  }

  /**
   * `approve(actor, requestId, decision): Promise<TeamRequestDetail>` —
   * `component-methods.md` §7 · `business-logic-model.md` §4 · **T-2**.
   *
   * The nine fixed steps of `services.md` §5.2, in the order the user's Q5
   * answer fixes — pending check, self-approval check, **lock**, **read**,
   * sufficiency, overlap re-check, the write, the `used_days` increments,
   * commit. **There is no pre-check outside the transaction**, so there is no
   * window in which a stale balance passes a check and is then applied.
   *
   * **The lock precedes the read deliberately.** The balance row is read twice:
   * the lock at step 3, then the "latest balance" read at step 4, which cannot
   * return a value another transaction has already changed.
   *
   * **A missing comment is not a refusal.** An approval may carry one and may
   * not (SR-10 · `domain-entities.md` §4.1).
   */
  async approve(
    actor: Actor,
    requestId: RequestId,
    decision: ApprovalInput,
  ): Promise<TeamRequestDetail> {
    // The team and the leave-type map are reads of fixed data, taken outside T-2
    // so the transaction encloses exactly the operations §4.1 names.
    const team = await this.#team(actor);
    const codes = await this.#leaveTypeCodes();
    const comment = decision.comment ?? null;

    const { updated, splitRows } = await this.transactions.run(async (scope) => {
      const requests = new LeaveRequestRepository(scope.getRepository(LeaveRequest));
      const splitRepository = new LeaveRequestYearSplitRepository(
        scope.getRepository(LeaveRequestYearSplit),
      );
      const balanceRepository = new LeaveBalanceRepository(scope.getRepository(LeaveBalance));

      const row = await requests.findById(requestId);
      if (row === null) {
        throw new NotFoundError();
      }
      // The check that cannot be skipped — immediately before the write
      // (`business-logic-model.md` §9).
      this.identity.assertOwnsOrInTeam(actor, { ownerId: row.employeeId }, team);

      // Step 1 — the pending check.
      assertPending(row.status);
      // Step 2 — the self-approval check.
      assertDecidableBy(actor, row);

      // The affected years come from the request's own split rows (INV-1).
      const splits = await splitRepository.listByRequest(requestId);
      const yearSplits = this.#yearSplits(splits);

      // Step 3 — lock the balance rows for the affected years. The lock comes
      // first, so the read at step 4 cannot return a stale value.
      for (const split of yearSplits) {
        await balanceRepository.findForUpdate(row.employeeId, row.leaveTypeId, split.year);
      }

      // Step 4 — read the latest balance for those years.
      const balanceRows = await this.#readBalances(
        balanceRepository,
        row.employeeId,
        row.leaveTypeId,
        yearSplits,
      );

      // Step 5 — the per-year sufficiency validation. No partial approval: one
      // short year refuses the whole request and no balance changes (SR-05).
      assertSufficient(yearSplits, this.#snapshots(balanceRows, yearSplits));

      // Step 6 — the overlap re-check, **excluding the request being decided**;
      // otherwise every approval would overlap with itself. PENDING and APPROVED
      // block, the choice U-4's submission carries (Open Item 27 item 7, open).
      const existing = await this.#allEmployeeRequests(requests, row.employeeId);
      const blocking: DateRange[] = existing
        .filter(
          (other) =>
            other.id !== requestId &&
            (other.status === LeaveRequestStatus.PENDING ||
              other.status === LeaveRequestStatus.APPROVED),
        )
        .map((other) => ({ start: other.startDate, end: other.endDate }));
      assertNoOverlap({ start: row.startDate, end: row.endDate }, blocking);

      // Step 7 — the status, decider and timestamp write. The pair is asserted
      // before it, so an inconsistent pair can never be committed (INV-6, INV-7).
      assertDecidedFields(row.status, row.decidedById, row.decidedAt);
      const decided = await requests.updateDecision(
        requestId,
        LeaveRequestStatus.APPROVED,
        actor.id,
        new Date(),
        comment,
      );

      // Step 8 — the `used_days` increments: one call per split row, each with
      // that row's `balance_id` and `working_days`. INV-8 fixes the total either
      // way — `used_days` changes by exactly the sum of the request's splits.
      for (const split of splits) {
        await balanceRepository.incrementUsedDays(split.balanceId, split.workingDays);
      }

      assertDecidedFields(decided.status, decided.decidedById, decided.decidedAt);

      return { updated: decided, splitRows: splits };
    });

    return this.#detail(updated, splitRows, codes);
  }

  /**
   * `reject(actor, requestId, decision): Promise<TeamRequestDetail>` —
   * `component-methods.md` §7 · `business-logic-model.md` §5.
   *
   * **Not a transaction.** It is one row write; nothing else changes, so there
   * is nothing to make atomic (`services.md` §5.4).
   *
   * **A rejection touches no balance.** Nothing was reserved at submission, so
   * there is nothing to release (SR-03).
   *
   * **A missing comment is a 422, not a 409** — a missing required field, not a
   * conflict (INV-6 · D-P1-16 · `domain-entities.md` §4.2).
   */
  async reject(
    actor: Actor,
    requestId: RequestId,
    decision: RejectionInput,
  ): Promise<TeamRequestDetail> {
    const team = await this.#team(actor);
    const codes = await this.#leaveTypeCodes();

    // Step 1 — the record.
    const row = await this.requests.findById(requestId);
    if (row === null) {
      throw new NotFoundError();
    }

    // Step 2 — the team access check. The check that cannot be skipped, because
    // it runs immediately before the write (`business-logic-model.md` §9).
    this.identity.assertOwnsOrInTeam(actor, { ownerId: row.employeeId }, team);

    // Step 3 — the pending check.
    assertPending(row.status);
    // Step 4 — the self-approval check.
    assertDecidableBy(actor, row);

    // Step 5 — the comment check. The service owns it, because the approved
    // order answers 409 for an already-decided request before it reaches here.
    const comment = decision.comment;
    if (comment === undefined || comment.length === 0) {
      throw new UnprocessableError(
        'comment must be provided when a request is rejected.',
        'comment',
      );
    }

    // Step 6 — the pair is asserted before the write, and again after it, so an
    // inconsistent pair can never be committed (INV-6, INV-7).
    assertDecidedFields(row.status, row.decidedById, row.decidedAt);

    // Step 7 — the one row write.
    const updated = await this.requests.updateDecision(
      requestId,
      LeaveRequestStatus.REJECTED,
      actor.id,
      new Date(),
      comment,
    );

    // Step 8 — after the write.
    assertDecidedFields(updated.status, updated.decidedById, updated.decidedAt);

    const splitRows = await this.splits.listByRequest(requestId);
    return this.#detail(updated, splitRows, codes);
  }

  // ------------------------------------------------------------- internals

  /**
   * The team — `IdentityService.resolveTeam(actor)`, one level deep.
   *
   * `resolveTeam` raises `ForbiddenRoleError` when the actor is not a `MANAGER`,
   * so the 403 this unit's guard column names is raised here and mapped by C-15.
   * The team is the **only** source of the filter; the query carries none.
   */
  async #team(actor: Actor): Promise<TeamMembership> {
    return this.identity.resolveTeam(actor);
  }

  /**
   * The whole filtered team list.
   *
   * `listByTeam` is paged (default 20, maximum 100 — D-CG-07) and "pending
   * first" must hold across the whole result, so the service walks pages at the
   * maximum size until it holds the `total` the repository itself reports. The
   * bound is `total`, not an invented ceiling — the same walk U-4's overlap test
   * performs.
   */
  async #allTeamRequests(
    teamIds: readonly UserId[],
    filters: LeaveRequestQuery,
  ): Promise<LeaveRequest[]> {
    const rows: LeaveRequest[] = [];
    let page = 1;
    for (;;) {
      const result = await this.requests.listByTeam([...teamIds], {
        ...filters,
        page,
        pageSize: MAX_PAGE_SIZE,
      });
      rows.push(...result.items);
      // An empty page ends the walk: without it a `total` that grew mid-read
      // would leave `rows.length` short of it and the loop would never end.
      if (result.items.length === 0 || rows.length >= result.total) {
        return rows;
      }
      page += 1;
    }
  }

  /** The employee's whole request list — the overlap re-check reads every row. */
  async #allEmployeeRequests(
    repository: LeaveRequestRepository,
    employeeId: UserId,
  ): Promise<LeaveRequest[]> {
    const rows: LeaveRequest[] = [];
    let page = 1;
    for (;;) {
      const result = await repository.listByEmployee(employeeId, {
        page,
        pageSize: MAX_PAGE_SIZE,
      });
      rows.push(...result.items);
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
   * figure the sufficiency test uses is the figure the manager sees.
   *
   * A year whose row is absent contributes no snapshot — `project` emits
   * `current = 0` for it and `assertSufficient` treats it as insufficient.
   */
  #snapshots(
    rows: readonly (LeaveBalance | null)[],
    splits: readonly YearSplit[],
  ): BalanceSnapshot[] {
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

  /**
   * The `LeaveRequestQuery` the approved `{ page, pageSize, status?, year? }`
   * shape maps to.
   *
   * **It carries no sort.** `domain-entities.md` §6.2 records that no approved
   * source names a sort field for this list, so the repository's own
   * newest-first order stands and no parameter is invented.
   */
  #filters(query: PagedQuery): LeaveRequestQuery {
    const status = statusOf(query.status);
    const year = numberOf(query.year);

    return {
      ...(status !== undefined ? { status } : {}),
      ...(year !== undefined ? { year } : {}),
    };
  }

  /** The id → code map, built from the one approved `LeaveTypeRepository` accessor. */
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

  /** `domain-entities.md` §2 — the list row. No `reason`, no employee identifier. */
  #summary(row: LeaveRequest, codes: ReadonlyMap<string, string>): TeamRequestSummary {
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

  /** One entry per touched year, ascending — `listByRequest` carries no order. */
  #yearSplits(splitRows: readonly LeaveRequestYearSplit[]): YearSplit[] {
    return [...splitRows]
      .sort((left, right) => left.leaveYear - right.leaveYear)
      .map((split) => ({ year: split.leaveYear, workingDays: split.workingDays }));
  }

  /**
   * `domain-entities.md` §3 — the eleven approved fields plus `balances`.
   *
   * **`current` is the remaining balance now**, so the figures are read after
   * the decision has committed: after an approval they are the post-deduction
   * values, and after a rejection they are unchanged, because a rejection
   * touches no balance row (SR-03). `projected` may be negative on purpose —
   * `project` reports, it never refuses (D-P1-17).
   */
  async #detail(
    row: LeaveRequest,
    splitRows: readonly LeaveRequestYearSplit[],
    codes: ReadonlyMap<string, string>,
  ): Promise<TeamRequestDetail> {
    const yearSplits = this.#yearSplits(splitRows);
    const balanceRows = await this.#readBalances(
      this.balances,
      row.employeeId,
      row.leaveTypeId,
      yearSplits,
    );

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
      yearSplits,
      balances: project(yearSplits, this.#snapshots(balanceRows, yearSplits)),
    };
  }
}
