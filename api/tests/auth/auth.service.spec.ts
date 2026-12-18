import { User } from '../../src/persistence/user.entity';
import { Role } from '../../src/persistence/enums';
import { AuthService, SignInCredentials } from '../../src/auth/auth.service';
import { UnauthenticatedError } from '../../src/common/errors/domain-errors';
import { hash } from '../../src/auth/password';

/**
 * Step 3 — Business Logic Unit Testing for **S-1 `AuthService`**.
 *
 * Source: `business-logic-model.md` §2, §3 · `business-rules.md` §1 rows 1–5,
 * 14 · `domain-entities.md` §2 · `services.md` §4.1 ·
 * `aidlc-docs/construction/plans/u-3-access-and-accounts-code-generation-plan.md`
 * §1.5.
 *
 * These are U-3's **own** unit tests. They are **additional to** the 261
 * numbered checkpoint rows, which belong to U-9 (`unit-of-work.md` §6.2).
 *
 * No database is reached — `UserRepository` is a stub whose `findByEmail` is the
 * only method the service calls.
 */

/** The configuration every suite below runs against. None of it is a real secret. */
const CONFIGURATION = {
  AUTH_TOKEN_SECRET: 'unit-test-secret-not-a-real-credential',
  AUTH_TOKEN_ISSUER: 'https://leave.acme.test',
  AUTH_TOKEN_AUDIENCE: 'https://leave.acme.test/api',
  AUTH_TOKEN_LIFETIME_SECONDS: '3600',
};

beforeEach(() => {
  Object.assign(process.env, CONFIGURATION);
  delete process.env.AUTH_RATE_LIMIT_THRESHOLD;
  delete process.env.AUTH_RATE_LIMIT_WINDOW_SECONDS;
});

afterEach(() => {
  for (const name of Object.keys(CONFIGURATION)) {
    delete process.env[name];
  }
});

/** A `User` row as the repository returns it. */
function account(overrides: Partial<User> = {}): User {
  return new User({
    id: '11111111-1111-4111-8111-111111111111',
    email: 'employee@acme.test',
    passwordHash: 'unused',
    fullName: 'Rina Akter',
    role: Role.EMPLOYEE,
    managerId: null,
    isActive: true,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    ...overrides,
  });
}

/** A `UserRepository` stub exposing only `findByEmail`, the one method S-1 calls. */
function repositoryReturning(user: User | null): { findByEmail: jest.Mock } {
  return { findByEmail: jest.fn().mockResolvedValue(user) };
}

const CREDENTIALS: SignInCredentials = {
  email: 'employee@acme.test',
  password: 'correct-horse-battery',
};

describe('boundary condition 1 — the role is read from the account record only', () => {
  it.each([
    [Role.EMPLOYEE, 'EMPLOYEE'],
    [Role.MANAGER, 'MANAGER'],
    [Role.HR_OFFICER, 'HR_OFFICER'],
  ])('returns the account role %s, never a requested one', async (role, expected) => {
    const users = repositoryReturning(
      account({ role, passwordHash: await hash(CREDENTIALS.password) }),
    );

    const result = await new AuthService(users as never).signIn(CREDENTIALS);

    expect(result.user.role).toBe(expected);
  });

  it('accepts no role parameter — the credentials type declares only email and password', () => {
    const credentials: SignInCredentials = { email: 'a@acme.test', password: 'p' };

    expect(Object.keys(credentials).sort()).toEqual(['email', 'password']);
  });

  it('reads the account by email through UserRepository.findByEmail', async () => {
    const users = repositoryReturning(account({ passwordHash: await hash(CREDENTIALS.password) }));

    await new AuthService(users as never).signIn(CREDENTIALS);

    expect(users.findByEmail).toHaveBeenCalledWith(CREDENTIALS.email);
  });
});

