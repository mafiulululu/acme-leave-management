# Requirements — Project 1: Leave Management (Acme Textiles)

**BMAD agent: Analyst**
**Stage:** Inception — Requirements Analysis (Step 7)
**Date:** 2026-12-11
**Depth:** Standard
**Status:** Awaiting user review and approval

---

## 1. Intent Analysis Summary

| Aspect | Value | Basis |
|--------|-------|-------|
| **User request** | Build the leave system for Acme Textiles (Project 1 — Leave Management) | Question paper, "Your task" |
| **Request clarity** | **Clear** — the brief states the four incidents, six numbered requirements, four UX requirements, one "You decide" item and the not-in-scope list | Question paper |
| **Request type** | **New Project** — greenfield; no existing code to modify | Question paper + workspace scan |
| **Scope estimate** | **System-wide** — REST API, database, and a web page or Swagger UI | Question paper, "Your task" |
| **Complexity estimate** | **Moderate** — six functional requirements with four business rules, plus non-functional rules fixed by the mentor instructions | Question paper + mentor instructions |
| **Requirements depth** | **Standard** — functional and non-functional requirements with traceability; the domain is small and single-module | Depth levels rule |
| **Reverse engineering context (Step 1)** | **Not applicable** — brownfield is `false` | Workspace Detection result |

### Authoritative sources

Nothing in this document derives from outside these three files.

| File | Role |
|------|------|
| `inputs/hr-question-paper-project-1.md` | **The** authority for business scope and requirements |
| `inputs/hr-module-common-instructions.md` | Mentor workflow and deliverable instructions — mandatory |
| `inputs/erp-assessment-dos-and-donts 2.srt` | Mandatory assessment rules |

---

## 2. Context And Problem

Acme Textiles is a garment factory with **120 employees**, **eight line managers** and **one HR officer**. Leave is handled on paper: an employee fills in a slip, the manager signs it, and every Friday the HR officer types the slips into a spreadsheet holding everyone's balance.

The managing director wants a small system to replace the slips and the spreadsheet. **Employees apply, managers decide, HR can trust every balance, and an approved request gives the employee a proper letter.**

### 2.1 The four incidents — the system's first failure cases

These are the defects the system must make impossible. Each one becomes a test that demonstrates the defect is caught.

| # | Incident from the brief | What went wrong | Requirement that prevents it |
|---|--------------------------|-----------------|-------------------------------|
| **I-1** | The spreadsheet counted a weekend as leave — an employee lost three days instead of one | Working days were not computed; every calendar day was counted | **FR-01** — working days counted with Friday and Saturday excluded |
| **I-2** | A manager approved two requests that overlapped by a day | Overlap between an employee's own requests was never checked | **FR-04** — a request never overlaps another of the same employee's |
| **I-3** | A manager approved four days for someone who had only three left | The balance was not validated at approval time | **FR-03** — balance per type per year, changed only on approval, never below zero |
| **I-4** | An approval letter went out beginning *"Dear {{name}}"*, because the template was never filled in | The template rendered unfilled placeholders | **FR-06** — the letter is generated from the retained request; **no unresolved placeholder may ever appear** |

---

## 3. Actors And Access

| Role | Can do | Cannot do |
|------|--------|-----------|
| **Employee** | Apply for leave, see their own requests and balances, cancel their own pending request, generate and download **their own** approval letter | Approve or reject anything; see another person's records or letter |
| **Manager** | Approve or reject requests from **their own team** only, add a comment, see their team's records and balances | Approve or reject their **own** request; see another team's records; access any employee's letter; create accounts or change team assignments |
| **HR officer** | View every employee's **request records** and balances — an **explicit role-based read exception** (D-P1-11) | Create, approve, reject or modify anything; create accounts or change team assignments; access any employee's **approval letter** |

**Sources:** D-P1-11 (HR officer is a read-only observer), D-P1-12 (leave types fixed), D-P1-20 (one line manager per employee, fixed in seed data), D-P1-22 (approver list content), mentor instructions Build line 6 and Every-HR line 3.

**Access boundary (Every-HR line 3):** each user sees only their own records; a manager sees only their team's; **anyone else's records answer 404**.

---

## 4. Functional Requirements

Each requirement cites the source that establishes it. `Shall` statements come from the question paper and the mentor's mandatory instructions; where a decision filled a gap, the decision ID is cited.

