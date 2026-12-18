import { randomUUID } from 'node:crypto';
import { createRequire } from 'node:module';
import { hash } from '../auth/password';
import {
  SEED_DEMO_PASSWORD,
  SEED_LEAVE_TYPES,
  SEED_TEMPLATES,
  SEED_USERS,
  type SeedPasswordKind,
} from './seed-data';

/**
 * The seed runner — `aidlc-docs/construction/u-1-foundations-and-data-access/
 * functional-design/business-logic-model.md` §7.
 *
 * Creates the three leave types, the one HR officer, the eight managers, the
 * demo employees with the fixed manager tree, the three demo login accounts
 * (`manager@gmail.com`, `employee@gmail.com`, `hr@gmail.com` — README "Demo
 * Login Credentials"), the opening balance rows (Annual 10, Sick 10, Casual 5,
 * `used_days = 0`) for the current and the next calendar year, and the `en`/`bn`
 * generic templates.
 *
 * **Passwords are read from local environment configuration and hashed before
 * insert** (D-P1-19 · SECURITY-12 · NFR-05): `SEED_PASSWORD_HR_OFFICER`,
 * `SEED_PASSWORD_MANAGER`, `SEED_PASSWORD_EMPLOYEE`. None has a default; the
 * runner refuses to start without them. The three demo accounts share the
 * published demo password (`SEED_DEMO_PASSWORD`) — still hashed through the
 * same `hash()`; no password is ever stored or logged in plain text.
 *
 * **Re-runnable and non-destructive**: every insert is conditional on the row
 * not existing already (`ON CONFLICT ... DO NOTHING` on the storage
 * constraints), so a second run adds nothing and overwrites nothing — an
 * existing balance's `used_days` is never reset.
 *
 * **No leave request is seeded** — in particular none from the top manager
 * (D-P1-39). The database connection comes from `DATABASE_URL`, the same
 * variable the api process reads.
 *
 * Run with `npm run seed` after `npm run build` (or `node dist/seed/seed.js`).
 */

interface QueryResult {
  readonly rows: ReadonlyArray<Record<string, unknown>>;
}

interface PgClient {
  connect(): Promise<void>;
  query(text: string, values?: readonly unknown[]): Promise<QueryResult>;
  end(): Promise<void>;
}

interface PgModule {
  readonly Client: new (config: { readonly connectionString: string }) => PgClient;
}

/** `pg` ships no TypeScript types; this is the narrow surface the runner uses. */
const { Client } = createRequire(__filename)('pg') as PgModule;

/** The password kinds whose value comes from local environment configuration. */
type EnvPasswordKind = Exclude<SeedPasswordKind, 'demo'>;

const PASSWORD_ENV: Readonly<Record<EnvPasswordKind, string>> = {
  hrOfficer: 'SEED_PASSWORD_HR_OFFICER',
  manager: 'SEED_PASSWORD_MANAGER',
  employee: 'SEED_PASSWORD_EMPLOYEE',
};

/**
 * The plain-text password for a seed account, before hashing.
 *
 * The three `@acme.example` account kinds read their password from local
 * environment configuration (no default). The `demo` kind is the three demo
 * accounts' shared password — deliberately public (README "Demo Login
 * Credentials") — and is still hashed through the same `hash()` so no plaintext
 * value is ever stored.
 */
function passwordFor(kind: SeedPasswordKind): string {
  if (kind === 'demo') {
    return SEED_DEMO_PASSWORD;
  }
  return requirePassword(kind);
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (value === undefined || value.trim() === '') {
    throw new Error(
      `${name} is not set. The seed reads its passwords from local environment configuration and has no default (SECURITY-09 · D-P1-19).`,
    );
  }
  return value;
}

function requirePassword(kind: EnvPasswordKind): string {
  const name = PASSWORD_ENV[kind];
  const value = requireEnv(name);
  if (value.length < 8) {
    throw new Error(
      `${name} must be at least 8 characters — the minimum password length at creation (SRS §3.1).`,
    );
  }
  return value;
}

function idOf(result: QueryResult, column = 'id'): string {
  const row = result.rows[0];
  if (row === undefined || typeof row[column] !== 'string') {
    throw new Error(`The seed expected a row with a string ${column} and found none.`);
  }
  return row[column] as string;
}

async function seedLeaveTypes(client: PgClient): Promise<Map<string, string>> {
  const ids = new Map<string, string>();
  for (const type of SEED_LEAVE_TYPES) {
    const existing = await client.query('SELECT id FROM leave_types WHERE code = $1', [type.code]);
    if (existing.rows.length > 0) {
      ids.set(type.code, idOf(existing));
      continue;
    }
    const inserted = await client.query(
      'INSERT INTO leave_types (id, code, name_en, name_bn) VALUES ($1, $2, $3, $4) ON CONFLICT (code) DO NOTHING RETURNING id',
      [randomUUID(), type.code, type.nameEn, type.nameBn],
    );
    if (inserted.rows.length > 0) {
      ids.set(type.code, idOf(inserted));
    } else {
      const row = await client.query('SELECT id FROM leave_types WHERE code = $1', [type.code]);
      ids.set(type.code, idOf(row));
    }
  }
  return ids;
}

