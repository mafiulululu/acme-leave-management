import { IsEnum, IsOptional } from 'class-validator';
import { Locale } from '../persistence/enums';

/**
 * U-7's query shape — C-8.
 *
 * Source: `component-methods.md` §9 · `domain-entities.md` §3 ·
 * `business-logic-model.md` §2 · SRS §2.3, §3.6 · D-P1-14.
 *
 * **The constraint message begins with the field name**, so U-1's
 * `readValidationFailure` derives the error payload's `field` from the first
 * token — the convention U-4, U-5 and U-6 established.
 *
 * **It is optional, and the default is this implementation's choice.** SRS §2.3
 * writes the path as `GET /api/leave-requests/:id/letter` with **no query
 * parameter at all**, so the endpoint has to answer a caller who supplies none;
 * `services.md` §6.3 shows the parameter as `?locale=bn`. **No approved source
 * fixes the default** (`business-logic-model.md` §14 · `domain-entities.md` §11 ·
 * `business-rules.md` §11 all record the silence), so `'en'` below is a recorded
 * implementation decision and not an approved value. See `letters.service.ts`.
 *
 * **There is no second field.** The approved `LetterOptions` is `{ locale }` and
 * nothing else (`domain-entities.md` §3), so U-1's `forbidNonWhitelisted` pipe
 * refuses any other query parameter with 422 rather than silently dropping it.
 */
export class LetterOptionsDto {
  @IsOptional()
  @IsEnum(Locale, { message: 'locale must be one of en, bn' })
  locale?: Locale;
}
