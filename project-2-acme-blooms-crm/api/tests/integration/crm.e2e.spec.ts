/**
 * Integration tests — the real HTTP surface against a real PostgreSQL.
 *
 * Nothing is mocked: the app is bootstrapped through the same `configureApp`
 * that `main.ts` uses, against a real database, and every assertion goes
 * through `supertest`. Each test creates its own leads, so no test depends on
 * another's leftovers.
 */

import { INestApplication, HttpStatus } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { Pool } from 'pg';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { configureApp } from '../../src/common/app-setup';

let app: INestApplication;
let pool: Pool;

let sequence = 0;

/**
 * A phone number unique to the run, so a re-run does not collide with itself.
 *
 * The counter makes the number unique *within* the run — two leads created in
 * the same millisecond must not share digits, or a partial search in one test
 * would match another test's lead — and the clock makes it unique across runs.
 */
function uniquePhone(): string {
  sequence += 1;
  const stamp = String(Date.now()).slice(-5);
  const tail = String(sequence % 1000).padStart(3, '0');
  return `017${stamp}${tail}`;
}

async function signIn(email: string, password: string): Promise<string> {
  const response = await request(app.getHttpServer())
    .post('/api/auth/login')
    .send({ email, password })
    .expect(HttpStatus.OK);
  return response.body.token as string;
}

const OWNER = { email: 'owner@acmeblooms.com', password: process.env.SEED_PASSWORD_OWNER ?? '' };
const KARIM = { email: 'karim@acmeblooms.com', password: process.env.SEED_PASSWORD_KARIM ?? '' };
const SUMI = { email: 'sumi@acmeblooms.com', password: process.env.SEED_PASSWORD_SUMI ?? '' };

beforeAll(async () => {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();

  app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();

  pool = new Pool({ connectionString: process.env.DATABASE_URL });
});

afterAll(async () => {
  await app?.close();
  await pool?.end();
});

/**
 * Backdate a lead's last activity, as only the clock can.
 *
 * Waiting is derived from `updated_at`, so the only way to observe a lead that
 * has genuinely been untouched for eight days is to put it eight days in the
 * past. A test that relied on the seed for this would fail the second time the
 * suite ran, because an earlier run has already touched that lead.
 */
async function backdate(leadId: string, days: number): Promise<void> {
  await pool.query(
    `UPDATE leads SET updated_at = now() - ($1 || ' days')::interval WHERE id = $2`,
    [String(days), leadId],
  );
}

