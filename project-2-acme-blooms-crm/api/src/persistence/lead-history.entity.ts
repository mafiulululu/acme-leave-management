import { Column, CreateDateColumn, Entity, Index, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { LeadStatus } from '../domain/pipeline';
import { LeadEntity } from './lead.entity';
import { UserEntity } from './user.entity';

/**
 * One row per pipeline move — FR-08.
 *
 * The row is written in the same transaction as the status change, so a lead
 * can never be in a new status without the history that explains it, nor a
 * history entry without the change it describes.
 *
 * `previousStatus` is nullable for the lead's own creation entry, where there is
 * no previous stage.
 */
@Entity('lead_history')
export class LeadHistoryEntity {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index('lead_history_lead_idx')
  @Column({ name: 'lead_id', type: 'uuid' })
  leadId!: string;

  @ManyToOne(() => LeadEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'lead_id' })
  lead?: LeadEntity;

  @Column({ name: 'previous_status', type: 'varchar', length: 20, nullable: true })
  previousStatus!: LeadStatus | null;

  @Column({ name: 'new_status', type: 'varchar', length: 20 })
  newStatus!: LeadStatus;

  @Column({ name: 'changed_by', type: 'uuid' })
  changedById!: string;

  @ManyToOne(() => UserEntity, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'changed_by' })
  changedBy?: UserEntity;

  @CreateDateColumn({ name: 'changed_at', type: 'timestamptz' })
  changedAt!: Date;
}
