# Architecture Overview — Acme Blooms CRM

**Project:** Acme Blooms CRM (Week 2 project)
**Folder:** `project-2-acme-blooms-crm/`
**Branch:** `feature/week-2-crm`
**Date:** 18 December 2026

---

## 1. The shape of the system

```
┌──────────────────────────────────────────────────────────────────────┐
│  Browser — Next.js 15 / React 19                                     │
│                                                                      │
│   app/          login · dashboard · leads · leads/new · leads/[id]   │
│   components/   AppShell · Badges · Brand                            │
│   lib/          api.ts (the one HTTP client) · session · format      │
└───────────────────────────────┬──────────────────────────────────────┘
                                │  fetch, credentials: 'include'
                                │  HttpOnly session cookie
┌───────────────────────────────▼──────────────────────────────────────┐
│  API — NestJS 10                                                    │
│                                                                      │
│   auth/         guard (deny by default) · service · token · cookie   │
│   leads/        controller · service · DTOs · validators            │
│   dashboard/    controller                                          │
│   health/       controller                                          │
│   domain/       phone · pipeline · waiting · roles · money · summary │
│   persistence/  entities                                            │
│   common/       errors · exception filter                           │
│   seed/         migrate · seed                                      │
└───────────────────────────────┬──────────────────────────────────────┘
                                │  pg wire, over the Compose network
┌───────────────────────────────▼──────────────────────────────────────┐
│  PostgreSQL 17 — users · leads · lead_history · schema_migrations    │
└──────────────────────────────────────────────────────────────────────┘
```

## 2. Layering, and why

### 2.1 The domain has no framework in it

`api/src/domain/` contains the rules and nothing else:

| File | Rule |
| --- | --- |
| `phone.ts` | Normalisation to the canonical 11-digit number. |
| `pipeline.ts` | The transition table, and the Lost-reason rule. |
| `waiting.ts` | `isWaiting`, `daysSince`, and the seven-day threshold. |
| `pipeline-summary.ts` | The per-stage arithmetic. |
| `roles.ts` | `canAccessLead`, `canReassignLead`, `isOwner`. |
| `money.ts` | Whole-taka parsing and taka formatting. |
| `sources.ts` | The three enquiry sources. |

None of it imports NestJS, TypeORM or Express. That is not purity for its own
sake — it means the rules that matter most can be tested with no database, no
HTTP server and no mocks, and they are the same functions the service calls. A
test that needs a running PostgreSQL to check whether `New → Won` is refused
would be testing the plumbing, not the rule.

### 2.2 The service owns the rules about data

`LeadsService` is where a lead is read, written and moved. Access is checked
here, not in the controller, because a controller is thin and a route can be
added by accident — a new route that forgets the check is the only way a leak
happens, and putting the check in the service makes that route safe by default.

### 2.3 The controllers are thin

A controller method reads the actor and the validated input, calls one service
method, and returns what it gets. No controller picks a status code for a
business refusal; that happens in one exception filter, from the error's own
class.

### 2.4 One place chooses a status code

`HttpExceptionFilter` maps `DomainError` subclasses to HTTP statuses. Every
refusal the domain can raise is one of six classes — bad request,
unauthenticated, forbidden, not found, conflict, validation — and the filter is
the only code that turns one into a number and a response body. Anything that
is neither a `DomainError` nor an `HttpException` is a bug: it is logged with
its stack and answered `500` with a generic message, so an internal failure
never leaks a table name into a response.

### 2.5 The browser talks to the API in exactly one place

`web/src/lib/api.ts` has a single `request()` function. Credentials, the base
URL and the error shape are handled there once, so no component decides how to
fetch. A failure becomes an `ApiError` carrying the API's own message, status,
code and field — which is what lets the new-lead form put a duplicate-phone
message against the phone field rather than in a banner.

## 3. Request lifecycle

A `PATCH /api/leads/:id/status` from a browser:

