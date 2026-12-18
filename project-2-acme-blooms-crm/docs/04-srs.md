# Software Requirements Specification — Acme Blooms CRM

**Project:** Acme Blooms CRM (Week 2 project)
**Folder:** `project-2-acme-blooms-crm/`
**Branch:** `feature/week-2-crm`
**Date:** 18 December 2026

What the product does is in [`02-prd.md`](./02-prd.md). This document specifies
how the software behaves: interfaces, data, rules and the conditions under
which each is verified.

---

## 1. System context

```
   Browser                     API                        Database
┌───────────┐   HTTPS/JSON  ┌─────────┐   pg wire    ┌────────────┐
│  Next.js  │ ─────────────► │ NestJS  │ ──────────► │ PostgreSQL │
│  React 19 │ ◄───────────── │  10     │ ◄────────── │ 17         │
└───────────┘  HttpOnly      └─────────┘              └────────────┘
               cookie
```

Three containers, started by one `docker compose up`:

| Service | Image | Port (container) | Port (host, development) |
| --- | --- | --- | --- |
| `db` | `postgres:17-alpine` | 5432 | not published |
| `api` | built from `./api` | 3000 | `API_PORT` (3101 locally) |
| `web` | built from `./web` | 3000 | `WEB_PORT` (3100 locally) |

The database is not published to the host; only the API reaches it, over the
Compose network by service name.

## 2. Technology

| Layer | Choice | Why |
| --- | --- | --- |
| API | NestJS 10, TypeScript 5.7 (strict) | A framework with a clear module boundary, and a language whose strict mode makes the domain rules checkable. |
| ORM | TypeORM 0.3 | Entities as the schema's single description; migrations stay in SQL so the schema is readable on its own. |
| Database | PostgreSQL 17 | Unique indexes, check constraints, `timestamptz`, and row-level locking — all of which this system relies on. |
| Web | Next.js 15 (App Router), React 19, TypeScript | Server-rendered shell, client components for interaction. |
| Icons | `lucide-react` | One consistent icon set; no emoji as an interface icon. |
| Auth | HS256 JWT signed with Node's `crypto`; scrypt password hashing | No extra dependency for either, and no native build to fail in a container. |
| Tests | Jest (unit), Jest + supertest (integration), Playwright (E2E) | Three levels, each testing what it is actually good at. |
| Runtime | Docker Compose | One command; no cloud dependency. |

## 3. Interfaces

### 3.1 Authentication

| Method | Path | Auth | Success | Notes |
| --- | --- | :---: | --- | --- |
| `POST` | `/api/auth/login` | public | `200` + `{ token, expiresAt, user }` | Sets the HttpOnly session cookie. |
| `POST` | `/api/auth/logout` | required | `204` | Idempotent; clears the cookie. |
| `GET` | `/api/auth/me` | required | `200` + `{ id, name, role }` | The caller, read from the verified token. |
| `GET` | `/api/health` | public | `200` + `{ status: "ok", database: "up" }` | Runs `SELECT 1`; `503` when the database is unreachable. Used by the container healthcheck. |

The credential is read from the cookie first, then from an
`Authorization: Bearer` header. Both are the same signed token.

### 3.2 Leads