describe('authentication', () => {
  it('signs in and returns the identity from the account record', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send(OWNER)
      .expect(HttpStatus.OK);

    expect(response.body.user.email).toBe(OWNER.email);
    expect(response.body.user.role).toBe('OWNER');
    expect(response.body.token).toEqual(expect.any(String));
  });

  it('refuses a wrong password without saying whether the account exists', async () => {
    const wrong = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: OWNER.email, password: 'nope' })
      .expect(HttpStatus.UNAUTHORIZED);

    const unknown = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: 'nobody@acmeblooms.com', password: 'nope' })
      .expect(HttpStatus.UNAUTHORIZED);

    expect(wrong.body.message).toBe(unknown.body.message);
  });

  it('refuses every lead route without a credential', async () => {
    await request(app.getHttpServer()).get('/api/leads').expect(HttpStatus.UNAUTHORIZED);
    await request(app.getHttpServer()).get('/api/dashboard/pipeline').expect(HttpStatus.UNAUTHORIZED);
  });

  it('answers /auth/me with the caller, and logout is idempotent', async () => {
    const token = await signIn(OWNER.email, OWNER.password);

    const me = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`)
      .expect(HttpStatus.OK);
    expect(me.body.role).toBe('OWNER');

    await request(app.getHttpServer())
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${token}`)
      .expect(HttpStatus.NO_CONTENT);
    await request(app.getHttpServer())
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${token}`)
      .expect(HttpStatus.NO_CONTENT);
  });
});

describe('FR-01 record a lead', () => {
  it('creates a lead that starts as New, owned by the caller', async () => {
    const token = await signIn(SUMI.email, SUMI.password);
    const phone = uniquePhone();

    const created = await request(app.getHttpServer())
      .post('/api/leads')
      .set('Authorization', `Bearer ${token}`)
      .send({
        customerName: 'Rina',
        phone,
        source: 'PHONE',
        note: 'Wedding on 20 February',
        expectedAmount: 50_000,
      })
      .expect(HttpStatus.CREATED);

    expect(created.body.status).toBe('NEW');
    expect(created.body.normalizedPhone).toBe(phone);
    expect(created.body.assignedTo.name).toBe('Sumi Akter');
    expect(created.body.isWaiting).toBe(false);
    expect(created.body.allowedNextStatuses).toEqual(['PROPOSAL_SENT']);
  });

  it('refuses a source that is not one of the three', async () => {
    const token = await signIn(SUMI.email, SUMI.password);
    await request(app.getHttpServer())
      .post('/api/leads')
      .set('Authorization', `Bearer ${token}`)
      .send({ customerName: 'X', phone: uniquePhone(), source: 'TELEGRAM', expectedAmount: 1000 })
      .expect(HttpStatus.UNPROCESSABLE_ENTITY);
  });

  it('refuses a phone number that is not a Bangladeshi mobile', async () => {
    const token = await signIn(SUMI.email, SUMI.password);
    await request(app.getHttpServer())
      .post('/api/leads')
      .set('Authorization', `Bearer ${token}`)
      .send({ customerName: 'X', phone: '12345', source: 'PHONE', expectedAmount: 1000 })
      .expect(HttpStatus.UNPROCESSABLE_ENTITY);
  });

  it('refuses a fractional or non-positive amount', async () => {
    const token = await signIn(SUMI.email, SUMI.password);
    for (const expectedAmount of [0, -500, 500.5]) {
      await request(app.getHttpServer())
        .post('/api/leads')
        .set('Authorization', `Bearer ${token}`)
        .send({
          customerName: 'X',
          phone: uniquePhone(),
          source: 'PHONE',
          expectedAmount,
        })
        .expect(HttpStatus.UNPROCESSABLE_ENTITY);
    }
  });

  it('lets a salesperson create only their own lead', async () => {
    const token = await signIn(SUMI.email, SUMI.password);
    const karim = await signIn(KARIM.email, KARIM.password);
    const karimMe = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${karim}`)
      .expect(HttpStatus.OK);

    await request(app.getHttpServer())
      .post('/api/leads')
      .set('Authorization', `Bearer ${token}`)
      .send({
        customerName: 'Not mine',
        phone: uniquePhone(),
        source: 'PHONE',
        expectedAmount: 1000,
        assignedToId: karimMe.body.id as string,
      })
      .expect(HttpStatus.FORBIDDEN);
  });
});

