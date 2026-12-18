# Requirements Verification Questions — Project 1 Leave Management

**Status: all 33 questions answered and the Step 6 gate approved.** Every `[Answer]:` slot is filled. Each answer is recorded as a decision `D-P1-01` … `D-P1-34` with the user's verbatim wording and its consequences, in this file, in `aidlc-docs/aidlc-state.md`, and in `aidlc-docs/audit.md`.

**Gate approval (2026-12-11).** The user confirmed: *"Yes, the clarifying questions are complete and I approve proceeding to Step 7 (write requirements.md)."* Step 7 is authorised. One further decision (D-P1-35) was taken at the same time, on where the two process documents live — see the record below.

Please answer every question by writing your choice after the `[Answer]:` tag on that question.

**How to answer.** Fill in the `[Answer]:` line under each question with the letter of your choice (for example `A`). If none of the options fit, choose the last option `Other` and write your own answer after the `[Answer]:` tag. **Do not leave an `[Answer]:` line blank** — a blank answer counts as missing.

**Where each question comes from.** Every question below is a gap in the sources, not a new idea. The source is named in each question so you can see what is being decided and why. Nothing here has been decided for you.

**Sources used**

- `inputs/hr-question-paper-project-1.md` — the business scope authority
- `inputs/hr-module-common-instructions.md` — the mentor's mandatory instructions
- `inputs/erp-assessment-dos-and-donts 2.srt` — the mandatory assessment rules

---

## Question 1
**Which permitted stack should Project 1 use?**

The mentor instructions (line 9) say to pick your stack from the permitted stack names, and line 3 of the assessment rules says to "write the plan before the code" — but nothing in the sources chooses a stack for this project. Your answer decides the back end, the web front end, the database and the QA tool, and it decides how the `SUBMISSION.md` `parts` block is filled in at hand-in.

The permitted back-end names are: `node` (express, nestjs), `dotnet` (asp.net, c#), `php` (laravel, symfony), `go`, `rust`, `python` (django, flask, fastapi), `java` (spring-boot), `kotlin`.
The permitted web names are: `react` (nextjs), `vue` (nuxt), `angular`, `static` (html).
The permitted QA automation names are: `playwright`, `cypress`.

A) `node` (nestjs) back end in `api/`, `react` (nextjs) in `web/`, `playwright` in `e2e/`, PostgreSQL, started with `docker compose up`

B) `node` (express) back end in `api/`, `react` (nextjs) in `web/`, `playwright` in `e2e/`, PostgreSQL, started with `docker compose up`

C) `python` (fastapi) back end in `api/`, `react` (nextjs) in `web/`, `playwright` in `e2e/`, PostgreSQL, started with `docker compose up`

D) `php` (laravel) back end in `api/`, `vue` in `web/`, `cypress` in `e2e/`, MySQL, started with `docker compose up`

E) Other (please describe after [Answer]: tag below)

[Answer]: A) Use Node.js (NestJS) in `api/`, React (Next.js) in `web/`, Playwright in `e2e/`, PostgreSQL, and Docker Compose for local setup. The reason is to use a structured TypeScript-based architecture for the REST API and web application, with dedicated browser-based end-to-end testing and a relational database.

**Recorded as decision D-P1-01 (Stack).** The stack is now fixed for Project 1 and will be recorded in the SRS with this reason, as the mentor's instructions require the database choice and its reason to be written there. Consequences carried into later stages: the repo holds four parts (`api/`, `web/`, `e2e/`, plus the root) — the `SUBMISSION.md` `parts` block will be `api` / `web` / `e2e`; the OpenAPI file will live under `api/` and stay within four folders of the repo root; the OpenAPI document is mandatory because `node` is a back-end stack; the app starts with `docker compose up`; and the three test folders are `api` (unit + API), `web` (UI), `e2e` (Playwright), each with its own config and fixtures committed, as the mentor's test rules require.

---

## Question 2
**A request crosses the year end. What happens to it?**

The question paper's "You decide" section says: *"What happens to a request that crosses the year end. For example: 28 Dec to 3 Jan is split across both years, or refused. Write the choice and the reason in your SRS."* This is the one decision the paper hands to you.

Whatever you choose, the assessment rules require the choice **and its reason** to be written into the SRS, so please give the reason in your answer.

A) Split across both years — each year draws from its own balance, and the days are counted in each year separately

B) Refuse the request — a single request may not span two years, and the employee must make two separate requests

C) Split across both years, but only the first year may be approved — the second year's portion is recorded but needs its own request

D) Refuse the request, unless both years still have enough balance for the whole span

E) Other (please describe after [Answer]: tag below)

[Answer]: A) Split requests across both leave years. Each year's working days must be deducted from that respective year's balance. Both yearly balances must independently have sufficient available days for approval. If either year's balance is insufficient, the request must not be approved. This allows one continuous leave request while preserving accurate annual leave balances. The definition of the leave year itself will be decided separately in Question 8.

**Recorded as decision D-P1-02 (Year-end crossing).** The choice and the reason are both recorded here, as the question paper's "You decide" section and the assessment rules require. Consequences carried into later stages: one continuous request may span a year boundary; the request is split into one portion per leave year at approval time; each portion is deducted from **its own** year's balance and **each year is checked independently** — a request is approved only if every year it touches has enough days, and if any single year is short the whole request is not approved (there is no partial approval); the working-day preview on the apply form must show the split (for example *"2 working days in 2026 · 3 working days in 2027"*) rather than a single total, because requirement 01 asks the employee to see how many working days the request uses before sending it; and the approval letter must state the split too, since it is generated from the approved request. This decision is independent of the leave-year definition, which is Question 8.

---

## Question 3
**Security Extensions**
Should security extension rules be enforced for this project?

A) Yes — enforce all SECURITY rules as blocking constraints (recommended for production-grade applications)

B) No — skip all SECURITY rules (suitable for PoCs, prototypes, and experimental projects)

C) Other (please describe after [Answer]: tag below)

[Answer]: A) Yes — enforce all SECURITY rules as blocking constraints. This is a system that handles employee leave information and approval workflows, so security requirements should be treated as mandatory constraints during design and implementation. Enabling this extension must not introduce business features beyond the approved Project 1 scope. Each enforced rule must remain traceable to its authoritative source.

**Recorded as decision D-P1-03 (Security extension enabled).** The Security Baseline extension is opted **in** to, so the full rules file `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/security/baseline/security-baseline.md` is loaded now, and its rules are enforced as blocking constraints from design onwards. The user's reason is recorded: *"This is a system that handles employee leave information and approval workflows, so security requirements should be treated as mandatory constraints during design and implementation."*

Two conditions the user attached are recorded as constraints on the extension:

1. **Scope guard** — *"Enabling this extension must not introduce business features beyond the approved Project 1 scope."* The extension governs how security is implemented; it does not widen the business scope. Any SECURITY rule that would require a new feature, a new actor, a new leave type or a new workflow is **not** applied — it is recorded as out of scope for Project 1 with the reason, rather than silently dropped or silently built.
2. **Traceability guard** — *"Each enforced rule must remain traceable to its authoritative source."* Every enforced rule must cite where it comes from: the AI-DLC security rules bundle, the mentor instructions, the assessment rules, or the question paper. A rule that cannot cite a source is not enforced.

---

## Question 4
**Resiliency Extensions**
Should the resiliency baseline be applied to this project?

**What this extension is.** Enabling it applies a set of **directional, design-time best practices** for building resilient systems, derived from the **AWS Well-Architected Framework (Reliability Pillar)** and resilience-review guidance. It steers requirements, design, and code toward fault tolerance, high availability, observability, and recoverability — covering 15 practice areas across business goals, change management, observability, high availability, disaster recovery, and continuous improvement.

**What this extension is NOT.** Enabling it does **not** make your workload production-ready, nor does it certify or guarantee any availability, RTO, or RPO target. It is a **starting point** that scaffolds good resiliency decisions early — it is not a substitute for a formal **AWS Well-Architected Review** of the built system.

Treat the output as a well-grounded **first draft of your resiliency posture** to build on and validate — not a finished, production-certified result.

A) Yes — apply the resiliency baseline as directional best practices and design-time guidance (recommended for business-critical workloads, as an informed starting point that you can validate and harden before go-live)

B) No — skip the resiliency baseline (suitable for PoCs, prototypes, and experimental projects where rapid iteration matters more than reliability)

C) Other (please describe after [Answer]: tag below)

[Answer]: A) Yes — apply the resiliency baseline as directional best practices and design-time guidance. The Leave Management System supports important employee leave and approval workflows, so reliability, observability, backup, recovery, and continuous improvement should be considered during design. This baseline is guidance only; it does not certify production readiness or establish availability, RTO, or RPO targets. It must not introduce business features beyond the approved Project 1 scope. Any practice that is not applicable must be documented with its reason.

**Recorded as decision D-P1-04 (Resiliency extension enabled).** The Resiliency Baseline extension is opted **in** to, so the full rules file `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/resiliency/baseline/resiliency-baseline.md` is loaded now and its practices steer design and code as **directional guidance**.

The user's reason is recorded: *"The Leave Management System supports important employee leave and approval workflows, so reliability, observability, backup, recovery, and continuous improvement should be considered during design."*

Four conditions the user attached are recorded as binding constraints:

1. **Guidance only** — *"This baseline is guidance only; it does not certify production readiness or establish availability, RTO, or RPO targets."* No availability, RTO or RPO figure appears in any requirement, and the SRS will not claim production readiness.
2. **Scope guard** — *"It must not introduce business features beyond the approved Project 1 scope."* The extension shapes **how** the system is built for reliability; it does not widen the business scope. Any practice requiring a new feature, actor, leave type or workflow is recorded as out of scope with its reason.
3. **Non-applicable practices must be documented** — *"Any practice that is not applicable must be documented with its reason."* Each practice the extension names is assessed against this project, and every one that does not apply is recorded explicitly with the reason, in the same table format used for the SECURITY rules.

---

## Question 5
**Property-Based Testing Extension**
Should property-based testing (PBT) rules be enforced for this project?

A) Yes — enforce all PBT rules as blocking constraints (recommended for projects with business logic, data transformations, serialization, or stateful components)

B) Partial — enforce PBT rules only for pure functions and serialization round-trips (suitable for projects with limited algorithmic complexity)

C) No — skip all PBT rules (suitable for simple CRUD applications, UI-only projects, or thin integration layers with no significant business logic)

D) Other (please describe after [Answer]: tag below)

[Answer]: A) Yes — enforce all applicable Property-Based Testing (PBT) rules as blocking constraints. This project contains important business logic involving working-day calculations, leave balance invariants, overlapping requests, and yearly balance validation. Property-based testing should help verify these rules across a wide range of inputs and edge cases. Apply only rules relevant to the approved Project 1 scope. Do not introduce unnecessary complexity, new business features, or additional infrastructure solely to satisfy PBT rules.

**Recorded as decision D-P1-05 (PBT extension enabled).** The Property-Based Testing extension is opted **in** to, so the full rules file `.aidlc/aidlc-rules/aws-aidlc-rule-details/extensions/testing/property-based/property-based-testing.md` is loaded now and its rules are enforced as blocking constraints.

The user's reason is recorded: *"This project contains important business logic involving working-day calculations, leave balance invariants, overlapping requests, and yearly balance validation. Property-based testing should help verify these rules across a wide range of inputs and edge cases."*

Three conditions the user attached are recorded as binding:

1. **Applicable only** — *"enforce all **applicable** Property-Based Testing (PBT) rules"*. A rule that does not apply to this project is recorded as **N/A with its reason**, exactly as the non-applicable practices were recorded for the resiliency baseline (D-P1-04 condition 3).
2. **Scope guard** — *"Apply only rules relevant to the approved Project 1 scope."* The extension governs **how the business rules are tested**; it does not widen the business scope. Any rule requiring a new feature, actor, leave type or workflow is recorded as out of scope with its reason.
3. **No complexity for its own sake** — *"Do not introduce unnecessary complexity, new business features, or additional infrastructure solely to satisfy PBT rules."* The test stack stays the stack chosen in D-P1-01 (Playwright already decided for `e2e/`; the PBT runner must fit the existing toolchain rather than adding a separate system). A property test that needs a new service, a new datastore or a new runtime to execute is not justified by the rule.

---

## Question 6
**Which leave types exist?**

The brief says each employee has "a balance per leave type per year" and tells you to group the needs under "leave types and balances", but it never names the types. The types you choose become a lookup list in the database and a filter on the request form.

A) A fixed list of the three most common types for a garment factory — **annual leave**, **sick leave**, **casual leave**

B) A fixed list of four types — **annual leave**, **sick leave**, **casual leave**, **maternity leave**

C) A fixed list of two types — **annual leave**, **sick leave**

D) A fixed list of three types — **annual leave**, **sick leave**, **unpaid leave** (a request for more than the paid balance is allowed but leaves the balance at zero)

E) Other (please describe after [Answer]: tag below)

[Answer]: A) Use a fixed list of three leave types for this demo project: Annual Leave, Sick Leave, and Casual Leave. Each employee will have a separate yearly balance for each leave type. Requests exceeding the available balance must be refused, and balances must never become negative. This is an explicit demo-project decision, not a claim about Acme Textiles' real HR policy. Do not add other leave types unless explicitly approved.

**Recorded as decision D-P1-06 (Leave types).** The fixed leave-type list is **Annual Leave**, **Sick Leave**, **Casual Leave**. Each employee holds a separate yearly balance per type. A request exceeding the available balance is refused, and a balance never becomes negative.

The user's reason and limits are recorded verbatim: *"This is an explicit demo-project decision, not a claim about Acme Textiles' real HR policy. Do not add other leave types unless explicitly approved."*

Two things this settles beyond the type names:

