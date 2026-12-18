import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LeaveRequestYearSplit } from './leave-request-year-split.entity';
import { RequestId } from './shared-types';

/**
 * C-14 — `LeaveRequestYearSplitRepository`. Three accessors.
 *
 * Source: `component-methods.md` §15 · `domain-entities.md` §3.5.
 *
 * **There is no delete accessor.** Split rows are retained with their request,
 * which is how INV-9 is enforced across both tables.
 */
@Injectable()
export class LeaveRequestYearSplitRepository {
  constructor(
    @InjectRepository(LeaveRequestYearSplit)
    private readonly repository: Repository<LeaveRequestYearSplit>,
  ) {}

  /** One split row — inside T-1. */
  async insert(split: Partial<LeaveRequestYearSplit>): Promise<LeaveRequestYearSplit> {
    return this.repository.save(this.repository.create(split));
  }

  /** All the split rows — inside T-1. */
  async insertMany(splits: Partial<LeaveRequestYearSplit>[]): Promise<LeaveRequestYearSplit[]> {
    return this.repository.save(this.repository.create(splits));
  }

  /** The request's year splits. */
  async listByRequest(requestId: RequestId): Promise<LeaveRequestYearSplit[]> {
    return this.repository.find({ where: { leaveRequestId: requestId } });
  }
}
