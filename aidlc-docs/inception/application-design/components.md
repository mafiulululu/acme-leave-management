# Components — Project 1: Leave Management (Acme Textiles)

**Stage:** Inception — Application Design (Gate H)
**Date:** 2026-12-15
**Status:** Design artefact — awaiting the user's explicit approval
**Derived from:** `aidlc-docs/inception/requirements/srs.md` (§2 the API surface, §3 the six entities, §4 the relationships and invariants, §5 the twenty rules), `aidlc-docs/inception/plans/application-design-plan.md` §9–§14, and the recorded decisions D-P1-01…D-P1-43.

**What this document is.** The component inventory: what each component is called, what it owns, and what it is responsible for. Method signatures are in `component-methods.md`; the service layer and the transaction boundaries are in `services.md`; the dependency matrix and the communication patterns are in `component-dependency.md`; the consolidating document is `application-design.md`.

**What this document is not.** It carries no business rule that the approved documents do not contain. Where a component enforces a rule, the rule's ID is named — SR-01…SR-20, INV-1…INV-10 (with INV-5a), REL-1…REL-10. The **branches inside** each rule are not designed here; they are Functional Design's work, per `application-design.md`'s Purpose note.

---

## 1. The Four Component Kinds

| Kind | What it is | What it must never do |
|------|-----------|---------------------|
| **HTTP boundary** | One per route group. It authenticates, validates the input, delegates to a service, and shapes the response | Hold a business rule, or choose a status code that the fixed map does not already assign |
| **Domain rule** | The rules themselves. **Pure** — no database, no network, no framework | Reach a repository, or throw an HTTP-shaped error |
| **Orchestration service** | The multi-step transactions. It sequences domain rules and owns the transaction boundary | Contain the arithmetic of a rule that more than one caller needs |
| **Persistence / integration** | The six repositories, and the letter renderer | Encode a business rule |

**The four kinds are not arbitrary.** Each maps onto a distinct thing the approved documents require:

- The **boundary** is separate because NFR-07 and SECURITY-05 require input validation and NFR-06 and SECURITY-08 require the role check — cross-cutting concerns that belong in one place per route group, not scattered into the rules.
- The **domain rules** are separate because NFR-15 and mentor Test rule 2 require a unit test per business rule *"away from the database and the network"*. That test only exists if the rules are separable from persistence.
- The **services** are separate because SRS §1.2's reason 1 says *"The check-and-deduct can be one atomic operation"* — the atomicity is a property of the service, not of any single rule.
- The **persistence surface** is separate because SRS §3.7 fixes six entities and names seven that are explicitly **not** modelled, so the surface is closed and enumerable.

---

## 2. `api/` — The NestJS Components

Fifteen components. Every one of the **17** SRS endpoints is served by exactly one of them, and the two cross-cutting components (`C-2`, `C-15`) serve no endpoint of their own.

| # | Component | Kind | Serves |
|---|-----------|------|--------|
| C-1 | **Auth** | HTTP boundary | `POST /api/auth/login`, `POST /api/auth/logout` |
| C-2 | **Identity & Access** | HTTP boundary + domain rule | *(middleware — no endpoint of its own)* |
| C-3 | **Leave Types** | HTTP boundary + persistence | `GET /api/leave-types` |
| C-4 | **Leave Requests (employee)** | HTTP boundary | 5 of the 8 employee endpoints |
| C-5 | **Balances (employee)** | HTTP boundary | `GET /api/balances` |
| C-6 | **Manager Decisions** | HTTP boundary | 4 manager endpoints |
| C-7 | **HR Records** | HTTP boundary | 3 HR endpoints |
| C-8 | **Letters** | HTTP boundary + integration | `GET /api/leave-requests/:id/letter` |
| C-9 | **Working-Day Engine** | **Domain rule** | *(none — called by C-4, C-6, C-8)* |
| C-10 | **Balance Engine** | **Domain rule** | *(none — called by C-4, C-6, C-7)* |
| C-11 | **Overlap Engine** | **Domain rule** | *(none — called by C-4, C-6)* |
| C-12 | **Request Lifecycle** | **Domain rule** | *(none — called by C-4, C-6)* |
| C-13 | **Letter Rendering** | Domain rule + integration | *(none — called by C-8)* |
| C-14 | **Repositories** | Persistence | *(none)* |
| C-15 | **Error Handling** | Cross-cutting | *(middleware — no endpoint of its own)* |

### C-1 — Auth

**Purpose.** Sign-in and sign-out.

**Owns.** The sign-in endpoint; the logout endpoint; the credential check; the inactive-account block; the token issue; the cookie it sets; the cookie it clears.

**Responsibilities.**

| # | Responsibility | Enforces |
|---|----------------|----------|
| 1 | Verify the submitted email and password against the account record | SRS §2.1, SRS §2.2 |
| 2 | Refuse an inactive account | D-P1-41 (OD-2 part 1), personas §6 |
| 3 | Issue the access token carrying the account's identity and role | SRS §2.2, D-P1-18 |
| 4 | Set the credential as an **HttpOnly** cookie, with `Secure`, `SameSite=Strict`, `Path=/api` and a `Max-Age` equal to the token's expiry | Q8 answer; §9.4.1 of the plan |
| 5 | Return the authenticated user's identity and role alongside the token result | SRS §2.2 |
| 6 | **Clear the access-token cookie on logout** — the same cookie, the same name and `Path`, with an expired value and a zero `Max-Age` | SRS §2.2; U-1 decision (2026-12-15) |
| 7 | **Revoke nothing.** Logout persists no state, holds no denylist and invalidates no token server-side | U-1 decision; SRS §3.7 |