1. **No unpaid leave.** The balance check is a hard refusal, matching the fourth incident's behaviour (a manager approved four days for someone who had only three left). Option D's "unpaid leave" behaviour was not chosen, so an over-balance request is refused outright — the balance is never allowed to go negative by any route.
2. **The types are a fixed, closed list.** The set is exactly three. Adding a fourth type requires explicit approval, so the lookup table is a closed set and the apply form's type filter has exactly three options. This is what makes the types a fixed list rather than runtime-managed records; Question 14 decides whether anyone may edit them at runtime.

**Scope note.** The list is recorded as a demo-project decision, not as a statement about Acme Textiles' real HR policy. The SRS will say so in the same terms, so no reader mistakes it for a claim about the client's practices.

---

## Question 7
**What balance does an employee start with?**

Requirement 03 says a balance "never goes below zero", which implies a starting figure. The brief says the paper slips and the spreadsheet "hold everyone's balance" today, but gives no starting number, and "carry forward" is listed as not in scope.

A) Every employee starts at **0 days** for every leave type; balances only grow through approved requests

B) Every employee starts at a **fixed opening balance** (for example 10 days annual, 10 days sick, 5 days casual) set in the seed data for all employees

C) The balance is **per employee and per leave type** and is entered by the HR officer when an employee is added to the system

D) Balances start at **0**, but the balance is **not tied to a leave year** — it is a single running total per leave type (this depends on your answer to Question 8)

E) Other (please describe after [Answer]: tag below)

[Answer]: B) Use fixed opening balances in the demo seed data for every employee:
- Annual Leave: 10 days
- Sick Leave: 10 days
- Casual Leave: 5 days

These are illustrative demo values only, not confirmed Acme Textiles HR policy. Each balance remains separate per employee, per leave type, and per leave year. Approved leave requests deduct the applicable working days from the corresponding balance. Rejected or pending requests do not change balances. Do not treat these sample values as real-world policy.

**Recorded as decision D-P1-07 (Opening balances).** The demo seed data gives every employee the same opening balance for each leave type: **Annual Leave 10 days**, **Sick Leave 10 days**, **Casual Leave 5 days**.

The user's reason and limits are recorded verbatim: *"These are illustrative demo values only, not confirmed Acme Textiles HR policy."* and *"Do not treat these sample values as real-world policy."*

Consequences carried into later stages:

1. **The balance key is (employee, leave type, leave year).** The user's answer states this explicitly: *"Each balance remains separate per employee, per leave type, and per leave year."* That matches requirement 03's *"a balance per leave type per year"*, and it is the key D-P1-02's year-split deduction acts on.
2. **Only approval moves a balance.** *"Approved leave requests deduct the applicable working days from the corresponding balance. Rejected or pending requests do not change balances."* This settles the point Question 15 was raised to ask, so **Question 15 is answered by this answer** and will be marked as such — no separate answer is needed. The deduction is the **working-day** count, not calendar days.
3. **The values live in the seed data, not in a rule.** The mentor instructions require *"invented seed data, so the app can be tried at once"*; these three figures are that seed data. The system does not hard-code them as policy, and the SRS will present them as demo values in the user's own terms.
4. **All four incidents are reproducible.** With a non-zero opening balance the brief's failure cases can actually occur — an employee can hold "10 days left" and have "3 approved leaves 7" (requirement 03's own example), and the second incident's overlap and the third incident's over-balance approval are both reachable. A zero opening would make every request unapprovable and the incident set untestable.

**Note on the leave year.** The answer states the balance is separate *per leave year*, which fixes the *shape* of the key but not the *definition* of the year. The year itself is Question 8, and it remains open.

---

## Question 8
**What is the leave year?**

Requirement 03 says "a balance per leave type **per year**", so a year boundary must exist. The brief does not say what the leave year is.

A) The **calendar year** — 1 January to 31 December, so the balance resets on 1 January

B) The **calendar year** — 1 January to 31 December — and the balance resets on 1 January

C) A **company leave year** that runs from a fixed start date, for example 1 July to 30 June

D) The **calendar year**, and the balance resets on 1 January, and this is unaffected by your answer to Question 2 (a request crossing the year end is still handled as you chose in Question 2)

E) Other (please describe after [Answer]: tag below)

[Answer]: A/B) Use the calendar year as the leave year, from 1 January to 31 December. Each employee has a separate balance for each leave type and calendar year. The next calendar year's balance is maintained separately. For requests crossing 31 December, apply the previously confirmed Q2 decision: split the working days across the two calendar years and validate each year's balance independently. This is a demo-project decision, not a claim about Acme Textiles' real HR policy.

**Recorded as decision D-P1-10 (Leave year).** The leave year is the **calendar year, 1 January to 31 December**. Each employee holds a separate balance for each leave type **and each calendar year**; the next calendar year's balance is maintained separately.

The user's reason and limits are recorded verbatim: *"This is a demo-project decision, not a claim about Acme Textiles' real HR policy."*

Consequences carried into later stages:

1. **The balance key is now fully determined: (employee, leave type, calendar year).** D-P1-07 fixed the shape; this decision fixes the last component. A balance row therefore exists per employee per type per year, and a new year's balance starts from the D-P1-07 opening values rather than carrying anything forward — which matches the brief's exclusion of carry forward.
2. **D-P1-02 applies unchanged, and its two years are now named.** The user's answer confirms it explicitly: *"For requests crossing 31 December, apply the previously confirmed Q2 decision: split the working days across the two calendar years and validate each year's balance independently."* The split point is 1 January, and the two years involved in the brief's example (28 Dec – 3 Jan) are **2026 and 2027**. The preview therefore reads *"2 working days in 2026 · 3 working days in 2027"*.
3. **The year is a property of the request's dates.** A request's leave year is derived from its start and end dates under D-P1-02 — one year if it falls inside one calendar year, two if it crosses 31 December.
4. **The year-end display and letter wording are settled by this answer**, which was left open when D-P1-02 was recorded.

**Note on the options.** Options A and B in this question were the same answer written twice; the user's "A/B)" reflects that. The substance is unambiguous and is recorded as the calendar year.

---

## Question 9
**What can the HR officer do in the system?**

The brief names the HR officer as one of three kinds of person — 120 employees, eight line managers, one HR officer — and says "HR can trust every balance". But it gives the HR officer no system capability of their own; requirement 02 gives decisions to managers, and requirement 01 to employees.

A) The HR officer is **an observer only** — they can view every employee's requests and balances, but cannot create, approve or change anything

B) The HR officer **administers leave types and opening balances** — they can add leave types and set an employee's starting balance, but cannot approve requests

C) The HR officer **administers leave types, opening balances and employees** — they can also add employees and assign each one to a manager

D) The HR officer has **no access to the system at all** — the system serves employees and managers only, and HR reads the balances from the generated reports

E) Other (please describe after [Answer]: tag below)

[Answer]: A) The HR officer is an observer only. They can view all employees' leave requests and balances but cannot create, approve, reject, or modify requests, leave types, opening balances, employees, or manager assignments. HR's read access to all employees' records must be an explicit role-based access exception, while employees and managers remain restricted to their permitted records. This is a demo-project scope decision and does not introduce additional administrative capabilities.

**Recorded as decision D-P1-11 (HR officer role).** The HR officer is a **read-only observer**. They may view every employee's leave requests and balances. They may **not** create, approve, reject or modify requests, leave types, opening balances, employees or manager assignments.

The user's reason and limits are recorded verbatim: *"This is a demo-project scope decision and does not introduce additional administrative capabilities."*

Consequences carried into later stages:

1. **An explicit role-based access exception.** The user's answer requires it by name: *"HR's read access to all employees' records must be an explicit role-based access exception, while employees and managers remain restricted to their permitted records."* This is written into the authorization design as a deliberate exception to the mentor's rule that *"Each user sees only their own records, and a manager only their team's. Anyone else's answers 404"* — the exception is scoped to the HR role's read endpoints only, and is never inferred from a missing ownership check.
2. **This resolves the tension flagged with Question 14.** Option B in that question offered the HR officer the ability to add leave types, which would have conflicted with D-P1-06's closed list of three. D-P1-11 settles it: the HR officer cannot add or edit leave types at all, so the D-P1-06 closed list is consistent with the role. **Question 14 is answered by this answer** and is marked as closed.
3. **The HR officer's access is not a back door.** "Cannot create, approve, reject or modify" is enforced server-side on every write path — matching the mentor's rule that *"each role allowed only its own actions, and every route checked on the server"*, and SECURITY-08's function-level authorization requirement.
4. **"HR can trust every balance" is satisfied by read access.** The brief's phrase is met by the HR officer being able to see every employee's balance, which is exactly the capability the brief's *"HR can trust every balance"* needs and no more.
5. **This closes the open dependency on SECURITY-06.** The rule's role and permission boundaries no longer depend on an unanswered question — see Question 14's note below.

---

## Question 10
**What statuses can a leave request have?**

Requirement 05 refers to a request "while it is pending", requirement 02 to approving or rejecting, and requirement 01 implies submission. The closed set of statuses is not stated.

A) **Pending, Approved, Rejected, Cancelled** — the full set, and the request keeps its status after a decision

B) **Pending, Approved, Rejected, Cancelled** — but a cancelled or rejected request is not kept and disappears from the list

C) **Pending, Approved, Rejected** — cancellation (requirement 05) deletes the pending request instead of recording a cancelled status

D) Other (please describe after [Answer]: tag below)

[Answer]: A) A leave request can have exactly four statuses: Pending, Approved, Rejected, and Cancelled. Requests must be retained after submission and after any decision; they must not be deleted when rejected or cancelled. The status must accurately reflect the request's current and final state. Approved requests remain available as the source for generating their approval letters. Only the employee can cancel their own pending request; cancellation is not allowed after a decision.

**Recorded as decision D-P1-08 (Request status set and retention).** The status set is **exactly four — Pending, Approved, Rejected, Cancelled**. A request is **retained** after submission and after any decision; it is never deleted when rejected or cancelled. The status reflects the request's current and final state.

This confirms and extends the earlier provisional record of D-P1-08 (which was closed by the Q7 answer). The added clauses are recorded as stated:

| Clause (verbatim) | Meaning |
|--------------------|---------|
| *"Requests must be retained after submission and after any decision; they must not be deleted when rejected or cancelled."* | Retention is a rule of the system, not a consequence of the status set. Deletion is not available for a request in any status |
| *"The status must accurately reflect the request's current and final state."* | A status is never left stale — a request's status always tells the truth about where it stands |
| *"Approved requests remain available as the source for generating their approval letters."* | Requirement 06's letter is rendered from the retained approved request, not from a separate snapshot. Retention is therefore a prerequisite of the letter, not merely housekeeping |
| *"Only the employee can cancel their own pending request; cancellation is not allowed after a decision."* | Confirms requirement 02's *"never their own"* — a manager cannot decide their own request, so they cannot cancel it either. Cancellation is restricted to the requesting employee, and only while the request is Pending |

**Interaction with D-P1-11.** Retention is what makes the HR officer's read access complete: under D-P1-11 the HR officer may view every employee's leave requests, and a deleted request would be invisible to them. Retention and the read-only observer role are consistent.

---

## Question 11
**Are there limits on a leave request?**

The brief gives no minimum or maximum length and no limit on how many requests an employee may have open at once. Requirement 04 prevents overlaps, but says nothing about quantity or duration.

A) **No limits** — any start and end date is allowed as long as it does not overlap another request and fits the balance

B) **No minimum, and a maximum of 30 calendar days** per request

C) **No minimum, no maximum duration, but at most one pending request per leave type at a time** (overlaps across different types are still refused by requirement 04)

D) Other (please describe after [Answer]: tag below)

[Answer]: A) No additional minimum or maximum duration limits, and no limit on the number of pending requests. A request is valid only if it satisfies the approved requirements: valid dates, no overlap with the employee's other requests, and sufficient available balance for every affected leave year. Requests spanning multiple calendar years must follow the previously confirmed year-splitting and balance-validation rules. Do not introduce arbitrary duration or pending-request limits beyond the approved Project 1 scope.

**Recorded as decision D-P1-13 (Request limits).** There is **no minimum duration, no maximum duration, and no limit on the number of pending requests**. A request's validity rests entirely on the three approved requirements:

1. **Valid dates** — the end date is on or after the start date (the UX rule's own example error: *"The end date must be on or after the start date."*).
2. **No overlap** with the employee's other requests (requirement 04).
3. **Sufficient available balance for every affected leave year** (requirement 03 + D-P1-02).

The user's limit is recorded verbatim: *"Do not introduce arbitrary duration or pending-request limits beyond the approved Project 1 scope."*

**The multi-year case is now settled.** The user's answer states: *"Requests spanning multiple calendar years must follow the previously confirmed year-splitting and balance-validation rules."* Since no maximum duration applies, a request may span **any** number of calendar years — not just two. The consequences recorded:

| Consequence | Source |
|-------------|--------|
| A request may span more than two calendar years; the split produces one portion per affected leave year | D-P1-13 + D-P1-02 + D-P1-10 |
| The balance check runs against **every** affected year's balance independently; if any year is short, the whole request is refused | D-P1-13 + D-P1-02 |
| The working-days preview and the approval letter show the split across **all** affected years, not only two | D-P1-13 + D-P1-02 + requirement 01 + requirement 06 |
| No duration limit, so the "balance left" preview is a per-year figure wherever the request crosses a year boundary | D-P1-13 + D-P1-02 + UX rule 1 |

**Option C was not chosen.** At most one pending request per leave type is therefore **not** a rule — an employee may hold several pending requests of the same leave type on non-overlapping dates, and pending requests of different leave types on different dates are equally fine. The only restriction on multiple requests is the overlap rule from requirement 04.

---

## Question 12
**What does the approval letter contain, and what format is it?**

Requirement 06 says an approved request "becomes a letter made from a template, ready to download", and the fourth incident was a letter that began "Dear {{name}}". The brief does not say which fields the template has, or whether the download is a PDF, a Word file, a printable web page, or plain text.

A) A **printable web page** with a template that fills in the employee's name, leave type, start date, end date, number of working days and the approver's comment — the letter is shown in the browser and printed from there

B) A **PDF file** generated by the system, with the same fields as option A

