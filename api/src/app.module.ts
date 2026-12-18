import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ENTITIES, PersistenceModule } from './persistence/persistence.module';
import { AuthModule } from './auth/auth.module';
import { IdentityModule } from './identity/identity.module';
import { LeaveTypesModule } from './leave-types/leave-types.module';
import { BalancesModule } from './balances/balances.module';
import { LeaveRequestsModule } from './leave-requests/leave-requests.module';
import { ManagerModule } from './manager/manager.module';
import { HrModule } from './hr/hr.module';
import { LettersModule } from './letters/letters.module';

/**
 * The application root.
 *
 * U-1 is the first unit generated, so this module carries the scaffold and the
 * persistence layer. Later units add their own modules to `imports`; none of
 * them reaches PostgreSQL except through the six repositories
 * `PersistenceModule` exports.
 */
@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL,
      entities: [...ENTITIES],
      // Migrations are the user's: creation and application remain under their
      // control (Open Item 31 item 5), so this module neither generates nor runs
      // one, and synchronize stays off — it would create schema outside that
      // control.
      synchronize: false,
      migrationsRun: false,
      // The pool size, statement timeout and connection ceiling are open
      // parameters (RESILIENCY-10 requires the timeout; no approved source fixes
      // a value). Nothing is set here, so the driver's own default applies and
      // no value is claimed.
      logging: false,
    }),
    PersistenceModule,
    // U-3 — the access boundary. Three modules, each importing only
    // PersistenceModule, so no route reaches PostgreSQL except through the six
    // repositories that module exports.
    AuthModule,
    IdentityModule,
    LeaveTypesModule,
    // U-4 — the employee's own leave surface. Two modules, each importing
    // PersistenceModule (and LeaveRequestsModule also IdentityModule), so no
    // route reaches PostgreSQL except through the six repositories.
    LeaveRequestsModule,
    BalancesModule,
    // U-5 — the manager's decision surface. It imports PersistenceModule,
    // IdentityModule and LeaveRequestsModule, so it reuses U-4's
    // `TransactionRunner` rather than opening a second transaction mechanism,
    // and no route reaches PostgreSQL except through the six repositories.
    ManagerModule,
    // U-6 — the HR officer's read-only surface. It imports PersistenceModule
    // alone, so it reaches neither IdentityModule nor U-4's TransactionRunner:
    // there is no ownership check to make on this unit and no transaction to
    // open. No route reaches PostgreSQL except through the six repositories.
    HrModule,
    // U-7 — the leave letter. It imports PersistenceModule alone, so it reaches
    // neither IdentityModule nor U-4's TransactionRunner: the access check is its
    // own because the letter is owner-only and U-3's guard admits the HR officer,
    // and there is no transaction to open. No route reaches PostgreSQL except
    // through the six repositories.
    LettersModule,
  ],
})
export class AppModule {}