**Does not own.** The role check on other routes (that is C-2). The password *policy* (that is D-P1-19 and the seed, not a runtime component).

**The boundaries it must not cross.** There is **one** sign-in endpoint and **one** logout endpoint. No refresh endpoint, no password-change endpoint, no account-creation endpoint — SRS §2.6 names the endpoints that do not exist.

#### The logout contract

**`POST /api/auth/logout`** — SRS §2.2, added as the seventeenth endpoint by the user's U-1 decision of 2026-12-15.

| Aspect | The contract |
|--------|--------------|
| **Method and path** | `POST /api/auth/logout` |
| **Access** | **Authenticated** — like every other route (NFR-06, deny by default) |
| **Success** | **204** — the access-token cookie is cleared from the browser |
| **Errors** | **401** when no valid credential is presented |
| **Body** | None. The request takes no body and the response has none |
| **Server state** | **None.** The operation writes nothing, reads nothing beyond the credential check, and opens no transaction |
| **Idempotent** | Yes. Clearing a cookie that is already absent is not an error; a valid credential always yields **204** |

**What it does.** It instructs the browser to discard the access-token cookie.

**What it does not do.** **It does not revoke the token.** There is **no server-side revocation**: no session table, no token denylist, no refresh-token mechanism and no new persistence of any kind — SRS §3.7's *"a session or token table"* remains **not modelled**. **A JWT captured before the logout stays valid until its normal expiry.** Logout ends the *browser's* hold on the credential; it does not end the token's validity.

**The cookie clearing, in detail.** The clearing cookie must match the creation cookie in **every** attribute that identifies it, or the browser will not remove it:

| Attribute | At creation | At clearing | Why it must match |
|-----------|-------------|-------------|-------------------|
| **Name** | the access-token cookie's name | **the same name** | A cookie is identified by name |
| **`Path`** | `/api` | **`/api`** | A cookie is identified by **name + path**. A different `Path` produces a *second, different* cookie and leaves the original in place |
| **`Domain`** | as set at creation | **the same domain** | The same reason — the cookie's identity includes its domain |
| **`Max-Age` / `Expires`** | the token's expiry | **zero / a date in the past** | This is what instructs the browser to delete it immediately rather than store it |
| **Value** | the JWT | **empty** | The value is irrelevant to deletion, but an empty value keeps the response free of a credential |
| **`HttpOnly`** | yes | **yes** | The clearing cookie is a credential-bearing cookie by name; it is marked `HttpOnly` for the same reason the live one is |
| **`Secure`** | yes | **yes** | Matching the creation attributes |
| **`SameSite`** | `Strict` | **`Strict`** | Matching the creation attributes |

**The browser can actually clear it.** A `Set-Cookie` with the same name, the same `Domain` and the same `Path` as the live cookie, and with `Max-Age=0` (or an `Expires` date in the past), **replaces and immediately deletes** the stored cookie. This is the standard, well-defined mechanism, and it works precisely because the attributes match. **The `HttpOnly` flag does not prevent it** — `HttpOnly` restricts *script* from reading the cookie, not the server from instructing the browser to delete it. The `Set-Cookie` header is processed by the browser's cookie store regardless of the `HttpOnly` attribute.

**The one thing that would break it.** A mismatch in `Path` or `Domain`. Setting the clearing cookie at `/` while the live cookie is at `/api` would create a *second* cookie and leave the original intact — the browser would then send both. The design therefore fixes the cookie's name, `Domain` and `Path` in **one place** and uses them for both creation and clearing.

**Consistency with the JWT design.** The JWT's own expiry remains the credential's real bound. Logout is a **convenience** that removes the credential from the browser; the **authoritative** limit on a token's life is still its `exp` claim. The two are consistent: the cookie's `Max-Age` was set to the token's expiry at creation, and the clearing cookie's zero `Max-Age` ends the browser's copy **no later than** the token would have expired anyway. Logout can only ever make the credential's effective life *shorter* in the browser, never longer.

**D-P1-42 is unchanged.** Deactivation is not a revocation switch, and neither is logout. Both leave an already-issued token effective until its normal expiry.

### C-2 — Identity & Access

**Purpose.** The access boundary: who is calling, and may they see this thing.

**Owns.** The role guard; the ownership guard; the team membership resolution.

**Responsibilities.**

| # | Responsibility | Enforces |
|---|----------------|----------|
| 1 | Authenticate the request from the cookie or the bearer header | SRS §2.1, NFR-06 |
| 2 | Apply the **role** check for the route — `EMPLOYEE`, `MANAGER` or `HR_OFFICER` | NFR-06, SECURITY-08, D-P1-18 |
| 3 | Apply the **object-level** ownership check — a record belonging to another user, or to another team, answers **404** and never 403 | NFR-13, SR-14, SECURITY-06 |
| 4 | Reject a token whose expiry has passed | SRS §2.1 |
| 5 | Resolve the acting user for the request | D-P1-18 |

**The two-layer ownership model — the user's Q1 answer.** The answer is **C — Both**:

- The **guard** answers 404 for the common case — the record is fetched and compared against the actor at the route boundary, so a caller who guesses an id for someone else's request is told *"not found"* without the request ever reaching a business rule.
- The **service** re-checks before mutating. This is the layer that matters for correctness: the guard reads the record, but the service is the thing that writes it, so the service must itself confirm the actor owns the record it is about to change.

The two layers answer the same question at two moments, and the design treats them as one concept split across two files: `common/guards/ownership.guard.ts` and the ownership predicate inside the service.

**The route-role map.** Fixed by SRS §2 and not negotiable at the component level:

