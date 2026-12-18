import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './user.entity';
import { LeaveType } from './leave-type.entity';
import { LeaveRequest } from './leave-request.entity';
import { LeaveBalance } from './leave-balance.entity';
import { LeaveRequestYearSplit } from './leave-request-year-split.entity';
import { LeaveTemplate } from './leave-template.entity';
import { UserRepository } from './user.repository';
import { LeaveTypeRepository } from './leave-type.repository';
import { LeaveRequestRepository } from './leave-request.repository';
import { LeaveBalanceRepository } from './leave-balance.repository';
import { LeaveRequestYearSplitRepository } from './leave-request-year-split.repository';
import { LeaveTemplateRepository } from './leave-template.repository';

/** The six entities, in the order `domain-entities.md` §1 lists them. */
export const ENTITIES = [
  User,
  LeaveType,
  LeaveRequest,
  LeaveBalance,
  LeaveRequestYearSplit,
  LeaveTemplate,
] as const;

/**
 * The persistence layer — C-14.
 *
 * Every other unit reaches PostgreSQL only through the six repositories this
 * module exports. The `api` container is the only one that opens a database
 * connection, and inside it the connection is this module's pool
 * (`component-dependency.md` §11 constraint 4).
 */
@Module({
  imports: [TypeOrmModule.forFeature([...ENTITIES])],
  providers: [
    UserRepository,
    LeaveTypeRepository,
    LeaveRequestRepository,
    LeaveBalanceRepository,
    LeaveRequestYearSplitRepository,
    LeaveTemplateRepository,
  ],
  exports: [
    UserRepository,
    LeaveTypeRepository,
    LeaveRequestRepository,
    LeaveBalanceRepository,
    LeaveRequestYearSplitRepository,
    LeaveTemplateRepository,
  ],
})
export class PersistenceModule {}
