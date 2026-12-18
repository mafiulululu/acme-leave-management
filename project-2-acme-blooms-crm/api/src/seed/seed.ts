/**
 * Development seed — `npm run seed`.
 *
 * Creates one owner and two salespeople, then a handful of leads across every
 * pipeline stage, with history rows that match how each lead got there.
 *
 * The script is additive and idempotent: it upserts the three accounts and
 * inserts only the leads that are missing, keyed on the normalised phone
 * number. It never deletes. The API container runs this on every start, so a
 * seed that emptied the tables would wipe whatever the user had recorded — the
 * opposite of what a named volume is for. A lead that already exists is left
 * exactly as the user left it, including any moves they made.
 *
 * Passwords come from the environment. Nothing is hardcoded here: the script
 * refuses to run without them, which is what keeps a default credential out of
 * the repository. `.env.example` carries the development values.
 */

import { Client } from 'pg';
import { hash } from '../auth/password';
import { normalizePhone } from '../domain/phone';
import { LeadStatus } from '../domain/pipeline';
import { LeadSource } from '../domain/sources';

interface SeedUser {
  readonly key: 'owner' | 'karim' | 'sumi';
  readonly name: string;
  readonly email: string;
  readonly role: 'OWNER' | 'SALESPERSON';
  readonly passwordEnv: string;
}

const USERS: readonly SeedUser[] = [
  {
    key: 'owner',
    name: 'Nusrat Jahan',
    email: 'owner@acmeblooms.com',
    role: 'OWNER',
    passwordEnv: 'SEED_PASSWORD_OWNER',
  },
  {
    key: 'karim',
    name: 'Karim Rahman',
    email: 'karim@acmeblooms.com',
    role: 'SALESPERSON',
    passwordEnv: 'SEED_PASSWORD_KARIM',
  },
  {
    key: 'sumi',
    name: 'Sumi Akter',
    email: 'sumi@acmeblooms.com',
    role: 'SALESPERSON',
    passwordEnv: 'SEED_PASSWORD_SUMI',
  },
];

interface SeedLead {
  readonly customerName: string;
  readonly phone: string;
  readonly source: LeadSource;
  readonly note: string;
  readonly expectedAmount: number;
  readonly owner: SeedUser['key'];
  /** How many days ago the lead came in. */
  readonly daysAgo: number;
  readonly status: LeadStatus;
  readonly lostReason?: string;
}

const LEADS: readonly SeedLead[] = [
  {
    customerName: 'Rina Islam',
    phone: '01711000000',
    source: LeadSource.PHONE,
    note: 'Wedding on 20 February. Wants a full stage arrangement and bridal bouquet.',
    expectedAmount: 50_000,
    owner: 'karim',
    daysAgo: 16,
    status: LeadStatus.NEW,
  },
  {
    customerName: 'Tanvir Ahmed',
    phone: '01819223344',
    source: LeadSource.FACEBOOK,
    note: 'Engagement ceremony, 60 guests. Asked for pastel roses.',
    expectedAmount: 32_000,
    owner: 'karim',
    daysAgo: 12,
    status: LeadStatus.PROPOSAL_SENT,
  },
  {
    customerName: 'Maliha Chowdhury',
    phone: '01911556677',
    source: LeadSource.WEBSITE,
    note: 'Corporate annual dinner table centrepieces.',
    expectedAmount: 85_000,
    owner: 'sumi',
    daysAgo: 9,
    status: LeadStatus.PROPOSAL_SENT,
  },
  {
    customerName: 'Shafiqur Rahman',
    phone: '01612998877',
    source: LeadSource.PHONE,
    note: 'Birthday surprise delivery, same day.',
    expectedAmount: 6_500,
    owner: 'sumi',
    daysAgo: 4,
    status: LeadStatus.NEW,
  },
  {
    customerName: 'Farhana Yasmin',
    phone: '01755667788',
    source: LeadSource.WEBSITE,
    note: 'Reception flowers for 300 guests.',
    expectedAmount: 120_000,
    owner: 'karim',
    daysAgo: 20,
    status: LeadStatus.WON,
  },
  {
    customerName: 'Imran Hossain',
    phone: '01533445566',
    source: LeadSource.FACEBOOK,
    note: 'Anniversary bouquet and room decoration.',
    expectedAmount: 18_000,
    owner: 'sumi',
    daysAgo: 14,
    status: LeadStatus.LOST,
    lostReason: 'Too expensive',
  },
];