| Route group | `EMPLOYEE` | `MANAGER` | `HR_OFFICER` |
|-------------|-----------|-----------|-------------|
| `/api/leave-requests` (own) | ✓ | ✓ | — |
| `/api/balances` (own) | ✓ | ✓ | — |
| `/api/leave-types` | ✓ | ✓ | ✓ |
| `/api/manager/leave-requests` | — | ✓ | — |
| `/api/hr/...` | — | — | ✓ |
| `/api/leave-requests/:id/letter` | ✓ (owner) | ✓ (owner, team) | ✓ |

**The team-membership rule — the user's Q2 answer.** The answer narrows option B: the manager's team view includes their **direct Employees'** requests and their **directly subordinate Managers' own** requests, and **does not** automatically include the requests from the subordinate managers' own teams. The subtree does not propagate.

| # | Fact | Source |
|---|------|--------|
| 1 | A manager may be supervised by their own line manager | SRS §3.1, REL-1 |
| 2 | A manager manages *"one or more `EMPLOYEE` users and may also manage other `MANAGER` users"* | REL-1 |
| 3 | **The team view is one level deep.** It resolves `manager_id = <me>` and, for the users that match, includes their own requests. It does **not** traverse further | Q2 answer, D-P1-20 |
| 4 | The team-membership rule is therefore **one query, not a recursive traversal** | Q2 answer |

**The null-half rule for `manager_id`.** SRS §3.1 fixes it: `manager_id` is **required** for `EMPLOYEE`, **optional** for `MANAGER`, and **null** for `HR_OFFICER`. A `MANAGER` with a null `manager_id` is the root of the hierarchy. D-P1-39 fixes the shape of that root: exactly one top manager, and the demo seed contains no leave request from that top manager — so no approval path is left dangling.

### C-3 — Leave Types

**Purpose.** The three fixed leave types.

**Owns.** `GET /api/leave-types`.

**Responsibilities.**

| # | Responsibility | Enforces |
|---|----------------|----------|
| 1 | Return the leave types available for the caller's use | SRS §2.3 |
| 2 | Return the type's English and Bangla names | SRS §3.2 |

**The three rows are fixed.** SRS §3.2 and SR-11: there are exactly three leave types, and the SRS names them. This is **not** a CRUD component — there is no create, update or delete endpoint, and this design adds none.

### C-4 — Leave Requests (employee)

**Purpose.** The employee's own leave requests.

**Owns.** Five of the eight employee endpoints: the list, the detail, the submit, the preview and the cancel.

**Responsibilities.**

| # | Responsibility | Enforces |
|---|----------------|----------|
| 1 | List the calling employee's own requests, paged | FR-12, SRS §2.1 |
| 2 | Return one of the calling employee's own requests | NFR-13, SR-14 |
| 3 | **Preview** — compute the working days, the year split and the balance effect, and create **nothing** | SRS §2.3, UX-01 |
| 4 | **Submit** — the overlap test, the per-year balance sufficiency test, the request insert and the split-row inserts, in one transaction | SR-01, SR-03, SR-04, SR-05, SR-07 |
| 5 | **Cancel** — set a pending request to `CANCELLED`; the record is retained and no balance row is touched | SR-03, SR-08, SR-12 |

**The preview is a separate workflow from the submission — the user's Q4 answer.** The answer selects B but with A's mechanism: two distinct service entry points, one shared calculation function. The preview runs the same `domain/` working-day and year-split functions and the same balance read as the submission; it creates nothing and takes no transaction. This is what makes the "one rule" requirement (SRS §2.3 note) hold without a dry-run flag.

**The working-day rule is backend-only — the user's Q10 answer.** The browser never computes a working-day count. It calls the preview endpoint and renders what comes back. This is what makes "one rule wherever it is displayed" (the preview, the submission response and the manager's decision view) enforceable rather than aspirational.

### C-5 — Balances (employee)

**Purpose.** The employee's own balances.

**Owns.** `GET /api/balances`.

**Responsibilities.**

| # | Responsibility | Enforces |
|---|----------------|----------|
| 1 | Return the calling employee's balances — opening days, used days and the remaining balance, per leave type and per year | SRS §2.4 |
| 2 | Restrict the result to the calling employee | NFR-13 |

**It never returns another employee's balance**, and it never returns a balance the caller does not own.

### C-6 — Manager Decisions

**Purpose.** The manager's view of the team's requests and the decision on them.

**Owns.** The four manager endpoints: the pending-first team list, the detail view, the approve and the reject.

**Responsibilities.**

| # | Responsibility | Enforces |
|---|----------------|----------|
| 1 | List the team's requests, pending first | SRS §2.5, FR-11 |
| 2 | Return one request from the team, with the **current** and the **projected** balance per affected year | D-P1-17 |
| 3 | **Approve** — the pending check, the self-approval check, the overlap re-check, the per-year sufficiency re-check, the status and decider write and the `used_days` increments, in one transaction | SR-03, SR-04, SR-07, SR-09; INV-3, INV-5, INV-7, INV-8 |
| 4 | **Reject** — the pending check, the self-approval check, the status write, and the required comment | SR-10, INV-6 |
| 5 | Restrict every read and every decision to the team | NFR-13, SR-14 |

**The self-approval check.** `decided_by_id ≠ employee_id` (INV-5). A manager cannot decide their own request. The check lives in the service, inside the transaction, because it guards a write.

**The projected balance is computed in the service layer — the user's Q6 answer.** A dedicated method on the balance engine returns, for each affected year, the current remaining balance and the balance projected after the approval. The manager's decision view reads those figures from the service; it does not assemble them itself, and it does not compute them in the browser.

