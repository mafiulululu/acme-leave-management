import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthGuard } from './auth/auth.guard';
import { AuthModule } from './auth/auth.module';
import { DashboardModule } from './dashboard/dashboard.module';
import { HealthModule } from './health/health.module';
import { LeadsModule } from './leads/leads.module';
import { ENTITIES, PersistenceModule } from './persistence/persistence.module';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      url: process.env.DATABASE_URL,
      entities: [...ENTITIES],
      // The schema comes from `migrations/` through `npm run migrate`. Synchronise
      // is off so nothing creates schema behind the migration's back.
      synchronize: false,
      migrationsRun: false,
      logging: false,
    }),
    PersistenceModule,
    AuthModule,
    LeadsModule,
    DashboardModule,
    HealthModule,
  ],
  providers: [
    // Deny by default: every route needs a credential unless it says `@Public()`.
    { provide: APP_GUARD, useClass: AuthGuard },
  ],
})
export class AppModule {}