C) A **plain-text (.txt) file** download containing the same fields as option A

D) A **printable web page** with the same fields as option A, **plus** a fixed company letterhead (company name, address, and a signature line for the managing director), and the letter text is available in **both English and Bangla**, chosen by the user

E) Other (please describe after [Answer]: tag below)

[Answer]: B) Generate a downloadable PDF approval letter from a template. Support both English and Bangla letter formats, allowing the user to select the language when generating the letter.

Both language versions must contain the same information:
- Employee name
- Leave type
- Leave start date
- Leave end date
- Total working days
- Approval status
- Approval date

Employee names must render correctly in Bangla and English. Requests spanning multiple calendar years must show the working-day breakdown by calendar year. All template placeholders must be fully resolved; unresolved placeholders such as {{name}} must never appear.

The bilingual letter format is an explicitly approved demo-project feature. Do not add an invented company letterhead, address, or managing director signature.

**Recorded as decision D-P1-14 (Approval letter — format, language and fields).**

| Aspect | Decision |
|--------|----------|
| **Format** | A **downloadable PDF** generated from a template — satisfying requirement 06's *"ready to download"* literally |
| **Languages** | **English and Bangla**, with the user selecting the language **when generating the letter** |
| **Fields (identical in both languages)** | Employee name · Leave type · Leave start date · Leave end date · Total working days · Approval status · Approval date |
| **Name rendering** | Employee names must render correctly in Bangla and in English |
| **Multi-year requests** | The letter shows the **working-day breakdown by calendar year** |
| **Placeholder safety** | All template placeholders must be fully resolved; an unresolved placeholder such as `{{name}}` must never appear |
| **Letterhead** | **None.** No invented company letterhead, address or managing director signature |

The user's approval and limit are recorded verbatim: *"The bilingual letter format is an explicitly approved demo-project feature. Do not add an invented company letterhead, address, or managing director signature."*

### Consequences Carried Into Later Stages

1. **The field list is fixed at exactly seven**, and both language versions carry the same seven — so the English and Bangla letters are information-equivalent, not merely parallel in shape. The language choice changes the wording, never the content.
2. **The "user" who selects the language is the employee.** Requirement 06 says an *approved request* becomes a letter, and only the request's owner may see it; the letter is generated on the employee's behalf, so the language choice is theirs. It is a per-generation choice, not a user setting and not something the manager chooses when approving.
3. **The letter is the artefact that answers the fourth incident.** The placeholder rule — *"unresolved placeholders such as `{{name}}` must never appear"* — makes the incident a permanent test case rather than a one-off fix. **PBT-02** covers this structurally: a round-trip property (fill the template → render → extract → compare against the source fields) fails if any placeholder is left unresolved, in either language. The mentor's Bangla rule (Every-HR line 4) makes the Bangla rendering a required part of the same property, not a separate nicety.
4. **The multi-year breakdown appears in the letter as well as the preview.** This follows D-P1-13 and D-P1-02: a request crossing 31 December shows its working days split per calendar year, and the letter shows the same split.
5. **"Total working days" and the per-year breakdown coexist.** The letter shows the total across the whole request *and* the breakdown by calendar year where the request crosses a year boundary.
6. **No letterhead.** The letter carries the seven fields only. This is the user's explicit limit and is recorded so a later stage does not "improve" the letter by adding a company header.

### Note on the PDF and Bangla

Generating a PDF that renders Bangla correctly requires a font capable of Bangla glyphs to be embedded with the document. This is an implementation requirement, not a scope addition, and it is flagged here so the Construction stage does not discover it late: a PDF produced with a Latin-only font renders Bangla names as blank or broken glyphs. The requirement itself is unchanged — *"Employee names must render correctly in Bangla and English."*

---

## Question 13
**When is the letter produced?**

Requirement 06 says an approved request "becomes" a letter. The brief does not say whether the letter is generated at the moment of approval, or on demand when the employee downloads it, or both.

A) **Generated at approval time** and stored, so the letter always shows the same content as when it was approved

B) **Generated on demand** when the employee opens or downloads it, always reflecting the current request record

C) **Generated at approval time and regenerated on demand**, with the stored version shown first

D) Other (please describe after [Answer]: tag below)

[Answer]: B) Generate the PDF approval letter on demand when the employee opens or downloads it. Use the retained approved leave request as the source of truth. Do not store a separate PDF copy at approval time. The employee may generate and download the letter in English or Bangla, as decided in Question 12. Only the owner of the approved request may access its letter; HR's read-only access to request records does not grant access to employee letters.

**Recorded as decision D-P1-15 (Letter generation timing and access).**

| Aspect | Decision |
|--------|----------|
| **When generated** | **On demand**, when the employee opens or downloads the letter |
| **Source of truth** | The **retained approved leave request** (D-P1-08) — the letter renders from the request record |
| **Stored PDF copy** | **None.** No separate PDF is stored at approval time |
| **Language** | English or Bangla, as the employee chooses at generation time (D-P1-14) |
| **Access** | **Only the owner** of the approved request may access its letter |
| **HR access to letters** | **Not granted.** HR's read-only access to request records does not extend to employee letters |

### Consequences Carried Into Later Stages

1. **No persisted PDF.** The letter is rendered fresh on each request. Nothing is written to disk or to a store at approval time, so there is no second copy of personal data — the letter's content lives only in the request record, under that record's access controls. This also matches the mentor's rule that *"Logs never hold passwords, tokens or personal data"*: the letter is not a stray file holding an employee's name and leave details.
2. **One source of truth.** The letter always reflects the current state of the approved request. This is the direct consequence of the user's instruction to *"Use the retained approved leave request as the source of truth"* and confirms D-P1-08's phrasing — the letter is rendered from the record rather than from a stored snapshot.
3. **The letter is a strictly narrower resource than the request record.** This is a real distinction and it is recorded as one:
   - The HR officer may **view the request record** — every employee's requests and balances (D-P1-11).
   - The HR officer may **not** access **the letter** — *"HR's read-only access to request records does not grant access to employee letters."*
   The letter endpoint therefore carries its own owner check, separate from the request-record read access. A request record and its letter are not the same resource.
4. **This narrows D-P1-11 explicitly, without contradicting it.** D-P1-11's exception is scoped to *request records*; this decision confirms the boundary. The exception does not become a general "HR sees everything" rule.
5. **The letter inherits the request's retention.** Since the PDF is not stored, the letter disappears with the request record. No orphan letter can outlive its record, and no separate retention policy for letters is needed.

---

## Question 14
**Who can add or change a leave type?**

The brief tells you to group the needs under "leave types and balances", which implies leave types exist as records. Nothing says whether anyone can create or edit them, or whether they are a fixed list held in code.

A) **Fixed list held in the application** — leave types are not editable at runtime; the seed data loads them

B) **The HR officer can add and rename leave types** (see your answer to Question 9 for what the HR officer may do overall)

C) **Any manager can add leave types** for their own team

D) Other (please describe after [Answer]: tag below)

[Answer]: A) Use a fixed list of three leave types held in the application and loaded through seed data: Annual Leave, Sick Leave, and Casual Leave. Leave types cannot be added, renamed, or modified at runtime by HR officers, managers, or employees. Any additional leave type requires explicit approval before it can be introduced. This confirms the earlier demo-project decision in D-P1-06.

**Recorded as decision D-P1-12 (Leave-type administration).** The three leave types — Annual Leave, Sick Leave, Casual Leave — are held in the application and loaded through seed data. They **cannot be added, renamed or modified at runtime by any role**: not by an HR officer, not by a manager, not by an employee. Any additional leave type requires explicit approval before it can be introduced.

This **confirms** the earlier provisional record of D-P1-12 (which was closed by the Q9 answer) and states it more completely. D-P1-06 and D-P1-12 are now consistent and mutually reinforcing:

| Decision | Says |
|----------|------|
| **D-P1-06** | The set is exactly three — Annual, Sick, Casual. A fourth requires explicit approval. Recorded as a demo-project decision, not a claim about Acme Textiles' real HR policy |
| **D-P1-12** | The three are held in the application, loaded by seed data, and no role may add, rename or modify them at runtime. Any additional type requires explicit approval first |

The user's confirmation is recorded verbatim: *"This confirms the earlier demo-project decision in D-P1-06."*

**Consequences carried into later stages:**

1. **No write path exists for leave types.** There is no create, update or delete endpoint for a leave type — the table is seeded and read-only at runtime. This is a design fact, not a permission check on a general endpoint, and it means the "who may add a leave type" question has no answer: nobody may.
2. **The apply form's type filter has exactly three options**, always, and they are the same three in every list and report.
3. **The balance model's three dimensions are stable** — a balance row exists per employee per type per calendar year (D-P1-07 + D-P1-10), and the type dimension of that key cannot grow.
4. **The demo-project framing carries into the SRS**, so the list is never presented as Acme Textiles' actual HR policy.

---

---

## Question 15
**What happens to the balance when a request is cancelled or rejected?**

Requirement 03 says the balance "changes only when a request is approved, and never goes below zero". That covers approval, but it does not state the effect of a cancellation or a rejection on the balance that was reserved.

A) **The balance only ever changes on approval.** A cancelled or rejected request never changed it, so nothing needs to be restored — the balance is simply computed from approved requests

B) **The balance is reserved when the request is submitted**, and a cancellation or rejection releases the reserved days back to the balance

C) Other (please describe after [Answer]: tag below)

[Answer]: A) **The balance only ever changes on approval.** **Answered at Question 7 (D-P1-07):** *"Approved leave requests deduct the applicable working days from the corresponding balance. Rejected or pending requests do not change balances."* The balance is never reserved at submission, so there is nothing to release on cancellation or rejection — the balance is simply reduced by approved requests and nothing else.

*(This question was raised before Question 7 was answered. Question 7's answer settled it directly. If you would prefer a reservation model — where a pending request holds days and cancellation releases them — say so and this will be re-opened.)*

---

## Question 16
**Is the manager's comment required on every decision?**

Requirement 02 says a manager "add a comment". The brief does not say whether the comment is required on a rejection as well as an approval, or whether it is optional on both.

A) **Required on both approval and rejection** — a manager must write a comment to complete the decision

B) **Required on rejection only** — on an approval the comment box is present but optional

C) **Optional on both** — the comment box is always there, but the decision can be made without a comment

D) Other (please describe after [Answer]: tag below)

[Answer]: B) A manager's comment is required when rejecting a leave request but optional when approving it. The comment box must always be visible during the decision process. Rejection cannot be completed without a comment explaining the reason. Approval may be completed with or without a comment. Any provided comment is stored on the leave request record and is visible to the employee and HR officer according to their existing access permissions. Comments are not included in the approval letter.

**Recorded as decision D-P1-16 (Manager comment).**

| Aspect | Decision |
|--------|----------|
| **On rejection** | The comment is **required**. A rejection cannot be completed without a comment explaining the reason |
| **On approval** | The comment is **optional** — the decision may be completed with or without one |
| **The comment box** | **Always visible** during the decision step |
| **Where it is stored** | On the leave request record |
| **Who can see it** | The employee and the HR officer, per their existing access permissions — not a new access rule |
| **The approval letter** | The comment is **not** included — consistent with D-P1-14's fixed seven fields |

### Consequences Carried Into Later Stages

1. **The validation rule is asymmetric.** Rejecting without a comment is rejected by the server — this is a `422` naming the bad field, per the mentor's error contract (*"422 naming the bad fields"*), and the same contract the mentor's own example uses (*"No end date: 422, naming end_date"*). Approving without a comment succeeds. The two paths validate differently, which is a testable behaviour rather than a UI-only nicety.
2. **A rejected request always carries a stated reason.** Because rejection requires a comment, no employee ever receives a refusal with no explanation. That is the concrete effect of the requirement, and it is what a QA checkpoint should assert.
3. **The comment lives on the request record, not on a separate artefact.** It is part of the record from D-P1-08, and it inherits that record's retention — a comment cannot outlive its request.
4. **The comment does not reach the letter.** The user's answer states this explicitly, and it is consistent with D-P1-14, which fixed the letter at exactly seven fields with no comment among them. The letter and the record therefore carry deliberately different information, and neither is incomplete by accident.
5. **The comment is visible to the HR officer as part of the request record.** This is D-P1-11's existing read access applied to a field of that record — not an extension of the exception. It is worth stating that the comment is *not* personal data beyond what the record already holds, and it carries the same access controls.

---

## Question 17
**Does the approver see the working days and the remaining balance?**

The UX section says the apply form shows the working days and the balance left as soon as both dates are picked. It says nothing about what the manager sees on the approval screen.

A) **Yes** — the approver sees the number of working days and the balance left after approving, so they can judge the request

B) **The working days only** — the approver sees how many working days the request uses, but not the balance

C) **Neither** — the approver sees only the employee's name, leave type, dates, reason and comment box

D) Other (please describe after [Answer]: tag below)

[Answer]: A) Yes. The manager must see the requested working days, the employee's current remaining balance for the relevant leave type and leave year, and the projected remaining balance after approval. For requests spanning multiple calendar years, show the working-day breakdown and the remaining balance for each affected year separately. The system must still validate balance sufficiency when the manager approves; displaying the information does not replace this validation.

**Recorded as decision D-P1-17 (Approver sees working days and balances).**

| Aspect | Decision |
|--------|----------|
| **The requested working days** | Shown to the manager |
| **The employee's current remaining balance** | Shown, for the **relevant leave type and leave year** |
| **The projected remaining balance after approval** | Shown |
| **Multi-year requests** | The **working-day breakdown and the remaining balance are shown for each affected year separately** |
| **Server-side validation** | **Unchanged.** Balance sufficiency is still validated when the manager approves — the display does not replace the validation |

### Consequences Carried Into Later Stages