**The team boundary is one level deep — the user's Q2 answer.** The team list and the team detail are both restricted to the acting manager's team as defined in C-2: direct employees' requests, and directly subordinate managers' own requests. The subordinate managers' teams are **not** in scope.

### C-7 — HR Records

**Purpose.** Every employee's request records and balances, read-only.

**Owns.** The three HR endpoints.

**Responsibilities.**

| # | Responsibility | Enforces |
|---|----------------|----------|
| 1 | List every employee's request records, filterable and paged | SRS §2.6, FR-10 |
| 2 | List every employee's balances, filterable and paged | SRS §2.6 |
| 3 | Return one employee's request record | SRS §2.6 |
| 4 | **Decide nothing.** The HR officer has no approval authority | D-P1-39, PRD §3 |

**The HR role is read-only, and that is not an omission.** D-P1-39 states that HR is granted no approval authority, and PRD §3 authorises exactly three roles. This component therefore exposes no approve, no reject and no cancel. It is the same read surface an employee has over their own records, widened to every employee and made filterable.

### C-8 — Letters

**Purpose.** The leave letter.

**Owns.** `GET /api/leave-requests/:id/letter`.

**Responsibilities.**

| # | Responsibility | Enforces |
|---|----------------|----------|
| 1 | Serve the letter for a request the caller is entitled to see | SRS §2.6, NFR-13, D-P1-42 |
| 2 | Resolve the template for the request's leave type and the requested locale | SRS §3.6 |
| 3 | Render the PDF **on demand** and return the bytes | SRS §3.6, D-P1-15 |
| 4 | Guarantee that no placeholder is left unresolved in the output | SRS §3.6 |

**The letter is owner-only for an inactive account — D-P1-42.** A letter stays restricted to its owner even when the owner is inactive and the session still works. The letter is the one artefact whose visibility does **not** widen when the account is deactivated.

**The renderer is in-process — the user's Q7 answer.** The rendering library lives inside the `api/` container. There is no separate renderer process, no network hop and no fourth container — which keeps D-P1-31's three-container shape intact.

**No PDF is stored.** The letter is rendered per request and the bytes are returned. There is no letter store, and SRS §3.7 excludes the attachment store explicitly.

### C-9 — Working-Day Engine *(domain rule)*

**Purpose.** The working-day count and the calendar-year split. **The single rule.**

**Owns.** `domain/working-days.ts` and `domain/year-split.ts`.

**Responsibilities.**

| # | Responsibility | Enforces |
|---|----------------|----------|
| 1 | Count the working days between two dates | SRS §2.3, SR-01 |
| 2 | Split a request's working days across the calendar years the range touches | SRS §6, INV-1 |
| 3 | Be **pure** — no database, no network, no framework types | NFR-15, mentor Test rule 2 |

**The weekend rule.** Friday and Saturday are the non-working days, and a working day is a `date`, not a timestamp — a leave day has no time-of-day (SRS §3.3, §3.5).

**The holiday calendar is not modelled.** SRS §3.7 excludes it. There is therefore no public-holiday lookup in this component — only the weekend rule the SRS states.

**Why it is dependency-free — the user's Q3 answer.** The answer is A: a pure module in `domain/`, with no NestJS DI and no repository access. This is the structural expression of NFR-15. If a domain rule could reach a repository, the unit test that NFR-15 requires could not exist. It also satisfies NFR-19's *"one shared piece instead of copies"* — the count exists **once**, and the preview, the submission response, the manager's decision view and the letter all call it.

**The three callers.** C-4's preview, C-4's submit, and C-6's decision view — plus C-8, which needs the count to fill the letter. One function, four callers, no copies.

### C-10 — Balance Engine *(domain rule)*

**Purpose.** The balance arithmetic and the sufficiency test.

**Owns.** `domain/balance-rules.ts`.

**Responsibilities.**

| # | Responsibility | Enforces |
|---|----------------|----------|
| 1 | Compute the remaining balance — `opening_days − used_days` | SRS §3.4 |
| 2 | Test per-year sufficiency for a set of year splits | SR-04, SR-05 |
| 3 | Compute the **current** and the **projected** remaining balance per affected year | D-P1-17, Q6 answer |
| 4 | Enforce the never-below-zero invariant | INV-3 |

**It is a domain rule, so it takes plain numbers and returns plain numbers.** It does not read a balance row. The balance *rows* are read by the repository; the *arithmetic* on them lives here.

**This placement is what breaks the dependency cycle.** The obvious risk is `LeaveRequests → Balances → LeaveRequests` — a request needs a balance, and a balance needs a request. Because the arithmetic is here, in a module that depends on nothing, neither module depends on the other; both depend on `domain/`.

**The refusal code is 409 at both ends — D-P1-40 (OD-1).** Insufficient balance at submission is **409 Conflict**, and insufficient balance at approval is **409 Conflict**. The same code, because the same rule refuses.

### C-11 — Overlap Engine *(domain rule)*

**Purpose.** The overlap test.

**Owns.** `domain/overlap-rules.ts`.

**Responsibilities.**

| # | Responsibility | Enforces |
|---|----------------|----------|
| 1 | Test whether a proposed date range overlaps one of the employee's existing requests | SR-07, INV-4 |
| 2 | Exclude the request being decided from the comparison when it is already recorded | SR-07 |
| 3 | Report the refusal, which the boundary maps to **409** | SRS §2.3 |

**It compares against the employee's own requests only.** There is no cross-employee overlap test, because a leave request is an employee's own absence and two employees may hold the same dates.

### C-12 — Request Lifecycle *(domain rule)*

**Purpose.** The four statuses and the rules about moving between them.

**Owns.** `domain/lifecycle-rules.ts`.

**Responsibilities.**