describe('boundary condition 2 — bad credentials and an inactive account answer the same 401', () => {
  it('refuses a wrong password with UnauthenticatedError', async () => {
    const users = repositoryReturning(account({ passwordHash: await hash('a-different-password') }));

    await expect(new AuthService(users as never).signIn(CREDENTIALS)).rejects.toBeInstanceOf(
      UnauthenticatedError,
    );
  });

  it('refuses an unknown email with the same error and the same message', async () => {
    const users = repositoryReturning(null);

    await expect(new AuthService(users as never).signIn(CREDENTIALS)).rejects.toThrow(
      'The email or password is not correct.',
    );
  });

  it('refuses an inactive account with the same error and the same message', async () => {
    const users = repositoryReturning(
      account({ isActive: false, passwordHash: await hash(CREDENTIALS.password) }),
    );

    await expect(new AuthService(users as never).signIn(CREDENTIALS)).rejects.toThrow(
      'The email or password is not correct.',
    );
  });

  it('makes the three refusals indistinguishable — same class, same code, same message', async () => {
    const wrongPassword = new AuthService(
      repositoryReturning(account({ passwordHash: await hash('a-different-password') })) as never,
    );
    const unknownEmail = new AuthService(repositoryReturning(null) as never);
    const inactive = new AuthService(
      repositoryReturning(
        account({ isActive: false, passwordHash: await hash(CREDENTIALS.password) }),
      ) as never,
    );

    const refusals = await Promise.all(
      [wrongPassword, unknownEmail, inactive].map(async (service) => {
        try {
          await service.signIn(CREDENTIALS);
          return 'signed in';
        } catch (error) {
          return `${(error as Error).constructor.name}|${(error as UnauthenticatedError).code}|${(error as Error).message}`;
        }
      }),
    );

    expect(new Set(refusals).size).toBe(1);
    expect(refusals[0]).toBe(
      'UnauthenticatedError|UNAUTHENTICATED|The email or password is not correct.',
    );
  });
});

describe('boundary condition 3 — the inactive block is complete and unconditional', () => {
  it('refuses an inactive account even when the password is correct', async () => {
    const users = repositoryReturning(
      account({ isActive: false, passwordHash: await hash(CREDENTIALS.password) }),
    );

    await expect(new AuthService(users as never).signIn(CREDENTIALS)).rejects.toBeInstanceOf(
      UnauthenticatedError,
    );
  });

  it('issues no token on either refusal', async () => {
    const inactive = new AuthService(
      repositoryReturning(
        account({ isActive: false, passwordHash: await hash(CREDENTIALS.password) }),
      ) as never,
    );
    const wrongPassword = new AuthService(
      repositoryReturning(account({ passwordHash: await hash('a-different-password') })) as never,
    );

    for (const service of [inactive, wrongPassword]) {
      await expect(service.signIn(CREDENTIALS)).rejects.toBeInstanceOf(UnauthenticatedError);
    }
  });

  it('checks the credential before is_active, so an inactive account with a wrong password answers identically', async () => {
    const users = repositoryReturning(
      account({ isActive: false, passwordHash: await hash('a-different-password') }),
    );

    await expect(new AuthService(users as never).signIn(CREDENTIALS)).rejects.toThrow(
      'The email or password is not correct.',
    );
  });
});

describe('boundary condition 5 — the token carries the account identity and role', () => {
  it('returns the SignInResult shape component-methods.md §2.2 names', async () => {
    const users = repositoryReturning(account({ passwordHash: await hash(CREDENTIALS.password) }));

    const result = await new AuthService(users as never).signIn(CREDENTIALS);

    expect(Object.keys(result).sort()).toEqual(['expiresAt', 'token', 'user']);
    expect(Object.keys(result.user).sort()).toEqual(['fullName', 'id', 'role']);
    expect(result.user.id).toBe('11111111-1111-4111-8111-111111111111');
    expect(result.user.fullName).toBe('Rina Akter');
    expect(result.token.split('.')).toHaveLength(3);
    expect(result.expiresAt).toBeInstanceOf(Date);
  });

  it('sets expiresAt to the configured lifetime, so the cookie Max-Age can equal it', async () => {
    const users = repositoryReturning(account({ passwordHash: await hash(CREDENTIALS.password) }));
    const service = new AuthService(users as never);

    const before = Date.now();
    const result = await service.signIn(CREDENTIALS);
    const after = Date.now();

    // `iat` is whole seconds, so the expiry lands on a second boundary and may
    // sit up to 999 ms before `before`. The window is widened by one second.
    expect(result.expiresAt.getTime()).toBeGreaterThanOrEqual(before + 3600 * 1000 - 1000);
    expect(result.expiresAt.getTime()).toBeLessThanOrEqual(after + 3600 * 1000);
    expect(service.lifetimeSeconds).toBe(3600);
  });

  it('never leaks the password hash into the result', async () => {
    const users = repositoryReturning(account({ passwordHash: await hash(CREDENTIALS.password) }));

    const result = await new AuthService(users as never).signIn(CREDENTIALS);

    expect(JSON.stringify(result)).not.toContain('scrypt$');
  });
});