describe('FR-02 duplicate phone prevention', () => {
  it('refuses the same number however it is formatted', async () => {
    const token = await signIn(SUMI.email, SUMI.password);
    const phone = uniquePhone();

    await request(app.getHttpServer())
      .post('/api/leads')
      .set('Authorization', `Bearer ${token}`)
      .send({ customerName: 'Rina', phone, source: 'PHONE', expectedAmount: 50_000 })
      .expect(HttpStatus.CREATED);

    const variants = [
      `${phone.slice(0, 5)}-${phone.slice(5)}`,
      `+88${phone}`,
      `${phone.slice(0, 5)} ${phone.slice(5)}`,
    ];

    for (const variant of variants) {
      const refused = await request(app.getHttpServer())
        .post('/api/leads')
        .set('Authorization', `Bearer ${token}`)
        .send({ customerName: 'Rina again', phone: variant, source: 'PHONE', expectedAmount: 1 })
        .expect(HttpStatus.CONFLICT);

      expect(refused.body.code).toBe('DUPLICATE_PHONE');
      expect(refused.body.field).toBe('phone');
      expect(refused.body.message).toContain('Rina');
    }
  });

  it('refuses a duplicate across salespeople — one customer, one lead', async () => {
    const owner = await signIn(OWNER.email, OWNER.password);
    const karim = await signIn(KARIM.email, KARIM.password);
    const phone = uniquePhone();

    await request(app.getHttpServer())
      .post('/api/leads')
      .set('Authorization', `Bearer ${karim}`)
      .send({ customerName: 'Karim customer', phone, source: 'PHONE', expectedAmount: 1000 })
      .expect(HttpStatus.CREATED);

    await request(app.getHttpServer())
      .post('/api/leads')
      .set('Authorization', `Bearer ${owner}`)
      .send({ customerName: 'Owner duplicate', phone, source: 'PHONE', expectedAmount: 1000 })
      .expect(HttpStatus.CONFLICT);
  });

  it('refuses an edit that would collide with another lead', async () => {
    const token = await signIn(SUMI.email, SUMI.password);
    const taken = uniquePhone();
    const other = uniquePhone();

    const first = await request(app.getHttpServer())
      .post('/api/leads')
      .set('Authorization', `Bearer ${token}`)
      .send({ customerName: 'First', phone: taken, source: 'PHONE', expectedAmount: 1000 })
      .expect(HttpStatus.CREATED);

    const second = await request(app.getHttpServer())
      .post('/api/leads')
      .set('Authorization', `Bearer ${token}`)
      .send({ customerName: 'Second', phone: other, source: 'PHONE', expectedAmount: 1000 })
      .expect(HttpStatus.CREATED);

    await request(app.getHttpServer())
      .patch(`/api/leads/${second.body.id as string}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ phone: taken })
      .expect(HttpStatus.CONFLICT);

    // The first lead is untouched by the refused edit.
    await request(app.getHttpServer())
      .get(`/api/leads/${first.body.id as string}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(HttpStatus.OK);
  });
});

describe('FR-03 pipeline transitions', () => {
  async function newLead(token: string): Promise<string> {
    const created = await request(app.getHttpServer())
      .post('/api/leads')
      .set('Authorization', `Bearer ${token}`)
      .send({ customerName: 'Pipeline', phone: uniquePhone(), source: 'PHONE', expectedAmount: 1000 })
      .expect(HttpStatus.CREATED);
    return created.body.id as string;
  }

  it('allows New → Proposal sent', async () => {
    const token = await signIn(SUMI.email, SUMI.password);
    const id = await newLead(token);

    const moved = await request(app.getHttpServer())
      .patch(`/api/leads/${id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'PROPOSAL_SENT' })
      .expect(HttpStatus.OK);

    expect(moved.body.status).toBe('PROPOSAL_SENT');
    expect(moved.body.allowedNextStatuses).toEqual(['WON', 'LOST']);
  });

  it('refuses New → Won and New → Lost', async () => {
    const token = await signIn(SUMI.email, SUMI.password);
    const id = await newLead(token);

    for (const status of ['WON', 'LOST']) {
      const refused = await request(app.getHttpServer())
        .patch(`/api/leads/${id}/status`)
        .set('Authorization', `Bearer ${token}`)
        .send({ status, lostReason: 'skipping ahead' })
        .expect(HttpStatus.UNPROCESSABLE_ENTITY);
      expect(refused.body.code).toBe('INVALID_TRANSITION');
    }
  });

  it('refuses moving backwards', async () => {
    const token = await signIn(SUMI.email, SUMI.password);
    const id = await newLead(token);

    await request(app.getHttpServer())
      .patch(`/api/leads/${id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'PROPOSAL_SENT' })
      .expect(HttpStatus.OK);

    await request(app.getHttpServer())
      .patch(`/api/leads/${id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'NEW' })
      .expect(HttpStatus.UNPROCESSABLE_ENTITY);
  });

  it('requires a reason to mark a lead Lost', async () => {
    const token = await signIn(SUMI.email, SUMI.password);
    const id = await newLead(token);

    await request(app.getHttpServer())
      .patch(`/api/leads/${id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'PROPOSAL_SENT' })
      .expect(HttpStatus.OK);

    const refused = await request(app.getHttpServer())
      .patch(`/api/leads/${id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'LOST' })
      .expect(HttpStatus.UNPROCESSABLE_ENTITY);

    expect(refused.body.code).toBe('LOST_REASON_REQUIRED');
    expect(refused.body.field).toBe('lostReason');
  });

  it('keeps the reason on a Lost lead', async () => {
    const token = await signIn(SUMI.email, SUMI.password);
    const id = await newLead(token);

    await request(app.getHttpServer())
      .patch(`/api/leads/${id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'PROPOSAL_SENT' })
      .expect(HttpStatus.OK);

    const lost = await request(app.getHttpServer())
      .patch(`/api/leads/${id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'LOST', lostReason: 'Too expensive' })
      .expect(HttpStatus.OK);

    expect(lost.body.status).toBe('LOST');
    expect(lost.body.lostReason).toBe('Too expensive');
    expect(lost.body.allowedNextStatuses).toEqual([]);
  });

  it('refuses to reopen a closed lead', async () => {
    const token = await signIn(SUMI.email, SUMI.password);

    for (const terminal of ['WON', 'LOST'] as const) {
      const id = await newLead(token);
      await request(app.getHttpServer())
        .patch(`/api/leads/${id}/status`)
        .set('Authorization', `Bearer ${token}`)
        .send({ status: 'PROPOSAL_SENT' })
        .expect(HttpStatus.OK);
      await request(app.getHttpServer())
        .patch(`/api/leads/${id}/status`)
        .set('Authorization', `Bearer ${token}`)
        .send({ status: terminal, lostReason: 'Too expensive' })
        .expect(HttpStatus.OK);

      for (const attempted of ['NEW', 'PROPOSAL_SENT', 'WON', 'LOST']) {
        const refused = await request(app.getHttpServer())
          .patch(`/api/leads/${id}/status`)
          .set('Authorization', `Bearer ${token}`)
          .send({ status: attempted, lostReason: 'reopen' })
          .expect(HttpStatus.UNPROCESSABLE_ENTITY);
        expect(refused.body.code).toBe('LEAD_CLOSED');
      }
    }
  });

  it('refuses a status the pipeline does not have', async () => {
    const token = await signIn(SUMI.email, SUMI.password);
    const id = await newLead(token);

    await request(app.getHttpServer())
      .patch(`/api/leads/${id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'ARCHIVED' })
      .expect(HttpStatus.UNPROCESSABLE_ENTITY);
  });
});

describe('FR-04 search', () => {
  it('finds a lead by a partial name, newest first', async () => {
    const token = await signIn(OWNER.email, OWNER.password);
    const marker = `Zx${String(Date.now()).slice(-6)}`;

    await request(app.getHttpServer())
      .post('/api/leads')
      .set('Authorization', `Bearer ${token}`)
      .send({
        customerName: `${marker} Older`,
        phone: uniquePhone(),
        source: 'PHONE',
        expectedAmount: 1000,
      })
      .expect(HttpStatus.CREATED);

    await request(app.getHttpServer())
      .post('/api/leads')
      .set('Authorization', `Bearer ${token}`)
      .send({
        customerName: `${marker} Newer`,
        phone: uniquePhone(),
        source: 'PHONE',
        expectedAmount: 1000,
      })
      .expect(HttpStatus.CREATED);

    const found = await request(app.getHttpServer())
      .get(`/api/leads?search=${marker}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(HttpStatus.OK);

    expect(found.body.items).toHaveLength(2);
    expect(found.body.items[0].customerName).toBe(`${marker} Newer`);
    expect(found.body.items[1].customerName).toBe(`${marker} Older`);
  });

  it('finds a lead by a partial phone number, however it was saved', async () => {
    const token = await signIn(OWNER.email, OWNER.password);
    const phone = uniquePhone();

    const created = await request(app.getHttpServer())
      .post('/api/leads')
      .set('Authorization', `Bearer ${token}`)
      .send({
        customerName: 'Saved with a country code',
        phone: `+88${phone}`,
        source: 'PHONE',
        expectedAmount: 1000,
      })
      .expect(HttpStatus.CREATED);

    // The number is stored as typed, with the country code.
    expect(created.body.phone).toBe(`+88${phone}`);

    // Typing the local number finds it, though it was never stored that way.
    const whole = await request(app.getHttpServer())
      .get(`/api/leads?search=${phone}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(HttpStatus.OK);
    expect(whole.body.items).toHaveLength(1);
    expect(whole.body.items[0].id).toBe(created.body.id);

    // So does typing only part of it — and the search really narrows, rather
    // than returning everything and letting the caller pick.
    const fragment = phone.slice(-6);
    const partial = await request(app.getHttpServer())
      .get(`/api/leads?search=${fragment}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(HttpStatus.OK);
    const unfiltered = await request(app.getHttpServer())
      .get('/api/leads?limit=1')
      .set('Authorization', `Bearer ${token}`)
      .expect(HttpStatus.OK);

    expect(partial.body.items.map((lead: { id: string }) => lead.id)).toContain(created.body.id);
    expect(partial.body.total).toBeLessThan(unfiltered.body.total);
  });

  it('search results respect permissions', async () => {
    const owner = await signIn(OWNER.email, OWNER.password);
    const sumi = await signIn(SUMI.email, SUMI.password);
    const marker = `Qq${String(Date.now()).slice(-6)}`;

    const created = await request(app.getHttpServer())
      .post('/api/leads')
      .set('Authorization', `Bearer ${owner}`)
      .send({ customerName: marker, phone: uniquePhone(), source: 'PHONE', expectedAmount: 1000 })
      .expect(HttpStatus.CREATED);

    const sumiMe = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${sumi}`)
      .expect(HttpStatus.OK);

    if (created.body.assignedTo.id !== sumiMe.body.id) {
      const found = await request(app.getHttpServer())
        .get(`/api/leads?search=${marker}`)
        .set('Authorization', `Bearer ${sumi}`)
        .expect(HttpStatus.OK);
      expect(found.body.items).toHaveLength(0);
    }
  });
});

describe('FR-05 role-based access', () => {
  it('shows the owner every lead', async () => {
    const owner = await signIn(OWNER.email, OWNER.password);
    const sumi = await signIn(SUMI.email, SUMI.password);

    const ownerList = await request(app.getHttpServer())
      .get('/api/leads?limit=100')
      .set('Authorization', `Bearer ${owner}`)
      .expect(HttpStatus.OK);

    const sumiList = await request(app.getHttpServer())
      .get('/api/leads?limit=100')
      .set('Authorization', `Bearer ${sumi}`)
      .expect(HttpStatus.OK);

    expect(ownerList.body.total).toBeGreaterThan(sumiList.body.total);
  });

  it('refuses a salesperson another salesperson’s lead, on every route', async () => {
    const karim = await signIn(KARIM.email, KARIM.password);
    const sumi = await signIn(SUMI.email, SUMI.password);

    const created = await request(app.getHttpServer())
      .post('/api/leads')
      .set('Authorization', `Bearer ${karim}`)
      .send({
        customerName: 'Karim only',
        phone: uniquePhone(),
        source: 'PHONE',
        expectedAmount: 1000,
      })
      .expect(HttpStatus.CREATED);
    const id = created.body.id as string;

    await request(app.getHttpServer())
      .get(`/api/leads/${id}`)
      .set('Authorization', `Bearer ${sumi}`)
      .expect(HttpStatus.FORBIDDEN);

    await request(app.getHttpServer())
      .patch(`/api/leads/${id}`)
      .set('Authorization', `Bearer ${sumi}`)
      .send({ customerName: 'Hijacked' })
      .expect(HttpStatus.FORBIDDEN);

    await request(app.getHttpServer())
      .patch(`/api/leads/${id}/status`)
      .set('Authorization', `Bearer ${sumi}`)
      .send({ status: 'PROPOSAL_SENT' })
      .expect(HttpStatus.FORBIDDEN);

    await request(app.getHttpServer())
      .get(`/api/leads/${id}/history`)
      .set('Authorization', `Bearer ${sumi}`)
      .expect(HttpStatus.FORBIDDEN);
  });

  it('lets the owner open any lead and reassign it', async () => {
    const owner = await signIn(OWNER.email, OWNER.password);
    const sumi = await signIn(SUMI.email, SUMI.password);
    const sumiMe = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${sumi}`)
      .expect(HttpStatus.OK);

    const created = await request(app.getHttpServer())
      .post('/api/leads')
      .set('Authorization', `Bearer ${owner}`)
      .send({ customerName: 'Reassign me', phone: uniquePhone(), source: 'PHONE', expectedAmount: 1000 })
      .expect(HttpStatus.CREATED);
    const id = created.body.id as string;

    const reassigned = await request(app.getHttpServer())
      .patch(`/api/leads/${id}`)
      .set('Authorization', `Bearer ${owner}`)
      .send({ assignedToId: sumiMe.body.id as string })
      .expect(HttpStatus.OK);

    expect(reassigned.body.assignedTo.id).toBe(sumiMe.body.id);
  });

  it('refuses a salesperson reassigning their own lead', async () => {
    const sumi = await signIn(SUMI.email, SUMI.password);
    const karim = await signIn(KARIM.email, KARIM.password);
    const karimMe = await request(app.getHttpServer())
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${karim}`)
      .expect(HttpStatus.OK);

    const created = await request(app.getHttpServer())
      .post('/api/leads')
      .set('Authorization', `Bearer ${sumi}`)
      .send({ customerName: 'Mine', phone: uniquePhone(), source: 'PHONE', expectedAmount: 1000 })
      .expect(HttpStatus.CREATED);

    await request(app.getHttpServer())
      .patch(`/api/leads/${created.body.id as string}`)
      .set('Authorization', `Bearer ${sumi}`)
      .send({ assignedToId: karimMe.body.id as string })
      .expect(HttpStatus.FORBIDDEN);
  });
});

describe('FR-06 waiting indicator', () => {
  it('is derived, not stored — a fresh lead is not waiting', async () => {
    const token = await signIn(SUMI.email, SUMI.password);
    const created = await request(app.getHttpServer())
      .post('/api/leads')
      .set('Authorization', `Bearer ${token}`)
      .send({ customerName: 'Fresh', phone: uniquePhone(), source: 'PHONE', expectedAmount: 1000 })
      .expect(HttpStatus.CREATED);

    expect(created.body.isWaiting).toBe(false);
    expect(created.body.daysSinceActivity).toBe(0);
  });

  it('marks a lead untouched for more than seven days as waiting', async () => {
    const token = await signIn(OWNER.email, OWNER.password);
    const created = await request(app.getHttpServer())
      .post('/api/leads')
      .set('Authorization', `Bearer ${token}`)
      .send({ customerName: 'Neglected', phone: uniquePhone(), source: 'PHONE', expectedAmount: 1000 })
      .expect(HttpStatus.CREATED);
    await backdate(created.body.id as string, 8);

    const found = await request(app.getHttpServer())
      .get(`/api/leads?search=${created.body.normalizedPhone as string}&waiting=true`)
      .set('Authorization', `Bearer ${token}`)
      .expect(HttpStatus.OK);

    expect(found.body.items).toHaveLength(1);
    expect(found.body.items[0].id).toBe(created.body.id);
    expect(found.body.items[0].isWaiting).toBe(true);
    expect(found.body.items[0].daysSinceActivity).toBeGreaterThanOrEqual(7);
  });

  it('does not mark a lead untouched for six days as waiting', async () => {
    const token = await signIn(OWNER.email, OWNER.password);
    const created = await request(app.getHttpServer())
      .post('/api/leads')
      .set('Authorization', `Bearer ${token}`)
      .send({ customerName: 'Nearly', phone: uniquePhone(), source: 'PHONE', expectedAmount: 1000 })
      .expect(HttpStatus.CREATED);
    await backdate(created.body.id as string, 6);

    const found = await request(app.getHttpServer())
      .get(`/api/leads?search=${created.body.normalizedPhone as string}`)
      .set('Authorization', `Bearer ${token}`)
      .expect(HttpStatus.OK);

    expect(found.body.items).toHaveLength(1);
    expect(found.body.items[0].isWaiting).toBe(false);
    expect(found.body.items[0].daysSinceActivity).toBe(6);
  });

  it('never lists a closed lead as waiting', async () => {
    const token = await signIn(OWNER.email, OWNER.password);

    // A Won lead, old enough to be Waiting were it still open.
    const created = await request(app.getHttpServer())
      .post('/api/leads')
      .set('Authorization', `Bearer ${token}`)
      .send({ customerName: 'Closed', phone: uniquePhone(), source: 'PHONE', expectedAmount: 1000 })
      .expect(HttpStatus.CREATED);
    await request(app.getHttpServer())
      .patch(`/api/leads/${created.body.id as string}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'PROPOSAL_SENT' })
      .expect(HttpStatus.OK);
    await request(app.getHttpServer())
      .patch(`/api/leads/${created.body.id as string}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'WON' })
      .expect(HttpStatus.OK);
    await backdate(created.body.id as string, 30);

    const waiting = await request(app.getHttpServer())
      .get('/api/leads?waiting=true&limit=100')
      .set('Authorization', `Bearer ${token}`)
      .expect(HttpStatus.OK);

    for (const lead of waiting.body.items) {
      expect(['NEW', 'PROPOSAL_SENT']).toContain(lead.status);
    }
    expect(waiting.body.items.map((lead: { id: string }) => lead.id)).not.toContain(
      created.body.id,
    );
  });

  it('clears when the lead is touched again', async () => {
    const token = await signIn(OWNER.email, OWNER.password);
    const created = await request(app.getHttpServer())
      .post('/api/leads')
      .set('Authorization', `Bearer ${token}`)
      .send({ customerName: 'Called back', phone: uniquePhone(), source: 'PHONE', expectedAmount: 1000 })
      .expect(HttpStatus.CREATED);
    await backdate(created.body.id as string, 9);

    const waiting = await request(app.getHttpServer())
      .get(`/api/leads?search=${created.body.normalizedPhone as string}&waiting=true`)
      .set('Authorization', `Bearer ${token}`)
      .expect(HttpStatus.OK);
    expect(waiting.body.items).toHaveLength(1);

    const touched = await request(app.getHttpServer())
      .patch(`/api/leads/${created.body.id as string}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ note: 'Called them back today.' })
      .expect(HttpStatus.OK);

    expect(touched.body.isWaiting).toBe(false);
    expect(touched.body.daysSinceActivity).toBe(0);
  });
});

describe('FR-07 pipeline numbers', () => {
  it('counts and totals every stage for the owner', async () => {
    const token = await signIn(OWNER.email, OWNER.password);
    const summary = await request(app.getHttpServer())
      .get('/api/dashboard/pipeline')
      .set('Authorization', `Bearer ${token}`)
      .expect(HttpStatus.OK);

    expect(summary.body.stages).toHaveLength(4);
    for (const stage of summary.body.stages) {
      expect(stage.count).toEqual(expect.any(Number));
      expect(stage.totalAmount).toEqual(expect.any(Number));
    }

    const summed = summary.body.stages.reduce(
      (total: number, stage: { totalAmount: number }) => total + stage.totalAmount,
      0,
    );
    expect(summary.body.totalAmount).toBe(summed);
    expect(summary.body.totalLeads).toBe(
      summary.body.stages.reduce((total: number, stage: { count: number }) => total + stage.count, 0),
    );
  });

  it('scopes the numbers to a salesperson’s own book', async () => {
    const owner = await signIn(OWNER.email, OWNER.password);
    const sumi = await signIn(SUMI.email, SUMI.password);

    const ownerSummary = await request(app.getHttpServer())
      .get('/api/dashboard/pipeline')
      .set('Authorization', `Bearer ${owner}`)
      .expect(HttpStatus.OK);
    const sumiSummary = await request(app.getHttpServer())
      .get('/api/dashboard/pipeline')
      .set('Authorization', `Bearer ${sumi}`)
      .expect(HttpStatus.OK);

    expect(sumiSummary.body.totalLeads).toBeLessThan(ownerSummary.body.totalLeads);
    expect(sumiSummary.body.totalAmount).toBeLessThanOrEqual(ownerSummary.body.totalAmount);
  });

  it('reflects a new lead in the stage it starts in', async () => {
    const token = await signIn(SUMI.email, SUMI.password);
    const before = await request(app.getHttpServer())
      .get('/api/dashboard/pipeline')
      .set('Authorization', `Bearer ${token}`)
      .expect(HttpStatus.OK);
    const newStageBefore = before.body.stages.find((s: { status: string }) => s.status === 'NEW');

    await request(app.getHttpServer())
      .post('/api/leads')
      .set('Authorization', `Bearer ${token}`)
      .send({ customerName: 'Counted', phone: uniquePhone(), source: 'PHONE', expectedAmount: 7000 })
      .expect(HttpStatus.CREATED);

    const after = await request(app.getHttpServer())
      .get('/api/dashboard/pipeline')
      .set('Authorization', `Bearer ${token}`)
      .expect(HttpStatus.OK);
    const newStageAfter = after.body.stages.find((s: { status: string }) => s.status === 'NEW');

    expect(newStageAfter.count).toBe(newStageBefore.count + 1);
    expect(newStageAfter.totalAmount).toBe(newStageBefore.totalAmount + 7000);
  });
});

describe('FR-08 lead history', () => {
  it('records the creation with the actor and a timestamp', async () => {
    const token = await signIn(SUMI.email, SUMI.password);
    const created = await request(app.getHttpServer())
      .post('/api/leads')
      .set('Authorization', `Bearer ${token}`)
      .send({ customerName: 'History', phone: uniquePhone(), source: 'PHONE', expectedAmount: 1000 })
      .expect(HttpStatus.CREATED);

    const history = await request(app.getHttpServer())
      .get(`/api/leads/${created.body.id as string}/history`)
      .set('Authorization', `Bearer ${token}`)
      .expect(HttpStatus.OK);

    expect(history.body).toHaveLength(1);
    expect(history.body[0].previousStatus).toBeNull();
    expect(history.body[0].newStatus).toBe('NEW');
    expect(history.body[0].changedBy.name).toBe('Sumi Akter');
    expect(new Date(history.body[0].changedAt).getTime()).not.toBeNaN();
  });

  it('keeps every move, with who made it and when', async () => {
    const owner = await signIn(OWNER.email, OWNER.password);
    const sumi = await signIn(SUMI.email, SUMI.password);

    const created = await request(app.getHttpServer())
      .post('/api/leads')
      .set('Authorization', `Bearer ${sumi}`)
      .send({ customerName: 'Two actors', phone: uniquePhone(), source: 'PHONE', expectedAmount: 1000 })
      .expect(HttpStatus.CREATED);
    const id = created.body.id as string;

    await request(app.getHttpServer())
      .patch(`/api/leads/${id}/status`)
      .set('Authorization', `Bearer ${owner}`)
      .send({ status: 'PROPOSAL_SENT' })
      .expect(HttpStatus.OK);

    await request(app.getHttpServer())
      .patch(`/api/leads/${id}/status`)
      .set('Authorization', `Bearer ${sumi}`)
      .send({ status: 'WON' })
      .expect(HttpStatus.OK);

    const history = await request(app.getHttpServer())
      .get(`/api/leads/${id}/history`)
      .set('Authorization', `Bearer ${owner}`)
      .expect(HttpStatus.OK);

    expect(history.body).toHaveLength(3);
    expect(history.body[0]).toMatchObject({ previousStatus: null, newStatus: 'NEW' });
    expect(history.body[1]).toMatchObject({
      previousStatus: 'NEW',
      newStatus: 'PROPOSAL_SENT',
    });
    expect(history.body[1].changedBy.name).toBe('Nusrat Jahan');
    expect(history.body[2]).toMatchObject({ previousStatus: 'PROPOSAL_SENT', newStatus: 'WON' });
    expect(history.body[2].changedBy.name).toBe('Sumi Akter');

    // The timeline reads oldest first and its timestamps never go backwards.
    const times = history.body.map((entry: { changedAt: string }) =>
      new Date(entry.changedAt).getTime(),
    );
    expect([...times].sort((a, b) => a - b)).toEqual(times);
  });

  it('writes no history when the move is refused', async () => {
    const token = await signIn(SUMI.email, SUMI.password);
    const created = await request(app.getHttpServer())
      .post('/api/leads')
      .send({ customerName: 'Refused', phone: uniquePhone(), source: 'PHONE', expectedAmount: 1000 })
      .set('Authorization', `Bearer ${token}`)
      .expect(HttpStatus.CREATED);

    await request(app.getHttpServer())
      .patch(`/api/leads/${created.body.id as string}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'WON' })
      .expect(HttpStatus.UNPROCESSABLE_ENTITY);

    const history = await request(app.getHttpServer())
      .get(`/api/leads/${created.body.id as string}/history`)
      .set('Authorization', `Bearer ${token}`)
      .expect(HttpStatus.OK);

    expect(history.body).toHaveLength(1);
    expect(history.body[0].newStatus).toBe('NEW');
  });
});
