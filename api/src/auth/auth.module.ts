import { Module } from '@nestjs/common';
import { PersistenceModule } from '../persistence/persistence.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

/**
 * U-3's auth module — C-1 and S-1.
 *
 * It imports **only** `PersistenceModule`, so the single route it exposes
 * reaches PostgreSQL exclusively through `UserRepository`. No `Repository<T>`,
 * no `DataSource`, no query builder — `component-dependency.md` §11 constraint 4.
 *
 * **No session store, no cache, no queue, no worker, no health probe** — none
 * of those components is introduced (`logical-components.md` §3).
 */
@Module({
  imports: [PersistenceModule],
  controllers: [AuthController],
  providers: [AuthService],
  exports: [AuthService],
})
export class AuthModule {}
