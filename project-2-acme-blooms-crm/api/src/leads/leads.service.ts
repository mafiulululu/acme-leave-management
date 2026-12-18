import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { ConflictError, ForbiddenError, NotFoundError, ValidationError } from '../common/errors';
import { Actor, canAccessLead, canReassignLead, isOwner } from '../domain/roles';
import { normalizePhone } from '../domain/phone';
import { LeadStatus, isClosed, nextStatuses, validateTransition } from '../domain/pipeline';
import { PipelineSummary, summarizeStages } from '../domain/pipeline-summary';
import { LeadSource } from '../domain/sources';
import { daysSince, isWaiting } from '../domain/waiting';
import { LeadHistoryEntity } from '../persistence/lead-history.entity';
import { LeadEntity } from '../persistence/lead.entity';
import { UserEntity } from '../persistence/user.entity';
import type { ChangeStatusDto, CreateLeadDto, ListLeadsQueryDto, UpdateLeadDto } from './leads.dto';

/** How many leads one page of the list holds by default. */
const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

/** The lead as the API returns it — Waiting and the assignee are computed here. */
export interface LeadView {
  readonly id: string;
  readonly customerName: string;
  readonly phone: string;
  readonly normalizedPhone: string;
  readonly source: LeadSource;
  readonly note: string;
  readonly expectedAmount: number;
  readonly status: LeadStatus;
  readonly lostReason: string | null;
  readonly assignedTo: { readonly id: string; readonly name: string };
  readonly createdAt: string;
  readonly updatedAt: string;
  /** Days since the last activity — how the UI explains the Waiting badge. */
  readonly daysSinceActivity: number;
  readonly isWaiting: boolean;
  /** The stages this lead may move to next; empty once it is closed. */
  readonly allowedNextStatuses: readonly LeadStatus[];
}

export interface HistoryView {
  readonly id: string;
  readonly previousStatus: LeadStatus | null;
  readonly newStatus: LeadStatus;
  readonly changedBy: { readonly id: string; readonly name: string };
  readonly changedAt: string;
}

export interface LeadListResult {
  readonly items: readonly LeadView[];
  readonly total: number;
  readonly page: number;
  readonly limit: number;
  readonly totalPages: number;
}

/** PostgreSQL's `23505` — a unique index rejected the row. */
const UNIQUE_VIOLATION = '23505';

