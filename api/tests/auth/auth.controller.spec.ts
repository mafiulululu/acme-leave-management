import 'reflect-metadata';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import {
  HttpStatus,
  RequestMethod,
  UnprocessableEntityException,
  ValidationPipe,
} from '@nestjs/common';
import type { ArgumentMetadata } from '@nestjs/common';
import { METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { getMetadataStorage } from 'class-validator';
import type { Request, Response } from 'express';
import { AuthController } from '../../src/auth/auth.controller';
import { AuthService, SignInResult } from '../../src/auth/auth.service';
import { SignInDto } from '../../src/auth/sign-in.dto';
import { CLEARED_EXPIRES, COOKIE_FLAGS, COOKIE_PATH, ENV } from '../../src/auth/auth.config';
import { IS_PUBLIC, REQUIRED_ROLE } from '../../src/common/guards/role.guard';
import { Role } from '../../src/persistence/enums';

/**
 * Step 6 — API Layer Unit Testing for **C-1 `AuthController`**.
 *
 * Source: `components.md` C-1 · `components.md` §5 endpoint map rows 1–2 ·
 * `component-methods.md` §2.1–§2.3 · `business-logic-model.md` §2, §3, §4 ·
 * `business-rules.md` §1 rows 5, 13, 15 ·
 * `aidlc-docs/construction/plans/u-3-access-and-accounts-code-generation-plan.md`
 * §1.5, §2.2 row 14.
 *
 * These are U-3's **own** unit tests, **additional to** the 261 numbered
 * checkpoint rows, which belong to U-9 (`unit-of-work.md` §6.2).
 *
 * **Boundary conditions owned by this step:** 5 (the cookie contract), 13 (the
 * four absent endpoints stay absent), 15 (CORS admits only the web origin).
 * Row 6 is the guard suite's.
 *
 * No database is reached — `AuthService` is a stub.
 */

const LIFETIME_SECONDS = 3600;

/** A `SignInResult` as S-1 returns it. The token is opaque here; the cookie test reads the header. */
const RESULT: SignInResult = {
  token: 'header.payload.signature',
  expiresAt: new Date('2026-12-17T18:00:00Z'),
  user: {
    id: '11111111-1111-4111-8111-111111111111',
    fullName: 'Rina Akter',
    role: Role.EMPLOYEE,
  },
};

interface AuthStub {
  signIn: jest.Mock;
  logout: jest.Mock;
  readonly lifetimeSeconds: number;
}

function authStub(): AuthStub {
  return {
    signIn: jest.fn().mockResolvedValue(RESULT),
    logout: jest.fn().mockResolvedValue(undefined),
    lifetimeSeconds: LIFETIME_SECONDS,
  };
}

function responseDouble(): { setHeader: jest.Mock } {
  return { setHeader: jest.fn() };
}

function requestDouble(ip?: string): Request {
  return { ip } as unknown as Request;
}

/** The single `Set-Cookie` value the controller wrote, or `undefined`. */
function writtenCookie(response: { setHeader: jest.Mock }): string | undefined {
  const call = response.setHeader.mock.calls.find(([name]) => name === 'Set-Cookie');
  return call === undefined ? undefined : (call[1] as string);
}

beforeEach(() => {
  delete process.env[ENV.COOKIE_NAME];
  delete process.env[ENV.COOKIE_DOMAIN];
});

afterEach(() => {
  delete process.env[ENV.COOKIE_NAME];
  delete process.env[ENV.COOKIE_DOMAIN];
});

describe('POST /api/auth/login — the one public route', () => {
  it('returns the SignInResult the service produced, unchanged', async () => {
    const auth = authStub();
    const response = responseDouble();

    const result = await new AuthController(auth as unknown as AuthService).login(
      { email: 'employee@acme.test', password: 'correct-horse-battery' },
      requestDouble('203.0.113.7'),
      response as unknown as Response,
    );

    expect(result).toBe(RESULT);
  });

  it('passes the caller address to the service, so the rate limiter can key on it', async () => {
    const auth = authStub();

    await new AuthController(auth as unknown as AuthService).login(
      { email: 'employee@acme.test', password: 'p' },
      requestDouble('203.0.113.7'),
      responseDouble() as unknown as Response,
    );

    expect(auth.signIn).toHaveBeenCalledWith(
      { email: 'employee@acme.test', password: 'p' },
      '203.0.113.7',
    );
  });

  it('passes an empty address rather than undefined when Express supplies none', async () => {
    const auth = authStub();

    await new AuthController(auth as unknown as AuthService).login(
      { email: 'employee@acme.test', password: 'p' },
      requestDouble(undefined),
      responseDouble() as unknown as Response,
    );

    expect(auth.signIn).toHaveBeenCalledWith(expect.anything(), '');
  });

  it('declares 200, not NestJS’s default 201 for a POST', () => {
    const status = Reflect.getMetadata('__httpCode__', AuthController.prototype.login);

    expect(status).toBe(HttpStatus.OK);
  });

  it('is the only route marked public', () => {
    const loginPublic = Reflect.getMetadata(
      'isPublic',
      AuthController.prototype.login,
    ) as boolean | undefined;
    const logoutPublic = Reflect.getMetadata(
      'isPublic',
      AuthController.prototype.logout,
    ) as boolean | undefined;

    expect(loginPublic).toBe(true);
    expect(logoutPublic).toBeUndefined();
  });
});

describe('POST /api/auth/logout — authenticated, and it revokes nothing', () => {
  it('awaits the service and writes the clearing cookie', async () => {
    const auth = authStub();
    const response = responseDouble();

    await new AuthController(auth as unknown as AuthService).logout(
      response as unknown as Response,
    );

    expect(auth.logout).toHaveBeenCalledTimes(1);
    expect(writtenCookie(response)).toBeDefined();
  });

  it('declares 204 No Content', () => {
    const status = Reflect.getMetadata('__httpCode__', AuthController.prototype.logout);

    expect(status).toBe(HttpStatus.NO_CONTENT);
  });

  it('returns no body — the method resolves to undefined', async () => {
    const result = await new AuthController(authStub() as unknown as AuthService).logout(
      responseDouble() as unknown as Response,
    );

    expect(result).toBeUndefined();
  });

  it('declares a role, so the guard does not deny it by default', () => {
    const required = Reflect.getMetadata('requiredRole', AuthController.prototype.logout) as
      | Role[]
      | undefined;

    expect(required).toEqual([Role.EMPLOYEE, Role.MANAGER, Role.HR_OFFICER]);
  });

  it('clearing a cookie that is already absent is not an error — the second logout is the same', async () => {
    const auth = authStub();
    const controller = new AuthController(auth as unknown as AuthService);
    const first = responseDouble();
    const second = responseDouble();

    await controller.logout(first as unknown as Response);
    await controller.logout(second as unknown as Response);

    expect(writtenCookie(first)).toBe(writtenCookie(second));
  });
});

describe('boundary condition 5 — the cookie contract', () => {
  it('creation carries Max-Age equal to the token’s own lifetime', async () => {
    const auth = authStub();
    const response = responseDouble();

    await new AuthController(auth as unknown as AuthService).login(
      { email: 'employee@acme.test', password: 'p' },
      requestDouble('203.0.113.7'),
      response as unknown as Response,
    );

    expect(writtenCookie(response)).toContain(`Max-Age=${LIFETIME_SECONDS}`);
    expect(auth.lifetimeSeconds).toBe(LIFETIME_SECONDS);
  });

  it('creation carries HttpOnly, Secure and SameSite=Strict', async () => {
    const response = responseDouble();

    await new AuthController(authStub() as unknown as AuthService).login(
      { email: 'employee@acme.test', password: 'p' },
      requestDouble('203.0.113.7'),
      response as unknown as Response,
    );

    const cookie = writtenCookie(response) as string;
    expect(cookie).toContain('HttpOnly');
    expect(cookie).toContain('Secure');
    expect(cookie).toContain('SameSite=Strict');
  });

  it('never emits SameSite=None — the flag the approved policy forbids', async () => {
    const creation = responseDouble();
    const clearing = responseDouble();
    const controller = new AuthController(authStub() as unknown as AuthService);

    await controller.login(
      { email: 'employee@acme.test', password: 'p' },
      requestDouble('203.0.113.7'),
      creation as unknown as Response,
    );
    await controller.logout(clearing as unknown as Response);

    expect(writtenCookie(creation)).not.toContain('SameSite=None');
    expect(writtenCookie(clearing)).not.toContain('SameSite=None');
  });

  it('carries Path=/api, which is fixed and not configurable', async () => {
    const response = responseDouble();

    await new AuthController(authStub() as unknown as AuthService).login(
      { email: 'employee@acme.test', password: 'p' },
      requestDouble('203.0.113.7'),
      response as unknown as Response,
    );

    expect(writtenCookie(response)).toContain(`Path=${COOKIE_PATH}`);
    expect(COOKIE_PATH).toBe('/api');
  });

  it('writes the token as the cookie value, so the credential the API issues is the cookie', async () => {
    const response = responseDouble();

    await new AuthController(authStub() as unknown as AuthService).login(
      { email: 'employee@acme.test', password: 'p' },
      requestDouble('203.0.113.7'),
      response as unknown as Response,
    );

    expect(writtenCookie(response)).toContain(`${RESULT.token}`);
  });

  it('omits Domain for a host-only cookie', async () => {
    const response = responseDouble();

    await new AuthController(authStub() as unknown as AuthService).login(
      { email: 'employee@acme.test', password: 'p' },
      requestDouble('203.0.113.7'),
      response as unknown as Response,
    );

    expect(writtenCookie(response)).not.toContain('Domain=');
  });

  it('repeats the whole identity triple when a domain is configured — name, domain and path', async () => {
    process.env[ENV.COOKIE_NAME] = 'acme_session';
    process.env[ENV.COOKIE_DOMAIN] = 'leave.acme.test';
    const controller = new AuthController(authStub() as unknown as AuthService);
    const creation = responseDouble();
    const clearing = responseDouble();

    await controller.login(
      { email: 'employee@acme.test', password: 'p' },
      requestDouble('203.0.113.7'),
      creation as unknown as Response,
    );
    await controller.logout(clearing as unknown as Response);

    const created = writtenCookie(creation) as string;
    const cleared = writtenCookie(clearing) as string;
    // A mismatch in any one of the three creates a second, distinct cookie, the
    // original survives, and the logout silently fails to end the session.
    expect(created).toContain('acme_session=');
    expect(cleared).toContain('acme_session=');
    expect(created).toContain('Domain=leave.acme.test');
    expect(cleared).toContain('Domain=leave.acme.test');
    expect(created).toContain(`Path=${COOKIE_PATH}`);
    expect(cleared).toContain(`Path=${COOKIE_PATH}`);
  });

  it('clears with Max-Age=0, a past Expires and an empty value', async () => {
    const response = responseDouble();

    await new AuthController(authStub() as unknown as AuthService).logout(
      response as unknown as Response,
    );

    const cleared = writtenCookie(response) as string;
    expect(cleared).toContain('access_token=;');
    expect(cleared).toContain('Max-Age=0');
    expect(cleared).toContain(`Expires=${CLEARED_EXPIRES}`);
  });

  it('clears with the same three flags it created with', async () => {
    const controller = new AuthController(authStub() as unknown as AuthService);
    const creation = responseDouble();
    const clearing = responseDouble();

    await controller.login(
      { email: 'employee@acme.test', password: 'p' },
      requestDouble('203.0.113.7'),
      creation as unknown as Response,
    );
    await controller.logout(clearing as unknown as Response);

    expect(writtenCookie(clearing)).toContain(COOKIE_FLAGS);
    expect(writtenCookie(creation)).toContain(COOKIE_FLAGS);
  });
});

describe('the sign-in DTO — there is no role parameter', () => {
  const body: ArgumentMetadata = { type: 'body', metatype: SignInDto };

  /** U-1’s global pipe, configured exactly as `main.ts` configures it. */
  function globalPipe(): ValidationPipe {
    return new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY,
      exceptionFactory: (errors) =>
        new UnprocessableEntityException(
          errors.map((error) => Object.values(error.constraints ?? {}).join('; ')),
        ),
    });
  }

  it('declares exactly email and password — no role property exists', () => {
    // `useDefineForClassFields` is off for this target, so the declared fields
    // live on the instance, not the prototype. What matters is that the class
    // carries no `role` metadata, which is what makes the pipe refuse the field.
    const instance = new SignInDto();

    expect(Object.keys(instance).sort()).toEqual(['email', 'password']);
    expect(Object.getOwnPropertyNames(SignInDto.prototype)).not.toContain('role');
    expect(getMetadataStorage().getTargetValidationMetadatas(SignInDto, '', true, false)).not.toEqual(
      expect.arrayContaining([expect.objectContaining({ propertyName: 'role' })]),
    );
  });

  it('accepts a well-formed body', async () => {
    await expect(
      globalPipe().transform({ email: 'employee@acme.test', password: 'p' }, body),
    ).resolves.toBeInstanceOf(SignInDto);
  });

  it('refuses a body carrying a role with 422, naming the field', async () => {
    // The user’s Step 7 decision (plan §6.6): the DTO declares no `role`, so
    // U-1’s `forbidNonWhitelisted` pipe refuses the body rather than silently
    // stripping the field. QA-195’s assertion is amended accordingly.
    await expect(
      globalPipe().transform(
        { email: 'employee@acme.test', password: 'p', role: 'HR_OFFICER' },
        body,
      ),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);

    const refusal = await globalPipe()
      .transform({ email: 'employee@acme.test', password: 'p', role: 'HR_OFFICER' }, body)
      .catch((error: UnprocessableEntityException) => error);

    expect(refusal.getStatus()).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
    expect(JSON.stringify(refusal.getResponse())).toContain('role');
  });

  it('refuses a malformed email with 422', async () => {
    await expect(
      globalPipe().transform({ email: 'not-an-email', password: 'p' }, body),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });

  it('refuses an empty password with 422', async () => {
    await expect(
      globalPipe().transform({ email: 'employee@acme.test', password: '' }, body),
    ).rejects.toBeInstanceOf(UnprocessableEntityException);
  });
});