1. **The approval screen gives the manager the information that would have caught incident 3.** The brief's third incident was a manager approving four days for an employee with three left. Under this decision the manager would have seen the balance before deciding. The server-side check in D-P1-02/D-P1-07 still refuses it — the display is the human safeguard, not the guarantee.
2. **"Displaying does not replace validation" is stated by the user and is binding.** The balance figures on the approval screen are a *snapshot* at the moment of display; the authoritative check happens at approval time. A stale screen cannot permit an over-balance approval. This is a testable distinction: the API must reject an over-balance approval even if the request body carries a plausible balance figure.
3. **The projected figure is derived, not stored.** "Projected remaining balance after approval" = current balance minus the working days this request consumes. For a multi-year request the projection is computed **per affected year**, not on a single combined total, because the balances are separate per year (D-P1-07, D-P1-10).
4. **The balance read is scoped to the employee's own record.** The manager sees the balance of the **employee whose request they are deciding** — not balances of other employees, and not balances of their own reporting line generally. This is the same ownership rule as the request read itself (mentor instructions, Every-HR line 3).
5. **The approval screen already depends on a per-year balance view.** The apply form's preview (D-P1-02, requirement 01, UX rule 1) shows working days and balance left per year; the approval screen now uses the same figures for a different reader. One balance-calculation path serves both, so the two screens cannot disagree.
6. **A manager who is not the employee's manager sees nothing.** The approval screen is reachable only for their own team's requests (D-P1-11, requirement 02), so the balance display introduces no new path to a balance.

---

## Question 18
**How do users sign in?**

The mentor instructions (Build, line 6) say "Sign-in where the brief has users: passwords stored hashed, each role allowed only its own actions, and every route checked on the server". The brief has three kinds of user, so sign-in is required — but the method is not stated.

A) **Email address and password**, with the three roles (employee, manager, HR officer) chosen at sign-in from the account record

B) **Employee ID and password**, with the role taken from the account record

C) **Email address and password**, with no role choice at sign-in — the role comes from the account record alone

D) Other (please describe after [Answer]: tag below)

[Answer]: C) Users sign in using their email address and password. The system determines the user's role (Employee, Manager, or HR Officer) exclusively from the role stored in their account record. Users cannot select or change their role during sign-in. Account creation and password policy will be decided separately in Question 19.

**Recorded as decision D-P1-18 (Sign-in method).**

| Aspect | Decision |
|--------|----------|
| **The identifier** | **Email address** |
| **The credential** | **Password** |
| **How the role is determined** | **Exclusively** from the role stored in the **account record** |
| **Role choice at sign-in** | **None.** The user cannot select or change their role during sign-in |
| **Account creation and password policy** | Deferred to **Question 19** — not decided here |

### Consequences Carried Into Later Stages

1. **There is no role parameter in the sign-in payload.** A sign-in request carries a credential pair and nothing else. A request that tries to supply a role — for example an extra `"role": "MANAGER"` field — is either ignored or refused; it can never influence the authenticated role. The role is read from the stored account record after the credential is verified, and never from the request body. This is the concrete form of *"exclusively from the account record"* and it is testable.
2. **Privilege escalation by sign-in is structurally impossible.** Because there is no role to select, the classic failure — a user choosing "manager" on a login form — cannot occur. The role that the session carries is the one on the account record, and that record is writable only by the account-creation path decided in Question 19.
3. **The session carries the role.** After authentication, the role travels with the session/token, so every later authorisation check reads a server-side value rather than anything the client sent. This aligns with the mentor's rule that every write path enforces the role server-side, and with SECURITY-08 (authorisation checks on every request).
4. **Email address is the login identifier, so it must be unique and valid.** The account record's email is therefore a unique identifier, not just a display field. A duplicate or malformed email is a data-integrity question, and email uniqueness is an assumption this decision creates — it will be written into the SRS as a consequence, not as an independently invented rule.
5. **Account creation and password policy remain open.** Question 19 settles who creates accounts and what a password must look like. Until it is answered, SECURITY-12's dependency stays open — recorded on the state file's traceability note, not silently dropped.

---

## Question 19
**How are accounts created, and what is the password rule?**

The brief says nothing about account creation, and the mentor instructions say passwords must be stored hashed. Nothing states who creates accounts or what a password must look like.

A) **The HR officer creates every account** and sets an initial password; the user changes it at first sign-in. Minimum password length 8 characters

B) **The manager creates accounts for their own team** and sets an initial password; the user changes it at first sign-in. Minimum password length 8 characters

C) **Accounts are seeded only** — one HR officer, eight managers and a set of employees are created by the migration seed, with a password the README states. Minimum password length 8 characters

D) Other (please describe after [Answer]: tag below)

[Answer]: D) Initial demo accounts (one HR Officer, eight Managers, and the demo Employees) will be created through the database seed process. No HR Officer or Manager account-creation permission will be introduced. Passwords must be stored only as secure hashes, never in plain text. The minimum password length is 8 characters. Initial passwords must be supplied through local environment configuration and must never be committed to the repository or exposed in the README. The README may explain how to configure local demo credentials without containing actual passwords. This is a fixed demo-account setup; runtime account creation and password reset workflows are not included.

**Recorded as decision D-P1-19 (Account creation and password policy).**

| Aspect | Decision |
|--------|----------|
| **Who creates accounts** | **Nobody.** No HR Officer and no Manager is given an account-creation permission. Option A and Option B are both declined |
| **How accounts exist** | Created by the **database seed process** — one HR Officer, eight Managers, and the demo Employees |
| **Password storage** | **Secure hashes only**, never plain text |
| **Minimum password length** | **8 characters** |
| **Where the initial password comes from** | **Local environment configuration** |
| **Committing secrets** | Initial passwords must **never** be committed to the repository, and must **never appear in the README** |
| **The README** | May explain **how to configure** local demo credentials — the **method**, not the values |
| **Runtime account creation** | **Not included** |
| **Password reset** | **Not included** |

### Consequences Carried Into Later Stages

1. **This closes SECURITY-12's remaining clauses.** The password policy (minimum length 8, hashed storage) and the account-creation path (seed only) are now decided. The rule moves from *provisionally applicable* to fully scoped, and the state file's traceability note records the closure rather than leaving the rule half-open.

2. **No account-creation permission is introduced to any role.** This is the important consequence, and it is consistent with D-P1-11 rather than in tension with it: the HR officer stays a read-only observer, and the manager gains no new write capability. The options that would have created such permissions were declined, so D-P1-11's role boundaries remain exactly as recorded. The system has **no endpoint** that creates an account.

3. **"Passwords supplied through local environment configuration" means the seed reads them from the environment.** The seed does not contain a hard-coded password. This makes `.env` a required local input, and it means a `.env.example` — the file the mentor instructions require and which must carry only placeholder values — is needed for the setup to work. The `.env.example` will hold the **key names** and placeholder values, never a real password.

4. **The README's line is narrow and deliberate.** It explains *how* to configure demo credentials — which environment variables to set, and that they are read at seed time — but contains **no actual password**. The distinction is a compliance point, not a stylistic one: a password in the README is a secret in version control. This decision therefore sharpens the mentor's *"never commit secrets"* rule rather than relaxing it, and it applies to the README that the mentor also requires to explain setup.

5. **The seeded account set is exactly what the brief describes.** One HR Officer, eight Managers, and the demo Employees — the brief's own headcount (1 HR officer, 8 line managers, 120 employees). The number of seeded employees is a seed-data choice, and the brief's 120 is the figure the seed should follow.

6. **A seeded password still must be hashed on the way in.** The environment supplies a plaintext initial password, but what is **stored** is a hash of it. The plaintext exists only at seed time in the operator's local environment. The seed therefore hashes before insert, and the plaintext never reaches the database, a log, or a commit.

7. **No password reset means a lost password is not recoverable through the app.** That is an accepted consequence of a fixed demo-account setup, and it must be stated in the SRS rather than left for a reader to infer. It does not contradict the mentor's rules — no mentor rule requires a reset workflow — but it is a real limit of the demo scope.

8. **Rate limiting on the sign-in endpoint (SECURITY-11) still applies**, and it applies *more* strongly here, because all demo accounts share a small set of seeded credentials. This is a consequence of D-P1-19 plus an existing rule, not a new business requirement.

---

## Question 20
**How is an employee put in a manager's team?**

Requirement 02 says managers act on "requests from their own team only", and the mentor instructions require "a manager only their team's" records. The brief says there are eight line managers but does not say how the teams are formed — this decides whether the manager is the employee's line manager, the shift supervisor, or the department head.

A) **Each employee belongs to exactly one line manager**, set when the account is created, and the manager sees only that employee's records

B) **Each employee belongs to exactly one line manager**, set by the HR officer, and the manager sees only that employee's records

C) **Each employee belongs to one line manager**, and one manager may supervise several employees — the same shape as option A, but the account creation is where the assignment is made

D) Other (please describe after [Answer]: tag below)

[Answer]: A) Each employee belongs to exactly one line manager, assigned through the database seed data when the demo accounts are created. One manager may supervise multiple employees. Managers can view and act only on requests from employees assigned to their team. The team assignment is fixed in the seed data; no runtime team-assignment management or HR Officer write permission is introduced.

**Recorded as decision D-P1-20 (Employee-to-team assignment).**

| Aspect | Decision |
|--------|----------|
| **How many managers per employee** | **Exactly one** line manager |
| **How many employees per manager** | **One manager may supervise multiple employees** — the reporting line is one-to-many |
| **Where the assignment comes from** | The **database seed data**, set when the demo accounts are created |
| **The manager's scope** | May **view and act only** on requests from **employees assigned to their team** |
| **Is it changeable at runtime** | **No.** The assignment is **fixed in the seed data** |
| **Runtime team-assignment management** | **Not included** — no such endpoint exists |
| **HR Officer write permission over assignments** | **Not introduced** — D-P1-11's read-only role is unchanged |

### Consequences Carried Into Later Stages

1. **This confirms D-P1-11 rather than changing it.** The option that would have given the HR officer write access to manager assignments was declined, so the HR officer remains a read-only observer with **no write capability of any kind**. The audit records the checked tension explicitly so a later reader can see it was examined.

2. **The reporting line is a seed value, on the same footing as the rest of the demo data.** This follows directly from D-P1-19 (accounts exist only through the seed) and D-P1-20 (the assignment is seed data). The consequence is that **the same mechanism that creates the account also states its team** — the seed cannot create a manager or employee without also stating their reporting line, because the request record depends on it.

3. **"Exactly one line manager" makes the ownership check unambiguous.** The mentor's rule is that a manager sees *"their team's"* records and anyone else's returns **404**. With exactly one manager per employee, the set of employees a manager may see is fully determined by the seed — there is no second reporting line to consider, and no team-membership join table is needed. The check is a direct comparison, not a set membership test over multiple teams.

4. **A manager with several employees is the normal case, not an edge case.** Eight managers covering 120 employees means roughly fifteen employees each. The manager's own request list therefore holds several employees' requests, and the team filter applies to **every** manager-facing read and the approval endpoint alike — including the balance display added by D-P1-17, which is scoped to the employee whose request is being decided.

5. **No runtime team reassignment means the ownership check cannot change mid-flight.** There is no window in which a request's approver differs from the one recorded at submission time. A request submitted by an employee is always actionable by the same single manager, and the request history stays unambiguous.

6. **No department layer is introduced.** The brief speaks only of line managers, so the reporting line stops at the line manager. There is no head-of-department or shift-supervisor level above it — inventing one would be adding a role the sources do not support.

---

## Question 21
**Do balances carry into a new year?**

The brief lists "carry forward" as **not in scope**, so unused days should not carry over. That leaves one thing unstated: whether the balance simply starts again at the value from Question 7, or whether the employee's history is kept even though the days do not carry.

A) **No carry forward** — at the start of each leave year the balance returns to the opening value from Question 7, and the previous year's approved requests stay in the system as history

B) **No carry forward** — at the start of each leave year the balance is **0**, and the previous year's approved requests stay in the system as history

C) Other (please describe after [Answer]: tag below)

[Answer]: A) There is no carry-forward of unused leave. At the start of each calendar year, each employee's balance for each leave type starts from the fixed opening value defined in D-P1-07. Previous years' approved leave requests remain stored as historical records, and rejected, cancelled, and pending requests are also retained according to D-P1-08. Historical records remain accessible only according to the existing role-based access permissions. No previous year's unused balance is added to the new year's balance.

**Recorded as decision D-P1-21 (No carry-forward; history retained).**

| Aspect | Decision |
|--------|----------|
| **Carry-forward** | **None.** No previous year's unused balance is added to the new year's balance |
| **The new year's opening balance** | The **fixed opening value from D-P1-07** — Annual 10 / Sick 10 / Casual 5 — for each leave type, per calendar year |
| **Approved requests from previous years** | **Retained** as historical records |
| **Rejected, cancelled and pending requests** | Also **retained**, per D-P1-08 |
| **Access to historical records** | Governed by the **existing role-based access permissions** — no new access rule is created |

### Consequences Carried Into Later Stages

1. **This confirms D-P1-10's recorded consequence rather than adding to it.** D-P1-10 already recorded that the next calendar year's balance starts from the D-P1-07 opening values rather than carrying anything forward. D-P1-21 makes that explicit and settles the second half of the question — the **records** side — which was the part still open.

2. **The balance is not "computed" at year end; it is a per-year record.** Because the opening value is fixed and identical for every employee and every year, each (employee, leave type, calendar year) row starts at the opening value and is reduced by that year's approved working days. There is no rollover computation, no carry column, and no year-end job. This is a direct consequence of the D-P1-07 key shape plus D-P1-21's no-carry rule.

3. **Retention is unchanged — nothing is deleted at year end.** The answer reaffirms D-P1-08's four statuses and its retention rule across the year boundary. The alternative reading (purging a year at its end) was declined, so no archival or purge behaviour is introduced.

4. **History is subject to the same access rules as current records.** The answer says so explicitly, and it matters: an old request is not more visible than a current one. A manager still sees only their team's requests; an employee still sees only their own; the HR officer still sees all request records (D-P1-11). **No historical record becomes readable by anyone who could not read it while current**, and no historical record is reachable by a manager who has no current relationship to that employee.