### FR-01 — Apply for leave with a working-day preview

The system shall allow an employee to submit a leave request with a **leave type**, a **start date**, an **end date** and a **reason**, and shall display **how many working days it uses before the request is sent**.

- Working days shall exclude **Friday and Saturday** (mentor instructions, Every-HR line 1). *For example: Thursday to Monday is 3 working days, not 5.*
- The preview shall show the **working days** and the **balance left** as soon as both dates are picked (UX-01).
- The preview is informational; the server validates on submission.

**Sources:** Question paper requirement 01; UX-01; D-P1-06; mentor Every-HR line 1.

### FR-02 — Manager approves or rejects, within their own team only

The system shall allow a manager to **approve** or **reject** a leave request from **their own team only**, shall **never allow a manager to decide their own request**, and shall let the manager **add a comment**.

- A request from another team is refused (question paper example).
- The comment box is **always visible** during the decision step.
- A comment is **required when rejecting** and **optional when approving**. A rejection cannot be completed without a comment explaining the reason.
- The comment is stored **on the leave request record**, is visible to the employee and the HR officer per their existing access permissions, and is **not included in the approval letter**.
- The manager sees, at decision time: the **requested working days**, the employee's **current remaining balance** for the relevant leave type and leave year, and the **projected remaining balance after approval**. For a multi-year request, the working-day breakdown and the remaining balance are shown **per affected year**.
- The pending list shows the **employee's name, leave type, dates and requested working days**. The **leave reason is not shown in the list** — it is visible only in the request details view. The details view also shows the current and projected remaining balance.
- The manager decides **each request in a single step** (UX-03).

**Sources:** Question paper requirement 02; UX-03; D-P1-16; D-P1-17; D-P1-22.

### FR-03 — Balance per leave type per year, changed only on approval, never below zero

The system shall maintain a **balance per employee, per leave type, per leave year**.

- The balance **changes only when a request is approved**. Nothing is reserved at submission, so **no balance is released** on cancellation or rejection.
- A balance **never goes below zero**.
- A request exceeding the available balance is **refused**.
- The balance is validated **at approval time** as well as at submission.
- The **opening balance** for each employee, per leave type, per leave year, set by the seed data, is **Annual Leave 10 days, Sick Leave 10 days, Casual Leave 5 days**. These are **illustrative demo values, not confirmed Acme Textiles HR policy** (D-P1-07).

*For example: 10 days left and 3 approved leaves 7; a request for 8 more is refused.*

**Sources:** Question paper requirement 03; D-P1-07; D-P1-09.

### FR-04 — No overlapping requests from the same person

The system shall refuse any request that **overlaps** another of the same employee's requests.

*For example: a request that starts on the last day of an approved one is refused.*

**Sources:** Question paper requirement 04; incident I-2.

### FR-05 — The employee may cancel their own request while it is pending

The system shall allow an employee to **cancel their own request while it is Pending**, and shall **not** allow cancellation after a decision.

- Only the employee may cancel **their own** request.
- A cancelled request is **retained**, not deleted, and its status reflects its final state.

**Sources:** Question paper requirement 05; D-P1-08.

### FR-06 — An approved request becomes a downloadable letter

The system shall generate a **downloadable PDF letter** from a **template** for an approved request.

- The letter is **English and Bangla**, with the language **chosen by the employee** when generating it.
- It contains exactly **seven fields**, identical in both languages: **employee name, leave type, leave start date, leave end date, total working days, approval status, approval date**.
- Names render correctly in both scripts.
- A multi-year request shows the **working-day breakdown by calendar year**.
- **No unresolved placeholder may ever appear** — `{{name}}` included.
- **No letterhead, address or signature line** is included.
- The PDF is generated **on demand** from the **retained approved request**. **No PDF copy is stored** at approval time.
- **Only the request's owner** may access its letter; the HR officer's read access to request records **does not grant** access to employee letters.

**Sources:** Question paper requirement 06; UX-04 (via Every-HR line 4); D-P1-14; D-P1-15; incident I-4.

### FR-07 — Sign-in, and role determined server-side

The system shall authenticate users by **email address and password**. The role shall be determined **exclusively from the role stored in the account record**. **There shall be no role choice at sign-in**, and a user shall not be able to select or change their role during sign-in.

**Sources:** D-P1-18; mentor Build line 6; SECURITY-06; SECURITY-12.

