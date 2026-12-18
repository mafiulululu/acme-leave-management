import { Column, Entity, Index, PrimaryColumn } from 'typeorm';
import { Role, ROLE_ENUM } from './enums';
import { newId } from './shared-types';

/**
 * `User` — SRS §3.1, `domain-entities.md` §1.1.
 *
 * Every column is read from the approved design; none is added.
 */
@Entity('users')
export class User {
  @PrimaryColumn({ type: 'uuid' })
  id: string;

  /** The sign-in identifier. Unique and not null. */
  @Index('users_email_unique', { unique: true })
  @Column({ type: 'text', nullable: false })
  email: string;

  /**
   * Never plain text; minimum length 8 at creation. The hashing algorithm is an
   * open parameter — SECURITY-12 requires only that it be adaptive (U-3 verifies
   * the credential against this column).
   */
  @Column({ name: 'password_hash', type: 'text', nullable: false })
  passwordHash: string;

  /** Bangla and English; renders correctly in both scripts (NFR-14). */
  @Column({ name: 'full_name', type: 'text', nullable: false })
  fullName: string;

  /** Read from the account record only — D-P1-18. No route sets or changes it. */
  @Column({ type: 'enum', enum: Role, enumName: ROLE_ENUM, nullable: false })
  role: Role;

  /**
   * Required when `role = EMPLOYEE`; optional when `role = MANAGER` — null only
   * for the single top manager; must be null when `role = HR_OFFICER`.
   * Self-reference is prohibited by a storage-level CHECK (INV-5a).
   */
  @Index('users_manager_id_idx')
  @Column({ name: 'manager_id', type: 'uuid', nullable: true })
  managerId: string | null;

  /**
   * A false value blocks every new login attempt (D-P1-41). It does not revoke an
   * already-issued token and grants or removes no permission (D-P1-42).
   */
  @Column({ name: 'is_active', type: 'boolean', nullable: false, default: true })
  isActive: boolean;

  /** Stored in UTC — NFR-08. */
  @Column({ name: 'created_at', type: 'timestamptz', nullable: false })
  createdAt: Date;

  constructor(partial: Partial<User> = {}) {
    this.id = partial.id ?? newId();
    this.email = partial.email as string;
    this.passwordHash = partial.passwordHash as string;
    this.fullName = partial.fullName as string;
    this.role = partial.role as Role;
    this.managerId = partial.managerId ?? null;
    this.isActive = partial.isActive ?? true;
    this.createdAt = partial.createdAt ?? new Date();
  }
}
