# Submission — Acme Blooms CRM

## About the project

| | |
| --- | --- |
| **Project name** | Acme Blooms CRM |
| **Description** | A lead and pipeline manager for a flower shop. Every enquiry is recorded once, owned by exactly one salesperson, and moved through a visible pipeline — so no customer is called twice, no enquiry is lost, and the owner can see what the pipeline is worth. |
| **Repository** | https://github.com/mafiulululu/acme-leave-management (existing repository — no new repo was created) |
| **Branch** | `feature/week-2-crm` |
| **Project folder** | `project-2-acme-blooms-crm/` |
| **Week** | 2 |

The Leave Management project in the same repository is untouched: every CRM
file lives inside `project-2-acme-blooms-crm/`, and the only file outside it is
the CI workflow, which GitHub can only read from `.github/workflows/`. That
workflow is path-filtered to the CRM folder and never builds or tests anything
else.

## Implemented requirements

All eight are implemented, tested over real HTTP against a real PostgreSQL, and
visible in the interface.

| | Requirement | Where it lives |
| --- | --- | --- |
| **FR-01** | Record a lead — name, phone, source, note, expected amount in BDT, assigned salesperson, creation date | `POST /api/leads`; every new lead starts in New |
| **FR-02** | Duplicate phone prevention across formats | `domain/phone.ts` normalises to the canonical 11-digit form; the service pre-checks it and a unique index on `normalized_phone` is the backstop |
| **FR-03** | Pipeline New → Proposal sent → Won / Lost; Lost needs a reason; closed leads cannot be reopened | `domain/pipeline.ts` holds the transition table; `PATCH /api/leads/:id/status` |
| **FR-04** | Search by name or phone, partial, newest first, permission-scoped | `GET /api/leads?search=…` — digits match both the stored and the normalised number |
| **FR-05** | Role-based access, enforced in the API | The list query is scoped in SQL; every single-lead route calls `canAccessLead`. The owner also manages assignment |
| **FR-06** | Waiting indicator — derived, never stored; closed leads never wait | `domain/waiting.ts` computes it from `updatedAt` and the clock; the list filter expresses the same rule in SQL |
| **FR-07** | Per-stage count and total in BDT, scoped to the caller | `GET /api/dashboard/pipeline` |
| **FR-08** | Lead history — lead, previous status, new status, actor, timestamp | `GET /api/leads/:id/history`; the status change and the history row are written in one transaction, under a row lock |

Nothing outside the question paper was built: no reminders, teams, quotations,
email integration or file uploads. The full out-of-scope list is in
[`docs/01-brd.md`](docs/01-brd.md).

## Technology stack

| Layer | Technology |
| --- | --- |
| API | NestJS 10, TypeScript 5.7 (strict) |
| Database | PostgreSQL 17, TypeORM 0.3, plain-SQL migrations |
| Web | Next.js 15 (App Router), React 19, TypeScript |
| Icons | `lucide-react` |
| Auth | HS256 token signed with Node's `crypto`; scrypt password hashing; HttpOnly cookie |
| Tests | Jest (unit), Jest + supertest (integration), Playwright (end-to-end) |
| Runtime | Docker Compose |
| CI | GitHub Actions |

## Architecture summary

Three layers, with the rules kept apart from the framework:

- **`api/src/domain/`** — the business rules as plain functions: phone
  normalisation, the transition table, Waiting, the summary arithmetic, the
  access check, money. No NestJS, no TypeORM, no Express. This is what the unit
  tests exercise, with no database and no mocks.
- **`api/src/leads/leads.service.ts`** — owns everything about a lead: reading,
  writing, moving, and the per-lead access rule. A controller is thin, so a
  route added by accident is still covered by the check.
- **One exception filter** turns a domain refusal into a status code and a
  response body. No controller picks a number for itself.

Access is deny by default: a global guard admits a route only when it is
explicitly public, and exactly two are — sign-in and the health check. The role
is read from the account record and carried in the signed token; it is never
taken from a request body.

