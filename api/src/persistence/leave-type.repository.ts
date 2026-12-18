import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { LeaveType } from './leave-type.entity';

/**
 * C-14 — `LeaveTypeRepository`. One accessor.
 *
 * Source: `component-methods.md` §15 · `domain-entities.md` §3.2.
 *
 * There is no insert, update or delete accessor. The three leave types are fixed
 * at runtime and no route creates, renames or modifies one (SR-11 · FR-09 ·
 * D-P1-06, D-P1-12) — the absence of the accessors is the enforcement.
 */
@Injectable()
export class LeaveTypeRepository {
  constructor(
    @InjectRepository(LeaveType)
    private readonly repository: Repository<LeaveType>,
  ) {}

  /** The three leave types. */
  async listAll(): Promise<LeaveType[]> {
    return this.repository.find();
  }
}
