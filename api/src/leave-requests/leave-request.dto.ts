import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
  ValidateBy,
  ValidationOptions,
} from 'class-validator';
import { LeaveRequestStatus } from '../persistence/enums';

/**
 * U-4's request bodies and query shapes.
 *
 * Source: `component-methods.md` §5 · `domain-entities.md` §2, §8 ·
 * `business-rules.md` §1 row 9 · SRS §2.3, §3.3, §3.4 · NFR-07, UX-02.
 *
 * **Every constraint message begins with the snake_case field name.** U-1's
 * `readValidationFailure` derives the error payload's `field` as the first
 * whitespace-delimited token of the first constraint string, and the approved
 * criteria require the 422 to name **`end_date`** (E-02-S1 AC-7 / QA-036 ·
 * E-02-S2 AC-6 / QA-042 · SRS §3.3). The property names stay camelCase because
 * the wire is camelCase — `LeaveType` already returns `nameEn`/`nameBn` while
 * SRS §3.2's columns are `name_en`/`name_bn` — so the snake_case name is put in
 * the message, which is the token the filter reads (plan §6.1).
 */

/** `leaveTypeId` → `leave_type_id`, `startDate` → `start_date`, `reason` → `reason`. */
function snakeCaseOf(property: string): string {
  return property.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);
}

/**
 * A real calendar date in ISO `YYYY-MM-DD` form.
 *
 * The approved signature says a refusal covers *"the dates are **malformed** or
 * the end date precedes the start date"* (`component-methods.md` §5), so a
 * shape check alone is not enough: `2028-02-31` matches the pattern and would
 * silently roll forward to 2 March inside `toUtcDayNumber`. The value is parsed
 * and read back, and a value that does not survive the round trip is refused
 * (plan §6.2).
 */
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

export function isRealIsoDate(value: unknown): value is string {
  if (typeof value !== 'string' || !ISO_DATE.test(value)) {
    return false;
  }
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

/** `IsIsoDate()` — the 422 names the offending field in snake_case. */
export function IsIsoDate(options?: ValidationOptions): PropertyDecorator {
  return ValidateBy({
    name: 'isIsoDate',
    constraints: [],
    validator: {
      validate: (value: unknown): boolean => isRealIsoDate(value),
      defaultMessage: (args) =>
        `${snakeCaseOf(args?.property ?? 'date')} must be a real calendar date in YYYY-MM-DD form`,
    },
    ...options,
  });
}

/**
 * The submit body — `domain-entities.md` §2 `LeaveRequestDraft`, all four fields.
 *
 * `endDate` **must be on or after** `startDate`; that comparison is C-9's
 * `count`, which raises `ValidationError(..., 'end_date')` itself, so no
 * cross-field constraint is declared here and the rule stays in exactly one
 * place (SRS §3.3 · SR-01).
 */
export class SubmitLeaveRequestDto {
  @IsUUID('4', { message: 'leave_type_id must be a uuid' })
  leaveTypeId!: string;

  @IsIsoDate()
  startDate!: string;

  @IsIsoDate()
  endDate!: string;

  @IsString({ message: 'reason must be a string' })
  @IsNotEmpty({ message: 'reason must not be empty' })
  reason!: string;
}

/**
 * The preview body — the same draft type with `reason` deliberately absent.
 *
 * SRS §2.3: the preview *"takes `leave_type_id`, `start_date`, `end_date`; the
 * reason is not needed to compute the figures"* (`domain-entities.md` §2).
 */
export class PreviewLeaveRequestDto {
  @IsUUID('4', { message: 'leave_type_id must be a uuid' })
  leaveTypeId!: string;

  @IsIsoDate()
  startDate!: string;

  @IsIsoDate()
  endDate!: string;
}

/**
 * The list query — `domain-entities.md` §8.1, `{ page, pageSize, status?, year? }`.
 *
 * **It carries no employee id.** The actor's id is the only source of the
 * filter, so a caller cannot widen the result by asking (`components.md` C-4 ·
 * `business-rules.md` §5.1).
 *
 * `page` and `pageSize` are declared as integers and **not bounded here** —
 * D-CG-07's clamp (`normalisePagedQuery`) is the single authority on the default
 * and the maximum, so a validator range would contradict it.
 */
export class ListLeaveRequestsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'page must be an integer' })
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'page_size must be an integer' })
  pageSize?: number;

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

  /**
   * `domain-entities.md` §8.4 records that no approved source names a sort
   * field — so the two fields below are **U-1's own**, taken from the
   * `LeaveRequestQuery.sort` union it already declares. Nothing is invented
   * (plan §6.11).
   */
  @IsOptional()
  @IsEnum(['createdAt', 'startDate'], {
    message: 'sort_by must be one of createdAt, startDate',
  })
  sortBy?: 'createdAt' | 'startDate';

  @IsOptional()
  @IsEnum(['ASC', 'DESC'], { message: 'sort_order must be one of ASC, DESC' })
  sortOrder?: 'ASC' | 'DESC';
}
