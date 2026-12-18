import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';

/**
 * Password hashing with Node's built-in scrypt — no dependency, no native build.
 *
 * The stored format is self-describing:
 *
 *   scrypt$<N>$<r>$<p>$<saltHex>$<hashHex>
 *
 * The cost parameters travel with the hash, so raising the cost later does not
 * invalidate existing rows.
 */

const KEY_LENGTH = 64;
const SALT_BYTES = 16;

export interface ScryptCost {
  readonly n: number;
  readonly r: number;
  readonly p: number;
}

const DEFAULT_COST: ScryptCost = { n: 16384, r: 8, p: 1 };

const scrypt = (
  password: string,
  salt: Buffer,
  keyLength: number,
  options: ScryptCost,
): Promise<Buffer> =>
  new Promise((resolve, reject) => {
    scryptCallback(password, salt, keyLength, options, (error, derivedKey) => {
      if (error !== null) {
        reject(error);
        return;
      }
      resolve(derivedKey);
    });
  });

export async function hash(password: string, cost: ScryptCost = DEFAULT_COST): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const derived = await scrypt(password, salt, KEY_LENGTH, cost);
  return ['scrypt', cost.n, cost.r, cost.p, salt.toString('hex'), derived.toString('hex')].join(
    '$',
  );
}

/**
 * Verify a password against a stored hash.
 *
 * Returns `false` for a malformed stored value rather than throwing: an
 * unreadable row is a refusal, not a 500, and it answers the same 401 as a
 * wrong password so the endpoint never confirms whether an account exists.
 */
export async function verify(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length !== 6 || parts[0] !== 'scrypt') {
    return false;
  }
  const [, rawN, rawR, rawP, saltHex, hashHex] = parts;
  const n = Number(rawN);
  const r = Number(rawR);
  const p = Number(rawP);
  if (!Number.isInteger(n) || !Number.isInteger(r) || !Number.isInteger(p)) {
    return false;
  }

  const expected = Buffer.from(hashHex, 'hex');
  if (expected.length !== KEY_LENGTH) {
    return false;
  }

  const derived = await scrypt(password, Buffer.from(saltHex, 'hex'), KEY_LENGTH, { n, r, p });
  return timingSafeEqual(derived, expected);
}
