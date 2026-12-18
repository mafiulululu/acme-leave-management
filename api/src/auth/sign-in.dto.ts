import { IsEmail, IsString, MinLength } from 'class-validator';

/**
 * The sign-in request body.
 *
 * Source: `component-methods.md` §2.2 — `credentials: { email: string,
 * password: string }` · `domain-entities.md` §2.1 · SRS §2.2.
 *
 * **There is deliberately no `role` property.** `component-methods.md` §2.2:
 * *"The role is read, not requested… **There is no role parameter**
 * (D-P1-18)."* The role comes from the account record and from nowhere else
 * (SR-15 · FR-07 · `business-rules.md` §1 row 1).
 *
 * **The consequence, and the user's decision at Step 7 (plan §6.6).** U-1's
 * global `ValidationPipe` runs with `whitelist: true, forbidNonWhitelisted:
 * true`, so a body carrying `role` is **refused with 422** rather than having
 * the field silently stripped. The user chose that over declaring an
 * explicitly-ignored property, so the approved design's *"there is no role
 * parameter"* holds literally. **QA-195's assertion is amended accordingly**
 * — from *"the role field is ignored"* to *"the field is refused, and the role
 * is read from the account record"* — and the amendment is carried to Build and
 * Test, where the checkpoint is executed. No approved artefact was edited.
 *
 * The 422 names the offending field, which is what the error payload's
 * optional `field` carries (`domain-entities.md` §7).
 */
export class SignInDto {
  /** The sign-in identifier. `User.email` is unique and not null (SRS §3.1). */
  @IsEmail({}, { message: 'email must be a valid email address' })
  email!: string;

  /**
   * Verified against `User.password_hash`. Never stored, never logged, never
   * returned. The minimum length here is a **shape** check on the submitted
   * value, not the password policy — D-P1-19 places the policy with the seed,
   * not with a runtime component (`components.md` C-1).
   */
  @IsString({ message: 'password must be a string' })
  @MinLength(1, { message: 'password should not be empty' })
  password!: string;
}