Three integrity rules are enforced twice, once in the application where the
message can be good and once in PostgreSQL where it cannot be bypassed: one lead
per phone number (unique index), a Lost lead always carries its reason (a
`CHECK` constraint), and a status change with its history is one fact (one
transaction with a `pessimistic_write` row lock).

Full detail: [`docs/05-architecture.md`](docs/05-architecture.md).

## Database summary

Three tables plus the migration ledger. The full ERD, every column and the
requirement-to-schema mapping are in
[`docs/06-database-erd.md`](docs/06-database-erd.md).

| Table | Holds | Notable constraints |
| --- | --- | --- |
| `users` | The three accounts: one owner, two salespeople | `role IN ('OWNER','SALESPERSON')`; unique `email` |
| `leads` | One enquiry | unique `normalized_phone`; `expected_amount > 0`; `source` and `status` constrained; a `CHECK` tying `lost_reason` to `status`; `assigned_to` is `NOT NULL` and `ON DELETE RESTRICT` |
| `lead_history` | One row per status change | `previous_status` nullable — null only on the creation entry; `ON DELETE CASCADE` from the lead |
| `schema_migrations` | Which migrations have run | Each file is applied exactly once, in name order |

TypeORM's `synchronize` is off, so nothing creates schema behind the
migration's back.

## Docker instructions

```bash
cd project-2-acme-blooms-crm
cp .env.example .env
docker compose up -d --build --wait
```

That builds both images, starts PostgreSQL, applies the migrations, runs the
seed, and waits until all three containers report healthy.

| | |
| --- | --- |
| **Web app** | http://localhost:3000 |
| **API** | http://localhost:3001/api |
| **Health** | http://localhost:3001/api/health |

```bash
docker compose down          # keeps the data
docker compose down -v       # also deletes the database volume
```

The database port is not published — only the API reaches it, by service name,
over the Compose network. `depends_on: condition: service_healthy` means the API
starts only when PostgreSQL can accept connections and the web app starts only
when the API can actually serve traffic.

Migrations run automatically on container start. To run them by hand:

```bash
docker compose exec api node dist/seed/migrate.js
```

**Port note.** `.env.example` publishes 3000 and 3001. My own local `.env` uses
3100 and 3101, because the Leave Management containers already occupy 3000 and
3001 on this machine. Nothing in the application is port-specific — the values
come from the environment.

## Local demo credentials

The seed creates three accounts. The passwords come from the environment
(`SEED_PASSWORD_*`) and are never hardcoded; the values below are the
development ones in `.env.example`. The sign-in page lists them as clickable
shortcuts.

| Role | Email | Password |
| --- | --- | --- |
| Owner | `owner@acmeblooms.com` | `owner-dev-password` |
| Salesperson | `karim@acmeblooms.com` | `karim-dev-password` |
| Salesperson | `sumi@acmeblooms.com` | `sumi-dev-password` |

The seed adds six leads across every stage, with history that matches how each
got there, and is **additive and idempotent** — it adds only the leads that are
missing and never deletes. Because the API container runs it on every start, a
seed that emptied the tables would wipe whatever had been recorded.

## Verified results

Everything in this table was run by hand against the real stack, on 18 December
2026.

### Tests

| Suite | Command | Result |
| --- | --- | --- |
| API unit | `npm test` in `api/` | **50 passed / 50**, 7 suites |
| API integration | `npm run test:integration` in `api/` | **37 passed / 37** |
| End-to-end | `npx playwright test` in `e2e/` | **5 passed / 5** |

The unit suite covers phone normalisation, pipeline transitions, Waiting, the
summary arithmetic, role checks, money and token issue/verify — no database, no
HTTP, no mocks.

The integration suite covers every functional requirement over real HTTP against
real PostgreSQL, including every refusal, and the atomicity of the status
change. It creates its own leads with numbers unique to the run, so it can be
run repeatedly against a database that already has data — I ran it twice back to
back to confirm that, after fixing a test that had depended on the state a
previous run left behind.

