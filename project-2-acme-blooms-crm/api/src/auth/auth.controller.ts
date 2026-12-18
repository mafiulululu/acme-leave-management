import { Body, Controller, Get, HttpCode, HttpStatus, Post, Res } from '@nestjs/common';
import type { Response } from 'express';
import { IsEmail, IsString, MinLength } from 'class-validator';
import { AuthService } from './auth.service';
import { clearCookie, setCookie } from './cookie';
import { CurrentActor, Public, type AuthenticatedActor } from './auth.guard';

export class SignInDto {
  @IsEmail({}, { message: 'Enter a valid email address.' })
  email!: string;

  @IsString({ message: 'Enter your password.' })
  @MinLength(1, { message: 'Enter your password.' })
  password!: string;
}

@Controller('auth')
export class AuthController {
  readonly #cookieName = process.env.AUTH_COOKIE_NAME ?? 'access_token';

  constructor(private readonly auth: AuthService) {}

  /** `POST /api/auth/login` — the only route that takes no credential. */
  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body() credentials: SignInDto,
    @Res({ passthrough: true }) response: Response,
  ) {
    const result = await this.auth.signIn(credentials);
    // `Max-Age` equals the token's own lifetime, so the browser discards the
    // cookie exactly when the API would refuse the token.
    setCookie(response, { name: this.#cookieName }, result.token, this.auth.lifetimeSeconds);
    return result;
  }

  /** `POST /api/auth/logout` — idempotent; clearing an absent cookie is not an error. */
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  logout(@Res({ passthrough: true }) response: Response): void {
    clearCookie(response, { name: this.#cookieName });
  }

  /** `GET /api/auth/me` — who the caller is, read from the verified token. */
  @Get('me')
  me(@CurrentActor() actor: AuthenticatedActor) {
    return actor;
  }
}