describe('logout — what it deliberately does not do', () => {
  it('resolves without reading or writing anything', async () => {
    const users = repositoryReturning(account());

    await expect(new AuthService(users as never).logout()).resolves.toBeUndefined();
    expect(users.findByEmail).not.toHaveBeenCalled();
  });

  it('takes no argument — the approved signature is logout()', () => {
    expect(AuthService.prototype.logout.length).toBe(0);
  });

  it('performs no is_active check — an inactive account may still log out', async () => {
    const users = repositoryReturning(account({ isActive: false }));

    await expect(new AuthService(users as never).logout()).resolves.toBeUndefined();
    expect(users.findByEmail).not.toHaveBeenCalled();
  });

  it('is idempotent — a second call resolves the same way', async () => {
    const service = new AuthService(repositoryReturning(account()) as never);

    await expect(service.logout()).resolves.toBeUndefined();
    await expect(service.logout()).resolves.toBeUndefined();
  });
});

describe('boundary condition 14 — rate limiting on sign-in', () => {
  it('is inert when the threshold and window are unconfigured, because no approved source fixes them', async () => {
    const users = repositoryReturning(account({ passwordHash: await hash(CREDENTIALS.password) }));
    const service = new AuthService(users as never);

    // Twelve attempts is far past any threshold a deployment would plausibly
    // configure; the point is that an unconfigured limiter never refuses.
    for (let attempt = 0; attempt < 12; attempt += 1) {
      await expect(service.signIn(CREDENTIALS)).resolves.toBeDefined();
    }
  });

  it('refuses with the same 401 once the configured threshold is exceeded', async () => {
    process.env.AUTH_RATE_LIMIT_THRESHOLD = '3';
    process.env.AUTH_RATE_LIMIT_WINDOW_SECONDS = '60';
    const users = repositoryReturning(account({ passwordHash: await hash('a-different-password') }));
    const service = new AuthService(users as never);

    for (let attempt = 0; attempt < 3; attempt += 1) {
      await expect(service.signIn(CREDENTIALS)).rejects.toBeInstanceOf(UnauthenticatedError);
    }
    // The fourth attempt is over the threshold. It answers the same refusal and
    // never reaches the account lookup, so it cannot confirm whether the email exists.
    users.findByEmail.mockClear();
    await expect(service.signIn(CREDENTIALS)).rejects.toThrow(
      'The email or password is not correct.',
    );
    expect(users.findByEmail).not.toHaveBeenCalled();
  });

  it('resets the counter after a successful sign-in', async () => {
    process.env.AUTH_RATE_LIMIT_THRESHOLD = '2';
    process.env.AUTH_RATE_LIMIT_WINDOW_SECONDS = '60';
    const users = repositoryReturning(account({ passwordHash: await hash(CREDENTIALS.password) }));
    const service = new AuthService(users as never);

    await expect(service.signIn(CREDENTIALS)).resolves.toBeDefined();
    await expect(service.signIn(CREDENTIALS)).resolves.toBeDefined();
    await expect(service.signIn(CREDENTIALS)).resolves.toBeDefined();
  });
});

describe('the open parameters U-3 refuses to invent', () => {
  it('refuses to construct without a token secret — no default credential', () => {
    delete process.env.AUTH_TOKEN_SECRET;

    expect(() => new AuthService(repositoryReturning(account()) as never)).toThrow(
      /AUTH_TOKEN_SECRET is not set/,
    );
  });

  it('refuses to construct without a token lifetime', () => {
    delete process.env.AUTH_TOKEN_LIFETIME_SECONDS;

    expect(() => new AuthService(repositoryReturning(account()) as never)).toThrow(
      /AUTH_TOKEN_LIFETIME_SECONDS is not set/,
    );
  });

  it('refuses to construct without an issuer or an audience — both are validated', () => {
    delete process.env.AUTH_TOKEN_ISSUER;
    expect(() => new AuthService(repositoryReturning(account()) as never)).toThrow(
      /AUTH_TOKEN_ISSUER is not set/,
    );

    process.env.AUTH_TOKEN_ISSUER = CONFIGURATION.AUTH_TOKEN_ISSUER;
    delete process.env.AUTH_TOKEN_AUDIENCE;
    expect(() => new AuthService(repositoryReturning(account()) as never)).toThrow(
      /AUTH_TOKEN_AUDIENCE is not set/,
    );
  });
});
