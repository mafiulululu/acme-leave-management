import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';
import { LeaveRequestStatus } from '../persistence/enums';

/**
 * U-5's request bodies and query shape — C-6.
 *
 * Source: `component-methods.md` §7 · `domain-entities.md` §4.1, §4.2, §6.1 ·
 * `business-logic-model.md` §4, §5 · `business-rules.md` §1, §3.4 · SRS §2.4 ·
 * NFR-07.
 *
 * **Every constraint message begins with the snake_case field name**, so U-1's
 * `readValidationFailure` derives the error payload's `field` from the first
 * token — the convention U-4 established (plan §6.1). `comment` has no capital,
 * so its snake_case name is the property name itself.
 *
 * **The rejection's `comment` is deliberately declared `@IsOptional()` here.**
 * The approved step order is `findById` → team check 404 → `assertPending` 409 →
 * `assertDecidableBy` 409 → **comment check 422** → the write
 * (`business-logic-model.md` §5.1). A boundary DTO that refused an absent
 * comment would pre-empt that order and answer 422 where the approved sequence
 * answers 409 — for the one combination no criterion covers (an already-decided
 * request with no comment). **The service therefore owns the missing-comment
 * rule**, which is also where `component-methods.md` §7's Raises row puts it. A
 * `comment` that is present but not a string is still refused here, because that
 * is a shape question and not the rule.
 */

/** The approve body — `domain-entities.md` §4.1 `ApprovalInput { comment?: string }`. */
export class ApprovalDto {
  @IsOptional()
  @IsString({ message: 'comment must be a string' })
  comment?: string;
}

/**
 * The reject body — `domain-entities.md` §4.2 `RejectionInput { comment: string }`.
 *
 * **The comment is not optional on a rejection (INV-6).** An absent or empty
 * comment answers **422 naming `comment`** and the request stays `PENDING` —
 * E-04-S5 AC-2 / QA-124. The check runs in `ManagerService.reject`, immediately
 * before the first write, so a refused rejection writes nothing.
 */
export class RejectionDto {
  @IsOptional()
  @IsString({ message: 'comment must be a string' })
  comment?: string;
}

/**
 * The team list query — `domain-entities.md` §6.1, `{ page, pageSize, status?, year? }`.
 *
 * **It carries no `teamId` and no employee id.** The team comes from
 * `IdentityService.resolveTeam(actor)` alone, so a caller cannot widen the result
 * by asking (`domain-entities.md` §5.2 · NFR-13).
 *
 * **It carries no sort parameter.** `domain-entities.md` §6.2 records that no
 * approved source names a sort field for this list, and the list's order is
 * fixed by the contract — **pending first**, with the repository's own
 * newest-first order behind it. A parameter the service would ignore is not
 * exposed.
 *
 * `page` and `pageSize` are declared as integers and **not bounded here** —
 * D-CG-07's clamp (`normalisePagedQuery`) is the single authority on the default
 * and the maximum, so a validator range would contradict it.
 */
export class ListTeamRequestsQueryDto {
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
}
