import { Injectable } from '@nestjs/common';
import { UnauthenticatedError } from '../common/errors/domain-errors';
import { Role } from '../persistence/enums';
import { Instant, UserId } from '../persistence/shared-types';
import { UserRepository } from '../persistence/user.repository';
import { ENV, optionalPositiveInteger, requireEnv } from './auth.config';
import * as password from './password';
import { IssuedToken, TokenOptions, issue } from './token';
import { SignInRateLimiter } from './sign-in-rate-limiter';

/**
 * S-1 — `AuthService`. `signIn` and `logout`.
 *
 * Source: `component-methods.md` §2.2, §2.3 · `services.md` §4.1 ·
 * `business-logic-model.md` §2, §3 · `business-rules.md` §1 rows 1–5, 14 ·
 * `domain-entities.md` §2, §3.
 *
 * **Transaction: None** for both methods (`services.md` §4.1). `logout` writes
 * nothing — *"no session row, no revocation row, no audit row"* (`services.md`
 * §5.4).
 *
 * **No status code is chosen here.** A refusal is one of the six typed errors;
 * C-15 maps it (`business-rules.md` §4).
 */

/** `component-methods.md` §2.2 input. */
export interface SignInCredentials {
  readonly email: string;
  readonly password: string;
}

/** `component-methods.md` §2.2 output — `business-logic-model.md` §2.2. */
export interface SignInResult {
  readonly token: string;
  readonly expiresAt: Instant;
  readonly user: {
    readonly id: UserId;
    readonly fullName: string;
    readonly role: Role;
  };
}

/**
 * The one refusal both refusals answer.
 *
 * `business-logic-model.md` §2.1: *"Steps 2 and 3 both answer the same 401, so
 * the endpoint does not confirm whether the account exists."* One constant, used
 * for a wrong password, an unknown email **and** an inactive account — so no
 * later edit can accidentally make them distinguishable.
 */
const REFUSAL_MESSAGE = 'The email or password is not correct.';

/**
 * The token's lifetime. **Open** — no approved source fixes a duration; only the
 * equality between `Max-Age` and the token's expiry is fixed
 * (`business-logic-model.md` §2.3). Read from configuration, so a deployment
 * chooses it and nothing is invented.
 */
function tokenLifetimeSeconds(): number {
  const configured = optionalPositiveInteger(ENV.TOKEN_LIFETIME_SECONDS);
  if (configured === undefined) {
    throw new Error(
      `${ENV.TOKEN_LIFETIME_SECONDS} is not set. The token's lifetime is an open parameter with no approved value, so U-3 does not invent one.`,
    );
  }
  return configured;
}

@Injectable()
export class AuthService {
  readonly #tokenOptions: TokenOptions;
  readonly #rateLimiter = new SignInRateLimiter();

  constructor(private readonly users: UserRepository) {
    this.#tokenOptions = {
      secret: requireEnv(ENV.TOKEN_SECRET),
      issuer: requireEnv(ENV.TOKEN_ISSUER),
      audience: requireEnv(ENV.TOKEN_AUDIENCE),
      lifetimeSeconds: tokenLifetimeSeconds(),
    };
  }

  /**
   * `signIn(credentials): Promise<SignInResult>` — `component-methods.md` §2.2.
   *
   * The order, and which check wins (`business-logic-model.md` §2.1):
   *
   * | # | Step | Refusal |
   * |---|------|---------|
   * | 1 | Read the account by email | — |
   * | 2 | Verify the credential against `password_hash` | **401** |
   * | 3 | Check `is_active` | **401** — the same code |
   * | 4 | Issue the token | — |
   *
   * **The role is read, not requested.** `user.role` comes from the account
   * record; there is no role parameter (D-P1-18 · SR-15 · FR-07).
   *
   * **No token is issued on either refusal** (D-P1-41).
   */
  async signIn(credentials: SignInCredentials, clientAddress = ''): Promise<SignInResult> {
    if (this.#rateLimiter.exceeds(credentials.email, clientAddress)) {
      throw new UnauthenticatedError(REFUSAL_MESSAGE);
    }

    const account = await this.users.findByEmail(credentials.email);

    // Step 2 — an unknown email and a wrong password answer identically, so the
    // endpoint never confirms whether the account exists. A malformed stored
    // hash reads as a mismatch for the same reason.
    if (account === null || !(await password.verify(credentials.password, account.passwordHash))) {
      throw new UnauthenticatedError(REFUSAL_MESSAGE);
    }

    // Step 3 — the inactive block is complete and unconditional (D-P1-41). It
    // answers the same 401 as step 2.
    if (!account.isActive) {
      throw new UnauthenticatedError(REFUSAL_MESSAGE);
    }

    // Step 4 — the token carries the account's own identity and role.
    const issued: IssuedToken = issue(
      { id: account.id, role: account.role, fullName: account.fullName },
      this.#tokenOptions,
    );
    this.#rateLimiter.reset(credentials.email, clientAddress);

    return {
      token: issued.token,
      expiresAt: issued.expiresAt,
      user: { id: account.id, fullName: account.fullName, role: account.role },
    };
  }

  /**
   * `logout(): Promise<void>` — `component-methods.md` §2.3.
   *
   * **It does nothing.** The route's guard has already authenticated the caller,
   * so a missing, malformed or expired credential answered 401 and this method
   * was never reached (`business-logic-model.md` §3.1 step 1). The method's only
   * job is to exist so the controller can answer 204 and emit the clearing
   * cookie.
   *
   * What it deliberately does not do (`business-logic-model.md` §3.2): no token
   * revocation, no session table or denylist, no refresh token, **no database
   * read or write**, no transaction, and **no `is_active` check** — logout is
   * voluntary and unconditional, and an inactive account's token stays effective
   * until its expiry (D-P1-42).
   *
   * **Idempotent** — *"Calling it twice, or with no cookie present, changes
   * nothing and returns the same 204"* (`services.md` §4.1). This is **P-6**.
   */
  logout(): Promise<void> {
    return Promise.resolve();
  }

  /** The token's lifetime in seconds — the cookie's `Max-Age` at creation. */
  get lifetimeSeconds(): number {
    return this.#tokenOptions.lifetimeSeconds;
  }
}
