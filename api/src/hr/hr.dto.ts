import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { LeaveRequestStatus } from '../persistence/enums';

/**
 * U-6's query shapes — C-7.
 *
 * Source: `component-methods.md` §8 · `domain-entities.md` §5.1, §5.2 ·
 * `business-logic-model.md` §2, §3 · `business-rules.md` §1 row 2 · SRS §2.5 ·
 * NFR-07.
 *
 * **Every constraint message begins with the snake_case field name**, so U-1's
 * `readValidationFailure` derives the error payload's `field` from the first
 * token — the convention U-4 and U-5 established.
 *
 * **These are the one queries in the system that carry an employee id.** The
 * filter is the query because the role is the authorisation: SR-16 grants the
 * HR officer read access to every employee's records, so the query narrows what
 * the role already permits (`business-rules.md` §3.2). On U-4's and U-5's paths
 * the actor is the filter and no such field exists.
 *
 * **Neither DTO carries a sort.** `domain-entities.md` §5.4 records that no
 * approved source names a sort field or a default order for the HR lists, so no
 * parameter the repository would ignore is exposed.
 *
 * `page` and `pageSize` are declared as integers and **not bounded here** —
 * D-CG-07's clamp (`normalisePagedQuery`) is the single authority on the default
 * and the maximum, so a validator range would contradict it.
 */

/**
 * `GET /api/hr/leave-requests` — `domain-entities.md` §5.1,
 * `{ page, pageSize, employeeId?, status?, year?, leaveTypeId? }`.
 *
 * **`employeeId` and `leaveTypeId` are shape-checked as uuids.** Every primary
 * key is a `uuid` (`application-design.md` §4.1), so a value that is not one
 * names no record. Without the check the value would reach the driver, which
 * refuses the cast against the `uuid` column, and the refusal would surface as
 * an unmapped 500 for a condition the boundary answers with 422 naming the field
 * — the same reasoning U-4's ownership adapter records.
 */
export class ListAllRequestsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'page must be an integer' })
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'page_size must be an integer' })
  pageSize?: number;

  @IsOptional()
  @IsUUID('4', { message: 'employee_id must be a uuid' })
  employeeId?: string;

  @IsOptional()
  @IsEnum(LeaveRequestStatus, {
    message: 'status must be one of PENDING, APPROVED, REJECTED, CANCELLED',
  })
  status?: LeaveRequestStatus;

  /** SRS §3.4 fixes `leave_year` as `1…9999`. */
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'year must be an integer' })
  @Min(1, { message: 'year must be between 1 and 9999' })
  @Max(9999, { message: 'year must be between 1 and 9999' })
  year?: number;

  @IsOptional()
  @IsUUID('4', { message: 'leave_type_id must be a uuid' })
  leaveTypeId?: string;
}

/**
 * `GET /api/hr/balances` — `domain-entities.md` §5.2,
 * `{ page, pageSize, employeeId?, year? }`.
 *
 * **It carries no `leaveTypeId` and no `status`.** `domain-entities.md` §5.2
 * fixes the balance query at exactly these four fields; `LeaveBalanceQuery`
 * happens to accept a `leaveTypeId`, but no approved source exposes one here and
 * none is invented.
 */
export class ListAllBalancesQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'page must be an integer' })
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'page_size must be an integer' })
  pageSize?: number;

  @IsOptional()
  @IsUUID('4', { message: 'employee_id must be a uuid' })
  employeeId?: string;

  /** SRS §3.4 fixes `leave_year` as `1…9999`. */
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'year must be an integer' })
  @Min(1, { message: 'year must be between 1 and 9999' })
  @Max(9999, { message: 'year must be between 1 and 9999' })
  year?: number;
}
