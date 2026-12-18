# Component Dependencies — Project 1: Leave Management (Acme Textiles)

**Stage:** Inception — Application Design (Gate H)
**Date:** 2026-12-15
**Status:** Design artefact — awaiting the user's explicit approval
**Derived from:** `aidlc-docs/inception/requirements/srs.md` §1.1, §1.2, §2 (and §2.2's logout row as amended on 2026-12-15 under the user's approved U-1 decision B); `aidlc-docs/inception/plans/application-design-plan.md` §6 (the dependency model), §9 (the answers), §14 (the analysis); D-P1-01, D-P1-15, D-P1-19, D-P1-31, D-P1-37.

---

## 1. The Four Governing Rules

The dependency model is not a preference. Each of the four rules below is the direct consequence of an approved decision or requirement, and breaking one of them breaks that.

| # | Rule | Why |
|---|------|-----|
| **D-1** | **A dependency is one-directional and declared.** `domain/` depends on nothing. `persistence/` depends on nothing but the database. `domain/` never depends on `persistence/` | NFR-15 and mentor Test rule 2 require a unit test per business rule *"away from the database and the network"*. A domain rule that could reach a repository could not be tested that way |
| **D-2** | **A module reaches another module's data only through its service.** No module imports another module's repository | It keeps the ownership check in one place, and it keeps the rule that governs a write in the service that performs it |
| **D-3** | **The `web/` part depends on the API over HTTP only.** It never connects to PostgreSQL | SRS §1.1; SECURITY-07 — the web container holds no database credentials, so there are none to leak |
| **D-4** | **`e2e/` depends on the running stack only**, as a client | D-P1-01, D-P1-31 — it is a test suite, not a component of the running system |

---

## 2. The Layer Model

Four layers, and the arrows only ever point one way.

```
┌──────────────────────────────────────────────────────────────┐
│  e2e/          Playwright — a client of the running stack     │
└───────────────────────────┬──────────────────────────────────┘
                            │ HTTP (drives the browser)
                            ▼
┌──────────────────────────────────────────────────────────────┐
│  web/          Next.js — W-1 … W-5                           │
│                calls the API over HTTP; holds no leave logic │
└───────────────────────────┬──────────────────────────────────┘
                            │ HTTP /api  (cookie or bearer)
                            ▼
┌──────────────────────────────────────────────────────────────┐
│  api/          NestJS — C-1 … C-8  (boundary + services)     │
│  ┌────────────────────────────────────────────────────────┐  │
│  │  domain/       C-9 … C-13  — pure, depends on nothing │  │
│  └────────────────────────────────────────────────────────┘  │
│  ┌────────────────────────────────────────────────────────┐  │
│  │  persistence/   C-14 — six repositories → PostgreSQL   │  │
│  └────────────────────────────────────────────────────────┘  │
└───────────────────────────┬──────────────────────────────────┘
                            │ SQL
                            ▼
┌──────────────────────────────────────────────────────────────┐
│  PostgreSQL    the only container with a database            │
└──────────────────────────────────────────────────────────────┘
```

**`domain/` sits inside `api/`, not beside it.** It is a package with no NestJS DI and no repository import. The diagram shows it as an inner box precisely because it has no outward arrows except the ones pointing *at* it.

---

## 3. The Dependency Matrix — `api/`

**Read it as: "row depends on column."** A blank cell means no dependency in that direction.