| # | Responsibility | Enforces |
|---|----------------|----------|
| 1 | Hold the four statuses — `PENDING`, `APPROVED`, `REJECTED`, `CANCELLED` | SRS §3.3 |
| 2 | Test whether a request is still pending | SRS §2.3, SRS §2.4, INV-7 |
| 3 | Test whether a cancellation is permitted | SR-08 |
| 4 | Test the PENDING-if-and-only-if-decided-fields rule | INV-7 |
| 5 | Test the decided-fields rule for a rejection | INV-6 |

**The status is a state machine, and the component is its rule.** It answers *"may this request move from here to there?"* It does not write; the service writes, inside the transaction.

**The decided-fields rule — INV-7.** `decided_by_id` and `decided_at` are null **if and only if** the status is `PENDING`. A decided request has both; a pending request has neither. This is the invariant the ERD must carry.

### C-13 — Letter Rendering *(domain rule + integration)*

**Purpose.** The letter's content.

**Owns.** `domain/letter-rules.ts` — the field set, the template resolution and the placeholder substitution — and the in-process rendering call.

**Responsibilities.**

| # | Responsibility | Enforces |
|---|----------------|----------|
| 1 | Define the seven fields the letter carries | SRS §3.6 |
| 2 | Resolve the template: the leave type's template for the locale, or the **generic** template for that locale when the type has none | SRS §3.6 |
| 3 | Substitute the field values into the template | SRS §3.6 |
| 4 | Guarantee that **no** placeholder is left unresolved | SRS §3.6 |
| 5 | Render the PDF in-process and return the bytes | Q7 answer, D-P1-15 |

**The generic-template resolution.** `LeaveTemplate.leave_type_id` is nullable, and null means *"the generic template for this locale"*. SRS §3.6 makes the fallback explicit, and the component implements exactly that fallback and no other.

**The two locales.** `en` and `bn`. The bilingual requirement is met by the template set, not by a translation step inside the renderer.

### C-14 — Repositories *(persistence)*

**Purpose.** The data access to the six entities.

**Owns.** Six repositories, one per SRS entity — the user's Q9 answer.

| # | Repository | Entity | The accessors it exposes |
|---|-----------|--------|---------------------------|
| 1 | `UserRepository` | `User` | Find by id; find by email; find the direct reports of a manager; find a manager's own line manager |
| 2 | `LeaveTypeRepository` | `LeaveType` | List all |
| 3 | `LeaveRequestRepository` | `LeaveRequest` | Insert; find by id; list the employee's own, paged; list the team's, paged; list all, filterable, paged; update the decision fields; update the status |
| 4 | `LeaveBalanceRepository` | `LeaveBalance` | Find for (employee, type, year); **find for update**; increment `used_days`; list the employee's; list all, filterable |
| 5 | `LeaveRequestYearSplitRepository` | `LeaveRequestYearSplit` | Insert; find by request; list by request |
| 6 | `LeaveTemplateRepository` | `LeaveTemplate` | Find for (locale, leave type); find the generic template for a locale |

**The repository shape the user's answer fixes.** Each repository exposes **only the accessors its module needs** — the balance repository, for example, exposes *"read the balance for update"* and *"increment used_days"*, and not an arbitrary update. There is no generic `update(entity)` and no general-purpose query builder that would let a caller bypass a rule.

**`find for update` is the one accessor with a name.** It takes the row lock the approval transaction needs. It exists on the balance repository because the balance row is the one that is read, checked and then written inside T-2.

**No repository knows a business rule.** The repository knows the *shape* of a row and how to lock it. Whether a deduction is allowed is C-10's answer, not the repository's.

### C-15 — Error Handling *(cross-cutting)*

**Purpose.** One place where a failure becomes a response.

**Owns.** The global exception filter; the error payload shape; the status-code mapping.

**Responsibilities.**

| # | Responsibility | Enforces |
|---|----------------|----------|
| 1 | Map a typed domain error to its status code | SRS §2.1 |
| 2 | Produce the error payload, naming the offending field where there is one | SRS §2.1, NFR-07 |
| 3 | **Fail closed** — an unhandled error produces a generic failure, never a stack trace or a database message | SECURITY-05, NFR-13 |
| 4 | Apply the validation pipe's **422** for malformed input | SRS §2.1, NFR-07 |

**The status code is chosen in exactly two places.** The **boundary** chooses it for the normal outcomes, and **C-15** chooses it for the typed errors. A domain rule never picks one — it throws a typed error and lets the boundary map it. This is what keeps the map identical everywhere.

---

## 3. `web/` — The Next.js Components

Five components. `web/` calls the API over HTTP and holds **no leave logic of its own**.

| # | Component | Kind | Serves |
|---|-----------|------|--------|
| W-1 | **Auth screens** | Page | Sign-in |
| W-2 | **Employee shell** | Page group | The employee's requests list, request detail, balances, the apply form with its live preview, the cancel action, the letter download |
| W-3 | **Manager shell** | Page group | The pending-first team list, the decision view with the comment box and the current/projected balance, approve, reject |
| W-4 | **HR shell** | Page group | Every employee's records and balances, filterable |
| W-5 | **Shared UI** | Component group | The empty state, the field-level error, the paged list, the date and number formatting, the Bangla/English rendering |

### W-1 — Auth screens

**Purpose.** Sign-in.

**The role is read, never chosen.** D-P1-18 fixes the role as a property of the account record, so the sign-in screen has **no role picker** and no "which are you?" step. The response tells the web part which shell to show, and the web part shows it.

**The credential never reaches the web part's JavaScript.** The user chose the HttpOnly cookie (Q8 answer), so the token is set as a cookie by the API and the browser holds it in the cookie store. The web part's code never reads it.

