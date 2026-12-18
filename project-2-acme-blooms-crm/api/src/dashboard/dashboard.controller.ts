import { Controller, Get } from '@nestjs/common';
import { CurrentActor, type AuthenticatedActor } from '../auth/auth.guard';
import { LeadsService } from '../leads/leads.service';

/**
 * FR-07 — the pipeline numbers, scoped to what the caller may see.
 *
 * The owner gets the whole shop; a salesperson gets their own book. The scoping
 * happens in the query, not by filtering the owner's numbers afterwards.
 */
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly leads: LeadsService) {}

  @Get('pipeline')
  pipeline(@CurrentActor() actor: AuthenticatedActor) {
    return this.leads.pipelineSummary(actor);
  }

  /** The people a lead may be assigned to — the owner sees the whole team. */
  @Get('salespeople')
  salespeople(@CurrentActor() actor: AuthenticatedActor) {
    return this.leads.assignableUsers(actor);
  }
}