```
1. AuthGuard          reads the cookie, verifies the token, attaches request.actor
2. ValidationPipe     validates and transforms ChangeStatusDto
3. LeadsController    passes actor + input to LeadsService.changeStatus
4. LeadsService       loads the lead; canAccessLead → 403 if not theirs
5.   domain           isClosed → 422 LEAD_CLOSED
6.   domain           validateTransition → 422 INVALID_TRANSITION / LOST_REASON_REQUIRED
7.   transaction      SELECT … FOR UPDATE; status changed underneath? → 409
8.   transaction      UPDATE leads; INSERT lead_history
9.   COMMIT
10. LeadsService      re-reads and builds the view — Waiting computed here
11. Filter            maps any DomainError to a status and a body
```

Steps 7 and 8 are one transaction. There is no window in which the lead has
moved and the history does not say so.

## 4. Security architecture

| Concern | How it is handled |
| --- | --- |
| **Authentication** | A global `APP_GUARD` denies every route unless it is explicitly `@Public()`. Two routes are public: sign-in and the health check. |
| **Passwords** | scrypt with a per-password salt, stored as `scrypt$N$r$p$salt$hash`. The cost parameters travel with the hash, so raising the cost later does not invalidate existing rows. Verification is constant-time. |
| **Tokens** | HS256 JWT signed with Node's `crypto` — no dependency. Verification checks signature (constant-time), algorithm (exactly `HS256`; `alg: none` is refused), expiry, issuer and audience. |
| **Session transport** | An HttpOnly, `SameSite=Lax` cookie. `Secure` is added when `AUTH_COOKIE_SECURE=true`. A `Bearer` header is accepted for clients that cannot hold a cookie. |
| **Account enumeration** | A wrong password and an unknown email produce the identical `401` and message. |
| **Authorisation** | Two layers: the list query is scoped in SQL, and every single-lead route calls `canAccessLead`. The role comes from the account record, carried in the signed token — never from a request body. |
| **Injection** | Every query is built with TypeORM's query builder and bound parameters. No SQL is assembled from user input. |
| **CORS** | One literal origin from `WEB_ORIGIN`, with credentials. Never `*`. |
| **Secrets** | All from the environment; the process refuses to start without `AUTH_TOKEN_SECRET`. `.env` is gitignored; `.env.example` carries development placeholders only. |
| **Information disclosure** | Unexpected failures return a generic message; the stack goes to the log. |

## 5. Data integrity architecture

Three rules are enforced twice — once in the application, where the error
message can be good, and once in PostgreSQL, where it cannot be bypassed:

| Rule | Application | Database |
| --- | --- | --- |
| One lead per phone number | A pre-check on `normalized_phone` returning `409` with the existing customer's name | A unique index on `normalized_phone` |
| A Lost lead has a reason | `validateTransition` returning `422 LOST_REASON_REQUIRED` | A `CHECK` constraint tying `lost_reason` to `status` |
| A status change and its history are one fact | One `dataSource.transaction()` | One transaction; the row is locked with `pessimistic_write` |

The unique index is what makes FR-02 true under concurrency: two requests can
both pass the pre-check at the same moment, and the second insert still fails.

## 6. The derived Waiting indicator

Waiting is a function, not a column:

```
isWaiting(lead, now) = !isClosed(lead.status) && daysSince(lead.updatedAt, now) >= 7
```

`daysSince` floors and clamps at zero. The list filter uses the same rule
expressed in SQL (`status IN ('NEW','PROPOSAL_SENT') AND updated_at <= now() -
7 days`), so the badge and the filter cannot disagree.

There is no scheduled job. A stored flag would need one to stay true, and a job
that fails leaves the data quietly wrong. Derived from a timestamp and the
clock, the indicator cannot drift.

## 7. Frontend architecture