### W-2 — Employee shell

**Purpose.** The employee's own leave requests.

**The live preview is a server call.** UX-01 requires the working days and the balance left to appear as soon as both dates are picked. The web part sends the dates to `POST /api/leave-requests/preview` and renders the response. It does not count the days itself — Q10 fixes the rule as backend-only, and this is what that means in the browser.

### W-3 — Manager shell

**Purpose.** The manager's team and the decisions.

**The team list is the one-level-deep team.** It renders exactly the requests the API returns; the web part does not widen the team and does not compute a subtree. The boundary between the manager and their subordinate managers is the API's, not the browser's.

**The decision view shows the current and the projected balance** as the API returned them, per affected year. It does not project anything itself.

### W-4 — HR shell

**Purpose.** The HR officer's read-only view of every employee's records and balances.

**No decision controls appear here.** C-7 exposes no decision, so the shell exposes none.

### W-5 — Shared UI

**Purpose.** The presentation pieces that more than one shell needs.

**The date and number formatting is presentation, not a rule.** The working-day count is displayed; it is never computed here.

---

## 4. `e2e/` — Not A Component

`e2e/` is the **Playwright test suite**, not a component of the running system. D-P1-01 and D-P1-31 fix this: it is not a fourth container. It drives the browser from outside the stack, exactly as a user would.

It therefore appears in the dependency model as a **client of the running system**, and it has no production component, no repository and no service.

---

## 5. The Endpoint-To-Component Map

All **17** SRS endpoints, one boundary component and one service method each.

| # | Endpoint | Boundary | Service | Notes |
|---|----------|----------|---------|-------|
| 1 | `POST /api/auth/login` | C-1 | `AuthService.signIn` | The only sign-in path |
| 2 | `POST /api/auth/logout` | C-1 | `AuthService.logout` | **204**; clears the cookie; revokes nothing |
| 3 | `GET /api/leave-types` | C-3 | `LeaveTypesService.list` | Exactly three rows |
| 4 | `GET /api/leave-requests` | C-4 | `EmployeeRequestsService.listOwn` | The employee's own, paged |
| 5 | `GET /api/leave-requests/:id` | C-4 | `EmployeeRequestsService.getOwn` | 404 for another user's |
| 6 | `POST /api/leave-requests/preview` | C-4 | `EmployeeRequestsService.preview` | Read-only; creates nothing |
| 7 | `POST /api/leave-requests` | C-4 | `EmployeeRequestsService.submit` | Inside T-1 |
| 8 | `POST /api/leave-requests/:id/cancel` | C-4 | `EmployeeRequestsService.cancel` | Inside T-3 |
| 9 | `GET /api/balances` | C-5 | `EmployeeBalancesService.listOwn` | The employee's own only |
| 10 | `GET /api/manager/leave-requests` | C-6 | `ManagerService.listTeam` | Pending first; one level deep |
| 11 | `GET /api/manager/leave-requests/:id` | C-6 | `ManagerService.getTeamRequest` | With current + projected balance |
| 12 | `POST /api/manager/leave-requests/:id/approve` | C-6 | `ManagerService.approve` | Inside T-2 |
| 13 | `POST /api/manager/leave-requests/:id/reject` | C-6 | `ManagerService.reject` | One row write; not a transaction |
| 14 | `GET /api/hr/leave-requests` | C-7 | `HrService.listAllRequests` | Read-only |
| 15 | `GET /api/hr/balances` | C-7 | `HrService.listAllBalances` | Read-only |
| 16 | `GET /api/hr/leave-requests/:id` | C-7 | `HrService.getAnyRequest` | Read-only |
| 17 | `GET /api/leave-requests/:id/letter` | C-8 | `LettersService.getLetter` | On-demand PDF; owner-only for an inactive account |

**The 17 are the SRS's 17.** The seventeenth, `POST /api/auth/logout`, was added by the user's U-1 decision of 2026-12-15 and is specified in SRS §2.2. There is still **no** refresh endpoint and **no** CSRF endpoint — see §6.

---

## 6. The Absences That Are Deliberate

### 6.1 No server-side revocation, session table or refresh token

**This is the boundary the U-1 decision of 2026-12-15 draws.** The API **does** expose a logout endpoint, and that endpoint **clears the browser's cookie**. What it does **not** do is revoke anything server-side.

| Not added | Why |
|------------|-----|
| **A session table** | SRS §3.7 explicitly excludes *"a session or token table"* from the modelled entities. The logout decision did not change that |
| **A token denylist or revocation list** | It would be new persistence of exactly the kind SRS §3.7 excludes, and the decision explicitly rules it out |
| **A refresh-token mechanism** | It would be a new entity, a new rule and a second endpoint. None is authorized |
| **Any new persistence of any kind** | The logout operation writes nothing. It reads nothing beyond the credential check and opens no transaction |
| **A server-side token invalidation** | Explicitly ruled out. **A previously captured JWT remains valid until its normal expiry** |

**The consequence, stated plainly and prominently:** logout ends the *browser's* hold on the credential. It does **not** end the token's validity. If the JWT was captured before the logout — through a compromised host, a logged proxy, or a shared machine — it remains usable until it expires on its own.

This is a **deliberate, user-approved trade-off**, not an oversight. It is the standard trade for a stateless JWT design: the API gains no persistence and no per-request revocation lookup, and the token's real bound remains its own `exp` claim.

**D-P1-42 is unchanged by this.** Deactivation is not a revocation switch and neither is logout. Both leave an already-issued token effective until its normal expiry.

### 6.2 No CSRF token

