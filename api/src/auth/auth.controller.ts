import { Body, Controller, HttpCode, HttpStatus, Post, Req, Res, UseGuards } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service';
import { SignInDto } from './sign-in.dto';
import { CookieIdentity, clearCookie, setCookie } from './cookie';
import { ENV } from './auth.config';
import { Role } from '../persistence/enums';
import { Public, RequireRole, RoleGuard } from '../common/guards/role.guard';

/**
 * C-1 — `AuthController`. Two endpoints, and no third.
 *
 * Source: `components.md` C-1 · `components.md` §5 endpoint map rows 1–2 ·
 * `component-methods.md` §2.2, §2.3 · SRS §2.2 · `domain-entities.md` §2.3, §3.
 *
 * **The boundaries it must not cross** (`components.md` C-1): *"There is one
 * sign-in endpoint and one logout endpoint. No refresh endpoint, no
 * password-change endpoint, no account-creation endpoint — SRS §2.6 names the
 * endpoints that do not exist."*
 *
 * **This controller is where the HTTP status is chosen** — one of the two
 * places allowed to (`business-rules.md` §4). The service chooses none.
 */
@Controller('auth')
export class AuthController {
  readonly #cookieIdentity: CookieIdentity;

  constructor(private readonly auth: AuthService) {
    const domain = process.env[ENV.COOKIE_DOMAIN];
    this.#cookieIdentity = {
      name: process.env[ENV.COOKIE_NAME] ?? 'access_token',
      ...(domain === undefined || domain.trim() === '' ? {} : { domain }),
    };
  }

  /**
   * `POST /api/auth/login` — **public**, the only route that takes no credential.
   *
   * **200** with the token, its expiry and the authenticated user's identity and
   * role; the credential is set as an HttpOnly cookie in the same response.
   *
   * The refusals are raised by the service and mapped by C-15: **401** for a
   * credential mismatch and for an inactive account — the same code, so the
   * endpoint does not confirm whether the account exists — and **422** for a
   * malformed body, raised by U-1's global validation pipe before the method
   * runs.
   */
  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() credentials: SignInDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.auth.signIn(credentials, request.ip ?? '');

    // `Max-Age` **equals** the token's own expiry, so the browser discards the
    // cookie exactly when the API would refuse the token
    // (`business-logic-model.md` §2.2, §4.4).
    setCookie(response, this.#cookieIdentity, result.token, this.auth.lifetimeSeconds);

    return result;
  }

  /**
   * `POST /api/auth/logout` — **authenticated**, like every other route
   * (NFR-06, deny by default).
   *
   * **204 No Content. No body.** The route's guard authenticates the caller, so
   * a missing, malformed or expired credential answers **401** and the method is
   * never reached (`business-logic-model.md` §3.1).
   *
   * The clearing cookie must match creation in **name**, `Path` and `Domain` —
   * a mismatch creates a second, distinct cookie, the original survives, and the
   * logout silently fails (`business-logic-model.md` §4.2).
   *
   * **Idempotent** — clearing a cookie that is already absent is not an error
   * (`business-logic-model.md` §3.3). This is **P-6**, verified at Step 17.
   *
   * **It revokes nothing.** A JWT captured before the logout stays valid until
   * its normal expiry (SRS §3.7 · `business-logic-model.md` §3.2).
   */
  @UseGuards(RoleGuard)
  @RequireRole(Role.EMPLOYEE, Role.MANAGER, Role.HR_OFFICER)
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(@Res({ passthrough: true }) response: Response): Promise<void> {
    await this.auth.logout();
    clearCookie(response, this.#cookieIdentity);
  }
}