describe('boundary condition 13 — the four absent endpoints stay absent', () => {
  const SRC = join(__dirname, '..', '..', 'src');
  const load = createRequire(__filename);

  function sourceFiles(directory: string): string[] {
    return readdirSync(directory).flatMap((entry) => {
      const path = join(directory, entry);
      return statSync(path).isDirectory() ? sourceFiles(path) : [path];
    });
  }

  /**
   * Every route handler declared across the whole `src` tree, discovered by
   * walking the directory rather than by a hand-maintained import list — a list
   * would let a new controller be added without this inventory noticing it.
   *
   * `only` narrows the walk to the directories a unit owns. The tree-wide walk
   * is the default, because the assertions that must hold for **every** route —
   * the four absent endpoints, and the role declared on each — are the reason
   * the walk is tree-wide rather than per-file.
   */
  function declaredHandlers(only?: readonly string[]): {
    prefix: string;
    name: string;
    handler: (...args: never[]) => unknown;
    cls: object;
  }[] {
    const controllers = sourceFiles(SRC).filter((path) =>
      readFileSync(path, 'utf8').includes('@Controller('),
    );
    const handlers: {
      prefix: string;
      name: string;
      handler: (...args: never[]) => unknown;
      cls: object;
    }[] = [];

    for (const path of controllers) {
      if (only !== undefined && !only.some((directory) => path.includes(directory))) {
        continue;
      }
      const module = load(path) as Record<string, unknown>;
      for (const exported of Object.values(module)) {
        if (typeof exported !== 'function') {
          continue;
        }
        const prefix = Reflect.getMetadata(PATH_METADATA, exported) as string | undefined;
        if (prefix === undefined) {
          continue;
        }
        for (const name of Object.getOwnPropertyNames(exported.prototype)) {
          if (name === 'constructor') {
            continue;
          }
          const handler = (exported.prototype as Record<string, unknown>)[name];
          if (typeof handler !== 'function') {
            continue;
          }
          if (Reflect.getMetadata(METHOD_METADATA, handler) === undefined) {
            continue;
          }
          handlers.push({
            prefix,
            name,
            handler: handler as (...args: never[]) => unknown,
            cls: exported,
          });
        }
      }
    }

    return handlers;
  }

  /**
   * The declared routes, as `METHOD /api/segments`.
   *
   * `@Get()` records the path as `'/'`, so the segments are filtered to the
   * non-empty ones rather than concatenated blindly — otherwise the controller
   * root would render as `/api/leave-types//`.
   */
  function declaredRoutes(only?: readonly string[]): string[] {
    return declaredHandlers(only)
      .map(({ prefix, handler }) => {
        const method = Reflect.getMetadata(METHOD_METADATA, handler) as RequestMethod;
        const routePath = Reflect.getMetadata(PATH_METADATA, handler) as string | undefined;
        const segments = [prefix, routePath ?? '']
          .flatMap((part) => part.split('/'))
          .filter((segment) => segment !== '');
        return `${RequestMethod[method]} /api/${segments.join('/')}`;
      })
      .sort();
  }

  /**
   * Scoped to the directories **U-3** owns. The unit's inventory is its own
   * three routes; later units add their own controllers and their own
   * inventories, and the tree-wide assertions below are the ones that must keep
   * holding across every unit.
   */
  it('exposes exactly the three U-3 routes and no other', () => {
    expect(declaredRoutes(['auth', 'identity', 'leave-types'])).toEqual([
      'GET /api/leave-types',
      'POST /api/auth/login',
      'POST /api/auth/logout',
    ]);
  });

  it('exposes no account-creation, role-change, password-reset or team-assignment route', () => {
    const routes = declaredRoutes().join('\n');

    expect(routes).not.toMatch(/register|signup|sign-up|users?\b|accounts?\b/i);
    expect(routes).not.toMatch(/role/i);
    expect(routes).not.toMatch(/password/i);
    expect(routes).not.toMatch(/team|manager-id|assignment/i);
  });

  it('exposes no refresh and no CSRF endpoint', () => {
    const routes = declaredRoutes().join('\n');

    expect(routes).not.toMatch(/refresh/i);
    expect(routes).not.toMatch(/csrf|xsrf/i);
  });

  it('exposes no leave-type mutation route — C-3 is not a CRUD component', () => {
    const routes = declaredRoutes().filter((route) => route.includes('leave-types'));

    expect(routes).toEqual(['GET /api/leave-types']);
  });

  /**
   * Every authenticated route must declare its role. The guard denies by
   * default, so a route whose `@RequireRole` is removed is not merely
   * unprotected — it is refused for **every** caller, including the ones the
   * route-role map admits. The route-inventory test above would still pass,
   * because the route is still declared.
   */
  it('declares a role on every route the guard protects', () => {
    const undeclared = declaredHandlers()
      .filter(({ handler, cls }) => {
        if (Reflect.getMetadata(IS_PUBLIC, handler) === true) {
          return false;
        }
        const handlerRole = Reflect.getMetadata(REQUIRED_ROLE, handler) as Role[] | undefined;
        const classRole = Reflect.getMetadata(REQUIRED_ROLE, cls) as Role[] | undefined;
        return (handlerRole ?? classRole ?? []).length === 0;
      })
      .map(({ prefix, name }) => `${prefix}.${name}`);

    expect(undeclared).toEqual([]);
  });
});