| | C-1 | C-2 | C-3 | C-4 | C-5 | C-6 | C-7 | C-8 | C-9 | C-10 | C-11 | C-12 | C-13 | C-14 | C-15 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| **C-1** Auth | — | | | | | | | | | | | | | | |
| **C-2** Identity | → C-14 | — | | | | | | | | | | | | → C-15 |
| **C-3** Leave Types | | | — | | | | | | | | | | | → C-14 |
| **C-4** Employee Requests | → C-2 | | | — | | | | | **→ C-9** | **→ C-10** | **→ C-11** | **→ C-12** | | → C-14 | → C-15 |
| **C-5** Balances | | → C-2 | | | — | | | | | **→ C-10** | | | | → C-14 | → C-15 |
| **C-6** Manager | | → C-2 | | | | | — | | **→ C-9** | **→ C-10** | **→ C-11** | **→ C-12** | | → C-14 | → C-15 |
| **C-7** HR Records | | → C-2 | | | | | | | | **→ C-10** | | | | → C-14 | → C-15 |
| **C-8** Letters | | → C-2 | | | | | | | | | | | **→ C-13** | → C-14 | → C-15 |
| **C-9** Working-Day | | | | | | | | | — | | | | | | |
| **C-10** Balance | | | | | | | | | | — | — | | | | |
| **C-11** Overlap | | | | | | | | | | | | — | | | |
| **C-12** Lifecycle | | | | | | | | | | | | | — | | |
| **C-13** Letter Rendering | | | | | | | | | | | | | — | | |
| **C-14** Repositories | | | | | | | | | | | | | | | — | |
| **C-15** Error Handling | | | | | | | | | | | | | | | — |

### 3.1 What the matrix shows

