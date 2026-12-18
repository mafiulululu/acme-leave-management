import { CanActivate, ExecutionContext, Injectable, SetMetadata, createParamDecorator } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { ForbiddenError, UnauthenticatedError } from '../common/errors';
import { Role } from '../domain/roles';
import { AuthService } from './auth.service';
import { readCredential } from './cookie';
import { verify } from './token';

/** The authenticated caller, attached to the request by the guard. */
export interface AuthenticatedActor {
  readonly id: string;
  readonly name: string;
  readonly role: Role;
}

interface RequestWithActor extends Request {
  actor?: AuthenticatedActor;
}

export const IS_PUBLIC = 'isPublic';
/** Marks a route as reachable without a credential. Only sign-in carries it. */
export const Public = (): MethodDecorator & ClassDecorator => SetMetadata(IS_PUBLIC, true);

export const ROLES_KEY = 'roles';
/** Restricts a route to the listed roles. Without it, any signed-in user passes. */
export const RequireRole = (...roles: Role[]): MethodDecorator & ClassDecorator =>
  SetMetadata(ROLES_KEY, roles);

/** Injects the authenticated caller into a controller method. */
export const CurrentActor = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthenticatedActor => {
    const request = context.switchToHttp().getRequest<RequestWithActor>();
    if (request.actor === undefined) {
      throw new UnauthenticatedError();
    }
    return request.actor;
  },
);

/**
 * The access boundary — deny by default.
 *
 * Every route requires a valid token unless it is explicitly `@Public()`. The
 * role check runs after authentication, so a 403 is only ever given to someone
 * who is already known.
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly auth: AuthService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic === true) {
      return true;
    }

    const request = context.switchToHttp().getRequest<RequestWithActor>();
    const cookieName = process.env.AUTH_COOKIE_NAME ?? 'access_token';
    const credential = readCredential(request, { name: cookieName });
    if (credential === undefined) {
      throw new UnauthenticatedError();
    }

    const claims = verify(credential, this.auth.tokenOptions);
    request.actor = { id: claims.sub, name: claims.name, role: claims.role };

    const required = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (required !== undefined && required.length > 0 && !required.includes(claims.role)) {
      // The caller is known, they simply may not be here — 403, not a redirect.
      throw new ForbiddenError('Your role does not allow this action.');
    }

    return true;
  }
}
