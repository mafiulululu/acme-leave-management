import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LeaveBalance } from './leave-balance.entity';
import {
  BalanceId,
  LeaveTypeId,
  LeaveYear,
  PagedQuery,
  PagedResult,
  UserId,
  normalisePagedQuery,
} from './shared-types';

/** The filters a paged balance query may carry — SRS §2.3, §2.5, FR-12. */
export interface LeaveBalanceQuery extends PagedQuery {
  readonly employeeId?: string;
  readonly leaveTypeId?: string;
  readonly leaveYear?: number;
}

/**
 * C-14 — `LeaveBalanceRepository`. Five accessors.
 *
 * Source: `component-methods.md` §15 · `domain-entities.md` §3.4.
 *
 * **There is no insert accessor.** No runtime path creates a balance row — the
 * rows are seed-written, which is how SR-06 ("no carry-forward; each year starts
 * from the fixed opening value") is enforced.
 *
 * `findForUpdate` and `incrementUsedDays` are named methods rather than options
 * on a general read, so the lock and the deduction cannot be reached by accident
 * from anywhere else.
 *
 * **U-1 owns the accessors; U-5 owns the call.** `incrementUsedDays` is called
 * from exactly one place — S-5's `approve`. U-1 never calls it, and nothing in
 * this unit decides when a deduction happens (`business-rules.md` §5).
 */
@Injectable()
export class LeaveBalanceRepository {
  constructor(
    @InjectRepository(LeaveBalance)
    private readonly repository: Repository<LeaveBalance>,
  ) {}

  /** One balance. */
  async find(
    employeeId: UserId,
    leaveTypeId: LeaveTypeId,
    leaveYear: LeaveYear,
  ): Promise<LeaveBalance | null> {
    return this.repository.findOne({ where: { employeeId, leaveTypeId, leaveYear } });
  }

  /**
   * One balance, **with the row lock** — inside T-2.
   *
   * The lock is the mechanism that makes the check-and-deduct one atomic
   * operation. The isolation level itself is an open parameter
   * (`business-logic-model.md` §3.1); the row lock is the approved mechanism.
   *
   * The caller must already have a transaction open — this accessor participates
   * in it and never opens one of its own.
   */
  async findForUpdate(
    employeeId: UserId,
    leaveTypeId: LeaveTypeId,
    leaveYear: LeaveYear,
  ): Promise<LeaveBalance | null> {
    return this.repository
      .createQueryBuilder('balance')
      .setLock('pessimistic_write')
      .where('balance.employee_id = :employeeId', { employeeId })
      .andWhere('balance.leave_type_id = :leaveTypeId', { leaveTypeId })
      .andWhere('balance.leave_year = :leaveYear', { leaveYear })
      .getOne();
  }

  /** The employee's own balances. */
  async listByEmployee(
    employeeId: UserId,
    query: LeaveBalanceQuery = {},
  ): Promise<PagedResult<LeaveBalance>> {
    return this.#page({ ...query, employeeId });
  }

  /** Every employee's balances — the HR read. */
  async listAll(query: LeaveBalanceQuery = {}): Promise<PagedResult<LeaveBalance>> {
    return this.#page(query);
  }

  /**
   * The deduction — inside T-2.
   *
   * One atomic `UPDATE`, so two concurrent approvals cannot both read the same
   * `used_days` and each write a stale value. Whether the deduction is *allowed*
   * is C-10's answer, not the repository's.
   */
  async incrementUsedDays(balanceId: BalanceId, days: number): Promise<void> {
    await this.repository
      .createQueryBuilder()
      .update(LeaveBalance)
      .set({ usedDays: () => 'used_days + :days' })
      .where('id = :balanceId', { balanceId })
      .setParameter('days', days)
      .execute();
  }

  /**
   * The shared paged read. Every list method takes a paged query (FR-12).
   *
   * An ECMAScript private method, so the repository's public surface is exactly
   * the five accessors §15 lists — a caller cannot reach a helper that would
   * widen the narrow waist.
   */
  async #page(query: LeaveBalanceQuery): Promise<PagedResult<LeaveBalance>> {
    const { page, pageSize, skip } = normalisePagedQuery(query);
    const where: Record<string, unknown> = {};
    if (query.employeeId !== undefined) {
      where.employeeId = query.employeeId;
    }
    if (query.leaveTypeId !== undefined) {
      where.leaveTypeId = query.leaveTypeId;
    }
    if (query.leaveYear !== undefined) {
      where.leaveYear = query.leaveYear;
    }
    const [items, total] = await this.repository.findAndCount({
      where,
      order: { leaveYear: 'DESC' },
      skip,
      take: pageSize,
    });
    return { items, page, pageSize, total };
  }
}
