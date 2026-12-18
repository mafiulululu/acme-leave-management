import { Module } from '@nestjs/common';
import { LeadsModule } from '../leads/leads.module';
import { DashboardController } from './dashboard.controller';

@Module({
  imports: [LeadsModule],
  controllers: [DashboardController],
})
export class DashboardModule {}
