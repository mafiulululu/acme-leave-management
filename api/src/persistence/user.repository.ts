import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from './enums';
import { User } from './user.entity';
import { UserId } from './shared-types';

/**
 * C-14 — `UserRepository`. Six accessors.
 *
 * Source: `component-methods.md` §15 · `domain-entities.md` §3.1.
 *
 * Every method is listed. There is no generic `update(entity)`, no query
 * builder and no arbitrary query — the narrow waist means a caller cannot reach
 * a write the approved design did not name.
 *
 * Participation, not initiation: every accessor runs inside the transaction its
 * caller opened. It never opens one, never commits one and never rolls one back
 * (`business-logic-model.md` §3).
 */
@Injectable()
export class UserRepository {
  constructor(
    @InjectRepository(User)
    private readonly repository: Repository<User>,
  ) {}

  /** One account. */
  async findById(id: UserId): Promise<User | null> {
    return this.repository.findOne({ where: { id } });
  }

  /** The sign-in lookup. */
  async findByEmail(email: string): Promise<User | null> {
    return this.repository.findOne({ where: { email } });
  }

  /** Every user whose `manager_id` is this manager. */
  async findDirectReports(managerId: UserId): Promise<User[]> {
    return this.repository.find({ where: { managerId } });
  }

  /** The subset of the direct reports whose role is `MANAGER`. */
  async findSubordinateManagers(managerId: UserId): Promise<User[]> {
    return this.repository.find({ where: { managerId, role: Role.MANAGER } });
  }

  /** A manager's own line manager. Null for the single top manager. */
  async findLineManager(userId: UserId): Promise<User | null> {
    const user = await this.repository.findOne({ where: { id: userId } });
    if (user === null || user.managerId === null) {
      return null;
    }
    return this.repository.findOne({ where: { id: user.managerId } });
  }

  /**
   * Create a user — used **only by the seed**, not by any endpoint. No account-
   * creation route exists (SRS §2.6, D-P1-19).
   */
  async insert(user: Partial<User>): Promise<User> {
    return this.repository.save(this.repository.create(user));
  }
}
