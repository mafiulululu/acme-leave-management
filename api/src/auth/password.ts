import { randomBytes, scrypt as scryptCallback, timingSafeEqual } from 'node:crypto';

/**
 * The password verifier — Node's built-in `scrypt`, so U-3 adds **no dependency**
 * (plan §6.1).
 *
 * Source: `nfr-requirements.md` §5.1 (SECURITY-12) — *"adaptive hashing"*, with
 * the algorithm explicitly open · `user.entity.ts`'s `password_hash` comment ·
 * `business-rules.md` §1 row 1.
 *
 * **The stored format is self-describing:**
 *
 * ```
 * scrypt$<N>$<r>$<p>$<saltHex>$<hashHex>
 * ```
 *
 * The cost parameters travel with the hash, so the verifier never needs
 * configuration to read a stored value and the cost can be raised later without
 * invalidating an existing row. **The seed, whenever it is authored, must
 * produce this format** — this is a format contract between two units, not a
 * business rule (plan §10).
 *
 * The `N`, `r` and `p` defaults below are Node's own documented scrypt
 * parameters. **No approved source fixes a work factor**, so the cost is
 * configuration, and the default is the library's rather than an invented one.
 */
const scrypt = (
  password: string,
  salt: Buffer,
  keyLength: number,
  options: { N: number; r: number; p: number },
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

const DEFAULT_COST = 16384;
const DEFAULT_BLOCK_SIZE = 8;
const DEFAULT_PARALLELISATION = 1;
const KEY_LENGTH = 64;
const SALT_BYTES = 16;

/** The cost parameters a hash was produced with — carried inside the stored string. */
export interface ScryptCost {
  readonly n: number;
  readonly r: number;
  readonly p: number;
}

/** The cost this process uses for **new** hashes. Existing hashes keep their own. */
export function currentCost(): ScryptCost {
  const raw = process.env.AUTH_HASH_COST;
  const n = raw === undefined || raw.trim() === '' ? DEFAULT_COST : Number(raw);
  if (!Number.isInteger(n) || n < 2) {
    throw new Error(`AUTH_HASH_COST must be a power of two above 1; received "${raw}".`);
  }
  return { n, r: DEFAULT_BLOCK_SIZE, p: DEFAULT_PARALLELISATION };
}

/**
 * Produce the stored hash for a plain-text password.
 *
 * **Used by the seed, not by any endpoint** — no route creates an account
 * (SRS §2.6 · D-P1-19). Exported so the seed and the verifier share one format.
 */
export async function hash(password: string, cost: ScryptCost = currentCost()): Promise<string> {
  const salt = randomBytes(SALT_BYTES);
  const derived = (await scrypt(password, salt, KEY_LENGTH, {
    N: cost.n,
    r: cost.r,
    p: cost.p,
  })) as Buffer;
  return [
    'scrypt',
    cost.n,
    cost.r,
    cost.p,
    salt.toString('hex'),
    derived.toString('hex'),
  ].join('$');
}

/**
 * Verify a plain-text password against a stored hash.
 *
 * Returns `false` for a malformed stored value rather than raising: a row whose
 * hash this build cannot read is a refusal, not a 500, and the caller answers the
 * same 401 it answers for a wrong password — so the endpoint still does not
 * confirm whether the account exists (`business-logic-model.md` §2.1).
 *
 * The comparison is **constant-time**. Comparing the derived keys byte by byte
 * would leak how much of a guess was right.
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

  let expected: Buffer;
  try {
    expected = Buffer.from(hashHex, 'hex');
  } catch {
    return false;
  }
  if (expected.length !== KEY_LENGTH) {
    return false;
  }

  let derived: Buffer;
  try {
    derived = (await scrypt(password, Buffer.from(saltHex, 'hex'), KEY_LENGTH, {
      N: n,
      r,
      p,
    })) as Buffer;
  } catch {
    return false;
  }

  return timingSafeEqual(derived, expected);
}

/**
 * The configuration name the seed reads its cost from. Re-exported so the seed
 * and the verifier cannot drift apart.
 */
export const HASH_COST_ENV = 'AUTH_HASH_COST';
