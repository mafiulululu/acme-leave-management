import { Module } from '@nestjs/common';
import { TransactionRunner } from '../common/transaction/transaction.runner';
import { IdentityModule } from '../identity/identity.module';
import { PersistenceModule } from '../persistence/persistence.module';
import { EmployeeRequestsService } from './employee-requests.service';
import { LeaveRequestOwnershipGuard } from './leave-request-ownership.guard';
import { LeaveRequestsController } from './leave-requests.controller';

/**
 * U-4's leave-requests module — C-4 and S-3.
 *
 * It imports `PersistenceModule` and `IdentityModule` and nothing else, so
 * every route it exposes reaches PostgreSQL exclusively through the six
 * repositories `PersistenceModule` exports.
 *
 * **`TransactionRunner` is provided here, not imported from a module of its
 * own.** It is the one place a transaction opens — T-1 and T-3 today, T-2 in
 * U-5 — and `DataSource` is injectable because `TypeOrmCoreModule` is `@Global`
 * and exports `dataSourceProvider`. It is exported so U-5's module can reuse the
 * same runner rather than open a second mechanism
 * (`component-dependency.md` §11 constraint 10).
 *
 * **The ownership guard is provided and exported, not registered globally.** It
 * is applied per route with `@UseGuards` on exactly the two routes that address
 * a record by id.
 */
@Module({
  imports: [PersistenceModule, IdentityModule],
  controllers: [LeaveRequestsController],
  providers: [EmployeeRequestsService, LeaveRequestOwnershipGuard, TransactionRunner],
  exports: [EmployeeRequestsService, TransactionRunner],
})
export class LeaveRequestsModule {}
