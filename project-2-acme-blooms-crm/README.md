# Acme Blooms CRM

A lead and pipeline manager for a flower shop. Every enquiry is recorded once,
owned by exactly one salesperson, and moved through a visible pipeline — so no
customer is called twice, no enquiry is lost, and the owner can see what the
pipeline is worth.

Week 2 project. It lives entirely inside `project-2-acme-blooms-crm/` on the
`feature/week-2-crm` branch, and does not touch the Leave Management project in
the same repository.

---

## What it does

| | |
| --- | --- |
| **Record a lead** | Customer name, phone number, source (Phone / Facebook / Website), note, expected amount in BDT, assigned salesperson, creation date. |
| **Refuse a duplicate phone** | `01711000000`, `01711-000000` and `+8801711000000` are one customer. The check runs in the application *and* in a unique index. |
| **Move it along the pipeline** | New → Proposal sent → Won or Lost. Lost requires a reason. Won and Lost are final — a closed lead is never reopened. |
| **Find it** | Partial search on customer name or phone number, newest first, respecting who may see what. |
| **Keep people in their own lane** | The owner sees every lead and manages assignment; a salesperson sees only their own. Enforced by the API, not just the interface. |
| **Spot the neglected ones** | Every lead shows the date it came in. One untouched for seven days shows **Waiting** — derived from the clock, never stored. |
| **See the money** | Per stage: how many leads, and their total. Plus what is still in play and what the whole book is worth. |
| **Answer "who moved this?"** | Every status change is recorded with the previous status, the new status, who made it and when — written in the same transaction as the change itself. |

## Stack

| Layer | Technology |
| --- | --- |
| API | NestJS 10, TypeScript 5.7 (strict) |
| Database | PostgreSQL 17, TypeORM 0.3, SQL migrations |
| Web | Next.js 15 (App Router), React 19, TypeScript |
| Icons | `lucide-react` |
| Auth | HS256 token signed with Node's `crypto`; scrypt password hashing |
| Tests | Jest (unit), Jest + supertest (integration), Playwright (end-to-end) |
| Runtime | Docker Compose |

## Project layout

```
project-2-acme-blooms-crm/
├── api/                  NestJS API
│   ├── migrations/       001_initial_schema.sql
│   ├── src/
│   │   ├── domain/       the rules — no framework, no database
│   │   ├── leads/        controller, service, DTOs, validators
│   │   ├── auth/         guard, token, cookie, password
│   │   ├── dashboard/    pipeline numbers
│   │   ├── persistence/  entities
│   │   ├── common/       errors, exception filter, app wiring
│   │   └── seed/         migrate, seed
│   └── tests/            unit/ and integration/
├── web/                  Next.js application
│   ├── src/app/          the routes, and the design system
│   ├── src/components/   AppShell, Badges, Brand
│   └── src/lib/          api client, session, formatting
├── e2e/                  Playwright browser journeys
├── docs/                 BRD, PRD, analysis, SRS, architecture, ERD, API spec
├── docker-compose.yml
├── .env.example
└── submission.md
```

## Running it

### Prerequisites

- Docker with Compose v2
- Node.js 22 and npm — only if you want to run the tests or develop outside Docker

### 1. Configure the environment

```bash
cd project-2-acme-blooms-crm
cp .env.example .env
```

`.env` is gitignored. The values in `.env.example` are development placeholders
and are fine for a local run; change `POSTGRES_PASSWORD` and
`AUTH_TOKEN_SECRET` before putting this anywhere real.

If ports 3000 or 3001 are already taken on your machine, change `WEB_PORT` and
`API_PORT` — and `WEB_ORIGIN` and `NEXT_PUBLIC_API_BASE_URL` to match.

### 2. Start the stack

```bash
docker compose up -d --build --wait
```

That builds the API and the web app, starts PostgreSQL, and waits until all
three report healthy. The API container applies its migrations and then its
seed before it starts serving.

### 3. Open it

| | |
| --- | --- |
| **Web app** | http://localhost:3000 |
| **API** | http://localhost:3001/api |
| **Health** | http://localhost:3001/api/health |

### 4. Stop it

```bash
docker compose down          # keeps the data
docker compose down -v       # also deletes the database volume
```

### Development accounts

The seed creates three accounts. Their passwords come from the environment
(`SEED_PASSWORD_*` in `.env`) and are never hardcoded; the values in
`.env.example` are the development ones.

| Role | Email | Password |
| --- | --- | --- |
| Owner | `owner@acmeblooms.com` | `owner-dev-password` |
| Salesperson | `karim@acmeblooms.com` | `karim-dev-password` |
| Salesperson | `sumi@acmeblooms.com` | `sumi-dev-password` |

