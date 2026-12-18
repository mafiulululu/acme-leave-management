import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { LeadSource } from '../domain/sources';
import { LeadStatus } from '../domain/pipeline';
import { UserEntity } from './user.entity';

/**
 * An enquiry.
 *
 * `normalizedPhone` carries the database-level guarantee of FR-02: the unique
 * index sits on the *normalised* column, so no matter how a number is typed the
 * second insert of the same customer fails in PostgreSQL, not only in the
 * application check that runs first.
 */
@Entity('leads')
export class LeadEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ name: 'customer_name', type: 'varchar', length: 160 })
  customerName!: string;

  /** Exactly as the user typed it, so the screen shows what they entered. */
  @Column({ type: 'varchar', length: 40 })
  phone!: string;

  /** The canonical 11-digit form — the column the unique index covers. */
  @Index('leads_normalized_phone_key', { unique: true })
  @Column({ name: 'normalized_phone', type: 'varchar', length: 20 })
  normalizedPhone!: string;

  @Column({ type: 'varchar', length: 20 })
  source!: LeadSource;

  @Column({ type: 'text', default: '' })
  note!: string;

  @Column({ name: 'expected_amount', type: 'integer' })
  expectedAmount!: number;

  @Index('leads_status_idx')
  @Column({ type: 'varchar', length: 20, default: LeadStatus.NEW })
  status!: LeadStatus;

  @Column({ name: 'lost_reason', type: 'text', nullable: true })
  lostReason!: string | null;

  @Index('leads_assigned_to_idx')
  @Column({ name: 'assigned_to', type: 'uuid' })
  assignedToId!: string;

  @ManyToOne(() => UserEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'assigned_to' })
  assignedTo?: UserEntity;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt!: Date;

  /** The last activity — a status change or an edit. Waiting is measured from here. */
  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt!: Date;
}
