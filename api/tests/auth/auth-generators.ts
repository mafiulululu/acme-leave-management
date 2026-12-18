import fc from 'fast-check';
import { issue } from '../../src/auth/token';
import { Role } from '../../src/persistence/enums';
import type { Actor, UserId } from '../../src/persistence/shared-types';

/**
 * Step 17 — the **domain-specific generators** U-3 owes under **PBT-07**.
 *
 * **PBT-07** — *"Property-based tests MUST use domain-specific generators that
 * produce realistic, structured inputs — not just primitive types."* Its
 * verification requires that *"no PBT uses only raw primitive generators for
 * domain-typed parameters"*, that *"custom generators exist for domain objects
 * used in PBT"*, that *"generators respect documented business constraints"*,
 * and that *"generator definitions are centralized and reusable where multiple
 * tests share the same domain types"*.
 *
 * **This file is that central, reusable place**, following U-2's
 * `tests/domain/generators.ts`. It is **not** a `*.spec.ts`, so the Jest
 * `testRegex` (`tests/.*\.spec\.ts$`) does not collect it as a suite.
 *
 * The domain types U-3's one property ranges over:
 *
 * | Type | The constraint the generator must respect |
 * |---|---|
 * | `CookieConfiguration` | The identity triple is **(name, domain, path)**; `Path` is fixed at `/api` and is **not** generated. The name is an RFC 6265 token; the domain is a host, blank, or absent |
 * | `PresentedCookie` | What the browser actually sends on the request — absent, present, empty, stale, malformed, or a cookie under a different name |
 * | `Actor` | `{ id, role }` with the role one of the three authorised roles |
 * | `Credential` | A token the verifier **accepts**, or one it **refuses** — the two branches the route can take |
 *
 * **Edge case inclusion** — PBT-07 says generators SHOULD include boundary
 * values alongside normal ones. Each generator below carries its boundaries: a
 * single-character cookie name, an absent domain, a blank domain, a
 * whitespace-only domain, an empty cookie value, a single-label host.
 */

/** RFC 6265 `token` characters — a cookie name may contain no separator and no space. */
const TOKEN_CHARACTERS = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-'.split('');

/** The cookie name the API issues when `AUTH_COOKIE_NAME` is unset. */
export const DEFAULT_COOKIE_NAME = 'access_token';

/**
 * A cookie name. **Edge cases:** a single character at the lower bound, and
 * `access_token` — the default the controller falls back to.
 */
export const cookieNameArbitrary: fc.Arbitrary<string> = fc.oneof(
  fc.stringOf(fc.constantFrom(...TOKEN_CHARACTERS), { minLength: 1, maxLength: 24 }),
  fc.constant(DEFAULT_COOKIE_NAME),
  fc.constant('a'),
);

/** A host label — DNS characters only. */
const labelArbitrary = fc.stringOf(
  fc.constantFrom(...'abcdefghijklmnopqrstuvwxyz0123456789-'.split('')),
  { minLength: 1, maxLength: 12 },
);

/**
 * A host. **Edge cases:** a single label (`localhost`), a three-label name, and
 * the literal the deployment examples use.
 */
export const hostArbitrary: fc.Arbitrary<string> = fc.oneof(
  labelArbitrary,
  fc.tuple(labelArbitrary, labelArbitrary).map(([first, second]) => `${first}.${second}`),
  fc
    .tuple(labelArbitrary, labelArbitrary, labelArbitrary)
    .map(([first, second, third]) => `${first}.${second}.${third}`),
  fc.constant('localhost'),
  fc.constant('leave.acme.test'),
);

/**
 * The **configuration** the controller reads — not the identity it builds.
 *
 * Generating the environment values rather than the built `CookieIdentity` is
 * what lets the property exercise the controller's own blank-domain branch: a
 * blank or whitespace-only `AUTH_COOKIE_DOMAIN` means **no** `Domain` attribute
 * is written, and the generator must be able to produce that input.
 */
export interface CookieConfiguration {
  readonly name: string;
  readonly domain: string | undefined;
}

export const cookieConfigurationArbitrary: fc.Arbitrary<CookieConfiguration> = fc
  .tuple(
    cookieNameArbitrary,
    fc.oneof(
      fc.constant(undefined),
      fc.constant(''),
      fc.constant('   '),
      hostArbitrary,
    ),
  )
  .map(([name, domain]) => ({ name, domain }));

/** A uuid-shaped `UserId` — `application-design.md` §4.1 fixes every primary key as `uuid`. */
export const userIdArbitrary: fc.Arbitrary<UserId> = fc.uuid();

/** An `Actor` — `{ id, role }` with the role one of the three, never a fourth. */
export const actorArbitrary: fc.Arbitrary<Actor> = fc
  .tuple(userIdArbitrary, fc.constantFrom(Role.EMPLOYEE, Role.MANAGER, Role.HR_OFFICER))
  .map(([id, role]) => ({ id, role }));