### FR-08 — Seeded accounts and fixed team assignments

Accounts shall exist **only through the database seed process** — one HR Officer, eight Managers and the demo Employees.

- **No role shall have an account-creation permission.** There is no HR Officer permission and no Manager permission.
- Passwords shall be stored **only as secure hashes, never in plain text**, with a **minimum length of 8 characters**.
- Initial passwords shall be supplied through **local environment configuration** and **never committed to the repository or exposed in the README**.
- Each employee shall belong to **exactly one line manager**; one manager may supervise **multiple employees**. The assignment comes from the **seed data** and is **fixed** — there is **no runtime team-assignment management** and **no HR Officer write permission** over assignments.
- **Runtime account creation and password reset are not included.**

**Sources:** D-P1-19; D-P1-20; mentor Build line 3, Build line 5, Build line 6.

### FR-09 — The leave type list is fixed

The system shall hold exactly **three** leave types — **Annual Leave**, **Sick Leave**, **Casual Leave** — loaded through **seed data**. They shall **not be added, renamed or modified at runtime by any role**. Adding a fourth type requires explicit approval.

**Sources:** D-P1-06; D-P1-12.

### FR-10 — Leave year, year-end crossing, and no carry-forward

- The **leave year is the calendar year, 1 January to 31 December**. A separate balance exists per employee, leave type and calendar year.
- A request **may cross the year end**. It is **split into one portion per leave year**; each portion is deducted from **its own** year's balance; **every year it touches must independently have sufficient days**; if any one year is short, **the whole request is not approved** (no partial approval).
  *For example: 28 December to 3 January is split across both years.*
- There is **no carry-forward**. At the start of each calendar year, each employee's balance for each leave type starts from the fixed opening value — **Annual Leave 10 days, Sick Leave 10 days, Casual Leave 5 days** (FR-03; D-P1-07). Previous years' approved requests **remain stored as historical records**; rejected, cancelled and pending requests are retained. Historical records remain accessible **only according to the existing role-based access permissions**.
- **No carry forward is out of scope** (question paper, Not in scope).

**Sources:** D-P1-02; D-P1-10; D-P1-21; question paper "You decide" and Not in scope.

### FR-11 — Request limits and retention

- There shall be **no minimum duration, no maximum duration, and no limit on the number of pending requests**. A request is valid only if it has valid dates, does not overlap the employee's other requests, and has sufficient balance in **every** affected leave year. Requests may span **any** number of calendar years, following the year-splitting and balance-validation rules.
- A request shall be **retained** after submission and after any decision, and shall **never be deleted** when rejected or cancelled.
- The status shall always reflect the request's **current and final** state. Exactly four statuses exist: **Pending, Approved, Rejected, Cancelled**.
- Request records shall **not be deleted through the application**.
- The request record itself shall retain the **decision history**: final status, the **identity of the manager** who approved or rejected it, the **decision date and time**, and any manager comment.
- **No separate audit-log store or table is required.**
- **No retention period or indefinite-retention policy is introduced.** The project defines **no time-based deletion workflow**.

**Sources:** D-P1-08; D-P1-13; D-P1-24.

### FR-12 — Paged, filterable lists

Lists that can grow shall be **paged** and shall be **sortable or filterable** as the brief asks.

*For example: `GET /leave-requests?page=2&status=pending`.*

**Sources:** mentor instructions Build line 8.

---

## 5. User Experience Requirements

| ID | Requirement | Source |
|----|-------------|--------|
| **UX-01** | The apply form shows the **working days** and the **balance left** as soon as both dates are picked. *For example: "3 working days · 7 days left after this"* | Question paper, How it should feel to use |
| **UX-02** | An error appears **beside the field that caused it**, in **plain words**, and the form **keeps what was typed**. *For example: "The end date must be on or after the start date."* | Question paper |
| **UX-03** | A manager sees **pending requests first** and **decides each one in a single step**, with the **comment box right there** | Question paper |
| **UX-04** | Lists say **what to do when they are empty**, and **every page works on a phone and with the keyboard alone**. *For example: "No requests yet. Apply for leave."* | Question paper + mentor instructions Code and Git line 6 |

**Supporting rules:** names, letters and searches work in **Bangla as well as English**, from saving to printing (mentor Every-HR line 4). Screens have real labels, one style, readable on a phone, usable with the keyboard — **no filler text, random gradients or emoji for icons** (mentor Code and Git line 6).

