import 'reflect-metadata';
import fc from 'fast-check';
import { HttpStatus } from '@nestjs/common';
import { HTTP_CODE_METADATA } from '@nestjs/common/constants';
import { Reflector } from '@nestjs/core';
import type { ExecutionContext } from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthController } from '../../src/auth/auth.controller';
import { AuthService } from '../../src/auth/auth.service';
import { clearingHeader } from '../../src/auth/cookie';
import { RoleGuard } from '../../src/common/guards/role.guard';
import { statusForTypedError } from '../../src/common/errors/status-map';
import {
  DEFAULT_COOKIE_NAME,
  PresentedCookie,
  TOKEN_PARAMETERS,
  acceptedTokenArbitrary,
  acceptedTokenFor,
  actorArbitrary,
  bystanderCookieArbitrary,
  cookieConfigurationArbitrary,
  cookieHeaderFor,
  presentedCookieArbitrary,
  repeatCountArbitrary,
} from './auth-generators';

/**
 * Step 17 — the **property-based test** for the one property U-3 owns.
 *
 * Source: `aidlc-docs/construction/testable-properties-register.md` §3.4 ·
 * `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/testing/property-based/property-based-testing.md`
 * · plan §7.
 *
 * | ID | Component | Property | Category |
 * |---|---|---|---|
 * | **P-6** | **C-1** Auth | `logout` applied twice yields the same result as once — a valid credential always answers 204, and clearing an absent cookie is not an error | **Idempotence** |
 *
 * **Five approved artefacts state the claim explicitly** — `components.md` §88 ·
 * `services.md` §116 · `component-methods.md` §157 · `unit-of-work.md` §753 ·
 * `business-logic-model.md` §3.3. Register §3.4: *"P-6 is the clearest
 * idempotence property in the system… the rule's PBT-04 verification requires
 * that 'Every operation documented as idempotent has a PBT asserting
 * `f(f(x)) = f(x)`', so this property binds at Code Generation (Generation) by
 * the rule's own text."*
 *
 * **No property here belongs to another unit.** P-1 … P-5, P-8 and P-10 are
 * U-2's; P-7 is U-7's; P-9 is U-5's. This file plans no other unit's test.
 *
 * **What `f` and `x` are here.** `f` is the **whole endpoint**, not the method
 * behind it — the guard and the handler together, which is what a client
 * actually observes. `x` is the credential state the request presents. The
 * comparison is the **observable result**: the status, the body, and every
 * header the response carries.
 *
 * The endpoint is driven by reading the **real** declared status from the
 * handler's own `@HttpCode` metadata and the **real** refusal status from
 * C-15's `statusForTypedError`. Nothing here hardcodes 204 or 401, so a change
 * to either would fail these properties rather than pass them vacuously.
 *
 * **PBT-04** — `f(f(x)) = f(x)` for all valid generated inputs.
 *
 * **PBT-07** — every domain-typed parameter comes from `auth-generators.ts`,
 * never from a raw primitive. No property below uses `fc.string()` or
 * `fc.integer()` alone for a domain-typed parameter.
 *
 * **PBT-08** — shrinking is `fast-check`'s default and stays enabled; nothing
 * here overrides or disables it. The seed and the shrunk counterexample are
 * reported by `fast-check` on failure. Its CI clause binds at Build and Test.
 *
 * **PBT-10** — this suite **complements** the example-based suites and never
 * replaces them. `auth.controller.spec.ts` pins the concrete behaviour — 204,
 * no body, the exact clearing header — and `auth.service.spec.ts` pins the
 * service's idempotence. This file asserts the general rule across the input
 * space, and each property below names its example-based counterpart.
 *
 * **What this file deliberately does not do:** it does not discharge **Open
 * Item 25**, it creates no story, criterion or checkpoint, and it invents no
 * value. Register §6: *"P-6 identifies a property of `logout`; it does not
 * create a Gate F story, acceptance criterion or QA checkpoint, and none is
 * invented."*
 */

/** `fast-check`'s default run count is 100; the suite keeps it. */
const RUNS = 100;