| Observation | Why it matters |
|-------------|----------------|
| **C-9 … C-13 have no outgoing dependency at all** | They are pure. They can be unit-tested with no database and no network (NFR-15) |
| **C-4, C-6 and C-7 depend on C-2** | The service-level ownership check (the user's Q1 answer) — every service that touches a request or a balance re-checks access |
| **C-6 depends on C-2 for the team** | The one-level-deep team resolution (the user's Q2 answer) |
| **C-8 depends on C-13** | The letter rules and the renderer |
| **C-4 and C-6 depend on C-9, C-10, C-11 and C-12** | The four domain rules that the two write paths share |
| **Only C-8 depends on C-13** | The letter is the only consumer of the letter rules |
| **Nothing depends on C-1** | The auth boundary is reached by the guard, not by the services |
| **C-14 depends on nothing** | It knows the row shapes and the locks, not the rules |

### 3.2 The cycles this model does not have

**The cycle the design must avoid.** A request needs a balance; a balance needs a request. The obvious dependency is `C-4 → C-5 → C-4`.

**How it is avoided.** The balance *arithmetic* is in C-10, which depends on nothing. So the actual dependencies are `C-4 → C-10` and `C-6 → C-10` — and neither C-4 nor C-6 depends on the other.

**The second cycle.** A request's year splits need the request; the request's year splits need the request. Handled the same way: the *year-split arithmetic* is in C-9, which depends on nothing.

**The third cycle.** The letter needs the request, the balance and the template; the request does not need the letter. A one-directional edge.

**A cycle check over the whole model.** Following any dependency path, the layers are always visited in the order `boundary/service → domain → (nothing)` or `boundary/service → persistence → (database)`. There is no path that returns to a component already visited. **The dependency graph is a DAG.**

---

## 4. The Dependency Matrix — `web/`

| | W-1 | W-2 | W-3 | W-4 | W-5 | api |
|---|---|---|---|---|---|---|
| **W-1** Auth screens | — | | | | | → api |
| **W-2** Employee shell | | — | | | → W-5 | → api |
| **W-3** Manager shell | | | — | | → W-5 | → api |
| **W-4** HR shell | | | | — | → W-5 | → api |
| **W-5** Shared UI | | | | | — | |

**W-5 depends on nothing but itself.** It holds no logic — it renders what it is given.

**No `web/` component depends on another `web/` component except through W-5.** The three shells are peers.

**No `web/` component imports the working-day rule.** The user's **Q10 answer** fixes the rule as backend-only, so there is no shared package between `api/` and `web/` and no client-side working-day function. The preview endpoint is the only route to the figures.

---

## 5. The Dependency Matrix — `e2e/`

| | api | web | PostgreSQL | `api/` internals |
|---|---|---|---|---|
| **`e2e/`** | → | → | ✗ | ✗ |

**`e2e/` drives the browser, and the browser drives the stack.** It never touches the database and never imports an `api/` module. It is a black-box client, exactly as a user is.

---

## 6. The Communication Patterns

### 6.1 Pattern one — HTTP from `web/` to `api/`

| Aspect | The design |
|--------|-----------|
| **Transport** | HTTP over the Compose network, `web/` → `api` on the internal service name |
| **Direction** | `web/` calls `api/`. **The API never calls `web/`.** There is no callback, no webhook, no server-initiated push |
| **Authentication** | The HttpOnly cookie is attached by the browser on a same-origin request. The API never calls back to the web part |
| **Response** | A JSON body for everything except the letter, which is `application/pdf` |
| **Errors** | The fixed status map; the body carries `code`, `message` and optionally `field` |

### 6.2 Pattern two — in-process calls inside `api/`

| Aspect | The design |
|--------|-----------|
| **Direction** | Controller → service → domain rule → repository, one way |
| **Return** | Plain result objects and domain values. **Never a database row** |
| **Errors** | A typed domain error, thrown. The boundary maps it to a status code |
| **Transactions** | Opened by the service, never by the repository |

### 6.3 Pattern three — the guard

| Aspect | The design |
|--------|-----------|
| **Position** | Before the controller method, on the route |
| **Direction** | The request → the guard → the controller |
| **Effect** | 401, 403 or 404. The controller never runs when the guard refuses |
| **Second layer** | The service re-checks ownership before a write (the user's Q1 answer) |

### 6.4 Pattern four — the letter

| Aspect | The design |
|--------|-----------|
| **Direction** | `web/` → `api` → `api`'s own renderer. **No outbound call** |
| **Transport** | In-process. The renderer is a library call inside the `api/` container (the user's Q7 answer) |
| **Result** | PDF bytes, returned to the caller. **Nothing is stored** (D-P1-15) |
| **Containers** | Three: `web`, `api`, PostgreSQL. **No fourth** (D-P1-31) |

### 6.5 Pattern five — the transaction

| Aspect | The design |
|--------|-----------|
| **Owner** | The service method |
| **Scope** | One method call |
| **Ends** | On commit or rollback, before the response is shaped |

---

## 7. The Data Flows

### 7.1 The sign-in flow

```
Browser
   │  POST /api/auth/login  { email, password }
   ▼
C-1 AuthController
   ▼
S-1 AuthService.signIn
   ├── C-14 UserRepository.findByEmail(email)
   │      └── the account record → role, is_active
   ├── the credential check
   ├── the inactive-account check              ← SRS §2.2, D-P1-41 → 401
   └── the token issue
   ▼
Set-Cookie: token=…; HttpOnly; Secure; SameSite=Strict; Path=/api; Max-Age=<the token's expiry>
   ▼  200 { token, expiresAt, user: { id, fullName, role } }
```

**The role comes from the account record.** There is no role in the request (D-P1-18).

### 7.2 The sign-out flow

```
Browser (W-1, the sign-out control)
   │  POST /api/auth/logout
   ▼
C-2 AuthGuard.canActivate          ← the token is verified; 401 if absent or invalid
   ▼
C-1 AuthController.logout
   ▼
S-1 AuthService.logout              ← no repository call, no domain rule, no transaction
   └── the clearing cookie is emitted
   ▼
Set-Cookie: <CookieName>=; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT;
            Path=/api; HttpOnly; Secure; SameSite=Strict
   ▼  204 No Content
Browser drops the cookie
```

**This flow introduces no dependency.** It touches C-2 (the guard) and C-1 (the component that already owned the credential), and nothing else. The dependency matrix in §3 is unchanged: C-1 still depends on nothing, C-2 still depends on C-14 and C-15, and no new arrow appears in any matrix.

**No persistence.** The flow makes no database call of any kind. There is no session row, no revocation row and no denylist to read or write — SRS §3.7 still lists the session/token table as not modelled, and the logout keeps it that way.

**No new container and no new external dependency.** The clearing cookie travels in the same HTTP response as every other API response, over the same existing connection between `web/` and `api/`.

**A captured JWT is not affected.** The logout removes the browser's copy of the credential. Anyone who copied the token before the logout still holds a working credential until its `exp` — the user's approved U-1 decision B, and the reason no revocation store was introduced.

### 7.3 The request flow — preview, then submit

```
Browser (W-2)
   │
   │  POST /api/leave-requests/preview { leaveTypeId, startDate, endDate }
   ▼
C-4 Controller ──▶ S-3 preview
   ├── C-9  count(start, end)                ──▶ workingDays
   ├── C-9  splitByYear(start, end)          ──▶ yearSplits
   ├── C-14 LeaveBalanceRepository.find      ──▶ the balances
   └── C-10 project(splits, balances)        ──▶ current + projected
   ▼  200 { workingDays, yearSplits, balances }
Browser renders — no client-side counting (Q10)

   │  POST /api/leave-requests { leaveTypeId, startDate, endDate, reason }
   ▼
C-4 Controller ──▶ S-3 submit                ┌── T-1 ─────────────────────────
   ├── C-9  count / splitByYear             │   (the same functions)
   ├── C-14 LeaveRequestRepository.listByEmployee
   ├── C-11 assertNoOverlap                 │──▶ 409
   ├── C-14 LeaveBalanceRepository.find
   ├── C-10 assertSufficient                │──▶ 409
   ├── C-14 LeaveRequestRepository.insert
   └── C-14 LeaveRequestYearSplitRepository.insertMany
                                               └── COMMIT
   ▼  201 { request, workingDays, yearSplits }
```

**No balance row is written on either path.** Nothing is reserved at submission (SR-03).

### 7.4 The decision flow

```
Browser (W-3)
   │
   │  GET /api/manager/leave-requests/:id
   ▼
C-6 Controller ──▶ S-5 getTeamRequest
   ├── C-2  resolveTeam(actor)               ──▶ the one-level-deep team (Q2)
   ├── C-14 LeaveRequestRepository.findById
   ├── C-14 LeaveRequestYearSplitRepository.listByRequest
   ├── C-14 LeaveBalanceRepository.find
   └── C-10 project(splits, balances)        ──▶ current + projected per year (Q6)
   ▼  200 { request, balances: [{ year, current, projected }] }

   │  POST /api/manager/leave-requests/:id/approve
   ▼
C-6 Controller ──▶ S-5 approve                ┌── T-2 ─────────────────────────
   ├── C-12 assertPending                    │──▶ 409
   ├── C-12 assertDecidableBy                │──▶ 409
   ├── C-14 LeaveBalanceRepository.findForUpdate  ← the row lock
   ├── C-14 LeaveBalanceRepository.find     │──▶ the latest balance
   ├── C-10 assertSufficient                │──▶ 409
   ├── C-11 assertNoOverlap                 │──▶ 409
   ├── C-14 LeaveRequestRepository.updateDecision
   └── C-14 LeaveBalanceRepository.incrementUsedDays
                                               └── COMMIT
   ▼  200 { request, balances }
```

**The lock, the read, the validation and the deduction are all inside T-2** — the user's Q5 answer.

### 7.5 The letter flow

```
Browser (W-2)
   │  GET /api/leave-requests/:id/letter?locale=bn
   ▼
C-8 LetterController ──▶ S-7 getLetter
   ├── C-14 LeaveRequestRepository.findById
   ├── the access check — owner, or the manager's team
   ├── C-13 defineFields        ──▶ the seven fields
   ├── C-13 resolveTemplate     ──▶ the type's template, or the generic one
   ├── C-13 substitute          ──▶ the body; no unresolved placeholder may remain
   └── C-13 render              ──▶ the PDF bytes, in-process (Q7)
   ▼  200 application/pdf
```

**No outbound call. No stored artefact.**

---

## 8. The Component-Dependency Rules In One Table

| # | Rule | Where it is enforced |
|---|------|---------------------|
| 1 | `domain/` depends on nothing | The `domain/` package imports nothing from the framework or the database |
| 2 | `persistence/` depends on nothing but the database | The six repositories import only the database client |
| 3 | `domain/` never depends on `persistence/` | No domain file imports a repository |
| 4 | A module reaches another module's data only through its service | No module imports another module's repository |
| 5 | `web/` depends on the API over HTTP only | The web part holds no database client |
| 6 | `e2e/` depends on the running stack only, as a client | The Playwright suite drives the browser |
| 7 | The API never calls the web part | There is no outbound HTTP from `api/` |
| 8 | The API never calls an external rendering service | The renderer is in-process (Q7) |
| 9 | No cycle exists | The graph is a DAG — §3.2 |
| 10 | No component depends on a component that does not exist | Every C-n, W-n and S-n in these artefacts is defined in `components.md` |

---

## 9. The External Dependencies

The running system's external dependencies are exactly three, and each is fixed by an approved decision.

| Dependency | Where | Version | Fixed by |
|------------|-------|---------|----------|
| **PostgreSQL** | The `api` container | The approved version | D-P1-01, SRS §1.1, SRS §1.2's reason 1 |
| **Node.js** | The `api` and `web` containers | The approved version | D-P1-01 |
| **The Playwright browser** | The `e2e/` suite, at test time only | The approved version | D-P1-01, D-P1-31 |

**There is no fourth external dependency.** In particular there is **no** external PDF rendering service (the user's Q7 answer), **no** external identity provider (the role is read from the account record, D-P1-18), **no** mail or notification service (the notification table is not modelled, SRS §3.7), and **no** cloud region (D-P1-32).

**The logout adds no dependency.** The clearing cookie travels in the response of an ordinary API request, over the connection that already exists between `web/` and `api/`. No new service is contacted, no new container is started, and no new store is added to hold revoked tokens.

**Why PostgreSQL and nothing else.** SRS §1.2 gives the reason: the check-and-deduct must be one atomic operation, which is what the `for update` row lock in T-2 provides. The database is chosen for that property, and the design uses it.

---

## 10. The Container Topology

**Three containers**, per D-P1-31.

| Container | What runs in it | Reaches | Published ports |
|-----------|-----------------|---------|-----------------|
| **`web`** | The Next.js application | `api` over the internal network | The browser's port, for the local demo |
| **`api`** | The NestJS application, the `domain/` package, the six repositories and the in-process renderer | PostgreSQL over the internal network | The API's port, for `web/` and for `e2e/` |
| **PostgreSQL** | The database | Nothing | **Never** to `0.0.0.0/0`. Published only if the local demo needs it (SRS §1.1, SECURITY-07) |

**`e2e/` is not a container.** It runs against the published `web` port, from the host or from a test runner (D-P1-01, D-P1-31).

**Kubernetes, registries and production infrastructure are out of scope** (D-P1-31).

---

## 11. The Dependency Constraints The Construction Stage Must Honour

These are the constraints the next stages inherit. They are not free choices there.

| # | Constraint | Source |
|---|-----------|--------|
| 1 | No `api/` module may import another module's repository | Rule 4 above |
| 2 | No file under `domain/` may import the framework, the database or a repository | Rule 1 and Rule 3 above |
| 3 | The `web/` container must hold no database credentials | Rule 5 above, SECURITY-07 |
| 4 | The `api` container must be the only one that opens a database connection | SRS §1.1 |
| 5 | The PostgreSQL port must not be published to `0.0.0.0/0` | SRS §1.1, SECURITY-07 |
| 6 | The CORS policy must accept only the web container's origin, and the cookie must not be `SameSite=None` | The user's Q8 answer, §9.4.1 of the plan |
| 7 | The `domain/` unit tests must run with no database and no network | NFR-15, mentor Test rule 2 |
| 8 | The `e2e/` suite must not import from `api/` internals | Rule 6 above |
| 9 | No fourth container may be introduced | D-P1-31 |
| 10 | The three transaction boundaries are the only places a transaction may open | `services.md` §5 |
| 11 | The clearing cookie must repeat the sign-in cookie's **name, domain and path** exactly, with `Max-Age=0` and a past `Expires` | The user's approved U-1 decision B; `component-methods.md` §2.1 |
| 12 | No session table, token denylist or revocation store may be introduced for the logout | The user's approved U-1 decision B; SRS §3.7 keeps the session/token table not modelled |

---

**End of `component-dependency.md`.** The consolidation and the two diagrams are in `application-design.md`.
