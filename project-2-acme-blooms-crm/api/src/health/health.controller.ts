import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Public } from '../auth/auth.guard';

/**
 * The liveness probe.
 *
 * It checks the database, not just the process: a container whose pool cannot
 * reach PostgreSQL is not ready to serve traffic even though the HTTP server
 * answers. It is public because a probe has no credential, and it returns no
 * detail beyond up/down.
 */
@Controller('health')
export class HealthController {
  constructor(private readonly dataSource: DataSource) {}

  @Public()
  @Get()
  async check(): Promise<{ status: 'ok'; database: 'up' }> {
    try {
      await this.dataSource.query('SELECT 1');
    } catch {
      throw new ServiceUnavailableException('The database is not reachable.');
    }
    return { status: 'ok', database: 'up' };
  }
}
