import { UnauthenticatedError } from '../../src/common/errors';
import { Role } from '../../src/domain/roles';
import { issue, verify } from '../../src/auth/token';
import { hash, verify as verifyPassword } from '../../src/auth/password';

const OPTIONS = {
  secret: 'test-secret-value-that-is-long-enough',
  issuer: 'acme-blooms-crm',
  audience: 'acme-blooms-web',
  lifetimeSeconds: 3600,
};

const ACCOUNT = { id: 'user-1', role: Role.OWNER, name: 'Nusrat' };

describe('access token', () => {
  it('issues a token that verifies back to the same claims', () => {
    const now = new Date('2026-12-18T10:00:00.000Z');
    const { token, expiresAt } = issue(ACCOUNT, OPTIONS, now);
    const claims = verify(token, OPTIONS, now);

    expect(claims.sub).toBe(ACCOUNT.id);
    expect(claims.role).toBe(ACCOUNT.role);
    expect(claims.name).toBe(ACCOUNT.name);
    expect(claims.iss).toBe(OPTIONS.issuer);
    expect(claims.aud).toBe(OPTIONS.audience);
    expect(expiresAt.getTime()).toBe(now.getTime() + 3600 * 1000);
  });

  it('refuses a tampered payload', () => {
    const { token } = issue(ACCOUNT, OPTIONS);
    const [header, , signature] = token.split('.');
    const forged = Buffer.from(
      JSON.stringify({ sub: 'someone-else', role: Role.OWNER, exp: 9_999_999_999 }),
    ).toString('base64url');

    expect(() => verify(`${header}.${forged}.${signature}`, OPTIONS)).toThrow(
      UnauthenticatedError,
    );
  });

  it('refuses a token signed with another secret', () => {
    const { token } = issue(ACCOUNT, OPTIONS);
    expect(() => verify(token, { ...OPTIONS, secret: 'a-different-secret' })).toThrow(
      UnauthenticatedError,
    );
  });

  it('refuses an expired token', () => {
    const issuedAt = new Date('2026-12-18T10:00:00.000Z');
    const { token } = issue(ACCOUNT, OPTIONS, issuedAt);
    const later = new Date(issuedAt.getTime() + 3601 * 1000);

    expect(() => verify(token, OPTIONS, later)).toThrow(/expired/i);
  });

  it('refuses a token issued for another audience or issuer', () => {
    const { token } = issue(ACCOUNT, OPTIONS);
    expect(() => verify(token, { ...OPTIONS, audience: 'someone-else' })).toThrow(
      UnauthenticatedError,
    );
    expect(() => verify(token, { ...OPTIONS, issuer: 'someone-else' })).toThrow(
      UnauthenticatedError,
    );
  });

  it('refuses a malformed token', () => {
    for (const value of ['', 'not-a-token', 'a.b', 'a.b.c.d']) {
      expect(() => verify(value, OPTIONS)).toThrow(UnauthenticatedError);
    }
  });

  it('refuses an unsigned `alg: none` token', () => {
    const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
    const claims = Buffer.from(
      JSON.stringify({ sub: 'x', role: Role.OWNER, name: 'X', exp: 9_999_999_999 }),
    ).toString('base64url');

    expect(() => verify(`${header}.${claims}.`, OPTIONS)).toThrow(UnauthenticatedError);
  });

  it('refuses a role that is not one of the two', () => {
    const { token } = issue({ ...ACCOUNT, role: 'ADMIN' as Role }, OPTIONS);
    expect(() => verify(token, OPTIONS)).toThrow(UnauthenticatedError);
  });
});

describe('password hashing', () => {
  it('verifies the right password', async () => {
    const stored = await hash('correct horse battery staple');
    expect(await verifyPassword('correct horse battery staple', stored)).toBe(true);
  });

  it('refuses the wrong password', async () => {
    const stored = await hash('correct horse battery staple');
    expect(await verifyPassword('something else', stored)).toBe(false);
  });

  it('salts, so the same password hashes differently every time', async () => {
    const first = await hash('same password');
    const second = await hash('same password');
    expect(first).not.toBe(second);
    expect(await verifyPassword('same password', first)).toBe(true);
    expect(await verifyPassword('same password', second)).toBe(true);
  });

  it('reads a malformed stored hash as a refusal, not a crash', async () => {
    for (const stored of ['', 'plaintext', 'scrypt$1$2', 'bcrypt$x$y$z$w$v']) {
      expect(await verifyPassword('anything', stored)).toBe(false);
    }
  });
});