The sign-in page lists them as clickable shortcuts.

### Seed data

Six leads across every stage, with history that matches how each got there.
The dates are backdated so the Waiting indicator is visible immediately: Rina
Islam has not been touched for sixteen days and shows **Waiting · 16d**.

The seed is **additive and idempotent** — it adds only the leads that are
missing and never deletes. Because the API container runs it on every start, a
seed that emptied the tables would wipe whatever you had recorded.

## Migrations

Migrations are plain SQL in `api/migrations/`, applied in name order and
recorded in `schema_migrations`, so each one runs exactly once. TypeORM's
`synchronize` is off — nothing creates schema behind the migration's back.

They run automatically when the API container starts. To run them by hand:

```bash
docker compose exec api node dist/seed/migrate.js
```

## Tests

### Unit — the domain rules

No database, no HTTP server, no mocks.

```bash
cd api
npm ci
npm test
```

50 tests over phone normalisation, pipeline transitions, Waiting, the pipeline
summary, role checks, money and token issue/verify.

### Integration — the real API on a real database

Every functional requirement, over real HTTP, against real PostgreSQL.

```bash
cd api
npm ci
npm run build
npm run migrate && npm run seed      # against the DATABASE_URL you exported
npm run test:integration
```

37 tests. The suite needs a PostgreSQL it may write to; it creates its own
leads with numbers unique to the run, so it can be run repeatedly against a
database that already has data.

### End-to-end — the browser journeys

```bash
cd e2e
npm ci
npx playwright install chromium
E2E_WEB_ORIGIN=http://localhost:3000 npx playwright test
```

5 tests driving the real stack through Chromium: sign-in, recording a lead and
moving it through the pipeline, the duplicate-phone refusal, owner versus
salesperson visibility, and the dashboard numbers. The Playwright config starts
the stack itself if one is not already running.

## Continuous integration

`.github/workflows/acme-blooms-crm.yml` runs on pushes to `feature/week-2-crm`
and on pull requests targeting it, and only when something inside
`project-2-acme-blooms-crm/` changed. Four jobs:

| Job | What it does |
| --- | --- |
| **API** | `npm ci`, lint, typecheck, unit tests, build |
| **API integration** | The same, plus a PostgreSQL service container, migrations, the seed, and the integration suite |
| **Web** | `npm ci`, lint, typecheck, production build |
| **E2E** | Brings the whole stack up with Compose and runs the Playwright journeys |

## Documentation

| Document | What it covers |
| --- | --- |
| [`docs/01-brd.md`](docs/01-brd.md) | The business problem, the objective, the rules, and what is out of scope |
| [`docs/02-prd.md`](docs/02-prd.md) | The screens, the permissions, and each requirement in product terms |
| [`docs/03-requirement-analysis.md`](docs/03-requirement-analysis.md) | Each requirement read closely: what was ambiguous, what was decided, and why |
| [`docs/04-srs.md`](docs/04-srs.md) | Interfaces, data, behaviour and the verification matrix |
| [`docs/05-architecture.md`](docs/05-architecture.md) | The layering, the request lifecycle, and the security and integrity design |
| [`docs/06-database-erd.md`](docs/06-database-erd.md) | The entity-relationship diagram, every table, and where each requirement lives in the schema |
| [`docs/07-api-specification.md`](docs/07-api-specification.md) | Every endpoint, with real request and response bodies |

## Configuration

Every setting is read from the environment; the API refuses to start when a
required one is missing. See `.env.example` for the full list.

| Variable | Purpose |
| --- | --- |
| `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_PASSWORD` | Database credentials |
| `DATABASE_URL` | The API's connection string |
| `API_PORT`, `WEB_PORT` | Published host ports |
| `AUTH_TOKEN_SECRET` | Token signing key — **no default** |
| `AUTH_TOKEN_LIFETIME_SECONDS` | Token lifetime; also the cookie's `Max-Age` |
| `AUTH_TOKEN_ISSUER`, `AUTH_TOKEN_AUDIENCE` | Checked on every verification |
| `AUTH_COOKIE_NAME`, `AUTH_COOKIE_SECURE` | The session cookie's name and whether it is HTTPS-only |
| `WEB_ORIGIN` | CORS origin — a literal value, never `*` |
| `NEXT_PUBLIC_API_BASE_URL` | Inlined at build time; the URL the *browser* uses |
| `SEED_PASSWORD_OWNER`, `SEED_PASSWORD_KARIM`, `SEED_PASSWORD_SUMI` | Development seed passwords |

## Notes on scope

Deliberately **not** built, because they were not asked for: reminders or
notifications, teams, quotations, email integration, file uploads, and any
other ERP module. The full list is in the BRD.
