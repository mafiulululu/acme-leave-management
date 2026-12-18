import { Module } from '@nestjs/common';
import { PersistenceModule } from '../persistence/persistence.module';
import { HrController } from './hr.controller';
import { HrService } from './hr.service';

/**
 * U-6's HR module — C-7 and S-6.
 *
 * It imports **only** `PersistenceModule`, so every route it exposes reaches
 * PostgreSQL exclusively through the repositories that module exports — the four
 * accessors `services.md` §4.6's Reads row names and nothing else.
 *
 * **It imports no `IdentityModule` and no `LeaveRequestsModule`.** There is no
 * ownership check to make on this unit (`business-logic-model.md` §10), and
 * there is no transaction to open — `services.md` §4.6's Transaction row is
 * **None**, so this unit does not reach U-4's `TransactionRunner` at all.
 *
 * **No guard is provided here.** The route-role map gives all three routes
 * `HR_OFFICER` and the class-level `RoleGuard` enforces it; there is no
 * object-level guard because the role itself is the authorisation.
 *
 * **There is no write path at any layer** — no write method on the service, no
 * write accessor reached from here, and no write route.
 */
@Module({
  imports: [PersistenceModule],
  controllers: [HrController],
  providers: [HrService],
  exports: [HrService],
})
export class HrModule {}
