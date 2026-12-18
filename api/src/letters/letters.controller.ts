import { Controller, Get, Param, Query, Req, StreamableFile, UseGuards } from '@nestjs/common';
import { AuthenticatedRequest, RequireRole, RoleGuard } from '../common/guards/role.guard';
import { Role } from '../persistence/enums';
import { RequestId } from '../persistence/shared-types';
import { LetterOptionsDto } from './letters.dto';
import { LettersService } from './letters.service';

/**
 * C-8 — `LettersController`. **One endpoint, and no second.**
 *
 * Source: `components.md` C-8 · `components.md` §5 endpoint map row
 * `/api/leave-requests/:id/letter` · `component-methods.md` §9 ·
 * `business-logic-model.md` §1, §2, §8, §13 · `domain-entities.md` §3, §9, §10 ·
 * `business-rules.md` §1, §6, §7 · SRS §2.3, §2.5, §2.6, §3.6, §3.7 ·
 * D-P1-14, D-P1-15, D-P1-42.
 *
 * **This controller and C-15 are the only two places a status code is chosen.**
 * The service and the domain rules choose none (`component-methods.md`
 * conventions 2, 3).
 *
 * **The route-role map gives this route EMPLOYEE and MANAGER, and not
 * HR_OFFICER** (`components.md` C-2). The guard denies by default, so a route
 * declaring no role would be refused for everyone; an `HR_OFFICER` reaching the
 * route is refused with **403** here, which is why the service's own 404 for that
 * role is unreachable through the HTTP boundary — the service check is the
 * defence in depth, not the primary answer.
 *
 * **No ownership guard is applied here.** U-3's `OwnershipGuard` admits an
 * `HR_OFFICER` without an ownership comparison and admits a manager's team, and
 * this route must admit **neither**: the letter is owner-only and the HR officer
 * answers 404 (`business-rules.md` §6, §7 · SRS §2.5). The access check is
 * therefore `LettersService.getLetter`'s own, and it is the one that cannot be
 * skipped.
 *
 * **This is the only route in the system that returns a non-JSON body**
 * (SRS §2.3 · `business-rules.md` §1 row 11). Every other route answers JSON.
 *
 * **There is no write method.** The letter is generated on demand from the
 * retained approved request; no PDF is stored and no row is written (D-P1-15 ·
 * SR-19).
 *
 * **The file lives in `src/letters/` on purpose.** `unit-of-work.md` §5.3 records
 * that no approved document fixes C-8's or S-7's file path, while U-4's, U-5's
 * and U-6's route inventories pin their own directories to an exact route list —
 * so a letter controller placed inside any of them would change a unit's declared
 * surface. Its own directory leaves every other unit's inventory untouched.
 */
@Controller('leave-requests')
@UseGuards(RoleGuard)
@RequireRole(Role.EMPLOYEE, Role.MANAGER)
export class LettersController {
  constructor(private readonly letters: LettersService) {}

  /**
   * `GET /api/leave-requests/:id/letter` — **200**, the approval letter as a
   * downloadable PDF.
   *
   * **The response is `application/pdf`, not JSON** — `StreamableFile` writes the
   * bytes with the content type `LetterPdf` fixes and a `Content-Disposition` of
   * `attachment`, so the browser downloads the letter rather than rendering it
   * in place. **Nothing is stored**: the bytes are produced per request and
   * discarded once the response is written (D-P1-15 · SRS §3.7).
   *
   * **The refusals are the service's and the guard's.** **401** for no valid
   * credential, raised by `RoleGuard` before the method runs; **403** for a role
   * the route does not declare; **404** for a request that does not exist, is not
   * approved, or the caller may not see it — the same `NotFoundError` for all
   * three, so the caller cannot tell them apart (NFR-13 · SR-14).
   *
   * **The `locale` query parameter is optional.** SRS §2.3 writes the path with
   * none, so a caller who supplies nothing still gets a letter; the default is
   * this implementation's choice and is recorded in `letters.service.ts`.
   */
  @Get(':id/letter')
  async getLetter(
    @Req() request: AuthenticatedRequest,
    @Param('id') id: RequestId,
    @Query() query: LetterOptionsDto,
  ): Promise<StreamableFile> {
    const letter = await this.letters.getLetter(request.actor!, id, {
      locale: query.locale ?? 'en',
    });

    return new StreamableFile(letter.bytes, {
      type: letter.contentType,
      disposition: `attachment; filename="leave-letter-${id}.pdf"`,
    });
  }
}