@Injectable()
export class LeadsService {
  constructor(
    @InjectRepository(LeadEntity)
    private readonly leads: Repository<LeadEntity>,
    @InjectRepository(LeadHistoryEntity)
    private readonly history: Repository<LeadHistoryEntity>,
    @InjectRepository(UserEntity)
    private readonly users: Repository<UserEntity>,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * FR-01 — record a lead. Every lead starts as New.
   *
   * The duplicate check runs on the normalised number, and the unique index on
   * `normalized_phone` is the backstop for a concurrent insert that slips
   * between the read and the write.
   */
  async create(actor: Actor, input: CreateLeadDto): Promise<LeadView> {
    const normalizedPhone = normalizePhone(input.phone);
    const assignedToId = await this.#resolveAssignee(actor, input.assignedToId);

    const existing = await this.leads.findOne({ where: { normalizedPhone } });
    if (existing !== null) {
      throw new ConflictError(
        `A lead with this phone number already exists (${existing.customerName}).`,
        'DUPLICATE_PHONE',
        'phone',
      );
    }

    try {
      const saved = await this.dataSource.transaction(async (manager) => {
        const lead = manager.create(LeadEntity, {
          customerName: input.customerName.trim(),
          phone: input.phone.trim(),
          normalizedPhone,
          source: input.source as LeadSource,
          note: (input.note ?? '').trim(),
          expectedAmount: input.expectedAmount,
          // FR-03: a new lead is always New. Nothing in the request can change that.
          status: LeadStatus.NEW,
          lostReason: null,
          assignedToId,
        });
        const inserted = await manager.save(LeadEntity, lead);

        // FR-08: the lead's own creation is the first entry, with no previous stage.
        await manager.save(LeadHistoryEntity, {
          leadId: inserted.id,
          previousStatus: null,
          newStatus: LeadStatus.NEW,
          changedById: actor.id,
        });

        return inserted;
      });

      return this.#toView(await this.#load(saved.id));
    } catch (error) {
      if (this.#isUniqueViolation(error)) {
        throw new ConflictError(
          'A lead with this phone number already exists.',
          'DUPLICATE_PHONE',
          'phone',
        );
      }
      throw error;
    }
  }

  /**
   * FR-04 / FR-05 — the list, newest first, scoped to what the caller may see.
   *
   * The scope is applied in the query, not after it: a salesperson's request
   * never loads another salesperson's rows into memory at all.
   */
  async list(actor: Actor, query: ListLeadsQueryDto, now: Date = new Date()): Promise<LeadListResult> {
    const page = Math.max(1, query.page ?? 1);
    const limit = Math.min(MAX_PAGE_SIZE, query.limit ?? DEFAULT_PAGE_SIZE);

    const builder = this.leads
      .createQueryBuilder('lead')
      .leftJoinAndSelect('lead.assignedTo', 'assignee')
      .orderBy('lead.createdAt', 'DESC')
      .addOrderBy('lead.id', 'DESC');

    if (!isOwner(actor)) {
      builder.andWhere('lead.assignedToId = :actorId', { actorId: actor.id });
    } else if (query.assignedToId !== undefined) {
      builder.andWhere('lead.assignedToId = :assignedToId', {
        assignedToId: query.assignedToId,
      });
    }

    const search = query.search?.trim();
    if (search !== undefined && search !== '') {
      // Partial match on either the name or the phone. Digits are matched
      // against the stored phone *and* the normalised one, so typing `01711`
      // finds a lead saved as `+8801711000000`.
      const digits = search.replace(/\D/g, '');
      if (digits !== '') {
        builder.andWhere(
          '(lead.customerName ILIKE :name OR lead.phone ILIKE :raw OR lead.normalizedPhone ILIKE :digits)',
          { name: `%${search}%`, raw: `%${search}%`, digits: `%${digits}%` },
        );
      } else {
        builder.andWhere('lead.customerName ILIKE :name', { name: `%${search}%` });
      }
    }

    if (query.status !== undefined) {
      builder.andWhere('lead.status = :status', { status: query.status });
    }
    if (query.source !== undefined) {
      builder.andWhere('lead.source = :source', { source: query.source });
    }

    if (query.waiting === 'true') {
      // Waiting is derived, so the filter is derived too: open, and last touched
      // seven or more days ago.
      const threshold = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      builder.andWhere('lead.status IN (:...open)', {
        open: [LeadStatus.NEW, LeadStatus.PROPOSAL_SENT],
      });
      builder.andWhere('lead.updatedAt <= :threshold', { threshold });
    }

    builder.skip((page - 1) * limit).take(limit);

    const [rows, total] = await builder.getManyAndCount();
    const items = rows.map((row) => this.#toView(row, now));

    return {
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    };
  }

  /** FR-05 — one lead, or 404/403 depending on whose it is. */
  async findOne(actor: Actor, id: string, now: Date = new Date()): Promise<LeadView> {
    const lead = await this.#load(id);
    this.#assertAccess(actor, lead);
    return this.#toView(lead, now);
  }

  /**
   * Edit a lead's details.
   *
   * A closed lead's details can still be corrected — a typo in a phone number is
   * not a pipeline move — but its *status* is immutable, which is FR-03's rule
   * and is enforced by `changeStatus`.
   */
  async update(actor: Actor, id: string, input: UpdateLeadDto): Promise<LeadView> {
    const lead = await this.#load(id);
    this.#assertAccess(actor, lead);

    if (input.assignedToId !== undefined && input.assignedToId !== lead.assignedToId) {
      if (!canReassignLead(actor)) {
        throw new ForbiddenError('Only the owner can reassign a lead.');
      }
      await this.#assertSalespersonExists(input.assignedToId);
      lead.assignedToId = input.assignedToId;
    }

    if (input.phone !== undefined && input.phone.trim() !== lead.phone) {
      const normalized = normalizePhone(input.phone);
      if (normalized !== lead.normalizedPhone) {
        const clash = await this.leads.findOne({ where: { normalizedPhone: normalized } });
        if (clash !== null && clash.id !== lead.id) {
          throw new ConflictError(
            `A lead with this phone number already exists (${clash.customerName}).`,
            'DUPLICATE_PHONE',
            'phone',
          );
        }
        lead.normalizedPhone = normalized;
      }
      lead.phone = input.phone.trim();
    }

    if (input.customerName !== undefined) {
      lead.customerName = input.customerName.trim();
    }
    if (input.source !== undefined) {
      lead.source = input.source as LeadSource;
    }
    if (input.note !== undefined) {
      lead.note = input.note.trim();
    }
    if (input.expectedAmount !== undefined) {
      lead.expectedAmount = input.expectedAmount;
    }

    // The assignee relation was loaded to render the response. Left on the
    // entity, TypeORM would derive the join column from it and write the *old*
    // assignee back over the new `assignedToId`, so the reassignment would
    // silently do nothing. Dropping it makes the save use the column value.
    lead.assignedTo = undefined;

    try {
      await this.leads.save(lead);
    } catch (error) {
      if (this.#isUniqueViolation(error)) {
        throw new ConflictError(
          'A lead with this phone number already exists.',
          'DUPLICATE_PHONE',
          'phone',
        );
      }
      throw error;
    }

    return this.#toView(await this.#load(id));
  }

  /**
   * FR-03 / FR-08 — move a lead along the pipeline.
   *
   * The status change and the history row are written in one transaction: a
   * lead can never be seen in a new stage without the entry that explains it,
   * nor an entry without the change it describes.
   */
  async changeStatus(
    actor: Actor,
    id: string,
    input: ChangeStatusDto,
  ): Promise<LeadView> {
    const lead = await this.#load(id);
    this.#assertAccess(actor, lead);

    const target = input.status as LeadStatus;
    if (isClosed(lead.status)) {
      throw new ValidationError(
        `This lead is ${lead.status === LeadStatus.WON ? 'Won' : 'Lost'} and cannot be reopened.`,
        'status',
        'LEAD_CLOSED',
      );
    }

    let lostReason: string | null;
    try {
      ({ lostReason } = validateTransition(lead.status, target, input.lostReason));
    } catch (error) {
      if (error instanceof Error && error.name === 'LostReasonRequiredError') {
        throw new ValidationError(error.message, 'lostReason', 'LOST_REASON_REQUIRED');
      }
      throw new ValidationError(
        error instanceof Error ? error.message : 'That status change is not allowed.',
        'status',
        'INVALID_TRANSITION',
      );
    }

    await this.dataSource.transaction(async (manager) => {
      // The row is locked for the length of the transaction, so two people
      // moving the same lead cannot both read the old status and both win.
      const locked = await manager
        .createQueryBuilder(LeadEntity, 'lead')
        .setLock('pessimistic_write')
        .where('lead.id = :id', { id })
        .getOne();

      if (locked === null) {
        throw new NotFoundError();
      }
      if (locked.status !== lead.status) {
        throw new ConflictError(
          'Someone else moved this lead just now. Reload to see where it is.',
          'STATUS_CHANGED',
          'status',
        );
      }

      locked.status = target;
      locked.lostReason = lostReason;
      await manager.save(LeadEntity, locked);

      await manager.save(LeadHistoryEntity, {
        leadId: locked.id,
        previousStatus: lead.status,
        newStatus: target,
        changedById: actor.id,
      });
    });

    return this.#toView(await this.#load(id));
  }

  /** FR-08 — the history of one lead, oldest first so it reads as a timeline. */
  async historyFor(actor: Actor, id: string): Promise<readonly HistoryView[]> {
    const lead = await this.#load(id);
    this.#assertAccess(actor, lead);

    const rows = await this.history.find({
      where: { leadId: id },
      relations: { changedBy: true },
      order: { changedAt: 'ASC', id: 'ASC' },
    });

    return rows.map((row) => ({
      id: row.id,
      previousStatus: row.previousStatus,
      newStatus: row.newStatus,
      changedBy: { id: row.changedById, name: row.changedBy?.name ?? 'Unknown' },
      changedAt: row.changedAt.toISOString(),
    }));
  }

  /** FR-07 — counts and totals per stage, over exactly the leads the caller may see. */
  async pipelineSummary(actor: Actor): Promise<PipelineSummary> {
    const builder = this.leads
      .createQueryBuilder('lead')
      .select('lead.status', 'status')
      .addSelect('COUNT(lead.id)::int', 'count')
      .addSelect('COALESCE(SUM(lead.expectedAmount), 0)::bigint', 'total')
      .groupBy('lead.status');

    if (!isOwner(actor)) {
      builder.where('lead.assignedToId = :actorId', { actorId: actor.id });
    }

    const rows = await builder.getRawMany<{ status: LeadStatus; count: string; total: string }>();

    // The rows are passed through the domain function so the arithmetic has
    // exactly one implementation, shared with the unit tests.
    return summarizeStages(
      rows.map((row) => ({
        status: row.status,
        count: Number(row.count),
        totalAmount: Number(row.total),
      })),
    );
  }

  /** The people a lead may be assigned to — for the owner-assignment control. */
  async assignableUsers(
    actor: Actor,
  ): Promise<readonly { id: string; name: string; role: string }[]> {
    if (!isOwner(actor)) {
      return [{ id: actor.id, name: actor.name, role: actor.role }];
    }
    const users = await this.users.find({ order: { name: 'ASC' } });
    return users.map((user) => ({ id: user.id, name: user.name, role: user.role }));
  }

  // --- internals -----------------------------------------------------------

  async #load(id: string): Promise<LeadEntity> {
    const lead = await this.leads.findOne({ where: { id }, relations: { assignedTo: true } });
    if (lead === null) {
      throw new NotFoundError();
    }
    return lead;
  }

  #assertAccess(actor: Actor, lead: LeadEntity): void {
    if (!canAccessLead(actor, lead)) {
      // The lead exists but belongs to someone else. 403 says so plainly — this
      // is a small shop, and hiding it behind a 404 would only confuse the user.
      throw new ForbiddenError("This lead belongs to another salesperson.");
    }
  }

