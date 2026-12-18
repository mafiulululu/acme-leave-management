import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UnauthenticatedError } from '../common/errors';
import { Role } from '../domain/roles';
import { UserEntity } from '../persistence/user.entity';
import { ENV, positiveInteger, requireEnv } from './config';
import * as password from './password';
import { IssuedToken, TokenOptions, issue } from './token';

export interface SignInCredentials {
  readonly email: string;
  readonly password: string;
}

export interface SignInResult {
  readonly token: string;
  readonly expiresAt: Date;
  readonly user: {
    readonly id: string;
    readonly name: string;
    readonly email: string;
    readonly role: Role;
  };
}

/**
 * One refusal for a wrong password and for an unknown email, so the endpoint
 * never confirms whether an account exists.
 */
const REFUSAL_MESSAGE = 'The email or password is not correct.';

@Injectable()
export class AuthService {
  readonly #tokenOptions: TokenOptions;

  constructor(
    @InjectRepository(UserEntity)
    private readonly users: Repository<UserEntity>,
  ) {
    this.#tokenOptions = {
      secret: requireEnv(ENV.TOKEN_SECRET),
      issuer: requireEnv(ENV.TOKEN_ISSUER),
      audience: requireEnv(ENV.TOKEN_AUDIENCE),
      lifetimeSeconds: positiveInteger(ENV.TOKEN_LIFETIME_SECONDS, 28_800),
    };
  }

  async signIn(credentials: SignInCredentials): Promise<SignInResult> {
    const email = credentials.email.trim().toLowerCase();
    const account = await this.users.findOne({ where: { email } });

    if (account === null || !(await password.verify(credentials.password, account.passwordHash))) {
      throw new UnauthenticatedError(REFUSAL_MESSAGE);
    }

    // The role is read from the account record; it is never taken from the request.
    const issued: IssuedToken = issue(
      { id: account.id, role: account.role, name: account.name },
      this.#tokenOptions,
    );

    return {
      token: issued.token,
      expiresAt: issued.expiresAt,
      user: {
        id: account.id,
        name: account.name,
        email: account.email,
        role: account.role,
      },
    };
  }

  /**
   * Logout revokes nothing — the browser's cookie is cleared by the controller
   * and a token captured before the logout stays valid until it expires. The
   * method exists so the route has a body to call.
   */
  logout(): Promise<void> {
    return Promise.resolve();
  }

  get lifetimeSeconds(): number {
    return this.#tokenOptions.lifetimeSeconds;
  }

  get tokenOptions(): TokenOptions {
    return this.#tokenOptions;
  }
}