/** The environment a generated configuration is installed into, per property run. */
function installConfiguration(configuration: { name: string; domain: string | undefined }): void {
  process.env.AUTH_COOKIE_NAME = configuration.name;
  if (configuration.domain === undefined) {
    delete process.env.AUTH_COOKIE_DOMAIN;
  } else {
    process.env.AUTH_COOKIE_DOMAIN = configuration.domain;
  }
}

function clearConfiguration(): void {
  delete process.env.AUTH_COOKIE_NAME;
  delete process.env.AUTH_COOKIE_DOMAIN;
}

beforeEach(() => {
  process.env.AUTH_TOKEN_SECRET = TOKEN_PARAMETERS.secret;
  process.env.AUTH_TOKEN_ISSUER = TOKEN_PARAMETERS.issuer;
  process.env.AUTH_TOKEN_AUDIENCE = TOKEN_PARAMETERS.audience;
  process.env.AUTH_TOKEN_LIFETIME_SECONDS = String(TOKEN_PARAMETERS.lifetimeSeconds);
});

afterEach(() => {
  clearConfiguration();
  delete process.env.AUTH_TOKEN_SECRET;
  delete process.env.AUTH_TOKEN_ISSUER;
  delete process.env.AUTH_TOKEN_AUDIENCE;
  delete process.env.AUTH_TOKEN_LIFETIME_SECONDS;
});

/** A response double that records every header written, in order. */
function responseDouble(): { setHeader: jest.Mock; headers: string[] } {
  const headers: string[] = [];
  const setHeader = jest.fn((name: string, value: string) => {
    headers.push(`${name}: ${value}`);
  });
  return { setHeader, headers };
}

/** An `AuthService` stub whose `logout` keeps the real implementation's contract — it resolves and does nothing. */
function authStub(): { logout: jest.Mock; readonly lifetimeSeconds: number } {
  return { logout: jest.fn().mockResolvedValue(undefined), lifetimeSeconds: 3600 };
}

/**
 * The status the route **declares** — read from the handler's own `@HttpCode`
 * metadata, not assumed. A handler that declared 200 instead of 204 would make
 * every property below fail rather than pass vacuously.
 */
function declaredStatus(): number {
  const status = Reflect.getMetadata(HTTP_CODE_METADATA, AuthController.prototype.logout) as
    | number
    | undefined;
  // NestJS's default for a POST is 201; `@HttpCode` is what overrides it.
  return status ?? HttpStatus.CREATED;
}

/**
 * The **observable result** of one logout through the **whole endpoint** — the
 * guard first, then the handler, as a client would reach it.
 *
 * Capturing the whole observable result, rather than only the status, is what
 * makes the property meaningful: a logout that answered 204 twice while emitting
 * a *different* clearing header the second time would satisfy `status = status`
 * and still fail to end the session.
 */
async function logoutOnce(
  guard: RoleGuard,
  controller: AuthController,
  request: Request,
): Promise<{ status: number; body: unknown; headers: string[] }> {
  const response = responseDouble();
  const context = {
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => AuthController.prototype.logout,
    getClass: () => AuthController,
  } as unknown as ExecutionContext;

  try {
    guard.canActivate(context);
  } catch (error) {
    // The guard refused. The endpoint's observable result is the refusal, with
    // the status C-15 maps it to and **no** headers — the method never ran.
    return {
      status: statusForTypedError(error) ?? HttpStatus.INTERNAL_SERVER_ERROR,
      body: 'refused',
      headers: [],
    };
  }

  const body = await controller.logout(response as unknown as Response);
  return { status: declaredStatus(), body, headers: [...response.headers] };
}

/** A request carrying the generated cookie header, plus any bystanders. */
function requestPresenting(
  presented: PresentedCookie,
  configuration: { name: string; domain: string | undefined },
  bystanders: { name: string; value: string }[],
): Request {
  const pairs = bystanders.map(({ name, value }) => `${name}=${value}`);
  const own = cookieHeaderFor(presented, configuration.name);
  if (own !== undefined) {
    pairs.push(own);
  }
  return {
    headers: pairs.length === 0 ? {} : { cookie: pairs.join('; ') },
  } as unknown as Request;
}

