import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

/**
 * C-5's query shape — `domain-entities.md` §8.2 · `component-methods.md` §6.
 *
 * **It carries no employee id.** The actor's id is the only source of the
 * filter, so a caller cannot widen the result by asking (NFR-13 ·
 * `unit-of-work.md` §6.3.4 row 12).
 *
 * **It carries no sort.** `LeaveBalanceRepository` orders by `leaveYear DESC`
 * fixed and offers no option, so the list exposes none rather than a parameter
 * the repository would ignore (plan §6.11).
 *
 * `page` and `pageSize` are declared as integers and **not bounded here** —
 * D-CG-07's clamp (`normalisePagedQuery`) is the single authority on the default
 * and the maximum, so a validator range would contradict it.
 */
export class ListBalancesQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'page must be an integer' })
  page?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'page_size must be an integer' })
  pageSize?: number;

  /** SRS §3.4 fixes `leave_year` as `1…9999`. */
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'year must be an integer' })
  @Min(1, { message: 'year must be between 1 and 9999' })
  @Max(9999, { message: 'year must be between 1 and 9999' })
  year?: number;
}
