import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentActor, type AuthenticatedActor } from '../auth/auth.guard';
import { ChangeStatusDto, CreateLeadDto, ListLeadsQueryDto, UpdateLeadDto } from './leads.dto';
import { LeadsService } from './leads.service';

/**
 * The lead surface.
 *
 * Every route is behind the global `AuthGuard`, so no method repeats the
 * credential check. The per-lead access rule lives in the service, where it
 * cannot be skipped by adding a route.
 */
@Controller('leads')
export class LeadsController {
  constructor(private readonly leads: LeadsService) {}

  @Get()
  list(@CurrentActor() actor: AuthenticatedActor, @Query() query: ListLeadsQueryDto) {
    return this.leads.list(actor, query);
  }

  @Post()
  @HttpCode(HttpStatus.CREATED)
  create(@CurrentActor() actor: AuthenticatedActor, @Body() input: CreateLeadDto) {
    return this.leads.create(actor, input);
  }

  @Get(':id')
  findOne(
    @CurrentActor() actor: AuthenticatedActor,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return this.leads.findOne(actor, id);
  }

  @Patch(':id')
  update(
    @CurrentActor() actor: AuthenticatedActor,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() input: UpdateLeadDto,
  ) {
    return this.leads.update(actor, id, input);
  }

  @Patch(':id/status')
  changeStatus(
    @CurrentActor() actor: AuthenticatedActor,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() input: ChangeStatusDto,
  ) {
    return this.leads.changeStatus(actor, id, input);
  }

  @Get(':id/history')
  history(
    @CurrentActor() actor: AuthenticatedActor,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    return this.leads.historyFor(actor, id);
  }
}
