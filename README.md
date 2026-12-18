# Project 1 — Leave Management (Acme Textiles)

AI-DLC workspace for **Project 1 — Leave Management**. Built from scratch against three authoritative instruction files. All nine units **U-1 … U-9** are implemented: a NestJS + TypeORM + PostgreSQL API (`api/`), a Next.js web app (`web/`), a Playwright end-to-end suite (`e2e/`) and a Docker Compose stack (`docker-compose.yml`).

## Layout

| Path | What it is |
|------|------------|
| `inputs/` | The three authoritative instruction files. **The only inputs** for business scope, requirements and assessment rules. |
| `aidlc-docs/` | All AI-DLC documentation. Business documents live here, never application code. |
| `aidlc-docs/aidlc-state.md` | Current stage, decisions and constraints. |
| `aidlc-docs/audit.md` | Dated log of every action, answer and decision. |
| `aidlc-docs/inception/requirements/` | Requirements stage output (BRD, PRD, SRS). |
| `aidlc-docs/inception/application-design/` | Architecture diagram and ERD. |
| `aidlc-docs/construction/plans/` | The unit code generation plans. |
| `aidlc-docs/construction/u-1-foundations-and-data-access/code/` | U-1's three summary artefacts. |
| `aidlc-docs/construction/u-2-pure-domain-rules/code/` | U-2's summary artefact. |
| `aidlc-docs/construction/u-3-access-and-accounts/code/` | U-3's three summary artefacts. |
| `aidlc-docs/construction/u-4-employee-leave/code/` | U-4's three summary artefacts. |
| `api/` | The backend — NestJS. `api/src/persistence/` (C-14), `api/src/common/errors/` (C-15), `api/src/domain/` (C-9 … C-12), `api/src/auth/` + `api/src/identity/` + `api/src/leave-types/` + `api/src/common/guards/` (C-1, C-2, C-3), `api/src/leave-requests/` + `api/src/balances/` + `api/src/common/transaction/` (C-4, C-5, S-3, S-4), `api/tests/` (the units' own unit tests). |
| `api/openapi.yaml` | The **shared OpenAPI document**, authored by U-3 (D-UG-01 · NFR-01) and extended by each unit that owns an endpoint. All 17 SRS endpoints appear in full. |
| `web/` | The frontend — Next.js 15 (App Router, React 19). Every page of the browser workflow: sign in, employee requests + apply + balances, manager team list + decision view, HR records + balances. |
| `e2e/` | The Playwright suite (U-9): the core apply → approve → letter → HR workflow and the accessibility/UX checkpoints, run against the Docker Compose stack. |
| `.aidlc/` | AWS AI-DLC v1.0.0 rules bundle. **Read-only — never edited.** |
| `_bmad/` | BMAD method folder. Committed to git, as the mentor's instructions require. |

## Authoritative sources

| File | Role |
|------|------|
| `inputs/hr-question-paper-project-1.md` | The only source for Project 1 business scope and requirements. |
| `inputs/erp-assessment-dos-and-donts 2.srt` | Mandatory assessment rules. |
| `inputs/hr-module-common-instructions.md` | Mentor workflow and deliverable instructions. |

Nothing outside these three files may be used to derive a requirement, business rule, actor, workflow or assumption. Where they leave something open, the choice and its reason are written into the SRS.

## Unit summaries (U-1 … U-4)

**U-1 — Foundations and Data Access** (Wave 1; depends on nothing).

| Component | What was generated |
|-----------|--------------------|
| **C-14** Repositories | Six repositories, **24 accessors** — no delete accessor anywhere. TypeORM (D-CG-04). |
| **C-15** Error Handling | `GlobalExceptionFilter` — the six-row typed-error map, the validation pipe's 422 branch, and the fail-closed generic failure. |
| Entity mapping | Six entities, `uuid` primary keys, `date` working dates, `timestamptz` UTC timestamps. |
| Unit tests | Three Jest suites (D-CG-05), **99 assertions**, all passing. |

**Database schema and seed.** `api/migrations/001_initial_schema.sql` is applied by `api/src/seed/migrate.ts` and the demo data is inserted by `api/src/seed/seed.ts` (`npm run migrate` / `npm run seed` after `npm run build`, or `node dist/seed/*.js` inside the api container). Both are idempotent and never overwrite existing rows; `app.module.ts` keeps `synchronize: false` and `migrationsRun: false`.

**U-2 — Pure Domain Rules** (Wave 1; depends on nothing).

| Component | What was generated |
|-----------|--------------------|
| **C-9** Working-Day Engine | `working-days.ts` — `count`; `year-split.ts` — `splitByYear`. The day arithmetic lives once, in `working-days.ts`. |
| **C-10** Balance Engine | `balance-rules.ts` — `remaining`, `assertSufficient`, `project`. The subtraction exists in exactly one place (INV-3). |
| **C-11** Overlap Engine | `overlap-rules.ts` — `overlaps`, `assertNoOverlap`. **No status awareness** — Open Item 27 item 7 is carried forward. |
| **C-12** Request Lifecycle | `lifecycle-rules.ts` — the four statuses, the four assertions, and the concrete `DomainError` subclass. |
| Value types | `value-types.ts` — the nine published types. **It imports nothing.** |
| Unit tests | Six example-based suites (**143 assertions**) plus the PBT suite (**13 properties**) — **156 tests**, all passing. |

`domain/` imports **exactly one module outside itself** — `api/src/common/errors/domain-errors.ts`, by file rather than through the barrel — and **nothing under `persistence/`**. Every rule is pure: no state between calls, no clock, no transaction, no network, and no status code chosen inside a rule.

**U-3 — Access and Accounts** (Wave 2; depends on U-1 and U-2).

| Component | What was generated |
|-----------|--------------------|
| **C-1** Auth | `POST /api/auth/login` (200, the one public route) and `POST /api/auth/logout` (204, guarded). `SignInDto` declares `email` and `password` and **deliberately no `role` property** (D-P1-18) — the role is read from the account record. |
| **C-2** Identity & Access | `RoleGuard` (authenticate, then compare the route's declared role, **deny by default**) and `OwnershipGuard` (the guard half of the two-layer object check). `IdentityService` is the service half. |
| **C-3** Leave Types | `GET /api/leave-types` (200) — and **no other route**. There is no create, update or delete method. |
| **S-1 / S-2** | `AuthService.signIn` and `AuthService.logout`; `LeaveTypesService.list`. |
| **The cookie contract** | One definition used by both operations, so the cookie set at sign-in and the cookie cleared at logout always match: `HttpOnly; Secure; SameSite=Strict; Path=/api`, with `Max-Age` equal to the token's own expiry at creation and `0` at clearing. |
| **The token** | HS256 over Node's built-in `crypto` — **no dependency was added**. The signature comparison is constant-time, and `alg: none` is refused rather than honoured. |
| **OpenAPI** | `api/openapi.yaml` — the initial shared document (D-UG-01 · NFR-01). |
| Unit tests | Five example-based suites (**130 tests**) plus the PBT suite for **P-6** (**10 properties**) — **140 tests**, all passing. |

`POST /api/auth/logout` **revokes nothing** — no session table, no token denylist, no refresh token, no new persistence of any kind (SRS §3.7). A JWT captured before the logout stays valid until its normal expiry. This is a deliberate, user-approved trade-off, not an oversight.

**U-4 — Employee Leave** (Wave 3; depends on U-1, U-2 and U-3).

| Component | What was generated |
|-----------|--------------------|
| **C-4** Leave Requests (employee) | Five routes — `GET /api/leave-requests` (200) · `POST /api/leave-requests` (201) · `POST /api/leave-requests/preview` (200) · `GET /api/leave-requests/:id` (200) · `POST /api/leave-requests/:id/cancel` (200). |
| **C-5** Balances (employee) | `GET /api/balances` (200) — and **no second route**. There is no write method; the balance moves only on approval, which is U-5's. |
| **S-3** `EmployeeRequestsService` | `listOwn` · `getOwn` · `preview` · `submit` · `cancel`, and the four wire types. |
| **S-4** `EmployeeBalancesService` | `listOwn`, and `LeaveBalanceView`. |
| **T-1** Submission | The overlap test, the per-year sufficiency test, the request insert and the split-row inserts — **and nothing else**. Both refusals run before the first write, so a refused submission writes nothing at all. |
| **T-3** Cancellation | The pending check and the status write — **and nothing else**. No balance row is touched, because nothing was reserved at submission. |
| **The transaction runner** | `common/transaction/transaction.runner.ts` — the **one** place a transaction opens. It hands the work a scope of U-1's own repository classes constructed against the transactional `EntityManager`, so no U-1 file was edited and the six repositories stay the only route to a row. |
| **The ownership adapter** | U-3 exports `OwnershipGuard` unapplied; U-4 supplies the record loader and applies it to **exactly the two id-addressed routes**. A path id that is not a uuid answers the same 404 without reaching the driver. |
| **The DTOs** | Every constraint message begins with the **snake_case** field name, so the 422 names `end_date` while the wire stays camelCase. `isRealIsoDate` round-trips the parsed value, so `2028-02-31` is refused rather than silently rolling forward. |
| **OpenAPI** | The six U-4 operations completed in full — request schemas, response schemas, parameters and status codes, **plus 403 on each** because none of the six admits `HR_OFFICER`. |
| Unit tests | Three example-based suites — **114 tests**, all passing. |

**The one write this unit must never make is `used_days`.** U-4 reads the balance; the only write in the system is U-5's `LeaveBalanceRepository.incrementUsedDays` (SR-03 · D-P1-09).

**All six U-4 routes declare `EMPLOYEE` and `MANAGER` and not `HR_OFFICER`** — the route-role map is fixed by SRS §2 and is not negotiable at the component level. An HR officer calling any of the six is refused with **403**; their own surfaces are `/api/hr/...` (U-6).

**Another employee's record answers 404, never 403**, and a record that does not exist answers the same 404 — so the system does not confirm that the record exists (NFR-13 · SR-14). The object-level check runs twice: at the boundary before the business rules, and inside the service immediately before the read is returned and immediately before the write.

**Both `PENDING` and `APPROVED` requests block an overlap** at submission; a `REJECTED` or `CANCELLED` request is retained but no longer represents an absence, so it does not block. **Open Item 27 item 7 stays open** until the user confirms the position.

## Running the stack

1. Copy `.env.example` to `.env` and fill in the blank values (database password, seed passwords, `AUTH_TOKEN_*`). `.env` is never committed.
2. `docker compose up -d --build` — starts PostgreSQL, the api (port 3001) and the web app (port 3000).
3. Once, on a fresh volume, create the schema and seed the demo data (the migration and seed are idempotent and never overwrite existing rows):

   ```
   docker compose exec api node dist/seed/migrate.js
   docker compose exec api node dist/seed/seed.js
   ```

4. Open http://localhost:3000 and sign in. The three demo accounts are listed under [Demo Login Credentials](#demo-login-credentials); the seed also creates the `@acme.example` accounts (employee `rina.akter@acme.example`, manager `kamal.hossain@acme.example`, HR `hr.officer@acme.example`; passwords are the `SEED_PASSWORD_*` values in `.env`).

## Demo Login Credentials

These three accounts are created by the seed (`api/src/seed/seed-data.ts`, inserted by `api/src/seed/seed.ts`). Passwords are hashed by the existing password service (`api/src/auth/password.ts`) before insert — no plaintext password is stored in the database.

| Role | Email | Password |
|------|-------|----------|
| Employee | `employee@gmail.com` | `12345678` |
| Manager | `manager@gmail.com` | `12345678` |
| HR Officer | `hr@gmail.com` | `12345678` |

The demo employee reports to the demo manager, so this pair can run the apply → approve workflow end to end. Re-running the seed is safe: it is idempotent and does not duplicate accounts or reset existing data.

## Running the tests

```
cd api
npm install
npm test                                               # 29 suites, 737 tests — no database or network needed
npx eslint "{src,tests}/**/*.ts"                       # lint
npx tsc --noEmit                                       # type check
```

```
cd web
npx tsc --noEmit                                       # type check
npm run lint                                           # lint
```

```
cd e2e
npm install
npx playwright install chromium
npx playwright test                                    # 9 tests against the running stack (starts it via docker compose if needed)
```

The e2e suite talks to the stack only through the browser at http://localhost:3000 and reads credentials from the repository `.env` (QA-245 — nothing hardcoded). It is re-runnable: the workflow spec picks a free Mon–Wed in a seeded leave year for an employee who still has balance, and asserts the balance movement relative to the figures it reads first.

## Status

All units U-1 … U-9 implemented and verified: API 29 suites / 737 tests green, web type-check and lint clean, e2e 9 tests green against the Docker Compose stack, and the core browser workflow (apply → preview → approve → balance moves → English/Bangla PDF letters → HR read-only) verified end to end.
