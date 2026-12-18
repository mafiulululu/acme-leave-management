import { Module } from '@nestjs/common';
import { PersistenceModule } from '../persistence/persistence.module';
import { LeaveTypesController } from './leave-types.controller';
import { LeaveTypesService } from './leave-types.service';

/**
 * U-3's leave-types module — C-3 and S-2.
 *
 * It imports **only** `PersistenceModule`, so the single route it exposes
 * reaches PostgreSQL exclusively through `LeaveTypeRepository.listAll`.
 *
 * **There is no write path at any layer** — no write method on the service, no
 * write accessor on the repository, and no write route. The three leave types
 * are fixed at runtime (SR-11 · FR-09 · D-P1-06, D-P1-12).
 */
@Module({
  imports: [PersistenceModule],
  controllers: [LeaveTypesController],
  providers: [LeaveTypesService],
  exports: [LeaveTypesService],
})
export class LeaveTypesModule {}
