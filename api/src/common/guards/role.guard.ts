import { CanActivate, ExecutionContext, Injectable, SetMetadata } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { ForbiddenRoleError, UnauthenticatedError } from '../errors/domain-errors';
import { Actor, UserId } from '../../persistence/shared-types';
import { Role } from '../../persistence/enums';
import { CookieIdentity, readCredential } from '../../auth/cookie';
import { TokenClaims, TokenOptions, verify } from '../../auth/token';
import { ENV, requireEnv } from '../../auth/auth.config';

/**
 * C-2 — `RoleGuard.canActivate(context): boolean`.
 *
 * **The file path is fixed** by `components.md`: `common/guards/role.guard.ts`
 * (`unit-of-work.md` §5.3).
 *
 * Source: `component-methods.md` §3 · `business-logic-model.md` §5.1 ·
 * `business-rules.md` §1 rows 1, 6 · `business-rules.md` §3.1 ·
 * `components.md` C-2 · `nfr-requirements.md` §5.4 (SECURITY-06, SECURITY-08).
 *
 * **The algorithm** (`business-logic-model.md` §5.1):
 *
 * | # | Step | Refusal |
 * |---|------|---------|
 * | 1 | Authenticate — is there a valid, unexpired credential? | **401** |
 * | 2 | Read the required role **declared on the route** | — |
 * | 3 | Compare the actor's role with the required role | **403** |
 * | 4 | **Deny by default** — a route with no declared role is refused | **403** |
 *
 * **The guard authenticates first, then checks the role.** The order is what
 * makes 401 and 403 distinguishable — a caller with no credential never learns
 * that a role would have been wrong (`business-logic-model.md` §5.1).
 *
 * **Deny by default** is what makes the system safe when a route is added
 * without metadata: an undeclared route is refused rather than admitted.
 */

/** The metadata key carrying the role a route requires. */
export const REQUIRED_ROLE = 'requiredRole';

/** The metadata key marking a route as needing no credential at all — only `POST /api/auth/login`. */
export const IS_PUBLIC = 'isPublic';

/**
 * Declare the role a route requires. `components.md` C-2's route-role map is
 * the source: `/api/leave-types` is open to all three roles, `/api/manager/...`
 * is MANAGER only, `/api/hr/...` is HR_OFFICER only.
 */
export const RequireRole = (...roles: Role[]): MethodDecorator & ClassDecorator =>
  SetMetadata(REQUIRED_ROLE, roles);

/** Mark the one route that takes no credential — `POST /api/auth/login`. */
export const Public = (): MethodDecorator & ClassDecorator => SetMetadata(IS_PUBLIC, true);

/** The actor the guard attaches to the request for the services below it. */
export interface AuthenticatedRequest extends Request {
  actor?: Actor;
}

@Injectable()
export class RoleGuard implements CanActivate {
  readonly #tokenOptions: Omit<TokenOptions, 'lifetimeSeconds'>;
  readonly #cookieIdentity: CookieIdentity;

  constructor(private readonly reflector: Reflector) {
    this.#tokenOptions = {
      secret: requireEnv(ENV.TOKEN_SECRET),
      issuer: requireEnv(ENV.TOKEN_ISSUER),
      audience: requireEnv(ENV.TOKEN_AUDIENCE),
    };
    const domain = process.env[ENV.COOKIE_DOMAIN];
    this.#cookieIdentity = {
      name: process.env[ENV.COOKIE_NAME] ?? 'access_token',
      ...(domain === undefined || domain.trim() === '' ? {} : { domain }),
    };
  }

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    // Step 1 — authenticate. A public route skips the credential check, and
    // nothing else: it still gets no actor, because no actor was established.
    if (this.isPublic(context)) {
      return true;
    }

    const credential = readCredential(request, this.#cookieIdentity);
    if (credential === undefined) {
      throw new UnauthenticatedError('Authentication is required.');
    }

    let claims: TokenClaims;
    try {
      claims = verify(credential, this.#tokenOptions);
    } catch {
      // A malformed, forged or expired credential answers the same 401 as no
      // credential at all — the caller learns nothing about which it was.
      throw new UnauthenticatedError('Authentication is required.');
    }

    const actor: Actor = { id: claims.sub as UserId, role: claims.role };
    request.actor = actor;

    // Steps 2–4 — the role check. `getAllAndOverride` reads the method's
    // metadata first and falls back to the controller's, so a route group can
    // declare its role once on the class.
    const required = this.reflector.getAllAndOverride<Role[] | undefined>(REQUIRED_ROLE, [
      context.getHandler(),
      context.getClass(),
    ]);

    // Deny by default — a route with no declared role is refused.
    if (required === undefined || required.length === 0) {
      throw new ForbiddenRoleError();
    }

    if (!required.includes(actor.role)) {
      throw new ForbiddenRoleError();
    }

    return true;
  }

  private isPublic(context: ExecutionContext): boolean {
    return (
      this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC, [
        context.getHandler(),
        context.getClass(),
      ]) === true
    );
  }
}
