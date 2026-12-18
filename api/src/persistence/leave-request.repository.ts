import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, LessThanOrEqual, MoreThanOrEqual, Repository } from 'typeorm';
import { LeaveRequestStatus } from './enums';
import { LeaveRequest } from './leave-request.entity';
import {
  Instant,
  PagedQuery,
  PagedResult,
  RequestId,
  UserId,
  normalisePagedQuery,
} from './shared-types';

/**
 * The filters a paged request query may carry — SRS §2.3, §2.4, §2.5, FR-12.
 *
 * `sort` is the query's own ordering, not a rule: the caller decides what order
 * it wants, and the repository applies it. That is how "pending first" stays out
 * of the persistence layer, where no business rule belongs.
 */
export interface LeaveRequestQuery extends PagedQuery {
  readonly status?: LeaveRequestStatus;
  readonly leaveTypeId?: string;
  readonly employeeId?: string;
  readonly sort?: { readonly by: 'createdAt' | 'startDate'; readonly order: 'ASC' | 'DESC' };
  /**
   * Added by U-4 (plan §6.4). The employee's own list carries a `year` filter
   * — `component-methods.md` §5 · `domain-entities.md` §8.1 — and the approved
   * query shape names it. A request **touches** a calendar year when its range
   * and that year share at least one calendar day, so the predicate is a pair
   * of bounds on the request's own range rather than a single equality.
   *
   * No accessor is added and no existing behaviour changes: a query that
   * supplies no `year` produces exactly the predicates it produced before.
   */
  readonly year?: number;
}

const DEFAULT_SORT = { by: 'createdAt', order: 'DESC' } as const;

/**
 * C-14 — `LeaveRequestRepository`. Seven accessors.
 *
 * Source: `component-methods.md` §15 · `domain-entities.md` §3.3.
 *
 * **There is no delete accessor.** The absence is the enforcement of INV-9 —
 * requests are retained after submission and after any decision, and a cancelled
 * or rejected request remains with its final status (D-P1-08, D-P1-24, SR-12).
 *
 * A repository does not translate a constraint violation into a typed domain
 * error: C-14 knows no business rule, so a violation surfaces as an unhandled
 * error and C-15 answers the generic failure (`business-rules.md` §2.3).
 *
 * Participation, not initiation: every accessor runs inside the transaction its
 * caller opened, and never opens, commits or rolls one back.
 */
@Injectable()
export class LeaveRequestRepository {
  constructor(
    @InjectRepository(LeaveRequest)
    private readonly repository: Repository<LeaveRequest>,
  ) {}

  /** Create the request — inside T-1. */
  async insert(request: Partial<LeaveRequest>): Promise<LeaveRequest> {
    return this.repository.save(this.repository.create(request));
  }

  /** One request. */
  async findById(id: RequestId): Promise<LeaveRequest | null> {
    return this.repository.findOne({ where: { id } });
  }

  /** The employee's own, paged — inside T-1's overlap test. */
  async listByEmployee(
    employeeId: UserId,
    query: LeaveRequestQuery = {},
  ): Promise<PagedResult<LeaveRequest>> {
    return this.#page({ ...query, employeeId });
  }

  /**
   * The team's, paged — one level deep. The caller resolves the team's ids;
   * a repository does no traversal of its own.
   */
  async listByTeam(
    employeeIds: UserId[],
    query: LeaveRequestQuery = {},
  ): Promise<PagedResult<LeaveRequest>> {
    const { page, pageSize, skip } = normalisePagedQuery(query);
    if (employeeIds.length === 0) {
      return { items: [], page, pageSize, total: 0 };
    }
    const [items, total] = await this.repository.findAndCount({
      where: { ...this.#filters(query), employeeId: In(employeeIds) },
      order: this.#order(query),
      skip,
      take: pageSize,
    });
    return { items, page, pageSize, total };
  }

  /** Every employee's — the HR read. */
  async listAll(query: LeaveRequestQuery = {}): Promise<PagedResult<LeaveRequest>> {
    return this.#page(query);
  }

  /**
   * The approval and rejection write — inside T-2.
   *
   * The caller has already asserted the decided fields; this accessor writes
   * them and decides no rule of its own.
   */
  async updateDecision(
    requestId: RequestId,
    status: LeaveRequestStatus,
    decidedById: UserId,
    decidedAt: Instant,
    comment: string | null,
  ): Promise<LeaveRequest> {
    await this.repository.update(
      { id: requestId },
      { status, decidedById, decidedAt, managerComment: comment },
    );
    return this.repository.findOneByOrFail({ id: requestId });
  }

  /** The cancellation write — inside T-3. A status change, never a deletion. */
  async updateStatus(
    requestId: RequestId,
    status: LeaveRequestStatus,
  ): Promise<LeaveRequest> {
    await this.repository.update({ id: requestId }, { status });
    return this.repository.findOneByOrFail({ id: requestId });
  }

  /**
   * The shared paged read. Every list method takes a paged query (FR-12).
   *
   * An ECMAScript private method, so the repository's public surface is exactly
   * the seven accessors §15 lists — a caller cannot reach a helper that would
   * widen the narrow waist.
   */
  async #page(query: LeaveRequestQuery): Promise<PagedResult<LeaveRequest>> {
    const { page, pageSize, skip } = normalisePagedQuery(query);
    const [items, total] = await this.repository.findAndCount({
      where: this.#filters(query),
      order: this.#order(query),
      skip,
      take: pageSize,
    });
    return { items, page, pageSize, total };
  }

  /** Only the filters the caller actually supplied become predicates. */
  #filters(query: LeaveRequestQuery): Record<string, unknown> {
    const where: Record<string, unknown> = {};
    if (query.employeeId !== undefined) {
      where.employeeId = query.employeeId;
    }
    if (query.leaveTypeId !== undefined) {
      where.leaveTypeId = query.leaveTypeId;
    }
    if (query.status !== undefined) {
      where.status = query.status;
    }
    if (query.year !== undefined) {
      // The request touches the year iff its range and the year share at least
      // one calendar day: the request starts on or before the year's last day,
      // and ends on or after the year's first day. A year-crossing request
      // therefore appears under both of its years, which is what the split rows
      // say it touches (SR-05 · INV-1).
      const year = String(query.year).padStart(4, '0');
      where.startDate = LessThanOrEqual(`${year}-12-31`);
      where.endDate = MoreThanOrEqual(`${year}-01-01`);
    }
    return where;
  }

  /** The order the query asked for, or newest-first when it asked for none. */
  #order(query: LeaveRequestQuery): Record<string, 'ASC' | 'DESC'> {
    const sort = query.sort ?? DEFAULT_SORT;
    return { [sort.by]: sort.order };
  }
}
