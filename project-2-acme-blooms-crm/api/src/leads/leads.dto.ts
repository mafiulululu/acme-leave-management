import { Type } from 'class-transformer';
import {
  IsBooleanString,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { MAX_AMOUNT } from '../domain/money';
import { IsBangladeshiPhone, IsLeadSource, IsLeadStatus } from './validators';

/** `POST /api/leads` — FR-01. */
export class CreateLeadDto {
  @IsString({ message: 'Enter the customer name.' })
  @MinLength(2, { message: 'The customer name must be at least 2 characters.' })
  @MaxLength(160, { message: 'The customer name cannot exceed 160 characters.' })
  customerName!: string;

  @IsBangladeshiPhone()
  phone!: string;

  @IsLeadSource()
  source!: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000, { message: 'The note cannot exceed 2000 characters.' })
  note?: string;

  @Type(() => Number)
  @IsInt({ message: 'The expected amount must be a whole number of taka.' })
  @Min(1, { message: 'The expected amount must be greater than zero.' })
  @Max(MAX_AMOUNT, { message: `The expected amount cannot exceed ${MAX_AMOUNT}.` })
  expectedAmount!: number;

  /**
   * Who owns the lead. A salesperson may only name themselves; the owner may
   * name any salesperson. Omitted by a salesperson, it defaults to themselves.
   */
  @IsOptional()
  @IsUUID('4', { message: 'Choose a salesperson.' })
  assignedToId?: string;
}

/** `PATCH /api/leads/:id` — details only. Status moves through its own route. */
export class UpdateLeadDto {
  @IsOptional()
  @IsString()
  @MinLength(2, { message: 'The customer name must be at least 2 characters.' })
  @MaxLength(160, { message: 'The customer name cannot exceed 160 characters.' })
  customerName?: string;

  @IsOptional()
  @IsBangladeshiPhone()
  phone?: string;

  @IsOptional()
  @IsLeadSource()
  source?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000, { message: 'The note cannot exceed 2000 characters.' })
  note?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'The expected amount must be a whole number of taka.' })
  @Min(1, { message: 'The expected amount must be greater than zero.' })
  @Max(MAX_AMOUNT, { message: `The expected amount cannot exceed ${MAX_AMOUNT}.` })
  expectedAmount?: number;

  /** Owner only — a salesperson cannot hand a lead to someone else. */
  @IsOptional()
  @IsUUID('4', { message: 'Choose a salesperson.' })
  assignedToId?: string;
}

/** `PATCH /api/leads/:id/status` — FR-03. */
export class ChangeStatusDto {
  @IsLeadStatus()
  status!: string;

  /** Required when the new status is Lost; ignored otherwise. */
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'The reason cannot exceed 500 characters.' })
  lostReason?: string;
}

/** `GET /api/leads` — search, filters and paging. */
export class ListLeadsQueryDto {
  /** Matches the customer name or the phone number, partially. */
  @IsOptional()
  @IsString()
  search?: string;

  @IsOptional()
  @IsLeadStatus()
  status?: string;

  @IsOptional()
  @IsLeadSource()
  source?: string;

  /** Owner only; a salesperson is always scoped to their own leads. */
  @IsOptional()
  @IsUUID('4')
  assignedToId?: string;

  /** `true` narrows to open leads untouched for seven days or more. */
  @IsOptional()
  @IsBooleanString()
  waiting?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number;
}