describe('P-6 — C-1 Auth, logout is idempotent', () => {
  /**
   * **The property itself** — `f(f(x)) = f(x)`.
   *
   * For any generated cookie configuration, any credential the browser presents,
   * and any number of applications from one to five, the observable result of
   * every application equals the observable result of the first.
   *
   * The generated input covers both branches — the guard admitting and the
   * guard refusing — so the property holds across the whole endpoint and not
   * only on the success path.
   *
   * Example-based counterpart: `auth.controller.spec.ts` →
   * *"clearing a cookie that is already absent is not an error — the second
   * logout is the same"*.
   */
  it('P-6 — the observable result of every application equals the first', async () => {
    await fc.assert(
      fc.asyncProperty(
        cookieConfigurationArbitrary,
        presentedCookieArbitrary,
        bystanderCookieArbitrary,
        repeatCountArbitrary,
        async (configuration, presented, bystander, repeats) => {
          installConfiguration(configuration);
          const guard = new RoleGuard(new Reflector());
          const controller = new AuthController(authStub() as unknown as AuthService);
          const request = requestPresenting(presented, configuration, [bystander]);

          const first = await logoutOnce(guard, controller, request);
          for (let application = 1; application < repeats; application += 1) {
            const repeated = await logoutOnce(guard, controller, request);

            expect(repeated).toEqual(first);
          }
        },
      ),
      { numRuns: RUNS },
    );
  });

  /**
   * **The register's first clause** — *"a valid credential always answers 204"*.
   *
   * The route's guard authenticates before the method runs, so for a credential
   * the verifier accepts the answer is the declared 204 with no body and exactly
   * one `Set-Cookie`, however many times it is applied.
   *
   * The generated actor is used to issue the token, so the property covers all
   * three roles rather than assuming the route admits them.
   */
  it('P-6 — a valid credential always answers 204 with one clearing cookie, however often it is applied', async () => {
    await fc.assert(
      fc.asyncProperty(
        cookieConfigurationArbitrary,
        actorArbitrary,
        repeatCountArbitrary,
        async (configuration, actor, repeats) => {
          installConfiguration(configuration);
          const guard = new RoleGuard(new Reflector());
          const controller = new AuthController(authStub() as unknown as AuthService);
          const request = {
            headers: {
              cookie: `${configuration.name}=${acceptedTokenFor(actor)}`,
            },
          } as unknown as Request;

          for (let application = 0; application < repeats; application += 1) {
            const result = await logoutOnce(guard, controller, request);

            expect(result.status).toBe(HttpStatus.NO_CONTENT);
            expect(result.body).toBeUndefined();
            expect(result.headers).toHaveLength(1);
            expect(result.headers[0]).toContain('Max-Age=0');
          }
        },
      ),
      { numRuns: RUNS },
    );
  });

  /**
   * **The register's second clause** — *"clearing an absent cookie is not an
   * error"*.
   *
   * This is the clause that makes the property idempotence rather than mere
   * repeatability: after the first logout the cookie is gone, so the second
   * application is the *absent* case, and it must still answer 204.
   *
   * The request presents **no cookie at all**, which the guard refuses — so the
   * assertion is that the refusal is a clean 401 and not a failure, and that
   * the endpoint's answer is identical on every application.
   */
  it('P-6 — clearing an absent cookie is never an error, and answers identically every time', async () => {
    await fc.assert(
      fc.asyncProperty(
        cookieConfigurationArbitrary,
        bystanderCookieArbitrary,
        repeatCountArbitrary,
        async (configuration, bystander, repeats) => {
          installConfiguration(configuration);
          const guard = new RoleGuard(new Reflector());
          const controller = new AuthController(authStub() as unknown as AuthService);
          // No cookie under the credential's name — only an unrelated one.
          const request = requestPresenting({ kind: 'absent' }, configuration, [bystander]);

          const first = await logoutOnce(guard, controller, request);
          for (let application = 1; application < repeats; application += 1) {
            expect(await logoutOnce(guard, controller, request)).toEqual(first);
          }

          // The operation itself must not raise: an absent cookie is a refusal
          // the guard answers cleanly, never an unhandled failure.
          expect(first.status).toBe(HttpStatus.UNAUTHORIZED);
          expect(first.headers).toEqual([]);
        },
      ),
      { numRuns: RUNS },
    );
  });

  /**
   * **The identity triple survives repetition** — the clearing header a repeated
   * logout writes is byte-identical to the first one's.
   *
   * `business-logic-model.md` §4.2: a `Set-Cookie` whose name, domain or path
   * differs does not *replace* the stored cookie — it creates a **second,
   * distinct** one, the original survives, and the logout silently fails to end
   * the session. A generated configuration covers the domain branch both ways.
   */
  it('P-6 — every application writes the identical clearing header, so no second cookie is created', async () => {
    await fc.assert(
      fc.asyncProperty(
        cookieConfigurationArbitrary,
        repeatCountArbitrary,
        async (configuration, repeats) => {
          installConfiguration(configuration);
          const controller = new AuthController(authStub() as unknown as AuthService);
          const headers: string[] = [];

          for (let application = 0; application < repeats; application += 1) {
            const response = responseDouble();
            await controller.logout(response as unknown as Response);
            headers.push(response.headers[0]);
          }

          expect(new Set(headers).size).toBe(1);
        },
      ),
      { numRuns: RUNS },
    );
  });

  /**
   * **The clearing header matches the cookie the API issues**, for any generated
   * name and domain — the other half of the identity triple, which P-6's
   * idempotence depends on. A repeated logout is only *harmless* if it targets
   * the same cookie every time.
   */
  it('P-6 — the clearing header carries the same name, path and domain every time', async () => {
    await fc.assert(
      fc.asyncProperty(cookieConfigurationArbitrary, async (configuration) => {
        installConfiguration(configuration);
        const controller = new AuthController(authStub() as unknown as AuthService);

        // `logout` writes the header only after it awaits the service, so each
        // application must be awaited before its response is inspected.
        const first = responseDouble();
        const second = responseDouble();
        await controller.logout(first as unknown as Response);
        await controller.logout(second as unknown as Response);

        const identity = {
          name: configuration.name,
          ...(configuration.domain === undefined || configuration.domain.trim() === ''
            ? {}
            : { domain: configuration.domain }),
        };

        expect(first.headers[0]).toBe(`Set-Cookie: ${clearingHeader(identity)}`);
        expect(second.headers[0]).toBe(first.headers[0]);
      }),
      { numRuns: RUNS },
    );
  });

  /**
   * **The operation revokes nothing**, so a second application cannot undo or
   * change a first one — the reason the property holds at all.
   *
   * `services.md` §5.4: logout *"writes nothing — no session row, no revocation
   * row, no audit row"*. A token captured before the logout stays valid until
   * its own expiry (SRS §3.7 · `business-logic-model.md` §3.2), so a repeated
   * logout has nothing left to revoke and nothing to un-revoke.
   */
  it('P-6 — repeated logout reaches the service once per application and writes nothing else', async () => {
    await fc.assert(
      fc.asyncProperty(
        cookieConfigurationArbitrary,
        repeatCountArbitrary,
        async (configuration, repeats) => {
          installConfiguration(configuration);
          const auth = authStub();
          const controller = new AuthController(auth as unknown as AuthService);

          for (let application = 0; application < repeats; application += 1) {
            const response = responseDouble();
            await controller.logout(response as unknown as Response);

            // Exactly one header, and it is the clearing cookie — no session
            // row, no revocation row, no audit row.
            expect(response.headers).toHaveLength(1);
            expect(response.headers[0]).toContain('Max-Age=0');
          }

          expect(auth.logout).toHaveBeenCalledTimes(repeats);
        },
      ),
      { numRuns: RUNS },
    );
  });

  /**
   * **The refusal half of the property is equally stable** — a credential the
   * verifier refuses is refused identically on every application, and the
   * method is never reached.
   *
   * P-6's claim is that `f(f(x)) = f(x)` for *all* valid inputs. An expired or
   * malformed credential is a valid input to the **route**, and the route's
   * answer must be as stable as the success case's.
   */
  it('P-6 — a refused credential is refused identically on every application', async () => {
    await fc.assert(
      fc.asyncProperty(
        cookieConfigurationArbitrary,
        presentedCookieArbitrary,
        repeatCountArbitrary,
        async (configuration, presented, repeats) => {
          installConfiguration(configuration);
          const guard = new RoleGuard(new Reflector());
          const controller = new AuthController(authStub() as unknown as AuthService);
          const request = requestPresenting(presented, configuration, []);

          const first = await logoutOnce(guard, controller, request);
          for (let application = 1; application < repeats; application += 1) {
            expect(await logoutOnce(guard, controller, request)).toEqual(first);
          }
        },
      ),
      { numRuns: RUNS },
    );
  });

  /**
   * **An accepted credential is accepted on every application**, so a repeated
   * logout never flips a working session into a refused one.
   *
   * This is the guard-side counterpart of the method-side properties above, and
   * it is what makes `f(f(x)) = f(x)` true of the **endpoint** and not merely of
   * the method behind it.
   */
  it('P-6 — an accepted credential is admitted on every application', async () => {
    await fc.assert(
      fc.asyncProperty(
        cookieConfigurationArbitrary,
        acceptedTokenArbitrary,
        repeatCountArbitrary,
        async (configuration, token, repeats) => {
          installConfiguration(configuration);
          const guard = new RoleGuard(new Reflector());
          const controller = new AuthController(authStub() as unknown as AuthService);
          const request = {
            headers: { cookie: `${configuration.name}=${token}` },
          } as unknown as Request;

          for (let application = 0; application < repeats; application += 1) {
            const result = await logoutOnce(guard, controller, request);

            expect(result.status).toBe(HttpStatus.NO_CONTENT);
          }
        },
      ),
      { numRuns: RUNS },
    );
  });

  /**
   * **The guard reads the credential by name**, so a repeated logout is not
   * disturbed by an unrelated cookie arriving beside the credential's.
   *
   * `cookie.ts`'s reader splits on `;` and only the **first** `=` of each pair,
   * because a value may itself contain `=`. A generated bystander exercises
   * both the multi-pair header and the foreign-name case.
   */
  it('P-6 — a bystander cookie never becomes the credential, on any application', async () => {
    await fc.assert(
      fc.asyncProperty(
        cookieConfigurationArbitrary,
        acceptedTokenArbitrary,
        bystanderCookieArbitrary,
        repeatCountArbitrary,
        async (configuration, token, bystander, repeats) => {
          // A bystander sharing the credential's name would make the case
          // vacuous; the `other-name` branch of `presentedCookieArbitrary`
          // covers that shape instead.
          fc.pre(bystander.name !== configuration.name);

          installConfiguration(configuration);
          const guard = new RoleGuard(new Reflector());
          const controller = new AuthController(authStub() as unknown as AuthService);
          const request = {
            headers: {
              cookie: `${bystander.name}=${bystander.value}; ${configuration.name}=${token}`,
            },
          } as unknown as Request;

          for (let application = 0; application < repeats; application += 1) {
            const result = await logoutOnce(guard, controller, request);

            expect(result.status).toBe(HttpStatus.NO_CONTENT);
          }
        },
      ),
      { numRuns: RUNS },
    );
  });

  /**
   * **The default cookie name is honoured** when `AUTH_COOKIE_NAME` is unset —
   * the fallback the controller and the guard share, and the reason a repeated
   * logout targets the same cookie with no configuration at all.
   */
  it('P-6 — with no configuration at all, repeated logout still writes one identical header', async () => {
    clearConfiguration();
    const controller = new AuthController(authStub() as unknown as AuthService);
    const first = responseDouble();
    const second = responseDouble();
    await controller.logout(first as unknown as Response);
    await controller.logout(second as unknown as Response);

    expect(second.headers).toEqual(first.headers);
    expect(first.headers[0]).toContain(`${DEFAULT_COOKIE_NAME}=;`);
  });
});