The end-to-end suite drives the real stack through Chromium: sign-in, recording
a lead and moving it through the pipeline, the duplicate-phone refusal, owner
versus salesperson visibility, and the dashboard numbers. Also run twice back to
back.

### Builds and static checks

| Check | Result |
| --- | --- |
| API lint | Clean |
| API typecheck (`tsc --noEmit`) | Clean |
| API build (`nest build`) | Succeeds |
| Web lint | `✔ No ESLint warnings or errors` |
| Web typecheck | Clean |
| Web build (`next build`) | Succeeds — 7 routes |

### Docker

All three containers build and report healthy. Data persistence was verified
twice: after `docker compose restart`, and after a full
`docker compose down` followed by `docker compose up -d --build --wait`. In both
cases the leads were identical before and after, ids and statuses included.

### GitHub Actions CI

**Run on GitHub, green.** The workflow is
`.github/workflows/acme-blooms-crm.yml`. Run #1 fired on the first push to
`feature/week-2-crm` and every job passed:
<https://github.com/mafiulululu/acme-leave-management/actions/runs/50293042165>

It triggers on pushes to `feature/week-2-crm` and on pull requests targeting
that branch, path-filtered to `project-2-acme-blooms-crm/**` and the workflow
file itself. Four jobs, all `success`:

| Job | What it does | Result |
| --- | --- | --- |
| **API** | `npm ci`, lint, typecheck, unit tests, build | Passed |
| **API integration** | The same, plus a PostgreSQL service container, migrations, the seed and the integration suite | Passed |
| **Web** | `npm ci`, lint, typecheck, production build | Passed |
| **E2E** | Brings the whole stack up with Compose and runs the Playwright journeys | Passed |

The E2E job waits on the other three, so it also proves the pipeline order:
the browser journeys only ran because lint, unit, integration, and both builds
had already succeeded.

## Genuine known limitations

- **Logout does not revoke the token.** It clears the browser's cookie; a token
  captured before the logout stays valid until it expires (8 hours by default).
  There is no session table and no token denylist.
- **No account management.** There is no sign-up, password reset or user
  administration screen. The three accounts come from the seed.
- **No delete.** A lead cannot be deleted or archived — a mistake is corrected
  by editing it, or by marking it Lost with a reason.
- **Whole taka only.** Amounts are integers end to end; a fractional amount is
  refused rather than rounded.
- **Closed lead details stay editable, by design.** A typo in a Won lead's phone
  number is a data-entry error, not a pipeline move, so only the *status* is
  immutable.
- **The lead list shows 10 rows a page.** The API accepts up to 100; the
  interface fixes it at 10.
- **The integration suite writes directly to the database** to backdate one
  lead's last activity. Waiting is derived from a timestamp, so putting a lead
  eight days into the past is the only way to observe a genuinely neglected one
  without waiting a week. It is test-only; the application never writes
  `updated_at` by hand.

## Documentation

| Document | What it covers |
| --- | --- |
| [`README.md`](README.md) | Setup, running it, the demo accounts, tests, CI, configuration |
| [`docs/01-brd.md`](docs/01-brd.md) | The business problem, objective, rules, and what is out of scope |
| [`docs/02-prd.md`](docs/02-prd.md) | The screens, the permissions, each requirement in product terms |
| [`docs/03-requirement-analysis.md`](docs/03-requirement-analysis.md) | What was ambiguous, what was decided, and why |
| [`docs/04-srs.md`](docs/04-srs.md) | Interfaces, data, behaviour, and the verification matrix |
| [`docs/05-architecture.md`](docs/05-architecture.md) | Layering, request lifecycle, security and integrity design |
| [`docs/06-database-erd.md`](docs/06-database-erd.md) | The ERD, every table, and where each requirement lives in the schema |
| [`docs/07-api-specification.md`](docs/07-api-specification.md) | Every endpoint, with real request and response bodies |
