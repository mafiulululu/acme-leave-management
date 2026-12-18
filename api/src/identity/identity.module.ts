import { Module } from '@nestjs/common';
import { PersistenceModule } from '../persistence/persistence.module';
import { IdentityService } from './identity.service';
import { OwnershipGuard } from '../common/guards/ownership.guard';

/**
 * U-3's identity module — C-2's service half and the ownership guard.
 *
 * It imports **only** `PersistenceModule`, so `resolveTeam` reaches PostgreSQL
 * exclusively through `UserRepository.findDirectReports` and
 * `findSubordinateManagers` — a single query on `manager_id`, never a
 * recursive traversal (Q2's answer).
 *
 * **The guard is exported, not applied here.** `RoleGuard` is applied per route
 * with `@UseGuards`, and `OwnershipGuard.resolveOwner` takes the record's loader
 * from the unit that owns the record — so the guard belongs to the units that
 * have a record to protect (U-4, U-5, U-6, U-7), not to this one.
 */
@Module({
  imports: [PersistenceModule],
  providers: [IdentityService, OwnershipGuard],
  exports: [IdentityService, OwnershipGuard],
})
export class IdentityModule {}