async function seedUsers(
  client: PgClient,
  passwordHashes: Readonly<Record<SeedPasswordKind, string>>,
): Promise<number> {
  const ids = new Map<string, string>();
  let inserted = 0;

  for (const user of SEED_USERS) {
    const existing = await client.query('SELECT id FROM users WHERE email = $1', [user.email]);
    if (existing.rows.length > 0) {
      ids.set(user.key, idOf(existing));
      continue;
    }

    let managerId: string | null = null;
    if (user.managerKey !== null) {
      const resolved = ids.get(user.managerKey);
      if (resolved === undefined) {
        throw new Error(
          `The seed lists "${user.key}" before its manager "${user.managerKey}" — parent must precede child.`,
        );
      }
      managerId = resolved;
    }

    const id = randomUUID();
    await client.query(
      [
        'INSERT INTO users (id, email, password_hash, full_name, role, manager_id, is_active, created_at)',
        'VALUES ($1, $2, $3, $4, $5, $6, true, $7)',
        'ON CONFLICT (email) DO NOTHING',
      ].join(' '),
      [id, user.email, passwordHashes[user.password], user.fullName, user.role, managerId, new Date()],
    );
    const row = await client.query('SELECT id FROM users WHERE email = $1', [user.email]);
    ids.set(user.key, idOf(row));
    inserted += 1;
  }

  return inserted;
}

/**
 * Opening balances for every account that can hold leave — every EMPLOYEE and
 * MANAGER row — for the current and the next calendar year. No carry-forward
 * exists (D-P1-21): each year starts again from the fixed opening value.
 */
async function seedBalances(client: PgClient, leaveTypeIds: ReadonlyMap<string, string>): Promise<number> {
  const owners = await client.query(
    "SELECT id FROM users WHERE role IN ('EMPLOYEE', 'MANAGER') ORDER BY email",
  );
  const currentYear = new Date().getUTCFullYear();
  const years = [currentYear, currentYear + 1];
  let inserted = 0;

  for (const owner of owners.rows) {
    const employeeId = owner.id;
    if (typeof employeeId !== 'string') {
      continue;
    }
    for (const type of SEED_LEAVE_TYPES) {
      const leaveTypeId = leaveTypeIds.get(type.code);
      if (leaveTypeId === undefined) {
        throw new Error(`The seed is missing the leave type "${type.code}".`);
      }
      for (const year of years) {
        const result = await client.query(
          [
            'INSERT INTO leave_balances (id, employee_id, leave_type_id, leave_year, opening_days, used_days)',
            'VALUES ($1, $2, $3, $4, $5, 0)',
            'ON CONFLICT (employee_id, leave_type_id, leave_year) DO NOTHING RETURNING id',
          ].join(' '),
          [randomUUID(), employeeId, leaveTypeId, year, type.openingDays],
        );
        if (result.rows.length > 0) {
          inserted += 1;
        }
      }
    }
  }
  return inserted;
}

async function seedTemplates(client: PgClient): Promise<number> {
  let inserted = 0;
  for (const [locale, body] of Object.entries(SEED_TEMPLATES)) {
    const existing = await client.query(
      'SELECT id FROM leave_templates WHERE locale = $1 AND leave_type_id IS NULL',
      [locale],
    );
    if (existing.rows.length > 0) {
      continue;
    }
    await client.query(
      [
        'INSERT INTO leave_templates (id, locale, leave_type_id, body, is_active)',
        'VALUES ($1, $2, NULL, $3, true)',
      ].join(' '),
      [randomUUID(), locale, body],
    );
    inserted += 1;
  }
  return inserted;
}

async function main(): Promise<void> {
  const databaseUrl = requireEnv('DATABASE_URL');

  const passwordHashes: Record<SeedPasswordKind, string> = {
    hrOfficer: await hash(passwordFor('hrOfficer')),
    manager: await hash(passwordFor('manager')),
    employee: await hash(passwordFor('employee')),
    demo: await hash(passwordFor('demo')),
  };

  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    await client.query('BEGIN');

    const leaveTypeIds = await seedLeaveTypes(client);
    const usersInserted = await seedUsers(client, passwordHashes);
    const balancesInserted = await seedBalances(client, leaveTypeIds);
    const templatesInserted = await seedTemplates(client);

    await client.query('COMMIT');

    console.log(
      `Seed complete: ${leaveTypeIds.size} leave types, ${usersInserted} users inserted, ` +
        `${balancesInserted} balance rows inserted, ${templatesInserted} templates inserted. ` +
        'Existing rows were left untouched.',
    );
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    await client.end();
  }
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
