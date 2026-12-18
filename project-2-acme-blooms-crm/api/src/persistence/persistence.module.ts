import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LeadHistoryEntity } from './lead-history.entity';
import { LeadEntity } from './lead.entity';
import { UserEntity } from './user.entity';

export const ENTITIES = [UserEntity, LeadEntity, LeadHistoryEntity];

/**
 * The only module that touches PostgreSQL. Everything else imports this one and
 * gets the repositories it exports — no service opens its own connection.
 */
@Module({
  imports: [TypeOrmModule.forFeature(ENTITIES)],
  exports: [TypeOrmModule],
})
export class PersistenceModule {}