| Method | Path | Success | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/leads` | `200` | List, search, filter, page. |
| `POST` | `/api/leads` | `201` | Record a lead (FR-01). |
| `GET` | `/api/leads/:id` | `200` | One lead. |
| `PATCH` | `/api/leads/:id` | `200` | Edit details. Never the status. |
| `PATCH` | `/api/leads/:id/status` | `200` | Move along the pipeline (FR-03). |
| `GET` | `/api/leads/:id/history` | `200` | The timeline (FR-08). |

`:id` is validated as a UUID v4; anything else is `400`.

### 3.3 Dashboard

| Method | Path | Success | Purpose |
| --- | --- | --- | --- |
| `GET` | `/api/dashboard/pipeline` | `200` | Per-stage counts and totals (FR-07). |
| `GET` | `/api/dashboard/salespeople` | `200` | The people a lead may be assigned to. A salesperson receives only themselves. |

The full request and response bodies are in [`07-api-specification.md`](./07-api-specification.md).

## 4. Data model

Three tables. The entity-relationship diagram is in
[`06-database-erd.md`](./06-database-erd.md); the DDL is
`api/migrations/001_initial_schema.sql`.

### 4.1 `users`

| Column | Type | Constraint |
| --- | --- | --- |
| `id` | `uuid` | PK, `gen_random_uuid()` |
| `name` | `varchar(120)` | NOT NULL |
| `email` | `varchar(180)` | NOT NULL, unique |
| `password_hash` | `varchar(300)` | NOT NULL — `scrypt$N$r$p$salt$hash` |
| `role` | `varchar(20)` | NOT NULL, `CHECK IN ('OWNER','SALESPERSON')` |
| `created_at`, `updated_at` | `timestamptz` | NOT NULL, `now()` |

### 4.2 `leads`

| Column | Type | Constraint |
| --- | --- | --- |
| `id` | `uuid` | PK |
| `customer_name` | `varchar(160)` | NOT NULL |
| `phone` | `varchar(40)` | NOT NULL — exactly as typed |
| `normalized_phone` | `varchar(20)` | NOT NULL, **unique index** |
| `source` | `varchar(20)` | NOT NULL, `CHECK IN ('PHONE','FACEBOOK','WEBSITE')` |
| `note` | `text` | NOT NULL, default `''` |
| `expected_amount` | `integer` | NOT NULL, `CHECK > 0` |
| `status` | `varchar(20)` | NOT NULL, default `'NEW'`, `CHECK IN (…)` |
| `lost_reason` | `text` | nullable — see the constraint below |
| `assigned_to` | `uuid` | NOT NULL, FK → `users(id)` `ON DELETE RESTRICT` |
| `created_at`, `updated_at` | `timestamptz` | NOT NULL, `now()` |

Indexes: `leads_normalized_phone_key` (unique), `leads_status_idx`,
`leads_assigned_to_idx`, `leads_created_at_idx` (`created_at DESC`).

The lost-reason constraint, which makes FR-03's rule true in the database and
not only in the application:

```sql
CHECK (
  (status = 'LOST' AND lost_reason IS NOT NULL AND btrim(lost_reason) <> '')
  OR (status <> 'LOST' AND lost_reason IS NULL)
)
```

### 4.3 `lead_history`

| Column | Type | Constraint |
| --- | --- | --- |
| `id` | `uuid` | PK |
| `lead_id` | `uuid` | NOT NULL, FK → `leads(id)` `ON DELETE CASCADE` |
| `previous_status` | `varchar(20)` | nullable — NULL on the creation entry |
| `new_status` | `varchar(20)` | NOT NULL, `CHECK IN (…)` |
| `changed_by` | `uuid` | NOT NULL, FK → `users(id)` `ON DELETE RESTRICT` |
| `changed_at` | `timestamptz` | NOT NULL, `now()` |

Index: `lead_history_lead_idx` on `(lead_id, changed_at DESC)`.

### 4.4 `schema_migrations`

Created by the migration runner. `name varchar(200) PRIMARY KEY`,
`applied_at timestamptz`. A migration is applied once and never again.

## 5. Behavioural specification

### 5.1 Authentication and session

1. A sign-in request is validated: a well-formed email and a non-empty password,
   else `422`.
2. The account is looked up by lower-cased email. The password is verified with
   scrypt and a constant-time comparison.
3. On failure — unknown email **or** wrong password — the response is `401` with
   the same message, *"The email or password is not correct."* The endpoint never
   confirms whether an account exists.
4. On success, a token is issued with `sub`, `role`, `name`, `iat`, `exp`, `iss`
   and `aud`, signed HS256. It is set as an HttpOnly, `SameSite=Lax` cookie with
   `Max-Age` equal to the token's own lifetime.
5. Every route except `POST /api/auth/login` and `GET /api/health` requires a
   valid token. The global guard denies by default; a route opts out with
   `@Public()`.
6. Verification checks the signature (constant-time), the algorithm is exactly
   `HS256` — `alg: none` and anything else are refused — expiry, issuer,
   audience, and that the role is one of the two known values.
7. The actor on the request is `{ id: claims.sub, name: claims.name, role: claims.role }`.
   The role is never read from a request body.

### 5.2 Recording a lead (FR-01, FR-02)

1. Validate: name 2–160 characters; phone normalises; source is one of three;
   amount is a whole number, 1–99,999,999; note at most 2000 characters;
   `assignedToId`, if present, is a UUID. Any failure is `422` naming the field.
2. Normalise the phone. An unnormalisable number is `422`.
3. Resolve the assignee: omitted or self → the caller; another id → the owner
   only, else `403`; an id that is not a user → `422`.
4. Look for an existing lead with the same `normalized_phone`. Found → `409`,
   `DUPLICATE_PHONE`, naming the existing customer.
5. In one transaction: insert the lead with `status = 'NEW'` and
   `lost_reason = NULL`, then insert the creation history entry
   (`previous_status = NULL`, `new_status = 'NEW'`, `changed_by = actor`).
6. If the unique index rejects the insert — two requests racing past step 4 —
   the violation is caught and answered as `409 DUPLICATE_PHONE`.
7. Respond `201` with the lead view.

### 5.3 Listing and searching (FR-04, FR-05)

1. Scope: a non-owner gets `AND lead.assignedToId = :actorId`. An owner may
   narrow with `assignedToId`. The scope is part of the SQL, never applied
   afterwards.
2. Search: `customerName ILIKE %term%` OR `phone ILIKE %term%` OR
   `normalizedPhone ILIKE %digits%`, where `digits` is the term with
   non-digits removed. A term with no digits searches the name only.
3. Filters: `status`, `source`, `waiting`.
4. `waiting=true` adds `status IN ('NEW','PROPOSAL_SENT')` and
   `updatedAt <= now() - 7 days` — the same rule the badge uses.
5. Order: `created_at DESC, id DESC`.
6. Page: default 20, maximum 100. `totalPages = max(1, ceil(total / limit))`.
7. Respond `200` with `{ items, total, page, limit, totalPages }`.

### 5.4 Reading, editing and access (FR-05)

1. Load the lead with its assignee. Absent → `404`.
2. `canAccessLead(actor, lead)` — the owner always passes; a salesperson passes
   only for their own lead. Otherwise `403`, *"This lead belongs to another
   salesperson."*
3. An edit may change name, phone, source, note, amount and — for the owner —
   assignee. A changed phone is re-normalised and re-checked for a collision
   with any other lead; a collision is `409`.
4. A salesperson naming a different assignee is refused with `403`, whether the
   lead is theirs or not.
5. Editing a lead updates `updated_at`, which is what clears Waiting.

### 5.5 Moving a lead (FR-03, FR-08)

1. Load and check access as above.
2. If the lead is closed → `422`, `LEAD_CLOSED`.
3. Validate the move against the transition table. Not allowed → `422`,
   `INVALID_TRANSITION`. To Lost with no reason → `422`, `LOST_REASON_REQUIRED`,
   `field: lostReason`.
4. In one transaction:
   - `SELECT … FOR UPDATE` the row.
   - If the status has changed since step 1 → `409`, `STATUS_CHANGED`.
   - Update `status` and `lost_reason`.
   - Insert the history row with the previous status, the new status and the
     actor.
5. Respond `200` with the updated view.

The transition table is data, not logic:

| From | Allowed next |
| --- | --- |
| `NEW` | `PROPOSAL_SENT` |
| `PROPOSAL_SENT` | `WON`, `LOST` |
| `WON` | — |
| `LOST` | — |

### 5.6 Waiting (FR-06)

`isWaiting(lead, now) = !isClosed(status) && daysSince(updatedAt, now) >= 7`,
where `daysSince` floors and clamps at zero. Computed on every read. Nothing is
stored, and no scheduled job exists.

### 5.7 Pipeline numbers (FR-07)

One query groups by status and returns `COUNT` and `SUM(expected_amount)`,
scoped to the caller. The rows go to `summarizeStages()`, which always emits all
four stages in pipeline order — filling in zeros for stages the caller has no
rows for — and computes `totalLeads`, `totalAmount` (every stage) and
`openAmount` (New + Proposal sent).

### 5.8 History (FR-08)

`GET /api/leads/:id/history` checks access, then returns the entries ordered by
`changedAt ASC, id ASC`, each with its actor's name. Creation is the first
entry, with `previousStatus: null`.

## 6. Error specification

Every error response has the same shape:

```json
{
  "statusCode": 422,
  "code": "DUPLICATE_PHONE",
  "message": "A lead with this phone number already exists (Rina Islam).",
  "field": "phone",
  "path": "/api/leads",
  "timestamp": "2026-12-18T11:28:08.403Z"
}
```

| Status | `code` | Raised when |
| --- | --- | --- |
| `400` | `BAD_REQUEST` | The request is well-formed but asks for something the rules forbid. |
| `401` | `UNAUTHENTICATED` | No credential, an invalid one, or an expired one. |
| `403` | `FORBIDDEN` | Authenticated, but not allowed — another salesperson's lead, or a reassignment by a non-owner. |
| `404` | `NOT_FOUND` | No such lead. |
| `409` | `DUPLICATE_PHONE` | The phone number already belongs to another lead. |
| `409` | `STATUS_CHANGED` | Someone else moved the lead between the read and the write. |
| `422` | `VALIDATION_FAILED` | Input failed validation. |
| `422` | `INVALID_TRANSITION` | The pipeline does not allow that move. |
| `422` | `LOST_REASON_REQUIRED` | Lost without a reason. |
| `422` | `LEAD_CLOSED` | An attempt to move a Won or Lost lead. |
| `500` | `INTERNAL_ERROR` | An unexpected failure. The message is generic and the stack goes to the log, never to the client. |
| `503` | — | The health check could not reach the database. |

## 7. Verification

| Level | What it covers | How it runs |
| --- | --- | --- |
| **Unit** | The domain rules: phone normalisation, pipeline transitions, Waiting, the summary arithmetic, role checks, money, token issue/verify. No database, no HTTP. | `npm test` in `api/` — 50 tests. |
| **Integration** | The real HTTP surface against a real PostgreSQL: every FR, every refusal, and the atomicity of the status change. | `npm run test:integration` in `api/` — 37 tests. |
| **End-to-end** | The browser journeys a person actually takes. | `npx playwright test` in `e2e/` — 5 tests. |

The integration suite runs against a database the tests may write to. It
creates its own leads with numbers unique to the run, so it never depends on
another test's leftovers and can be run repeatedly against a database that
already has data.

## 8. Deployment and configuration

Every setting is read from the environment. Nothing is hardcoded, and the
process refuses to start when a required one is missing.

| Variable | Used by | Purpose |
| --- | --- | --- |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | db | Database credentials. |
| `DATABASE_URL` | api | The connection string. |
| `API_PORT`, `WEB_PORT` | compose | Published host ports. |
| `AUTH_TOKEN_SECRET` | api | Signing key. No default — a fallback would be a default credential. |
| `AUTH_TOKEN_LIFETIME_SECONDS` | api | Token lifetime; also the cookie's `Max-Age`. |
| `AUTH_TOKEN_ISSUER`, `AUTH_TOKEN_AUDIENCE` | api | Checked on every verification. |
| `AUTH_COOKIE_NAME` | api | The session cookie's name. |
| `WEB_ORIGIN` | api | CORS origin. A literal value, never `*`, because credentials are allowed. |
| `NEXT_PUBLIC_API_BASE_URL` | web | Inlined at build time — the URL the *browser* uses. |
| `SEED_PASSWORD_OWNER`, `SEED_PASSWORD_KARIM`, `SEED_PASSWORD_SUMI` | api | Development seed passwords. The seed refuses to run without them. |

The API container's start command is:

```
node dist/seed/migrate.js && node dist/seed/seed.js && exec node dist/main.js
```

Migrations run first, then the seed — which is additive and idempotent, and
never deletes — then the server starts. `exec` hands the process to node so
signals reach it.