  /**
   * Who a new lead belongs to.
   *
   * A salesperson can only create leads for themselves; naming anyone else is
   * refused rather than silently ignored, so the UI never shows a control that
   * quietly does nothing.
   */
  async #resolveAssignee(actor: Actor, requested?: string): Promise<string> {
    if (requested === undefined || requested === actor.id) {
      return actor.id;
    }
    if (!isOwner(actor)) {
      throw new ForbiddenError('You can only create leads assigned to yourself.');
    }
    await this.#assertSalespersonExists(requested);
    return requested;
  }

  async #assertSalespersonExists(id: string): Promise<void> {
    const user = await this.users.findOne({ where: { id } });
    if (user === null) {
      throw new ValidationError('That salesperson does not exist.', 'assignedToId');
    }
  }

  #isUniqueViolation(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      (error as { code?: string }).code === UNIQUE_VIOLATION
    );
  }

  #toView(lead: LeadEntity, now: Date = new Date()): LeadView {
    return {
      id: lead.id,
      customerName: lead.customerName,
      phone: lead.phone,
      normalizedPhone: lead.normalizedPhone,
      source: lead.source,
      note: lead.note,
      expectedAmount: lead.expectedAmount,
      status: lead.status,
      lostReason: lead.lostReason,
      assignedTo: {
        id: lead.assignedToId,
        name: lead.assignedTo?.name ?? 'Unknown',
      },
      createdAt: lead.createdAt.toISOString(),
      updatedAt: lead.updatedAt.toISOString(),
      daysSinceActivity: daysSince(lead.updatedAt, now),
      isWaiting: isWaiting({ status: lead.status, lastActivityAt: lead.updatedAt }, now),
      allowedNextStatuses: nextStatuses(lead.status),
    };
  }
}
