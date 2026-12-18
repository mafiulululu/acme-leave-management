import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module';
import { LeaveRequestsModule } from '../leave-requests/leave-requests.module';
import { PersistenceModule } from '../persistence/persistence.module';
import { ManagerController } from './manager.controller';
import { ManagerService } from './manager.service';

/**
 * U-5's manager module — C-6 and S-5.
 *
 * It imports `PersistenceModule`, `IdentityModule` and `LeaveRequestsModule`,
 * so every route it exposes reaches PostgreSQL exclusively through the six
 * repositories `PersistenceModule` exports.
 *
 * **`TransactionRunner` is imported, not re-provided.** `LeaveRequestsModule`
 * exports it precisely so U-5 can reuse the same runner rather than open a
 * second mechanism (`component-dependency.md` §11 constraint 10) — T-1 and T-3
 * run in U-4, T-2 in U-5, and all three open through the one runner.
 *
 * **No guard is provided here.** `business-logic-model.md` §9 fixes this unit's
 * guard column as route role alone, and the team membership check lives in
 * `ManagerService`, immediately before the read and before the write.
 */
@Module({
  imports: [PersistenceModule, IdentityModule, LeaveRequestsModule],
  controllers: [ManagerController],
  providers: [ManagerService],
  exports: [ManagerService],
})
export class ManagerModule {}
