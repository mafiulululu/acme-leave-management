import { Injectable } from '@nestjs/common';
import { NotFoundError } from '../common/errors/domain-errors';
import { remaining } from '../domain/balance-rules';
import { LeaveBalanceRepository } from '../persistence/leave-balance.repository';
import { LeaveTypeRepository } from '../persistence/leave-type.repository';
import { Actor, PagedQuery, PagedResult } from '../persistence/shared-types';

/**
 * S-4 — `EmployeeBalancesService`. One method, one endpoint, and no second.
 *
 * Source: `component-methods.md` §6 · `services.md` §4.4 ·
 * `business-logic-model.md` §7 · `domain-entities.md` §6, §8.2 ·
 * `aidlc-docs/construction/plans/u-4-employee-leave-code-generation-plan.md`
 * §2.2, §4.1, §4.3, §6.11, §6.12.
 *
 * **Transaction: None.** It reads one accessor and calls one rule
 * (`services.md` §4.4).
 *
 * **It raises nothing of its own.** The single `NotFoundError` below answers a
 * leave type that no longer exists, which is a "record does not exist"
 * condition and not a rule of this service (`business-logic-model.md` §7's
 * **Raises** row is `—`).
 *
 * **`remainingDays` is never an expression here.** It comes from
 * `BalanceEngine.remaining`, so the figure the employee sees is produced by the
 * same rule the sufficiency test uses (`component-methods.md` §6, §11 ·
 * INV-3).
 *
 * **The result is always the actor's own.** The actor's id is the only source
 * of the filter; the query carries no employee id (NFR-13 ·
 * `unit-of-work.md` §6.3.4 row 12 · `domain-entities.md` §8.2).
 */

/** `domain-entities.md` §6 — the balance row. It carries no employee identifier. */
export interface LeaveBalanceView {
  readonly leaveTypeCode: string;
  readonly leaveYear: number;
  readonly openingDays: number;
  readonly usedDays: number;
  readonly remainingDays: number;
}

@Injectable()
export class EmployeeBalancesService {
  constructor(
    private readonly balances: LeaveBalanceRepository,
    private readonly leaveTypes: LeaveTypeRepository,
  ) {}

  /**
   * `listOwn(actor, query): Promise<PagedResult<LeaveBalanceView>>` —
   * `component-methods.md` §6.
   *
   * **The algorithm**, `business-logic-model.md` §7 verbatim:
   *
   * 1. `LeaveBalanceRepository.listByEmployee(actor.id, query)` with
   *    `query: { page, pageSize, year? }`.
   * 2. For each row, `BalanceEngine.remaining(openingDays, usedDays)` →
   *    `remainingDays`.
   * 3. Return `PagedResult<LeaveBalanceView>`.
   *
   * **The approved query's `year` maps onto the repository's `leaveYear`** — the
   * same calendar year, under the name the balance table gives it (plan §6.4).
   *
   * **No sort parameter is exposed.** `LeaveBalanceRepository` orders by
   * `leaveYear DESC` fixed and offers no option, so the list exposes none
   * rather than a parameter the repository would ignore (plan §6.11).
   */
  async listOwn(actor: Actor, query: PagedQuery): Promise<PagedResult<LeaveBalanceView>> {
    const year = typeof query.year === 'number' ? query.year : undefined;

    const [page, codes] = await Promise.all([
      this.balances.listByEmployee(actor.id, {
        page: query.page,
        pageSize: query.pageSize,
        ...(year !== undefined ? { leaveYear: year } : {}),
      }),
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
   * The id → code map, built from the one approved `LeaveTypeRepository`
   * accessor (plan §6.12).
   */
  async #leaveTypeCodes(): Promise<ReadonlyMap<string, string>> {
    const types = await this.leaveTypes.listAll();
    return new Map(types.map((type) => [type.id, type.code]));
  }

  /**
   * A balance row's `leave_type_id` names a row of `leave_types` — no route
   * creates, renames or removes one (SR-11). Reaching the refusal would mean
   * the referenced row is absent, which answers the same 404 as every other
   * absent record.
   */
  #codeOf(codes: ReadonlyMap<string, string>, leaveTypeId: string): string {
    const code = codes.get(leaveTypeId);
    if (code === undefined) {
      throw new NotFoundError();
    }
    return code;
  }
}