Because the credential is an HttpOnly cookie that the browser attaches automatically, a state-changing request could in principle be forged by a third-party site. The controls are `SameSite=Strict` — a cross-site request does not carry the cookie at all, so it is unauthenticated and answers 401 — and a **closed** CORS policy that accepts only the web container's origin. A CSRF token would need a CSRF endpoint and a new rule; neither is in the approved documents, so neither is added. The consequence is a configuration constraint, recorded in the plan's §9.4.1: **the API must not be configured with a permissive CORS origin and must not use `SameSite=None`.**

**The logout endpoint is subject to the same control.** `POST /api/auth/logout` is a state-changing route reached with a cookie, so it is protected by `SameSite=Strict` and the closed CORS policy in exactly the same way. A cross-site logout attempt does not carry the cookie, so it answers **401** and changes nothing — a cross-site attacker cannot sign a user out either.

---

## 7. The Rules And Invariants, And Who Owns Them

Every one of the SRS's **20** executable rules and **11** invariant rows is owned by a named component. A rule owned by two components is owned by the domain rule that holds the decision, with the service enforcing it.

**The identifiers are the SRS's own.** Every `SR-nn` and `INV-n` below is the SRS §5 and §4.1 identifier, carrying the SRS's meaning. A design constraint that is an SRS **field or entity fact** rather than an executable rule or an invariant has no `SR`/`INV` id; it is listed in §7.3 and cited to the SRS section that states it.

### 7.1 The twenty SRS rules

| Rule | Statement (short) | Owner | Enforced in |
|------|--------------------|-------|-------------|
| SR-01 | Friday and Saturday are the weekend; only working days count toward a balance | C-9 | `WorkingDayEngine.count` — the single rule, called by the preview, the submission, the manager's decision view and the letter |
| SR-02 | The leave year is the calendar year; a separate balance exists per employee, leave type and calendar year | C-14 | The unique constraint on (`employee_id`, `leave_type_id`, `leave_year`); `LeaveBalanceRepository.find(employeeId, leaveTypeId, leaveYear)` |
| SR-03 | A balance changes **only** when a request is approved; nothing is reserved at submission | C-4 | T-1 and T-3 write no balance row; T-2's `incrementUsedDays` is the only movement of `used_days` |
| SR-04 | A balance never goes below zero; a request exceeding the available balance is refused — **409** at both ends | C-10 | `BalanceEngine.assertSufficient`, called by `submit` (T-1) and by `approve` (T-2) |
| SR-05 | A year-crossing request is split per leave year; **every** year must independently have sufficient days; if any one is short the **whole** request is refused | C-9 + C-10 + C-4 | `WorkingDayEngine.splitByYear`; `BalanceEngine.assertSufficient` — per year, not on a total; T-1 — one split row per affected year |
| SR-06 | No carry-forward; each year starts from the fixed opening value | C-14 | The balance rows are seed-written — `LeaveBalanceRepository` exposes no insert accessor, so no runtime path creates one |
| SR-07 | Two requests from the same person never overlap | C-11 | `OverlapEngine.assertNoOverlap`, called by `submit` (T-1) and re-checked by `approve` (T-2) |
| SR-08 | Only the employee may cancel their own request, and only while it is `PENDING` | C-12 | `RequestLifecycle.assertCancellable`, behind `IdentityService.assertOwns` |
| SR-09 | A manager may decide only their own team's requests, and never their own | C-2 + C-12 | `IdentityService.resolveTeam` — one level deep; `RequestLifecycle.assertDecidableBy` — the self-approval check |
| SR-10 | A rejection requires a comment; an approval may carry one. The comment is stored on the request and is **not** in the letter | C-6 | `ManagerService.reject` — the request validation answers **422** when the comment is missing |
| SR-11 | Exactly three leave types — Annual, Sick, Casual — fixed at runtime | C-3 | `LeaveTypesService.list` — three rows, and no write path exists |
| SR-12 | Requests are retained after submission and after any decision, and are never deleted | C-4 + C-14 | Cancellation is a status change, not a deletion; `LeaveRequestRepository` exposes no delete accessor |
| SR-13 | The request record carries the decision history — status, decider, timestamp, comment. No separate audit table | C-12 + C-14 | `RequestLifecycle.assertDecidedFields`; `LeaveRequestRepository.updateDecision`. SRS §3.7 keeps the audit table not modelled |
| SR-14 | Each user sees only their own records; a manager only their team's; anyone else's returns 404 | C-2 + the service | The guard and the service's own check — the user's Q1 answer |
| SR-15 | The role comes from the account record only; no role choice at sign-in | C-1 + C-2 | `AuthService.signIn` issues the token carrying the stored role; C-2's role guard. No route sets or changes a role |
| SR-16 | The HR officer is read-only over all employees' request records and balances, and that access does not extend to employees' letters | C-7 + C-8 | `HrService` exposes no write method; `LettersService.getLetter` serves only a request the caller is entitled to see |
| SR-17 | Each employee belongs to exactly one line manager, assigned in seed and fixed. A manager is also an employee; an `HR_OFFICER` has no line manager. The hierarchy is finite, rooted at a single top manager | C-14 + C-2 | `UserRepository.findDirectReports`, `findSubordinateManagers`, `findLineManager`; `IdentityService.resolveTeam` |
| SR-18 | The letter contains exactly seven fields, identical in both languages, with no unresolved placeholder ever appearing | C-13 | `LetterRules.defineFields` and `LetterRules.substitute` — the substitute throws if any placeholder survives |
| SR-19 | The letter is generated on demand from the retained approved request; no PDF copy is stored at approval time; only the owner may access it | C-8 + C-13 | `LettersService.getLetter` renders per request; SRS §3.7 keeps the attachment store not modelled |
| SR-20 | Names, letters and searches work in Bangla as well as English, from saving to printing | C-3 + C-13 + W-5 | `LeaveType.name_bn` returned by `list`; the `en` / `bn` template set; W-5's Bangla/English rendering. **The design adds no separate search surface** — a Bangla name reaches the caller through the paged, filterable list responses |

