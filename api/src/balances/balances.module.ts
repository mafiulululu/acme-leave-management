import { Module } from '@nestjs/common';
import { PersistenceModule } from '../persistence/persistence.module';
import { BalancesController } from './balances.controller';
import { EmployeeBalancesService } from './employee-balances.service';

/**
 * U-4's balances module — C-5 and S-4.
 *
 * It imports **only** `PersistenceModule`, so the single route it exposes
 * reaches PostgreSQL exclusively through `LeaveBalanceRepository.listByEmployee`
 * and `LeaveTypeRepository.listAll`.
 *
 * **There is no write path at any layer** — no write method on the service, no
 * write accessor reached from here, and no write route. The balance moves only
 * on approval, and that write is U-5's (`business-rules.md` §5 · SR-03 ·
 * D-P1-09).
 */
@Module({
  imports: [PersistenceModule],
  controllers: [BalancesController],
  providers: [EmployeeBalancesService],
  exports: [EmployeeBalancesService],
})
export class BalancesModule {}