---

## 6. Non-Functional Requirements

### 6.1 Mandatory — from the mentor's instructions

| ID | Requirement | Source |
|----|-------------|--------|
| **NFR-01** | A back end (node/express/nestjs, dotnet, php, go, rust, python, java, kotlin) exposes a **REST API** and **commits its OpenAPI file**, named `openapi`, `swagger` or `api-docs` (`.yaml`, `.yml` or `.json`), **at most four folders deep**, matching every endpoint the code has | Build line 1 |
| **NFR-02** | The **database choice is recorded in the SRS with the reason**. The project uses **PostgreSQL** | Build line 2; D-P1-01 |
| **NFR-03** | The schema is created with **migrations**, and **invented seed data** is loaded so the app can be tried at once | Build line 3 |
| **NFR-04** | The project starts with **one command**: `docker compose up`, and the Dockerfile and compose file must build | Build line 4 |
| **NFR-05** | **`.env.example` is committed with every setting.** **`.env`, a password, a key or a token are never committed** — old commits are scanned too | Build line 5 |
| **NFR-06** | **Every route is checked on the server.** Each role is allowed only its own actions. *For example: an employee calling a manager's approve endpoint gets 403* | Build line 6 |
| **NFR-07** | **Every input is checked on the server** and answered with a clear error: **422** naming the bad fields, **401**, **403**, **404** or **409**. **Never a crash or a stack trace.** *For example: no end date → 422, naming `end_date`* | Build line 7 |
| **NFR-08** | **Times are stored in UTC** and shown in the **company's time zone** | Build line 9 |
| **NFR-09** | **Logs never hold passwords, tokens or personal data** | Build line 10 |
| **NFR-10** | The starter's **`.gitignore` is kept** and must cover `.env` and every AI tool folder. A **`.dockerignore` sits beside each Dockerfile** and covers `.git` and `.env` | Build line 11 |
| **NFR-11** | **Working days are counted with Friday and Saturday as the weekend** | Every-HR line 1 |
| **NFR-12** | **Dates and deadlines are judged in Dhaka time (UTC+6)** | Every-HR line 2 |
| **NFR-13** | **Each user sees only their own records; a manager sees only their team's. Anyone else's records answer 404** | Every-HR line 3 |
| **NFR-14** | **Names, letters and searches work in Bangla as well as English**, from saving to printing | Every-HR line 4 |
| **NFR-15** | Every acceptance criterion and edge case has **at least one test, named after it**. Unit tests cover each business rule **away from the database and the network**. API tests call each endpoint **once with good input and once with bad**, checking status code and body. UI tests run the main flows in a **real browser**, in **their own folder**, listed as a part in `SUBMISSION.md`, with config that starts the app they test | Test rules 1–4, 7 |
| **NFR-16** | The QA checkpoints become the **regression suite**: one command runs every test, before each push. **Every bug fixed gets a test that would have caught it** | Test rule 6 |
| **NFR-17** | The test command writes a **coverage report for each part**. Before hand-in, **every test passes and the linter reports no errors**. Thresholds: **API 80%, web 65%** | Test rule 8 |
| **NFR-18** | The checker runs the tests on a **fresh clone**: `make install` and `make test` if a root Makefile has a test target, otherwise the stack's own command in each part's folder | Test rule 5 |
| **NFR-19** | The code is plain: **short functions, one shared piece instead of copies, no dead code or debug lines, comments only for why**. **Each function's complexity is 15 or less; under 5% of the code is duplicated** | Code and Git line 3 |
| **NFR-20** | **No linter rule is switched off to hide a warning** — the code is fixed | Code and Git line 4 |
| **NFR-21** | **No AI tool folder, its skills or its settings is committed.** No other learner's repo or documents are copied | Code and Git line 5 |
| **NFR-22** | Packages with **no known high or critical security holes**; the **lock file is committed** | Code and Git line 7 |
| **NFR-23** | **No documents beyond the ones the paper lists** are written | Code and Git line 8 |
| **NFR-24** | `README.md` has **at least 150 words** and three headings — **Setup**, **Usage** (or Run) and **Test** — each with its exact commands. `SUBMISSION.md` is completed at the repo root with **every `<...>` replaced** | Hand in rules 1–2 |
| **NFR-25** | Every business document (requirements to stories) carries the line **`BMAD agent:`** and the agent's name. **No `<...>` template line is left**; a blank answer counts as missing | Plan before code line 3 |
| **NFR-26** | The architecture diagram and the ERD are drawn as a **Mermaid block or an image** in `aidlc-docs/inception/application-design/`. **Code starts after the plan and design are approved** | Plan before code line 4 |
| **NFR-27** | The BRD, PRD, SRS, personas, epics, user stories and QA checkpoints are kept in **`.md` files and Excel files** in `aidlc-docs/`, in their existing names and folders, because the checker reads them there | Plan before code line 2 |
| **NFR-28** | Commits are **small and in steps**, each message starting with its type: `feat`, `fix`, `refactor`, `docs`, `test` or `chore` | Code and Git line 2 |
| **NFR-29** | Every line of code is read and understood before it is committed. **No AI tool as co-author** | Code and Git line 1 |