5. **A past-year request can still be inspected, but it cannot be decided.** D-P1-08 allows only the employee to cancel a request while it is Pending. A Pending request from a previous year would remain cancelable under that rule — but note that it never affected a balance, since only approval moves a balance (D-P1-09). So cancelling it changes no figure. This edge case follows from the recorded rules; it is recorded here rather than resolved, because no decision of the user changes it.

6. **The historical record does not alter the letter.** A letter is generated only for an **approved** request, rendering from that request (D-P1-15). An approved request from a previous year can therefore still have its letter generated — the letter shows that year's dates and working days, unaffected by the absence of carry-forward. The absence of carry-forward affects balances, not letters.

---

## Question 22
**Is the requester's identity shown to the approver?**

The brief says a manager "decides each one in a single step, with the comment box right there", and that "a manager sees pending requests first". It does not say whether the manager sees the employee's name alongside each pending request.

A) **Yes** — the pending list shows the employee's name, leave type, dates, working days and reason, so the manager can decide without opening each request

B) **Only the leave type, dates and working days** — the employee's name is not shown until the manager opens the request

C) Other (please describe after [Answer]: tag below)

[Answer]: C) The manager's pending request list must show the employee's name, leave type, dates, and requested working days so the manager can identify whose request needs a decision. The leave reason must not be displayed in the list; it is visible only when the manager opens the request details. The request details view must also show the current and projected remaining balance as decided in D-P1-17. All information remains subject to the existing team-based access restrictions.

**Recorded as decision D-P1-22 (Approver list content and reason visibility).**

| Aspect | Decision |
|--------|----------|
| **In the pending list — the employee's name** | **Shown** |
| **In the pending list — leave type** | **Shown** |
| **In the pending list — dates** | **Shown** |
| **In the pending list — requested working days** | **Shown** |
| **In the pending list — the leave reason** | **NOT shown** |
| **The leave reason** | Visible **only when the manager opens the request details** |
| **In the request details view** | The **current and projected remaining balance**, as decided in D-P1-17 |
| **Access** | Everything remains subject to the **existing team-based access restrictions** |

### Consequences Carried Into Later Stages

1. **The list is deliberately narrower than the detail view.** The pending list carries identification and sizing — *whose* request, *what type*, *when*, *how many working days* — but not *why*. The reason appears only in the details view. This is a concrete, testable difference between two screens, not a styling preference.

2. **The reason is the sensitive field, and it is minimised to the detail view.** The reason is free-text supplied by the employee and can carry health or personal information — it is the field most likely to reveal something private. Keeping it out of a list that renders for every pending request reduces the surface where a manager reads many employees' private notes at a glance.

3. **This refines the brief's own wording rather than replacing it.** The brief says a manager *"decides each one in a single step"*. That still holds: the reason is visible **within** the decision step, on the screen where the manager approves or rejects — so nothing has to be fetched from elsewhere to make the decision. The single-step requirement is about the decision, not about how much the list shows.

4. **The list still shows everything needed to identify the request.** Name, type, dates and working days together are sufficient to recognise whose request needs a decision, which is what the decision explicitly requires. The working days matter here because D-P1-17 makes them the manager's key sizing input.

5. **The details view carries the balance figures.** The current and projected remaining balance from D-P1-17 appear in the request details view — the same view that shows the reason. So the manager sees everything needed to judge the request, in one place, at the moment of decision.

6. **No new access rule is created, and no existing one is widened.** Everything shown is scoped to the manager's own team (D-P1-20), so the team filter governs both the list and the details view. The reason is not newly readable by anyone who could not already read it — it is read by the same person who decides the request.

7. **The manager still cannot see their own request's details as an approver.** Requirement 02 says a manager never approves their own request, and D-P1-20's team filter excludes the manager from their own record as an approver. The manager sees their own requests only as an **employee** — their own list, their own balances, their own letter.

8. **The employee's own view is unaffected.** Nothing in this decision changes what an employee sees on their own requests; the reason is theirs, and they see it in their own details.

---

## Question 23
**What performance should the system meet?**

No source states any volume, concurrency or response-time target. The mentor instructions require paged lists and a working-day preview on the apply form, so the question is what "fast enough" means for 120 employees.

A) **No explicit target** — the system must be correct and respond within the ordinary expectation of a web request; no numeric target is stated in the SRS

B) **A response target of 2 seconds** for any single API request under the expected load of 120 employees

C) **A response target of 1 second** for any single API request under the expected load of 120 employees

D) Other (please describe after [Answer]: tag below)

[Answer]: A) No explicit response-time, page-load, throughput, or concurrent-user performance target is defined. The system is scoped for approximately 120 employees and 8 managers, as stated in the project brief. Quality will be assessed against the functional requirements and the mentor-mandated test coverage thresholds (API 80%, web 65%), along with the specified code-quality rules. No unsupported performance SLA or numerical target will be invented.

**Recorded as decision D-P1-23 (No performance target).**

| Aspect | Decision |
|--------|----------|
| **Response-time target** | **None defined** |
| **Page-load target** | **None defined** |
| **Throughput target** | **None defined** |
| **Concurrent-user target** | **None defined** |
| **The system's stated scale** | Approximately **120 employees and 8 managers**, as stated in the project brief |
| **How quality is assessed** | Against the **functional requirements**, the **mentor-mandated coverage thresholds** (API 80%, web 65%), and the **specified code-quality rules** |
| **Numerical SLA** | **None** — no unsupported performance SLA or numerical target is invented |

### Consequences Carried Into Later Stages

1. **No performance figure appears anywhere in the SRS.** Not as a number, and not as a vague phrase like *"fast enough"* or *"responsive"*. The absence is a positive, recorded decision — so a later reader checking the SRS against a template that expects a performance requirement will find the omission explained rather than looking like an oversight.

2. **This is deliberately separate from the resiliency baseline's targets.** D-P1-04 already recorded that the resiliency extension is **guidance only** — no availability, RTO, or RPO targets. D-P1-23 is a *different* decision about a *different* dimension (performance, not continuity), and both point the same way: the project states what it will measure rather than inventing a number. Keeping them as two separate records avoids a later reader merging them into a single "there are no targets anywhere" claim, which would be wrong — Questions 26–33 still cover the resiliency dimension.

3. **The quality bar is named and it is the mentor's bar.** API coverage 80%, web coverage 65%, complexity ≤15, under 5% duplication. These are already binding from the mentor instructions, so D-P1-23 does not create a new quality gate — it names the existing ones as the standard against which quality is assessed. No additional threshold is invented.

4. **The scale figure is a scope statement, not a load target.** *"Approximately 120 employees and 8 managers"* comes from the brief and bounds the data volume — it explains why the paged lists the mentor requires are proportionate, and why a load-testing programme is not part of the scope. It does **not** imply any number of concurrent users, requests per second, or users online at once.

5. **The paged-list requirement is unaffected.** The mentor's requirement for paged lists stands on its own authority and is not softened by the absence of a performance target. Paging is a data-volume discipline; a response-time target is a different concern.

6. **The working-day preview requirement is unaffected.** Requirement 01's live preview of working days and balance left must still update as dates are picked — it is a functional requirement with a correctness criterion, not a speed criterion. Without a response-time target, the requirement remains *"the preview reflects the chosen dates"*, not *"the preview responds within N milliseconds"*.

7. **Any future performance claim would need a new decision.** If a stakeholder later asks for a target, that is a fresh decision to bring to the user, not something to be inferred from this one. D-P1-23 says no number is invented; it does not forbid the user from ever choosing one.

---

## Question 24
**Is any history kept of a request's decisions?**

The brief says an approved request becomes a letter, and the mentor instructions require the request to carry a manager's comment. Nothing says whether an audit trail of who approved what and when is kept, or how long records are kept.

A) **The request record itself is the history** — it carries the status, the manager's comment, who decided it and when, and it is kept indefinitely. No separate audit log

B) **The request record plus a separate decision history** — each approval or rejection is also written to an audit trail with the actor and the timestamp

C) Other (please describe after [Answer]: tag below)

[Answer]: C) The leave request record itself will retain the decision history. It must store the final status, the identity of the manager who approved or rejected the request, the decision date and time, and any manager comment. No separate audit-log store or table is required for this project. Request records must not be deleted through the application, as decided in D-P1-08. No specific retention period or indefinite-retention policy is being introduced; the project does not define a time-based deletion workflow.

**Recorded as decision D-P1-24 (Decision history on the request record).**

| Aspect | Decision |
|--------|----------|
| **Where the decision history lives** | On the **leave request record itself** |
| **Final status** | Stored |
| **Who decided** | The **identity of the manager** who approved or rejected the request |
| **When they decided** | The **decision date and time** |
| **The manager's comment** | Stored, per D-P1-16 |
| **A separate audit-log store or table** | **Not required** for this project |
| **Deletion through the application** | **Not permitted** — per D-P1-08 |
| **A retention period** | **None introduced.** The project defines **no time-based deletion workflow** |

### Consequences Carried Into Later Stages

1. **This closes SECURITY-13.** The auditability of critical data changes — who decided a request, when, and with what comment — is now fully specified and stored on the record. The rule moves from *provisionally applicable* to fully scoped, and the state file's traceability note records the closure. **SECURITY-12 was already closed** by D-P1-18 and D-P1-19, so **no security rule now depends on an open question.**

2. **The request record gains two fields it did not explicitly have before.** The deciding manager's identity and the decision timestamp. The status and comment were already required (D-P1-08, D-P1-16); these two complete the set. They are recorded as **stored on the request**, not as a separate table.

3. **No audit-log table, and no second source of truth.** Because the history is on the record, there is exactly one place that answers "what happened to this request, who decided it and when". The consequence is that the *decision event* is stored — not a sequence of state-change events. A request has **one** decision, so one status, one decider, one timestamp. There is no re-decision, no revision history and no event log to reconcile.

4. **"No retention period" is recorded as what it is — not as "indefinite".** The answer explicitly declines both a specific period *and* an indefinite-retention policy, and states that the project defines no time-based deletion workflow. The SRS must therefore say that **no deletion workflow exists** rather than saying records are "kept forever" — a promise of permanence is a different and stronger claim than the absence of a deletion mechanism. Combined with D-P1-08's no-deletion rule, the practical effect is that records persist, but the *reason* is the absence of a deletion path, not a stated retention policy.

5. **The deciding manager is identified, so a manager's own decisions are attributable.** A manager can approve or reject only their team's requests (D-P1-20), and the record names them. The "manager never approves their own request" rule (requirement 02) remains enforced separately, and the stored decider identity is what makes that check auditable after the fact.

6. **Decision history is subject to the same access rules as the record.** The decider's identity is a field on the request, so it is readable by whoever may read the request — the employee (their own record), the team's manager, and the HR officer (read access to request records). It creates **no new access rule**, and it does not make the request visible to anyone who could not already see it.

7. **The letter is unaffected.** The approval letter still carries exactly the seven fields from D-P1-14, and the comment is still excluded (D-P1-16). The decider's identity and the decision timestamp are stored on the record but **are not letter fields** — the letter's own "approval date" field remains the seventh field it already was.

---

## Question 25
**What counts as "done" for this project?**

No source states a release or completion criterion beyond the mentor's own checklist (tests pass, linter clean, README complete, SUBMISSION.md filled in).

A) **The mentor's checklist is the definition of done** — README with Setup/Usage/Test headings, SUBMISSION.md filled in, every test passing, the linter clean, the architecture diagram and ERD in `aidlc-docs/inception/application-design/`, and the OpenAPI file committed. No separate product acceptance criterion is stated

B) **The mentor's checklist plus a product acceptance criterion** — in addition, all six numbered requirements and all four UX requirements are demonstrably working, and the four incidents from the brief are each covered by a failing-then-passing test

C) Other (please describe after [Answer]: tag below)

[Answer]: B) The Definition of Done includes the complete mentor checklist and product acceptance. All mentor-required deliverables must be present: README with Setup, Usage, and Test instructions; completed SUBMISSION.md; all tests passing; a clean linter; architecture diagram and ERD in aidlc-docs/inception/application-design/; and the committed OpenAPI file. In addition, all six numbered functional requirements and all four UX requirements from the project brief must be demonstrably working. Each of the four incidents described in the brief must have a test demonstrating that the defect is caught, with failing-then-passing evidence. Completion does not imply production readiness, deployment, a performance SLA, or availability guarantees.

**Recorded as decision D-P1-25 (Definition of Done).**

| Part | Criterion |
|------|-----------|
| **Mentor deliverables — README** | Present, with **Setup, Usage and Test** instructions |
| **Mentor deliverables — SUBMISSION.md** | Completed |
| **Mentor deliverables — tests** | All tests passing |
| **Mentor deliverables — linter** | Clean |
| **Mentor deliverables — design docs** | Architecture diagram **and** ERD in `aidlc-docs/inception/application-design/` |
| **Mentor deliverables — OpenAPI** | The OpenAPI file **committed** |
| **Product acceptance — functional** | All **six numbered functional requirements** demonstrably working |
| **Product acceptance — UX** | All **four UX requirements** demonstrably working |
| **Product acceptance — incidents** | Each of the **four incidents** has a test demonstrating the defect is **caught**, with **failing-then-passing evidence** |
| **What completion does NOT imply** | **Production readiness, deployment, a performance SLA, or availability guarantees** |

### Consequences Carried Into Later Stages

1. **The Definition of Done now has two halves, and both are binding.** The mentor checklist is the deliverable-completeness half — the artefacts exist and the tooling is clean. The product acceptance half is the behavioural half — the brief's requirements are demonstrably working and the four original failures are demonstrably caught. Neither half alone satisfies D-P1-25.

2. **"Failing-then-passing evidence" is a specific, checkable artefact.** It is not satisfied by a passing test alone: a test that has only ever passed cannot demonstrate that it *catches* the defect. The four incident tests must be shown to fail against the defect and pass against the fix. This makes the brief's four incidents the project's headline test evidence, which is exactly why the mentor's rule *"every rule/edge case gets a test named after it"* applies to them by name.

