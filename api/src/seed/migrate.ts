import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

/**
 * Applies the SQL migration files under `api/migrations/` in name order.
 *
 * The migration SQL is idempotent (`CREATE TABLE IF NOT EXISTS`, `CREATE INDEX
 * IF NOT EXISTS`, guarded enum creation), and each file runs inside one
 * transaction together with its `schema_migrations` bookkeeping row — so a file
 * is either fully applied and recorded, or not applied at all. Files already
 * recorded are skipped. Nothing is ever dropped or truncated.
 *
 * Run with `node dist/seed/migrate.js` (or `npm run migrate` after a build).
 */

interface PgClient {
  connect(): Promise<void>;
  query(text: string, values?: readonly unknown[]): Promise<{ rows: ReadonlyArray<Record<string, unknown>> }>;
  end(): Promise<void>;
}

interface PgModule {
  readonly Client: new (config: { readonly connectionString: string }) => PgClient;
}

const { Client } = createRequire(__filename)('pg') as PgModule;

/** The migration files, relative to this file in source (`src/seed`) and in `dist/seed`. */
const MIGRATIONS_DIR = join(__dirname, '..', '..', 'migrations');

const MIGRATIONS: readonly string[] = ['001_initial_schema.sql'];

async function main(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (databaseUrl === undefined || databaseUrl.trim() === '') {
    throw new Error('DATABASE_URL is not set; the migration runner needs the database it applies to.');
  }

  const client = new Client({ connectionString: databaseUrl });
  await client.connect();
  try {
    await client.query(
      [
        'CREATE TABLE IF NOT EXISTS schema_migrations (',
        '  name text PRIMARY KEY,',
        '  applied_at timestamptz NOT NULL DEFAULT now()',
        ')',
      ].join('\n'),
    );

    const applied = new Set<string>();
    const existing = await client.query('SELECT name FROM schema_migrations');
    for (const row of existing.rows) {
      if (typeof row.name === 'string') {
        applied.add(row.name);
      }
    }

    for (const name of MIGRATIONS) {
      if (applied.has(name)) {
        console.log(`Migration ${name} already applied — skipped.`);
        continue;
      }
      const sql = readFileSync(join(MIGRATIONS_DIR, name), 'utf8');
      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [name]);
        await client.query('COMMIT');
        console.log(`Migration ${name} applied.`);
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
    }
  } finally {
    await client.end();
  }
}

void main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