### 6.2 From the enabled extensions — blocking constraints

All three extensions were enabled (D-P1-03, D-P1-04, D-P1-05). Their rules are **blocking by default**; each rule is **applicable** or recorded **N/A with its reason**. Full tables are in `aidlc-docs/aidlc-state.md`.

**Security Baseline (SECURITY-01 … SECURITY-15)** — **14 applicable, 1 N/A** (SECURITY-02: no load balancer, API gateway or CDN exists in this project).

**Resiliency Baseline (RESILIENCY-01 … RESILIENCY-15)** — applied as **directional design-time guidance** per D-P1-04 condition (a): it steers design and code and does **not** certify production readiness or establish availability, RTO or RPO targets. RESILIENCY-08 is **N/A** (no cloud region, cluster or production environment). RESILIENCY-02, -03, -04, -09, -11, -14 and -15 are **Guidance** — each answered by one of the eight user decision points.

**Property-Based Testing (PBT-01 … PBT-10)** — **full enforcement mode**, all ten applicable. PBT **complements, never replaces** the mentor's example-based test obligations (PBT-10): every acceptance criterion and edge case still gets a named example-based test, and a PBT-discovered failure is added as a permanent example-based regression test.

### 6.3 Explicitly not defined

| Aspect | Position | Source |
|--------|----------|--------|
| **Performance target** | **None defined.** No response-time, page-load, throughput or concurrent-user target. The system is scoped for ~120 employees and 8 managers. Quality is assessed against the functional requirements and the mentor-mandated coverage and code-quality thresholds. **No unsupported SLA or numerical target is invented** | D-P1-23 |
| **Availability, RTO, RPO** | **None defined.** No guaranteed recovery objectives; recovery is best-effort. Single PostgreSQL via Docker Compose; no HA, multi-region or automated failover | D-P1-26 |
| **Production readiness** | **Not claimed.** Completion of the Definition of Done does not imply production readiness, deployment, a performance SLA or availability guarantees | D-P1-25 |
| **Change management** | **Exempt — N/A.** No CAB, no change gate, no change-management documentation. The exemption rationale is documented. If production deployment enters a future scope, it is assessed separately | D-P1-27 |

### 6.4 Technology and delivery decisions

| Aspect | Decision | Source |
|--------|----------|--------|
| **Stack** | Node.js (NestJS) in `api/`, React (Next.js) in `web/`, Playwright in `e2e/`, PostgreSQL, Docker Compose | D-P1-01 |
| **CI/CD** | GitHub Actions — install → lint → tests → build, plus the Playwright `e2e/` suite. **Validation only: no production deployment, no deployment credentials, no production infrastructure.** An explicitly approved additional engineering decision, not a mentor-mandated deliverable | D-P1-28; D-P1-30 |
| **Deployment topology** | Multi-container Docker Compose — frontend, backend API and PostgreSQL in separate containers. Kubernetes, clusters, registries and production infrastructure are out of scope | D-P1-31 |
| **Rollback** | Documented manual procedure: Git reversion for code; tested reversal scripts where reversal is safe; backup-and-restore runbook for destructive changes. No automated deployment rollback | D-P1-29 |
| **Incident response / COE** | A lightweight process is proposed for adoption, covering identification, recording, investigation, root-cause analysis, corrective action, testing and lessons learned — **project and demo issues only**. No production on-call, PagerDuty, production alerting or production-readiness commitment | D-P1-33 |
| **Resiliency testing** | A limited set of design-time scenarios: restarting a stopped container, handling temporary database unavailability, verifying reconnection. No DR schedule, chaos infrastructure, automated failover or recovery guarantees | D-P1-34 |