describe('boundary condition 15 — CORS admits the web origin only', () => {
  const MAIN = readFileSync(join(__dirname, '..', '..', 'src', 'main.ts'), 'utf8');

  /**
   * The executable source only. `main.ts` documents the policy it implements in
   * a comment that *names* `SameSite=None` as the thing it refuses, so an
   * assertion over the raw file would fail against the very comment that states
   * the rule. `main.ts` contains no string literal with `//`, so the strip is safe.
   */
  const CODE = MAIN.replace(/\/\*[\s\S]*?\*\//g, '')
    .split('\n')
    .map((line) => line.replace(/(^|\s)\/\/.*$/, ''))
    .join('\n');

  it('reads the origin from WEB_ORIGIN and never hardcodes one', () => {
    expect(CODE).toContain('process.env.WEB_ORIGIN');
  });

  it('refuses to start when WEB_ORIGIN is unset — no default, no fallback', () => {
    expect(CODE).toMatch(/webOrigin === undefined[\s\S]*?throw new Error/);
  });

  it('admits that one origin with credentials, so the HttpOnly cookie can cross', () => {
    expect(CODE).toContain('origin: webOrigin');
    expect(CODE).toContain('credentials: true');
  });

  it('never admits a wildcard origin on an authenticated endpoint', () => {
    expect(CODE).not.toContain("origin: '*'");
    expect(CODE).not.toContain('origin: "*"');
    expect(CODE).not.toContain('origin: true');
  });

  it('never relaxes the cookie to SameSite=None', () => {
    expect(CODE).not.toContain('SameSite=None');
    expect(COOKIE_FLAGS).not.toContain('SameSite=None');
  });
});