### 7.2 The eleven SRS invariants

| Invariant | Statement (short) | Owner |
|-----------|--------------------|-------|
| INV-1 | The sum of a request's split rows' `working_days` **equals** the request's `working_days` | C-9 + C-4 — `splitByYear` and the split-row insert |
| INV-2 | Every request's employee has a balance row for **each** leave type and **each** calendar year the request touches | C-10 + C-14 — the per-year balance read inside T-1 and T-2 |
| INV-3 | A balance's remaining value (`opening_days − used_days`) **is never below zero**, at any point, including under concurrent approvals | C-10 — enforced inside T-2 by the row lock |
| INV-4 | Two requests of the **same employee** never overlap — including a request starting on the last day of another | C-11 |
| INV-5 | A request's `decided_by_id` is **never** equal to its `employee_id` | C-12 + C-6 — the self-approval check |
| INV-5a | A user's `manager_id` is **never** equal to their own `id` — no user manages themselves | C-14 — the write path |
| INV-6 | A request with `status = REJECTED` always has a non-null `manager_comment` | C-12 |
| INV-7 | A request's `status` is `PENDING` **iff** both `decided_by_id` and `decided_at` are null; otherwise both are set | C-12 |
| INV-8 | `used_days` changes **only** on the transition to `APPROVED`, and changes by exactly the sum of that request's split rows | C-10 + C-6 — `incrementUsedDays`, inside T-2 and nowhere else |
| INV-9 | No leave request is ever deleted through the application; a rejected or cancelled request remains, with its final status | C-4 + C-14 — no delete accessor exists |
| INV-10 | The rendered letter contains **no unresolved placeholder**, and its seven fields are drawn **only** from the retained approved request | C-13 |

### 7.3 The design constraints that are SRS field or entity facts

These carry no `SR` or `INV` id because the SRS states them as an endpoint, field or entity fact rather than as an executable rule or an invariant. Each is cited to the SRS section that states it.

| SRS reference | Statement (short) | Owner |
|---------------|--------------------|-------|
| SRS §2.1 | The employee's own list is paged, sortable and filterable | C-4 — `EmployeeRequestsService.listOwn` |
| SRS §2.2 | The sign-in checks the submitted email and password against the account record | C-1 — `AuthService.signIn` |
| SRS §2.2 | An inactive account cannot sign in — **401** (D-P1-41) | C-1 — `AuthService.signIn` |
| SRS §2.2 | **The logout endpoint clears the browser's access-token cookie** — the same name, `Path` and attributes, with a zero `Max-Age` — and **persists nothing** | C-1 — `AuthService.logout` — **204**; **401** with no valid credential (U-1 decision) |
| SRS §2.3 | The employee submits a leave request with a type, a start date, an end date and a reason | C-4 — `EmployeeRequestsService.submit` |
| SRS §2.3 | A decided request cannot be cancelled — **409** once a decision exists | C-12 — `RequestLifecycle.assertCancellable` |
| SRS §2.4 | A decided request cannot be decided again — **409** if the request is not pending | C-12 — `RequestLifecycle.assertPending`, in `approve` and in the rejection path |
| SRS §3.3 | `end_date` must be on or after `start_date` — otherwise **422**, naming `end_date` | C-9 — `WorkingDayEngine.count` |
| SRS §3.3 | `working_days` is not null and **≥ 0** | C-9 — `WorkingDayEngine.count` |
| SRS §3.3 | `status` is one of exactly four values | C-12 — `RequestLifecycle` |
| SRS §3.4, SRS §3.5 | `leave_year` is a calendar year — on the balance row and on the split row | C-9 — `splitByYear` produces the year; the ERD carries both columns |
| SRS §3.5 | The split rows are unique per (`leave_request_id`, `leave_year`) | C-14 — the unique constraint |
| SRS §3.7 | **Logout does not revoke the token.** No session table, no denylist, no refresh token, no new persistence. A captured JWT stays valid until its normal expiry | C-1 — `AuthService.logout` writes nothing (D-P1-42 unchanged) |

**REL-1…REL-10** are carried by the ERD and by the repository accessor sets. The one relationship that needed a design decision — the manager's team boundary — is the user's Q2 answer and is recorded in C-2. The one relationship that needed a design decision — the manager's team boundary — is the user's Q2 answer and is recorded in C-2.

---

## 8. The Component Count

| Group | Count |
|-------|-------|
| `api/` boundary components (C-1…C-8) | 8 |
| `api/` domain rules (C-9…C-13) | 5 |
| `api/` persistence (C-14) | 1 |
| `api/` cross-cutting (C-15) | 1 |
| **`api/` total** | **15** |
| `web/` (W-1…W-5) | 5 |
| **`web/` total** | **5** |
| **`e2e/`** | **0 — a test suite, not a component** |

**The component count did not change when the seventeenth endpoint was added.** The logout endpoint is served by the existing **C-1**, which already owned the credential. Adding an endpoint did not add a component, a service, a repository or an entity — the design absorbed it into the boundary that already held the cookie. **The endpoint count went from 16 to 17; the component count stayed at 15; the service count stayed at 7; the entity count stayed at 6; the transaction count stayed at 3.**

---

**End of `components.md`.** The method signatures are in `component-methods.md`; the service layer and the transactions are in `services.md`; the dependencies are in `component-dependency.md`; the consolidation and the two diagrams are in `application-design.md`.