**Where these two process documents live.** Per **D-P1-35**, the rollback procedure and the incident response / COE process are recorded **in `aidlc-docs/aidlc-state.md` only**. No separate process document, no additional folder and no unapproved deliverable is created, and the mentor's required deliverable list is unchanged.

---

## 7. The "You Decide" Item, With Its Reason

The question paper asks: *"What happens to a request that crosses the year end."* The answer and its reason are written here and carried into the SRS, as the mentor's instructions require.

**Choice (D-P1-02).** A request that crosses the year end **is split** — into one portion per leave year. Each portion is deducted from **its own** year's balance. **Every year the request touches must independently have sufficient days.** If any one year is short, the **whole request is not approved** — no partial approval.

**Reason.** *"This allows one continuous leave request while preserving accurate annual leave balances."*

**Why all-or-nothing rather than partial approval.** A partial approval would leave the employee's actual absence unrepresented — the request would be granted for one year and refused for the other, while the employee is away for the whole span. Refusing the whole request keeps the balance record and the employee's time off consistent. (D-P1-02 consequence set.)

---

## 8. Explicitly Out Of Scope

From the question paper's **Not in scope** list — **Holiday calendar, half days, carry forward, attendance, email**. FR-10 records that there is **no carry-forward**; the other four are not built.

Also excluded by decision:

| Excluded | Source |
|----------|--------|
| Runtime account creation and password reset | D-P1-19 |
| Runtime team-assignment management; HR Officer write over assignments | D-P1-20 |
| Adding, renaming or modifying leave types at runtime | D-P1-06; D-P1-12 |
| A fourth leave type without explicit approval | D-P1-06 |
| Letterhead, address, managing-director signature on the letter | D-P1-14 |
| A separate audit-log table | D-P1-24 |
| A time-based deletion or retention workflow | D-P1-24 |
| Performance SLA, availability guarantee, RTO/RPO targets | D-P1-23; D-P1-26; D-P1-04 |
| Production deployment, Kubernetes, clusters, registries, cloud regions | D-P1-27; D-P1-28; D-P1-31; D-P1-32 |
| Production on-call, PagerDuty, formal production alerting | D-P1-33 |
| Production DR testing schedule, chaos engineering infrastructure, automated failover | D-P1-34 |
| Minimum/maximum request duration; limits on pending requests | D-P1-13 |
| Carried-forward balances | D-P1-21; question paper Not in scope |

---

## 9. Definition Of Done

Both halves must hold. Full detail is in `aidlc-docs/aidlc-state.md` under *Definition of Done (D-P1-25)*.

| Half | Criterion |
|------|-----------|
| **Mentor checklist** | README with Setup / Usage / Test instructions; `SUBMISSION.md` completed; all tests passing; linter clean; architecture diagram **and** ERD in `aidlc-docs/inception/application-design/`; committed OpenAPI file |
| **Product acceptance** | All **six numbered functional requirements** demonstrably working; all **four UX requirements** demonstrably working; each of the **four brief incidents** covered by a test demonstrating the defect is caught, with **failing-then-passing evidence** |

**Completion does not imply** production readiness, deployment, a performance SLA or availability guarantees. *"Done" is an acceptance state, not an operational state.*

**Binding as quality rules, but not DoD criteria:** API coverage 80%, web coverage 65%, complexity ≤15, under 5% duplication — named by D-P1-23 as the quality bar.

---

## 10. Traceability

### 10.1 Question paper requirements → requirements → incident coverage

| Brief requirement | Requirement ID | Incident covered |
|-------------------|---------------|------------------|
| 01 — Apply with type, dates, reason, working-day preview | FR-01 | I-1 (weekend counted as leave) |
| 02 — Manager decides own team only, never own, adds a comment | FR-02 | — |
| 03 — Balance per type per year, changes only on approval, never below zero | FR-03 | I-3 (4 days approved with 3 left) |
| 04 — No overlapping requests | FR-04 | I-2 (overlapping requests approved) |
| 05 — Cancel own request while pending only | FR-05 | — |
| 06 — Approved request becomes a downloadable letter | FR-06 | I-4 (letter said "Dear {{name}}") |

### 10.2 UX requirements