3. **The four incidents map onto recorded requirements, so each has a home.** The weekend counted as leave maps to the Friday-and-Saturday weekend rule; the two overlapping approvals map to requirement 04 (no overlapping requests); the 4-day approval against a 3-day balance maps to requirement 03 (balance never below zero) with D-P1-07, D-P1-02 and D-P1-17; the `{{name}}` letter maps to requirement 06 with D-P1-14's no-unresolved-placeholder rule. Each is therefore a test of a *named* rule rather than a bespoke one.

4. **The "does not imply" clause ties three existing decisions together and adds one boundary.** D-P1-23 set no performance target, D-P1-04 set no availability or RTO/RPO targets, and D-P1-25 now states that completion implies neither production readiness nor deployment. The three together say one thing: **"done" is an acceptance state, not an operational state.** The consequence is that no stage downstream may treat passing the Definition of Done as a licence to claim production readiness, an SLA, or a running deployment.

5. **The OpenAPI file's commitment is a repository fact, not a design fact.** The document must be *committed*, which places it under the mentor's version-control rules and the `.gitignore` — it is a source artefact, generated from the API, and it stays within four folders deep of the repository root.

6. **The mentor's other numeric thresholds are not part of "done" but remain binding.** Coverage of API 80% and web 65%, complexity ≤15 and under 5% duplication are quality rules from the mentor instructions, not release gates in the DoD — and D-P1-23 already names them as the quality bar. D-P1-25 does not restate them as DoD criteria, and doing so would have created a second, competing statement of the same thresholds.

7. **Nothing in the Definition of Done requires a deployment, a hosted environment, or a production database.** The deliverables are repository artefacts plus passing tests. That keeps the project within the mentor's constraint that the app runs locally via `docker compose up`, and avoids implying any infrastructure commitment.

---

---

# Required Block — Resiliency Extension Decision Points

**Why this block exists.** You enabled the Resiliency Baseline (D-P1-04). The extension's rules file states: *"This extension follows the AI-DLC principle that architectural and process decisions belong to the user, not the LLM. The model MUST present the clarifying questions defined in the rules below and use the user's answers — it MUST NOT silently choose on the user's behalf."*

Eight decisions are explicitly deferred to you. Each one is reproduced below **verbatim from the rules file**, with no option added, removed or reworded.

**One deliberate change, and why.** The rules file labels its catch-all option **`X) Other`**. The AI-DLC question-format guide requires the last option to be labelled **`Other`** and requires the option set to run A, B, C… in sequence. So in every question below, the rules file's `X)` is relabelled as the **next letter in sequence** (D, E, F as applicable) — the **option text is unchanged**. Every substantive option is reproduced word for word.

**A note on the letters in your answers.** Because the rules file numbers its options A–E plus X, a letter quoted back from it does not always mean the same option here. Where your answer's letter and its substance could be read differently against the rules file's numbering, **the substance governs** — you wrote the full rule yourself in every case, and the decisions are recorded on your wording. This applies to:

| Question | Your answer | Rules file's lettering for that position | How it is recorded |
|----------|-------------|---------------------------------------|---------------------|
| Q26 | `E)` | E is *"N/A — Single-region deployment is acceptable"* | D-P1-26 — recorded on your wording, which **excludes** the rules file's *"Rely on multi-zone availability within one region"* clause |
| Q27 | `C)` | C is *"N/A — this workload is exempt"* | D-P1-27 — consistent with the rules file |
| Q28 | `C)` | C is the file's `X)` (Other) | D-P1-28 — recorded as the Other option |
| Q29 | `B)` | B is *"Blue/green swap back to the previous environment"* | D-P1-29 — recorded as the Other option, on your written rule (manual rollback via Git) |
| Q30 | `B)` | B is *"Rolling (gradual instance replacement)"* | D-P1-31 — recorded as the Other option, on your written rule (multi-container via Docker Compose) |
| Q31 | `D)` | D is the file's `X)` (Other) | D-P1-32 — recorded as the Other option (N/A) |

In every case the answer text was written in full by you and is recorded verbatim. No option letter was reinterpreted to mean something other than what you wrote.

**How these are treated.** Your answers to this block are **guidance for design**, per D-P1-04's first condition: the baseline *"does not certify production readiness or establish availability, RTO, or RPO targets."* So an answer here steers the design; it does not create a business feature and does not become a `Shall` requirement in the SRS. Where an answer names a process or tool, the design will conform to it rather than redefining it.

**A note before you answer.** These questions describe a cloud-scale production workload. Acme Textiles is a 120-employee garment factory running this locally via Docker Compose. You may reasonably find that several of these have a small-scale answer — and the rules file itself provides for that in several options (for example *"N/A — this workload is exempt"*, *"Single-region deployment is acceptable"*). Answering with the smaller option is a legitimate decision here, not a failure to apply the baseline. Choose what fits the project you are actually delivering.

## Question 26
**RTO/RPO Goals and Disaster Recovery Strategy**
What are your Recovery Time Objective (RTO) and Recovery Point Objective (RPO) goals? These determine the appropriate Disaster Recovery strategy and infrastructure redundancy level.

A) RPO/RTO: Hours — Backup & Restore strategy. Lowest cost ($). Data backed up, no services deployed. Redeploy from IaC and restore from backups on failure. Suitable for non-critical workloads.

B) RPO/RTO: 10s of minutes — Pilot Light strategy. Cost: $$. Data live, services idle. Infrastructure deployed but not running, scaled up on failover. Suitable for important workloads.

C) RPO/RTO: Minutes — Warm Standby strategy. Cost: $$$. Data live, services run at reduced capacity. Scaled up during failover. Suitable for business-critical applications.

D) RPO/RTO: Near real-time — Multi-site Active/Active strategy. Highest cost ($$$$). Data live, live services in multiple regions simultaneously. Suitable for mission-critical, zero-downtime requirements.

E) N/A — Single-region deployment is acceptable, no cross-region DR needed. Rely on multi-zone availability within one region.

F) Other (please describe after [Answer]: tag below)

[Answer]: E) No commitment — no RTO or RPO targets are defined for this project. Recovery relies on general best-effort practices. The project uses Docker Compose with a single PostgreSQL database and does not include production-grade high availability, multi-region redundancy, automated failover, or guaranteed recovery objectives. This is consistent with the project's demo scope and does not imply production readiness.

**Recorded as decision D-P1-26 (RTO/RPO and disaster recovery strategy).**

| Aspect | Decision |
|--------|----------|
| **RTO target** | **None defined** |
| **RPO target** | **None defined** |
| **Recovery basis** | **General best-effort practices** |
| **Deployment** | **Docker Compose with a single PostgreSQL database** |
| **High availability** | **Not included** — no production-grade HA |
| **Multi-region redundancy** | **Not included** |
| **Automated failover** | **Not included** |
| **Guaranteed recovery objectives** | **None** |
| **Implied production readiness** | **None** — consistent with the project's demo scope |

### Consequences Carried Into Later Stages

1. **This closes the availability dimension that D-P1-23 deliberately left separate.** D-P1-23 declined a *performance* target; D-P1-04 declined availability, RTO and RPO targets as a condition of enabling the resiliency baseline; D-P1-26 now records the user's own decision on the same subject in their own terms. The three together state one consistent position: **the project states what it measures rather than promising numbers it cannot keep.**

2. **No backup, restore or failover mechanism is introduced.** Because recovery is best-effort rather than objective-driven, nothing in the design has to satisfy an RTO or RPO. The rules file's option A ("Backup & Restore") describes a strategy with concrete infrastructure; option E as chosen explicitly declines to commit to any of them. A backup-and-restore process is therefore **not** a requirement — it would be a scope addition the user did not make.

3. **The decision is consistent with the stack, not in tension with it.** D-P1-01 selected Docker Compose with a single PostgreSQL for local setup. D-P1-26 confirms that is the whole topology — no replicas, no failover controller, no multi-region config. The design will not carry infrastructure scaffolding for a capability the user has declined.

4. **"No commitment" is about guarantees, not about care.** The project still applies the resiliency baseline as **design-time guidance** per D-P1-04. Where a practice costs nothing — for example structured logging, error handling, or a documented seed-and-reset procedure for local development — it still guides the design. What is declined is the *guarantee* of recovery within a stated time, not the practice of building recoverably.

5. **This reinforces D-P1-25's "completion does not imply production readiness."** The DoD's disclaimer and this decision now agree from two directions. No stage may describe the delivered system as highly available, disaster-recovered, or production-grade, and no document may cite an RTO or RPO figure.

6. **The mentor's own rules are unaffected.** The mentor requires the app to start with `docker compose up`, a committed lock file, a `.env.example` and a `.dockerignore` beside each Dockerfile. None of those depends on a recovery objective, so declining RTO/RPO leaves the mentor's deliverable list entirely intact.

---

## Question 27
**Change Management Process**
How should production changes for this workload be governed? AI-DLC will conform the design to your answer rather than inventing a process.

A) Use our existing organizational change management process — provide the name/tool (e.g., ServiceNow, Jira Change, internal CAB). AI-DLC will reference it and ensure deployable artifacts fit that process (change records, approval gates).

B) No formal process exists yet — AI-DLC should propose a lightweight change management process (change record + approval + rollback note) for the team to adopt.

C) N/A — this workload is exempt from formal change management (e.g., internal tooling). Document the exemption rationale.

D) Other (please describe after [Answer]: tag below)

[Answer]: C) N/A — this workload is exempt from formal production change management because it is a learning/demo project and production deployment is not part of the approved project scope. No organizational change-management process, CAB workflow, change approval gate, or additional change-management documentation is required for this project. The exemption rationale must be documented. If production deployment becomes part of a future scope, change management must be assessed separately.

**Recorded as decision D-P1-27 (Change management process).**

| Aspect | Decision |
|--------|----------|
| **Formal production change management** | **Exempt — N/A** for this workload |
| **The reason** | It is a **learning/demo project**, and **production deployment is not part of the approved Project 1 scope** |
| **Organisational change-management process** | **Not required** |
| **CAB workflow** | **Not required** |
| **Change approval gate** | **Not required** |
| **Additional change-management documentation** | **Not required** |
| **The exemption rationale** | **Must be documented** |
| **If production deployment enters a future scope** | **Change management must be assessed separately** — it is not pre-approved by this exemption |

### Consequences Carried Into Later Stages

1. **No change-management artefact is produced.** No change record, no CAB form, no approval gate, no rollback note as a *change-management* deliverable. Option B was not chosen, so I am not proposing a process — and no document is added to the repository for this purpose, keeping within the mentor's *"no extra documents"* rule.

2. **This is consistent with the two decisions that already exclude deployment.** D-P1-25 states that completion does not imply production readiness or deployment, and D-P1-26 confirms there is no production topology. A change-management process governs changes to a *running production* system; with no production system in scope, there is nothing for it to govern. The three decisions agree rather than sit in tension.

3. **The exemption rationale is a required deliverable, and it is short.** The rationale — a learning/demo project with no production deployment in scope — is recorded in this decision record and will appear in the SRS's resiliency section. That satisfies the answer's own instruction *"The exemption rationale must be documented"* without creating a separate document.

4. **The exemption is scoped, not blanketed.** It covers **production** change management for **this** project. It does not waive ordinary engineering hygiene: the mentor's version-control rules, the commit-message convention, the linter, the test suite and the review of the diff all still apply, because those are working practices rather than a production change gate. The exemption removes a *governance process*, not the *discipline* of working carefully.

5. **The door is explicitly left open for a future scope.** The answer states that if production deployment becomes part of a future scope, change management must be assessed separately. This is recorded so that the exemption is never read as a permanent ruling that no project ever needs change management — it is scoped to this demo, and the assessment is a fresh decision, not an inference from this one.

6. **The mentor's own commit rules are unaffected.** The mentor requires specific commit message prefixes, a committed lock file, a committed `_bmad/` folder and a `.gitignore` covering secrets. Those are repository conventions this project *does* follow; the exemption concerns CAB-style production change approval, which the mentor never required.

---

## Question 28
**CI/CD and Deployment Tooling**
What CI/CD tooling and deployment process should this workload use?

A) Use our existing CI/CD pipeline — provide the tool (e.g., GitHub Actions, GitLab CI, Jenkins, CodePipeline). AI-DLC will produce artifacts compatible with it.

B) No pipeline exists — AI-DLC should propose a CI/CD pipeline definition appropriate to the chosen IaC and runtime.

C) Other (please describe after [Answer]: tag below)

[Answer]: C) Add a small GitHub Actions CI pipeline as an explicitly approved additional engineering decision for this learning/demo project. The workflow will run on pushes and pull requests and will install dependencies, run lint checks, execute automated tests, and build both the API and Web applications. It will report failures through the GitHub Actions check status. This is not a mentor-mandated deliverable. No automatic production deployment, deployment credentials, or production infrastructure will be introduced. The pipeline must remain limited to validation of the project code.

**Recorded as decision D-P1-28 (CI/CD tooling — GitHub Actions, validation only).**

| Aspect | Decision |
|--------|----------|
| **Tooling** | **GitHub Actions** |
| **Status of the decision** | An **explicitly approved additional engineering decision** for this learning/demo project |
| **Triggers** | **Pushes and pull requests** |
| **Pipeline steps** | **Install dependencies → run lint checks → execute automated tests → build both the API and the Web applications** |
| **Failure reporting** | Through the **GitHub Actions check status** |
| **Mentor-mandated?** | **No** — this is not a mentor-mandated deliverable |
| **Automatic production deployment** | **Not introduced** |
| **Deployment credentials** | **Not introduced** |
| **Production infrastructure** | **Not introduced** |
| **Scope limit** | The pipeline is **limited to validation of the project code** |

### Consequences Carried Into Later Stages

1. **A `.github/workflows/` directory is a new artefact of this project.** It is the first non-mentor-mandated artefact in the plan, and it is recorded as an **explicitly approved additional decision** so that it is never mistaken for a mentor requirement — nor for scope creep. The audit records its approval explicitly.