/** The signing parameters the suite issues real tokens with. None is a real secret. */
export const TOKEN_PARAMETERS = {
  secret: 'property-test-secret-not-a-real-credential',
  issuer: 'https://leave.acme.test',
  audience: 'https://leave.acme.test/api',
  lifetimeSeconds: 3600,
} as const;

/** A token the verifier **accepts** — issued by the real `issue`, never fabricated. */
export const acceptedTokenArbitrary: fc.Arbitrary<string> = fc
  .tuple(userIdArbitrary, fc.constantFrom(Role.EMPLOYEE, Role.MANAGER, Role.HR_OFFICER))
  .map(([id, role]) => issue({ id, role, fullName: 'Property Test' }, TOKEN_PARAMETERS).token);

/**
 * A token the verifier accepts **for a given actor**.
 *
 * `acceptedTokenArbitrary` draws its own id and role, so a property that needs
 * the credential to correspond to an actor it also generated must issue the
 * token *from* that actor — otherwise the two are unrelated and the property
 * asserts nothing about the role.
 */
export function acceptedTokenFor(actor: Actor): string {
  return issue({ id: actor.id, role: actor.role, fullName: 'Property Test' }, TOKEN_PARAMETERS).token;
}

/** A token the verifier **refuses** — expired, and therefore refused on the `exp` check alone. */
export const expiredTokenArbitrary: fc.Arbitrary<string> = fc
  .tuple(userIdArbitrary, fc.constantFrom(Role.EMPLOYEE, Role.MANAGER, Role.HR_OFFICER))
  .map(([id, role]) =>
    issue(
      { id, role, fullName: 'Property Test' },
      { ...TOKEN_PARAMETERS, lifetimeSeconds: -10 },
    ).token,
  );

/** A string that is not a token at all — the malformed-credential boundary. */
export const malformedTokenArbitrary: fc.Arbitrary<string> = fc.oneof(
  fc.constant(''),
  fc.constant('not-a-token'),
  fc.constant('a.b'),
  fc.constant('a.b.c.d'),
  fc.stringOf(fc.constantFrom(...'abcXYZ0123.-_'.split('')), { minLength: 1, maxLength: 40 }),
);

/**
 * What the browser actually sends under the credential cookie's name.
 *
 * This is the input space P-6's second clause ranges over — *"clearing an
 * absent cookie is not an error"*. The register's own wording fixes the cases
 * that matter: **absent**, **present**, and the boundaries either side of them.
 */
export type PresentedCookie =
  | { readonly kind: 'absent' }
  | { readonly kind: 'empty' }
  | { readonly kind: 'accepted'; readonly value: string }
  | { readonly kind: 'expired'; readonly value: string }
  | { readonly kind: 'malformed'; readonly value: string }
  | { readonly kind: 'other-name'; readonly otherName: string; readonly value: string };

export const presentedCookieArbitrary: fc.Arbitrary<PresentedCookie> = fc.oneof(
  fc.constant<PresentedCookie>({ kind: 'absent' }),
  fc.constant<PresentedCookie>({ kind: 'empty' }),
  acceptedTokenArbitrary.map((value): PresentedCookie => ({ kind: 'accepted', value })),
  expiredTokenArbitrary.map((value): PresentedCookie => ({ kind: 'expired', value })),
  malformedTokenArbitrary.map((value): PresentedCookie => ({ kind: 'malformed', value })),
  fc
    .tuple(cookieNameArbitrary, acceptedTokenArbitrary)
    .map(([otherName, value]): PresentedCookie => ({ kind: 'other-name', otherName, value })),
);

/**
 * The `Cookie` request header for a presented cookie, or `undefined` when none
 * is sent. A cookie under a **different** name is still a header — the point of
 * that case is that the reader must not mistake it for the credential.
 */
export function cookieHeaderFor(
  presented: PresentedCookie,
  credentialName: string,
): string | undefined {
  switch (presented.kind) {
    case 'absent':
      return undefined;
    case 'empty':
      return `${credentialName}=`;
    case 'accepted':
    case 'expired':
    case 'malformed':
      return `${credentialName}=${presented.value}`;
    case 'other-name':
      return `${presented.otherName}=${presented.value}`;
  }
}

/**
 * An **unrelated** cookie, so the header carries more than one pair. The reader
 * must pick the credential by name and ignore the rest.
 */
export const bystanderCookieArbitrary: fc.Arbitrary<{ name: string; value: string }> = fc
  .tuple(cookieNameArbitrary, fc.stringOf(fc.constantFrom(...'abcXYZ0123'.split('')), { minLength: 1, maxLength: 12 }))
  .map(([name, value]) => ({ name, value }));

/**
 * How many times the operation is applied. **PBT-04** requires `f(f(x)) = f(x)`;
 * the register's *"applied twice"* is the minimum, so the generator reaches past
 * it while keeping one application at the lower bound — a single application is
 * the `f(x)` the comparison is made against.
 */
export const repeatCountArbitrary: fc.Arbitrary<number> = fc.integer({ min: 1, max: 5 });