| Brief requirement | Requirement ID |
|-------------------|---------------|
| Apply form shows working days and balance left as soon as both dates are picked | UX-01 |
| Error beside the offending field, in plain words, form keeps what was typed | UX-02 |
| Manager sees pending requests first, decides each in a single step, comment box right there | UX-03 |
| Empty lists say what to do; every page works on a phone and with the keyboard alone | UX-04 |

### 10.3 Decisions → requirements

| Decision | Where it lands |
|----------|----------------|
| D-P1-06, D-P1-12 | FR-09 |
| D-P1-07 | FR-03 |
| D-P1-08 | FR-05, FR-11 |
| D-P1-09 | FR-03 |
| D-P1-10 | FR-10 |
| D-P1-11 | §3 Actors and Access |
| D-P1-13 | FR-11 |
| D-P1-14, D-P1-15 | FR-06 |
| D-P1-16 | FR-02 |
| D-P1-17, D-P1-22 | FR-02 |
| D-P1-18 | FR-07 |
| D-P1-19, D-P1-20 | FR-08 |
| D-P1-21 | FR-10 |
| D-P1-23 | NFR table §6.3 |
| D-P1-24 | FR-11 |
| D-P1-25 | §9 Definition of Done |
| D-P1-26 | §6.3 |
| D-P1-27 | §6.3, §6.4 |
| D-P1-28, D-P1-30, D-P1-31 | §6.4 |
| D-P1-29, D-P1-33, D-P1-34 | §6.4 |
| D-P1-35 | §6.4 (process document placement) |

### 10.4 Mentor instructions → requirements

| Mentor rule group | Requirement IDs |
|-------------------|----------------|
| Plan before code | NFR-25, NFR-26, NFR-27 |
| Build | NFR-01 … NFR-10 |
| Every HR project | NFR-11 … NFR-14 |
| Test | NFR-15 … NFR-18 |
| Code and Git | NFR-19 … NFR-23 |
| Hand in | NFR-24 |

---

## 11. Key Requirements Summary

**Functional:** apply for leave with a working-day preview; manager decides within their own team only and adds a comment; balance per leave type per year, changed only on approval, never below zero; no overlapping requests; employee cancels own pending request; approved request becomes a bilingual downloadable letter; server-determined role at sign-in; seeded accounts and fixed team assignments; fixed three-type leave list; calendar leave year with year-end splitting and no carry-forward; retained requests with decision history; paged and filterable lists.

**Non-functional:** server-side validation on every input with 422/401/403/404/409 and never a crash or stack trace; server-side role and ownership checks with 404 on another user's records; UTC storage shown in Dhaka time; Bangla and English names, letters and searches; Friday–Saturday weekend working-day counting; structured logs free of passwords, tokens and personal data; migrations with invented seed data; `docker compose up`; committed `.env.example` and lock file; committed OpenAPI; named tests per acceptance criterion and edge case, with API 80% and web 65% coverage; complexity ≤15 and under 5% duplication; clean linter.

**Explicitly undefined:** performance targets, availability targets, RTO/RPO, and production readiness.

---

## 12. Open Items Carried Forward

| # | Item | Status |
|---|------|--------|
| 1 | Public GitHub repository | **Not created** — requires the learner's account; no commits authorised at this stage |
| 2 | `.aidlc/` vs `_bmad/` in `.gitignore` | **Open.** The assessment rules say never commit an AI tool folder; `.aidlc/` is ignored. `_bmad/` is committed because the mentor's instructions require it, and the AI-DLC rules bundle is read-only. A decision is needed before the first commit |
| 3 | Mentor starter bundle | **Not present.** Not recreated or invented; the affected deliverables are authored during their own stage |
| 4 | Database rationale in the SRS | **To be written in the SRS** — the mentor requires the database choice *and the reason* there (NFR-02) |

**No requirement in this document depends on an open item.** Every open item affects a later stage, not a requirement stated here.

---

## 13. Next Stage

On approval, the next stage in the mentor's order is the **BRD** (`aidlc-docs/inception/requirements/brd.md`), followed by PRD, SRS, personas, epics, user stories with acceptance criteria, and QA checkpoints — each with its Excel counterpart, each carrying the `BMAD agent:` line. The architecture diagram and ERD follow in `aidlc-docs/inception/application-design/`. **Code starts after the plan and design are approved.**