| Concern | Approach |
| --- | --- |
| **Rendering** | Next.js App Router. Pages are client components — every screen reads live data through the API and there is no server-side data fetching to keep in step. |
| **Session** | One `SessionProvider` at the root probes `/api/auth/me` once. No screen fetches the current user on its own, so two screens can never disagree about who is signed in. |
| **State** | Local component state. There is no global store: the data is a list, a summary and a detail, each loaded by the screen that shows it. |
| **URL as state** | The lead list mirrors every filter into the URL, so a filtered view can be shared and survives a reload. |
| **Design tokens** | `globals.css` defines the palette, the type scale, the spacing rhythm, the stage colours and the radii as custom properties; `components.css` composes from them and sets no colour directly. A change to one token moves the whole product. |
| **Responsiveness** | A sidebar that becomes a drawer below 900px, tables that drop secondary columns on small screens, and a login page that stacks. |

## 8. Runtime architecture

```
docker compose
├── db      postgres:17-alpine   named volume crm_data
│           healthcheck: pg_isready
├── api     node:22-alpine       depends on db being healthy
│           command: migrate → seed → exec node dist/main.js
│           healthcheck: wget /api/health  (which runs SELECT 1)
└── web     node:22-alpine       depends on api being healthy
            build arg NEXT_PUBLIC_API_BASE_URL, inlined at build time
```

`depends_on: condition: service_healthy` means the API starts only when
PostgreSQL can actually accept connections, and the web starts only when the API
can actually serve traffic — the health endpoint checks the database, not merely
that the process is alive.

The database's port is not published. Only the API reaches it, by service name,
over the Compose network.

## 9. Directory structure

```
project-2-acme-blooms-crm/
├── api/
│   ├── migrations/          001_initial_schema.sql
│   ├── src/
│   │   ├── auth/            guard, service, token, cookie, password, config
│   │   ├── common/          errors, http-exception.filter
│   │   ├── dashboard/       controller, module
│   │   ├── domain/          phone, pipeline, waiting, roles, money, sources, summary
│   │   ├── health/          controller, module
│   │   ├── leads/           controller, service, dto, validators, module
│   │   ├── persistence/     entities, module
│   │   ├── seed/            migrate, seed
│   │   ├── app.module.ts
│   │   └── main.ts
│   ├── tests/
│   │   ├── unit/            7 suites — the domain rules
│   │   └── integration/     the real HTTP surface on a real database
│   ├── Dockerfile
│   └── package.json
├── web/
│   ├── src/
│   │   ├── app/             layout, globals.css, components.css, and the routes
│   │   ├── components/      AppShell, Badges, Brand
│   │   └── lib/             api, session, toast, format, types
│   ├── Dockerfile
│   └── package.json
├── e2e/
│   ├── tests/crm.spec.ts    the browser journeys
│   └── playwright.config.ts
├── docs/                    this folder
├── docker-compose.yml
├── .env.example
├── README.md
└── submission.md
```

## 10. Decisions worth knowing about

| Decision | Alternative | Why this one |
| --- | --- | --- |
| A hand-rolled HS256 token | A JWT library | One fewer dependency, and the verification rules — constant-time compare, refuse `alg: none`, check issuer and audience — are visible in the code rather than assumed. |
| A hand-rolled scrypt hasher | bcrypt | No native build to fail in a container, and the cost parameters can travel with the hash. |
| 403 rather than 404 for another salesperson's lead | 404 to hide existence | This is a three-person shop. Pretending a lead does not exist confuses the user and protects nothing. |
| Additive, non-deleting seed | A seed that resets the tables | The API container runs the seed on every start; a resetting seed would wipe whatever the user had recorded, and the named volume would be pointless. |
| Closed lead details stay editable | Freeze everything on a closed lead | A typo in a Won lead's phone number is a data-entry error, not a pipeline move. Only the *status* is immutable. |
| Whole-taka integers | Decimal money | No poisha in this business; one representation end to end means no rounding anywhere. |
| No global state library | Redux or similar | The data is a list, a summary and a detail. A store would add indirection without removing any. |