2. **The pipeline performs exactly the mentor's checks, in the mentor's order.** Install → lint → test → build is the same sequence the mentor's checklist requires for the Definition of Done (D-P1-25), so the CI pipeline **is the mentor checklist, automated**. The pipeline does not add a standard the project did not already have; it makes the existing standard enforceable on every push and pull request.

3. **The coverage thresholds are enforceable in CI.** The mentor's API 80% and web 65% thresholds (D-P1-23) become a check the pipeline can fail on, rather than a figure someone reads in a report. This follows from the user's own instruction that the pipeline *"execute[s] automated tests"* — the thresholds are the mentor's, not new ones.

4. **"Validation only" is a hard boundary, stated by the user.** No deploy job, no environment secrets, no registry push, no infrastructure provisioning. The pipeline's only output is a **check status**. This keeps it consistent with D-P1-25 (no deployment implied), D-P1-26 (no production infrastructure) and D-P1-27 (no production change management) — the same boundary the previous three decisions drew, from the delivery side.

5. **No deployment credentials means no secret material is required.** Because the pipeline never deploys, it needs no repository secrets, no cloud keys and no registry token. It therefore creates **no new secret that could be committed** — which keeps D-P1-19's "no credentials in the repository" discipline intact and means the mentor's *"never commit secrets"* rule has nothing new to police here.

6. **A pull request triggers the same checks as a push.** This gives the change-review workflow a mechanical gate: a reviewer can see lint, tests and build status before approving. It does **not** make the pipeline a change-approval gate in the CAB sense — D-P1-27's exemption of formal change management is unaffected, because a CI status is a technical check, not a governance approval.

7. **The `e2e/` part is a question this decision does not answer.** The pipeline as specified installs, lints, tests and builds **the API and Web**. The mentor requires Playwright UI tests in their own folder listed in `SUBMISSION.md`, and Playwright needs a browser and a running stack. Whether the e2e suite runs in CI is **not stated by the user** and is therefore **not decided here** — it is recorded below as an open sub-question rather than assumed in either direction.

8. **The pipeline does not create the repository.** The mentor requires a public GitHub repository for submission, and it needs the learner's own account. This decision commits the project to *using* GitHub Actions once such a repository exists; it does not authorise creating one, and no commit or push happens at the current stage.

### Open Sub-Question Recorded, Not Answered

**Does the CI pipeline also run the Playwright `e2e/` suite?** The answer specifies *"build both the API and Web applications"* but names no e2e step, and the phrase *"execute automated tests"* does not say which suites. Two readings are possible and the user has not chosen between them:

| Reading | What it means | Why it matters |
|---------|---------------|---------------|
| **Unit and API tests only** | The pipeline runs the API and Web test suites; Playwright stays a local step | Keeps CI fast and dependency-light; no browser or database service needed in CI |
| **Including the e2e suite** | The pipeline also runs Playwright | Requires a browser install and a running API + database as CI services; matches what the mentor requires to exist, though not necessarily to run in CI |

This is recorded as **open** and is not to be inferred in either direction. It is surfaced to the user in the chat at the point of the next answer so it can be settled alongside Q29.

---

## Question 29
**Rollback Mechanism**
How should a failed production deployment be rolled back?

A) Redeploy previous IaC/artifact version (version-pinned rollback)

B) Blue/green swap back to the previous environment

C) Canary auto-rollback on health/metric regression

D) Database-aware rollback required (schema/data migration reversal) — flag for explicit design

E) Use our organization's existing rollback procedure — provide reference

F) Other (please describe after [Answer]: tag below)

[Answer]: B) Use a documented manual rollback procedure. Application code can be reverted to a previous working version using Git. Database migrations must include reversal scripts where reversal is technically safe and applicable, and those scripts must be tested. For destructive or non-reversible data changes, document a backup-and-restore recovery procedure instead of claiming that every migration can be safely reversed. No automated deployment rollback is required because production deployment is outside the approved project scope.

Playwright CI decision: A) The GitHub Actions CI pipeline must also run the Playwright e2e/ suite, in addition to lint checks, unit/API tests, and API/Web builds. The workflow must provide the required test database and application environment for E2E execution. This remains part of the explicitly approved additional CI engineering scope, not a mentor-mandated deliverable.

**Recorded as decision D-P1-29 (Manual rollback procedure).**

| Aspect | Decision |
|--------|----------|
| **Rollback approach** | **Documented manual rollback procedure** |
| **Reverting application code** | **Git** — revert to a previous working version |
| **Migration reversal scripts** | **Required where reversal is technically safe and applicable**, and those scripts **must be tested** |
| **Destructive or non-reversible data changes** | A **backup-and-restore recovery procedure** is documented instead — the project does **not** claim every migration can be safely reversed |
| **Automated deployment rollback** | **Not required** — production deployment is outside the approved project scope |

### Consequences Carried Into Later Stages

1. **The rollback story is manual by design, and that is the correct shape here.** There is no deployment (D-P1-25, D-P1-26), so there is no previous *deployed* version to redeploy — option A's automated rollback has nothing to roll back to. Git reversion covers the code, and a documented procedure covers the rest.

2. **Migration reversibility is a per-migration judgement, not a blanket rule.** The answer's phrase *"where reversal is technically safe and applicable"* is doing real work: some migrations are reversible (adding a column, creating a table), and some are not (dropping a column that holds data, a destructive update). The project states the honest position rather than promising reversibility it cannot deliver. A test asserting that every migration has a reversal script would be **wrong** for this design.

3. **Reversal scripts that exist must be tested.** This is a concrete, checkable requirement — an untested reversal script is worse than none, because it creates false confidence. It also fits the mentor's own rule that every rule and edge case gets a test named after it: a tested reversal script is an edge case with a name.

4. **Destructive changes get a different, documented answer.** The backup-and-restore procedure is a **runbook**, not a script. The consequence is that the project ships a documented way to recover from a destructive migration, rather than claiming a one-command undo that does not exist. This is the honest formulation of D-P1-26's "best-effort recovery" — it supplies the *procedure* without introducing a recovery *objective*.

5. **This is a technical artefact, not a governance process.** D-P1-27 exempts the workload from formal production change management. The rollback procedure is not in tension with that: a rollback runbook is engineering practice for recovering from a mistake, whereas a CAB is an approval workflow for releasing a change. The exemption stands; the rollback documentation is still produced.

6. **No automated deployment rollback means no deployment-artifact versioning requirement.** The rules file's option A notes it *"requires deployment automation and artifact versioning."* Neither is introduced. The Git history serves as the code version record instead.

7. **The rollback procedure is a document the project produces.** It is a documented procedure by the user's own words — this is one of the few places where a document beyond the mentor's explicit list is authorised by the user's decision rather than by the mentor. It is written during the stage where the migrations are authored, not now.

---

**Recorded as decision D-P1-30 (Playwright e2e suite runs in CI).**

| Aspect | Decision |
|--------|----------|
| **Playwright `e2e/` in CI** | **Yes — the pipeline must also run it** |
| **The full CI step set** | **Lint checks → unit/API tests → Playwright e2e tests → API and Web builds** |
| **E2E environment** | The workflow **must provide the required test database and application environment** for E2E execution |
| **Scope status** | Part of the **explicitly approved additional CI engineering scope** — **not a mentor-mandated deliverable** |

### Consequences Carried Into Later Stages

1. **This closes Open Item #10.** The pipeline now runs the full matrix: lint, unit and API tests, the Playwright e2e suite, and the API and Web builds. The open sub-question recorded against D-P1-28 is resolved, and the state file's Open Item #10 is marked resolved.

2. **The CI needs services the validation-only pipeline did not.** Running Playwright means the workflow must stand up **a test database and a running application** for the suite to talk to. This is the direct consequence of the user's instruction that *"the workflow must provide the required test database and application environment for E2E execution."* It is CI-scoped infrastructure — ephemeral, per-run — and **not** production infrastructure, so D-P1-26 and D-P1-28's boundaries are untouched.

3. **The tests are run against the same stack the mentor requires locally.** The mentor requires `docker compose up` for local setup and the Playwright suite in its own `e2e/` folder listed in `SUBMISSION.md`. The CI environment mirrors that topology — which is a reason to keep the local and CI setups consistent, so a test passing in one passes in the other.

4. **The E2E suite is now CI-enforced, not merely CI-present.** The mentor requires the UI tests to exist and to be listed. With them in the pipeline, the four brief incidents' UI-level behaviour (D-P1-25's failing-then-passing evidence) is checked on every push, not only when someone remembers to run Playwright locally.

5. **The pipeline grows, but the boundary does not move.** It now provisions a database and an application for the test run. It still deploys nothing, holds no production credentials, and publishes nothing. The output remains a **check status**. The distinction between *test environment* and *production environment* is what keeps this consistent with D-P1-26 and D-P1-27.

6. **CI runtime will be longer than the earlier matrix.** Playwright with a browser install and a database service is materially slower than lint-and-test alone. This is a consequence of the decision, not a performance problem in the product — and it does not touch D-P1-23, which sets no performance target for the *system*. It is worth noting that the mentor's coverage requirement of API 80% and web 65% is unaffected.

---

## Question 30
**Deployment Style**
What deployment strategy is acceptable for this workload's risk profile?

A) Direct / in-place (lowest cost, highest blast radius) — acceptable for non-critical workloads

B) Rolling (gradual instance replacement)

C) Blue/green (zero-downtime cutover, higher cost)

D) Canary (progressive traffic shift with automated rollback)

E) Other (please describe after [Answer]: tag below)

[Answer]: B) Multi-container deployment. Run the frontend, backend API, and PostgreSQL database in separate containers, orchestrated by Docker Compose. Docker Compose is used for the project's local demo environment. Kubernetes, container clusters, container registries, and production deployment infrastructure are out of scope. This is consistent with the previously approved technology stack and does not introduce a production deployment commitment.

**Recorded as decision D-P1-31 (Deployment style — multi-container via Docker Compose).**

| Aspect | Decision |
|--------|----------|
| **Deployment style** | **Multi-container** |
| **The containers** | **Frontend, backend API and PostgreSQL database**, each in a **separate container** |
| **Orchestration** | **Docker Compose** |
| **Where it is used** | The project's **local demo environment** |
| **Kubernetes** | **Out of scope** |
| **Container clusters** | **Out of scope** |
| **Container registries** | **Out of scope** |
| **Production deployment infrastructure** | **Out of scope** |
| **Production deployment commitment** | **None introduced** |

### Consequences Carried Into Later Stages

1. **This confirms D-P1-01 rather than adding to it.** The stack decision already named *"PostgreSQL, and Docker Compose for local setup"*. D-P1-31 confirms the container topology the rules file's option B describes, and records explicitly that Kubernetes and registries are excluded. The rules file's option B names *"Docker Compose or Kubernetes"* — the user's answer takes the Compose half and excludes the Kubernetes half, so the decision is recorded on the user's wording.

2. **Three containers, matching the mentor's three-part structure.** The mentor's deliverable list is `api/`, `web/` and `e2e/`, and D-P1-01 assigned them to the stack. The container set is **frontend (`web/`), backend API (`api/`), database (PostgreSQL)** — three runtime containers. The `e2e/` part is a test suite, not a long-running service, so it is **not** a fourth container; it runs against the same local environment D-P1-30 provisions in CI.

3. **Docker Compose is both the local run method and the orchestration.** The mentor requires the app to start with `docker compose up`, and this decision confirms that Compose is the orchestration layer rather than an incidental convenience. The consequence is that **the `docker-compose.yml` is a core project artefact**, not a packaging afterthought — it defines the services, the networking between them, and the database's environment.

4. **The network between containers is a security surface, and SECURITY-07 already applies.** The security baseline's *restrictive network configuration* rule requires the database port to be opened narrowly and never on `0.0.0.0/0`. In a Compose topology this is concrete: the `api` container reaches `db` over the Compose network by service name, and the database port is published to the host only if the local demo needs it — not wide open. This is where that rule becomes real rather than abstract.

5. **No registry means no image-publishing step and no new credential.** The mentor requires a committed lock file and a `.dockerignore` beside each Dockerfile; neither depends on a registry. Because images are built locally and never pushed, D-P1-19's "no credentials in the repository" discipline and D-P1-28's "no deployment credentials" both stay intact with nothing new to police.

6. **No cluster means no scheduler, no service discovery, and no horizontal scaling.** There is no replica count, no load balancer and no rolling update — the rules file's option A's "scale horizontally" is not applicable and option B's "scaled up during failover" was already declined in D-P1-26. The Compose file runs one instance of each service.

7. **This is consistent with every deployment-related decision already taken.** D-P1-25 (completion implies no deployment), D-P1-26 (no production topology, no automated failover), D-P1-27 (no production change management), D-P1-28 (no deployment job in CI) and D-P1-29 (no automated deployment rollback) all describe the same boundary. D-P1-31 draws it from the packaging side, and the six decisions now agree from six directions.

---

## Question 31
**Regional Topology**
Does this workload require multi-region deployment, or is single-region with multi-zone redundancy sufficient?

A) Single-region, multi-zone — tolerates zone failure, not full-region failure. Lower cost. (Aligns with RTO/RPO options A/B/E.)

B) Multi-region active-passive — survives region failure with failover. Higher cost. (Aligns with Warm Standby / Pilot Light cross-region.)

C) Multi-region active-active — survives region failure with no downtime. Highest cost. (Aligns with Active/Active.)

D) Other (please describe after [Answer]: tag below)

[Answer]: D) N/A — Regional topology does not apply to this workload. The approved project scope is a local demo environment running through Docker Compose. No cloud region, multi-region deployment, cluster, or production infrastructure is planned. If cloud deployment is approved in the future, regional topology will be assessed separately.

**Recorded as decision D-P1-32 (Regional topology — N/A).**

| Aspect | Decision |
|--------|----------|
| **Regional topology** | **N/A — does not apply to this workload** |
| **The reason** | The approved scope is a **local demo environment** running through **Docker Compose** |
| **Cloud region** | **None planned** |
| **Multi-region deployment** | **None planned** |
| **Cluster** | **None planned** |
| **Production infrastructure** | **None planned** |
| **If cloud deployment is approved in the future** | **Regional topology will be assessed separately** |