function requirePassword(name: string): string {
  const value = process.env[name];
  if (value === undefined || value.trim() === '') {
    throw new Error(
      `${name} is not set. The seed does not hardcode a password — set the development value from .env.example.`,
    );
  }
  return value;
}

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000);
}

async function main(): Promise<void> {
  const url = process.env.DATABASE_URL;
  if (url === undefined || url.trim() === '') {
    throw new Error('DATABASE_URL is not set.');
  }

  const client = new Client({ connectionString: url });
  await client.connect();

  try {
    await client.query('BEGIN');

    const userIds = new Map<SeedUser['key'], string>();

    for (const user of USERS) {
      const passwordHash = await hash(requirePassword(user.passwordEnv));
      const result = await client.query<{ id: string }>(
        `INSERT INTO users (name, email, password_hash, role)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (email) DO UPDATE
           SET name = EXCLUDED.name,
               password_hash = EXCLUDED.password_hash,
               role = EXCLUDED.role,
               updated_at = now()
         RETURNING id`,
        [user.name, user.email, passwordHash, user.role],
      );
      const row = result.rows[0];
      if (row === undefined) {
        throw new Error(`Could not seed user ${user.email}.`);
      }
      userIds.set(user.key, row.id);
    }

    let insertedCount = 0;
    let skippedCount = 0;

    for (const lead of LEADS) {
      const assignedTo = userIds.get(lead.owner);
      const createdBy = userIds.get(lead.owner);
      if (assignedTo === undefined || createdBy === undefined) {
        throw new Error(`Seed user ${lead.owner} is missing.`);
      }

      const createdAt = daysAgo(lead.daysAgo);
      const normalizedPhone = normalizePhone(lead.phone);

      // A lead that is already there is left alone. Its status, its history and
      // its assignee are whatever the user made them, and re-seeding must not
      // undo that.
      const inserted = await client.query<{ id: string }>(
        `INSERT INTO leads
           (customer_name, phone, normalized_phone, source, note, expected_amount,
            status, lost_reason, assigned_to, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $10)
         ON CONFLICT (normalized_phone) DO NOTHING
         RETURNING id`,
        [
          lead.customerName,
          lead.phone,
          normalizedPhone,
          lead.source,
          lead.note,
          lead.expectedAmount,
          lead.status,
          lead.lostReason ?? null,
          assignedTo,
          createdAt,
        ],
      );
      const leadId = inserted.rows[0]?.id;
      if (leadId === undefined) {
        skippedCount += 1;
        continue;
      }
      insertedCount += 1;

      // The history matches the route the lead actually took, so the timeline on
      // the details screen reads like a real one.
      const path: LeadStatus[] =
        lead.status === LeadStatus.NEW
          ? [LeadStatus.NEW]
          : lead.status === LeadStatus.PROPOSAL_SENT
            ? [LeadStatus.NEW, LeadStatus.PROPOSAL_SENT]
            : [LeadStatus.NEW, LeadStatus.PROPOSAL_SENT, lead.status];

      for (let index = 0; index < path.length; index += 1) {
        const previous = index === 0 ? null : path[index - 1];
        const changedAt = new Date(createdAt.getTime() + index * 2 * 24 * 60 * 60 * 1000);
        // The last entry cannot be later than the lead's own last activity.
        const bounded =
          changedAt.getTime() > Date.now() ? new Date(Date.now() - 60_000) : changedAt;

        await client.query(
          `INSERT INTO lead_history (lead_id, previous_status, new_status, changed_by, changed_at)
           VALUES ($1, $2, $3, $4, $5)`,
          [leadId, previous, path[index], createdBy, bounded],
        );
      }

      // `updated_at` is the last activity — Waiting is measured from it, so it
      // has to be the last history entry's time, not the creation time.
      const lastActivity =
        path.length === 1
          ? createdAt
          : new Date(createdAt.getTime() + (path.length - 1) * 2 * 24 * 60 * 60 * 1000);
      await client.query('UPDATE leads SET updated_at = $1 WHERE id = $2', [
        lastActivity.getTime() > Date.now() ? new Date(Date.now() - 60_000) : lastActivity,
        leadId,
      ]);
    }

    await client.query('COMMIT');
    process.stdout.write(
      `Seeded ${USERS.length} users; added ${insertedCount} lead(s), ` +
        `left ${skippedCount} existing lead(s) untouched.\n` +
        `Sign in as: ${USERS.map((user) => user.email).join(', ')}\n`,
    );
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    await client.end();
  }
}

void main().catch((error: unknown) => {
  process.stderr.write(`${error instanceof Error ? error.message : String(error)}\n`);
  process.exit(1);
});
