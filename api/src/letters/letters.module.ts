import { Module } from '@nestjs/common';
import { PersistenceModule } from '../persistence/persistence.module';
import { LetterRenderer } from './letter.renderer';
import { LettersController } from './letters.controller';
import { LettersService } from './letters.service';

/**
 * U-7's letters module — C-8, C-13's rendering half and S-7.
 *
 * It imports **only** `PersistenceModule`, so the one route it exposes reaches
 * PostgreSQL exclusively through the repositories that module exports.
 *
 * **It imports no `IdentityModule` and no `LeaveRequestsModule`.** There is no
 * transaction to open — `services.md` §4.7's Transaction row is **None**, so this
 * unit does not reach U-4's `TransactionRunner` at all — and the access check is
 * this unit's own, because `IdentityService.assertOwns` admits an `HR_OFFICER`
 * where this route must refuse one (`business-logic-model.md` §9 · SRS §2.5).
 *
 * **No guard is provided here.** The route-role map gives the route `EMPLOYEE`
 * and `MANAGER`, and the class-level `RoleGuard` enforces it; there is no
 * object-level guard because the owner-only check must not admit the HR officer
 * or a manager's team, and U-3's guard admits both.
 *
 * **There is no write path at any layer** — no write method on the service, no
 * write accessor reached from here, and no write route. The letter is rendered on
 * demand and nothing is stored (D-P1-15 · SRS §3.7).
 *
 * **`LetterRenderer` is a provider, not a dependency of another module.** It is
 * the in-process rendering call C-13 owns; no other unit consumes it, so it is
 * not exported.
 */
@Module({
  imports: [PersistenceModule],
  controllers: [LettersController],
  providers: [LettersService, LetterRenderer],
  exports: [LettersService],
})
export class LettersModule {}