### Consequences Carried Into Later Stages

1. **This is consistent with the RESILIENCY-08 decision-point framing.** The rules file asks this question because multi-region is a *cost/complexity tradeoff the user must make*. The user has made it: the workload has **no region** at all. The rules file's option A — *"Single-region, multi-zone"* — is therefore also not adopted, since it presupposes a cloud region with availability zones. The decision is recorded as N/A rather than as option A, because saying "single-region" would imply a region that does not exist.

2. **RESILIENCY-08's multi-zone baseline is recorded as N/A with a reason, not silently dropped.** The rule states that the multi-zone baseline *"is required for production"* — and there is no production environment here (D-P1-25, D-P1-26, D-P1-31). Under the rules file's own enforcement language, a rule that does not apply to the project is marked **N/A**, which *"is not a blocking finding."* The reason is recorded so the omission is explained.

3. **The related high-availability rules are N/A on the same basis.** RESILIENCY-09 (auto-scaling) requires compute resources with scaling triggers and minimum/maximum limits; there are none, because D-P1-31 records one instance of each Compose service and no cluster. These are recorded as N/A with reasons at the compliance-summary stage, not as failures.

4. **The Docker Compose topology carries the fault-isolation intent that a zone would otherwise provide.** The rules file's RESILIENCY-08 verification asks for *"static stability — no control plane dependency for zone failover"*. In a local Compose topology the equivalent property is that **the services start and stay up independently of any control plane**: `docker compose up` brings up the API, web and database together, and the API's failure does not require an orchestration platform to recover. That is the local equivalent, and it is a design property rather than a cloud feature.

5. **The door is left open for a future scope, as with D-P1-27.** If cloud deployment is ever approved, regional topology is a **fresh decision** — not something inferable from this one. The answer says so, and it is recorded so the exemption is never read as a permanent ruling.

---

## Question 32
**Incident Response Process**
How are production incidents handled for this workload?

A) Use our existing incident response process — provide the reference (e.g., PagerDuty runbooks, internal IR/on-call process). AI-DLC will align alerting and runbooks to it.

B) No formal process exists — AI-DLC should propose a lightweight incident response and Correction of Errors (COE) process for adoption.

C) Other (please describe after [Answer]: tag below)

[Answer]: B) No formal production incident response process exists. AI-DLC should propose a lightweight incident response and Correction of Errors (COE) process suitable for this learning/demo project. The process should cover issue identification, recording, investigation, root-cause analysis, corrective action, testing, and documenting lessons learned. It must not introduce production on-call infrastructure, PagerDuty, formal production alerting, or production-readiness commitments. This process is for handling project and demo issues only.

**Recorded as decision D-P1-33 (Lightweight incident response and COE process).**

| Aspect | Decision |
|--------|----------|
| **Existing production incident response process** | **None exists** |
| **What AI-DLC should produce** | A **lightweight incident response and Correction of Errors (COE) process** suitable for this learning/demo project |
| **Scope of the process** | **Project and demo issues only** — not production incidents |
| **Stages the process must cover** | **Issue identification → recording → investigation → root-cause analysis → corrective action → testing → documenting lessons learned** |
| **Explicitly excluded** | Production on-call infrastructure; PagerDuty; formal production alerting; production-readiness commitments |

### Consequences Carried Into Later Stages

1. **The process is a proposal for adoption, not an adopted process.** The rules file's option B says AI-DLC *"should propose"* the process *"for adoption"*. The word is doing work: the artefact is delivered as a lightweight proposal whose adoption is the user's call. It is not presented as an organisation-wide incident response process, and nothing in the requirements may assume it has been adopted.

2. **The seven named stages are a minimum content requirement for the artefact.** The answer enumerates them explicitly — identification, recording, investigation, root-cause analysis, corrective action, testing, documenting lessons learned. The proposed process must contain all seven in that order; none may be dropped or merged away without a decision.

3. **The exclusions bind the proposal tightly, and they are the same boundary the last six decisions already drew.** No production on-call infrastructure, no PagerDuty, no formal production alerting, no production-readiness commitments. This is consistent with D-P1-25 (no production readiness), D-P1-26 (no RTO/RPO, no production infrastructure), D-P1-27 (no formal change management), D-P1-28 (no production deployment in CI), D-P1-29 (no automated deployment rollback) and D-P1-32 (no regional topology). Option A of the rules file would have committed to *"align alerting and runbooks"* to an existing process; declining option A means **no production alerting alignment is created**.

4. **The "project and demo issues only" scope is what keeps the process proportionate.** Without it, "incident response" would imply someone is on the hook when the demo breaks — which is exactly the production-readiness commitment the answer forbids. The scope clause means the process addresses defects and failures encountered **in the project and during demos**, where the response is a documentation-and-fix activity rather than an on-call rotation.

5. **RESILIENCY-05 and RESILIENCY-14 are where this process lands.** The observability rules and the continuous-improvement rule both presuppose that issues get recorded, investigated and fed back into the system. This decision gives them their mechanism. The proposal is the vehicle; the rules remain the standard the proposal must satisfy.

6. **No new requirement is created for the application to implement.** This is a *process* artefact about how issues are handled, not a feature of the leave management system. Nothing in the functional requirements may grow from it. Whether it becomes a deliverable in `aidlc-docs/` is a question for the mentor-instructions stage — see the open question raised to the user alongside this record.

---

## Question 33
**Resiliency Testing Approach**
How will resiliency mechanisms (failover, recovery) be validated?

A) Use our existing DR testing / game day / chaos engineering practice — provide the reference. AI-DLC will document test scenarios that fit it.

B) No practice exists — AI-DLC should propose a DR testing schedule and chaos experiment plan for adoption.

C) Defer to the Operations phase — capture test scenarios now, execute during Operations.

D) Other (please describe after [Answer]: tag below)

[Answer]: D) Capture a limited set of project-appropriate resiliency test scenarios as design-time guidance. Where technically applicable, validate basic local recovery behaviour, such as restarting a stopped application container, handling temporary database unavailability, and verifying that the application can reconnect after the database becomes available. Do not introduce a production DR testing schedule, chaos engineering infrastructure, automated failover, recovery guarantees, or a commitment to a future Operations phase. Any scenarios that cannot be meaningfully executed in the local Docker Compose demo environment must be documented as not applicable or not executable within the approved scope.

The existing D-P1-04 decision remains in effect: resiliency practices are directional design-time guidance, not production-readiness requirements.

**Recorded as decision D-P1-34 (Limited design-time resiliency test scenarios).**

| Aspect | Decision |
|--------|----------|
| **What is captured** | A **limited set of project-appropriate resiliency test scenarios** |
| **Nature of the scenarios** | **Design-time guidance** — directional, not a test commitment |
| **Where technically applicable, validate** | **Basic local recovery behaviour** — restarting a stopped application container; handling temporary database unavailability; verifying the application reconnects once the database becomes available |
| **Explicitly excluded** | Production DR testing schedule; chaos engineering infrastructure; automated failover; recovery guarantees; a commitment to a future Operations phase |
| **Inapplicable scenarios** | Must be **documented as not applicable or not executable** within the approved scope |
| **Standing position** | **D-P1-04 remains in effect** — resiliency practices are directional design-time guidance, not production-readiness requirements |

### Consequences Carried Into Later Stages

1. **The answer declines all three of the rules file's options while adopting the intent of each where it fits.** Option A is declined (no existing practice to point at). Option B is declined in its production form (no DR testing schedule, no chaos experiment plan) but its intent — documenting scenarios — is adopted in a limited form. Option C is declined as written, because *"a commitment to a future Operations phase"* is explicitly excluded and no Operations phase exists for this project (D-P1-26, D-P1-27, D-P1-28, D-P1-32). The result is a fourth path, recorded under the file's own `D) Other` catch-all.

2. **"Design-time guidance" is the operative phrase, and D-P1-04 backs it up.** The user restates the standing position explicitly: resiliency practices are **directional design-time guidance, not production-readiness requirements**. Nothing in the scenarios may be written as a `Shall` requirement with an availability or recovery guarantee attached. The scenarios inform design; they do not become acceptance criteria.

3. **The three named scenarios are concrete and locally executable.** Restarting a stopped application container, handling temporary database unavailability, and verifying reconnection after the database returns are all achievable in the local Docker Compose environment (D-P1-31). This is the "where technically applicable" clause doing real work — the scenarios are limited to what the approved topology can actually demonstrate.

4. **The inapplicable-scenario clause prevents silent gaps.** Any scenario that cannot be meaningfully executed locally must be **documented as not applicable or not executable within the approved scope** — the same discipline applied to RESILIENCY-08 and RESILIENCY-09, where an inapplicable rule is recorded as N/A **with a reason** rather than dropped.

5. **The recovery-behaviour scenarios are design inputs, not new features.** "Handling temporary database unavailability" and "the application can reconnect" describe **how the existing system should behave** — connection handling, retry or reconnection on pool exhaustion, a graceful error rather than a crash. The mentor's rule that 422/401/403/404/409 must never become a crash applies directly: a database blip should surface as a handled error state, not an unhandled exception. No new user-facing feature grows from this decision.

6. **RESILIENCY-14 is the rule this decision serves.** The rules file lists chaos engineering and DR testing under RESILIENCY-14. The decision supplies a bounded, executable subset of that intent and records the rest as not applicable within scope. The rule is satisfied in spirit and proportioned to a learning/demo project.

7. **The consistency check passes a ninth time.** D-P1-25 (no production readiness), D-P1-26 (no RTO/RPO), D-P1-27 (no formal change management), D-P1-28 (no production deployment in CI), D-P1-29 (no automated deployment rollback), D-P1-31 (local Compose only), D-P1-32 (no regional topology), D-P1-33 (no production alerting or on-call) and D-P1-34 (no DR schedule or chaos infrastructure) now agree from nine directions. With this answer, **all eight resiliency decision points are closed.**

---

## Notes on the remaining questions

Questions 6–25 exist because the brief and the mentor instructions each leave a specific point open. They are not new features — they are the gaps that would otherwise be filled by assumption. If you would rather cut scope, the assessment rules say a small story that works beats a big one that doesn't: answer **C) Other** with a note such as *"Out of scope for this project"* and the point will be recorded as an explicit not-in-scope decision rather than an omission.

---

# Gate Decisions — Taken After The Questions

These are **not** clarifying questions from the sources. They are decisions taken by the user at the Step 6 ⛔ GATE, after all 33 questions were answered. They are recorded here in the same format so the audit trail is complete.

## Gate Decision 1 — Step 6 Gate Approval

**[Answer]:** Yes, the clarifying questions are complete and I approve proceeding to Step 7 (write requirements.md).

**Recorded as:** Step 6 ⛔ GATE **approved** by the user on 2026-12-11. Step 7 (`requirements.md`) is authorised.

---

## Gate Decision 2 — Placement Of The Two Process Documents

**[Answer]:** D) Record the rollback procedure and lightweight incident response / COE process in the existing aidlc-state.md only. Do not create separate process documents, additional folders, or unapproved deliverables. Preserve the approved D-P1-29 and D-P1-33 decisions and their practical guidance within the existing state documentation. Ensure this approach does not conflict with the mentor's required deliverable list.

**Recorded as decision D-P1-35 — Process documents are recorded in `aidlc-state.md` only.**

| Aspect | Decision |
|--------|----------|
| **Rollback procedure (D-P1-29)** | Recorded in **`aidlc-docs/aidlc-state.md` only** |
| **Incident response / COE process (D-P1-33)** | Recorded in **`aidlc-docs/aidlc-state.md` only** |
| **Separate process documents** | **None created** |
| **Additional folders** | **None created** |
| **Unapproved deliverables** | **None created** |
| **How the approved content is preserved** | The D-P1-29 and D-P1-33 decisions and their practical guidance stay intact within the existing state documentation |
| **Constraint** | The approach **must not conflict with the mentor's required deliverable list** |

### Consequences Carried Into Later Stages

1. **The mentor's required deliverable list is unaffected, and that is the point of the decision.** The mentor names a specific set of `aidlc-docs/` outputs. Option D adds none of them and removes none of them, so the list stays exactly as specified. No separate file appears in the repository that the mentor did not ask for.

2. **The practical guidance is preserved, not dropped.** D-P1-29's rollback runbook and D-P1-33's seven-stage incident response and COE process remain in full — the decisions, the exclusions, and the usable guidance. What changes is only their *location*: inside the existing state documentation rather than as standalone files. The user asked for exactly this: *"Preserve the approved D-P1-29 and D-P1-33 decisions and their practical guidance within the existing state documentation."*

3. **Both documents are plans, not code — so nothing downstream changes shape.** Neither document alters what gets built, and neither is a deliverable the mentor checks for. This is what makes option D coherent: the content still governs how the project handles a rollback or a defect, and the mentor's deliverable list still stands untouched.

4. **The rollback procedure still has to be *written* when the migrations are authored.** Recording the decision in the state file is not the same as writing the procedure. D-P1-29's substance — Git reversion for code, tested reversal scripts where safe, a backup-and-restore runbook for destructive changes — still has to be produced as part of the migration work, and the state file is where that content lives. It is not written today, because migrations do not exist yet.

5. **The incident response and COE process has the same standing.** The seven stages — identification, recording, investigation, root-cause analysis, corrective action, testing, lessons learned — are recorded in the state file as the approved process. Whether it is exercised is a matter for the later stages; what matters here is that it is *specified*, and specified in the one place the user chose.

6. **The risk to watch is drift, not omission.** Because both processes live in a state file that is repeatedly updated, a later edit could overwrite or dilute them. The mitigation is that the D-P1-29 and D-P1-33 rows and their consequences tables are stable, structured records with their own decision IDs, and any later edit must not remove them.

7. **No new folder, file or deliverable is created by this decision.** Nothing in the repository changes shape because of it.
