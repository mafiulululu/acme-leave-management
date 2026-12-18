# BRD — Business Requirements Document
## Project 1: Leave Management (Acme Textiles)

**BMAD agent: Analyst**
**Stage:** Inception — Requirements Analysis (Gate B)
**Date:** 2026-12-13
**Status:** Awaiting user review and approval

---

## 1. Purpose Of This Document

The mentor's instructions place the BRD second in the business-document order:

> *"With BMAD agents, turn the brief into documents, in this order: requirements, BRD, PRD, SRS, personas, epics, user stories with acceptance criteria, and QA checkpoints."*

The question paper says what the BRD must answer:

> *"Begin with the BRD: who uses the system and which problem each incident above shows."*

So this document does two things and stops there. It names **who uses the system**, and it shows **which problem each of the four incidents demonstrates**. It does not specify the product, the technology or the stories — those belong to the PRD, the SRS and the User Stories stage respectively, and each of those is behind its own approval gate.

**Sources.** Business scope derives from `inputs/hr-question-paper-project-1.md`. Format and deliverable obligations derive from `inputs/hr-module-common-instructions.md`. Assessment rules derive from `inputs/erp-assessment-dos-and-donts 2.srt`. Every requirement traced to a decision carries its decision ID.

---

## 2. Business Context

Acme Textiles is a garment factory with **120 employees**, **eight line managers** and **one HR officer**.

Leave is handled on paper today. An employee fills in a slip, the manager signs it, and **every Friday** the HR officer types the slips into a spreadsheet that holds everyone's balance.

The managing director wants a small system to replace the slips and the spreadsheet. The goal, stated in the brief's own words:

> *"Employees apply, managers decide, HR can trust every balance, and an approved request gives the employee a proper letter."*

### 2.1 What The Business Does Today, And What That Costs

| Step | Today | What it costs |
|------|-------|---------------|
| An employee wants leave | Fills in a **paper slip** by hand | No check of balance, overlap or working days before the manager ever sees it |
| The manager decides | **Signs** the slip | Signatures carry no record of who decided, when, or why |
| HR keeps the balances | **Types every slip into a spreadsheet each Friday** | A manual, once-a-week transcription — the moment the balance can be wrong |
| The employee gets proof | A **hand-signed slip** | No standard letter; nothing that reliably names the employee correctly |
| A request is refused or withdrawn | The slip is filed or binned | No retained record of what was asked for and what happened to it |

The Friday transcription is the single point of failure in the current process. Everything that went wrong last month went wrong in or around it.

---

## 3. Who Uses The System

### 3.1 The three users

| User | Who they are | What they need from the system | What they must never be able to do |
|------|--------------|--------------------------------|----------------------------------------|
| **Employee** | The **120** factory staff who take leave | Apply for leave and see the working days and the balance it will cost **before** sending it; see their own requests and their balances; cancel their own request while it is still pending; download a proper letter for an approved request | Approve or reject anything; see anyone else's records or letter |
| **Manager** | The **eight line managers** who sign slips today | See the requests waiting for them, and decide each one in one step; see the working days and the balance before deciding; record a reason when refusing; act only on their own team | Decide their **own** request; act on another team's request; access any employee's letter; create accounts or change team assignments |
| **HR officer** | The **one** person who types the slips into the spreadsheet | See every employee's request records and balances so the balance can be trusted; watch the state of the factory's leave | Create, approve, reject or modify anything; access employees' letters; create accounts or change team assignments |

### 3.2 The access boundary, stated once

> *"Each user sees only their own records, and a manager only their team's. Anyone else's answers 404."* — mentor instructions, Every-HR line 3

Three consequences follow, and they are the backbone of the whole access model:

1. An employee requesting another employee's record receives **404**, not 403. The system does not confirm that the record exists.
2. A manager requesting a record outside their team receives **404**, for the same reason.
3. The **HR officer is a deliberate, explicit exception** — they can see every employee's request records and balances, because "HR can trust every balance" is one of the four goals the managing director stated. Their access is **read-only**. They cannot create, approve, reject or modify. And their read access to request records **does not extend to employees' approval letters**, which belong to the employee alone.

### 3.3 How People Are Grouped

Each employee belongs to **exactly one line manager**; one manager may supervise many employees. The team assignment comes from the database seed data and is **fixed** — there is no runtime team-assignment management, and the HR officer has no write permission over it (D-P1-20).

### 3.4 Signing In

Users sign in with **email address and password**. The role — Employee, Manager or HR officer — is determined **exclusively from the role stored in the account record**. There is **no role choice at sign-in**, and no user can select or change their role there (D-P1-18). Accounts exist only through the seed process: one HR officer, eight managers and the demo employees. No role has an account-creation permission, and runtime account creation and password reset are not included (D-P1-19).

---

## 4. Which Problem Each Incident Shows

These four incidents are the brief's *"first failure cases"*. Each one is a symptom of a business problem, and each business problem becomes a requirement. **The defect is caught by a named test** — the mentor's rule is that every rule and edge case gets a test named after the case.

### I-1 — The weekend was counted as leave

**What happened.** The spreadsheet counted a weekend as leave, so an employee lost three days instead of one.

**The business problem it shows.** *The business does not agree on what a day of leave is.* The factory's week is not Monday-to-Friday: **Friday and Saturday are the weekend**. Any calculation that counts calendar days instead of working days over-charges the balance — and it over-charges **silently**, because the employee has no way to see the number before it lands.

**What it means for the business.** Employees must be able to see the working-day cost of a request **before** they send it, and the system must count the same way every time. A request that runs Thursday to Monday is **3 working days, not 5** — that example is the brief's own.

**Prevents:** FR-01, FR-10 · **Rule:** mentor instructions, Every-HR line 1

### I-2 — Two overlapping requests were approved

**What happened.** A manager approved two requests that overlapped by a day.

**The business problem it shows.** *The business has no rule about one absence being counted twice.* Two overlapping requests for the same person are two claims on the same days. If both are approved, the balance is deducted twice for days the employee was only away once, and the factory's cover for that shift is planned against a double-booked absence.

**What it means for the business.** The employee is the one who can fix this — they know what they have already asked for. The system must refuse a request that overlaps another of **the same employee's** requests, including a request that starts on the last day of an approved one. Overlap is checked at **submission**, so it is caught before a manager spends a decision on it.

**Prevents:** FR-04, FR-11 · **Rule:** brief requirement 04

### I-3 — Four days were approved with three left

**What happened.** Another manager approved four days for someone who had only three left.

**The business problem it shows.** *The balance is not protected at the moment it matters.* The balance changed on approval, but nothing stopped the approval. The consequence falls on the employee, whose balance goes **negative**, and on the factory, which has allowed leave it cannot cover.

**What it means for the business.** A balance **never goes below zero**, and the check happens **at approval**, not only at submission — because the request may have been submitted before other leave was approved, and the balance at the moment of decision is the one that counts. Approval **is** the point at which the balance moves: **10 days left and 3 approved leaves 7; a request for 8 more is refused.** Nothing is reserved at submission, so a rejected or cancelled request changes nothing.

**Prevents:** FR-03 · **Rule:** brief requirement 03

### I-4 — The letter said "Dear {{name}}"

**What happened.** An approval letter went out that began *"Dear {{name}}"*, because the template was never filled in.

**The business problem it shows.** *An approval is a promise the factory makes to the employee, and the current process cannot keep that promise reliably.* The letter is the employee's proof of approved leave — the thing they show a bank, a doctor or a visa office. A letter that does not name the employee is worse than no letter, because it looks official and is wrong. It also means the approval and the employee are not actually connected anywhere in the system: the letter was made from a template, not from the decision.

**What it means for the business.** The letter is generated **from the approved request itself**, so the two cannot drift apart. **No letter ever shows an unresolved placeholder.** And because many employees write their names in Bangla, the letter must be correct in **both Bangla and English** — from saving through to printing. The employee chooses the language.

**Prevents:** FR-06 · **Rule:** brief requirement 06

### 4.1 The Four Incidents At A Glance

| Incident | The business problem it shows | Prevented by | Named test will assert |
|----------|-------------------------------|--------------|--------------------------|
| **I-1** Weekend counted as leave | The business does not agree on what a day of leave is | FR-01, FR-10 | Thursday to Monday counts **3 working days, not 5**; Friday and Saturday are excluded |
| **I-2** Overlapping requests approved | One absence can be claimed twice | FR-04 | A request starting on the last day of an approved one is **refused** |
| **I-3** 4 days approved with 3 left | The balance is not protected when it matters | FR-03 | With 3 days left, a request for 4 is **refused**; the balance **never goes below zero** |
| **I-4** Letter said "Dear {{name}}" | An approval the factory cannot put its name to | FR-06 | **No unresolved placeholder** ever appears; a Bangla name prints correctly |

---

## 5. Business Needs

These are the needs the incidents and the brief establish, stated as business outcomes rather than as features. Each one names the requirements that satisfy it.

### BN-1 — The employee knows the cost before committing

**Need.** An employee can see how many working days a request will use, and what the balance will be afterwards, **before** sending it.

**Why it matters.** Today the slip carries no information, so the employee applies blind. The first thing they learn is the balance after the fact — which is exactly how I-1 became possible and how a request longer than the balance reaches a manager at all.

**Satisfied by:** FR-01, UX-01, UX-02 · **Shows:** I-1

### BN-2 — The manager can decide quickly, and only on their own team

**Need.** A manager sees their pending requests first and decides each one **in a single step**, with the comment box beside them, seeing the working days and the balance before they decide. They can act **only** on their own team, and **never** on their own request.

**Why it matters.** The manager's decision is the control point of the whole process. If it takes more than one step, it gets deferred — and the Friday spreadsheet gets built from slips that were never actioned. If a manager can decide outside their team, the factory's cover plan is wrong and the boundary between "my team" and "someone else's" disappears.

**Satisfied by:** FR-02, UX-03, UX-02 · **Shows:** I-2, I-3

### BN-3 — The balance is right, and the employee can trust it

**Need.** Every employee has a balance per leave type per year. It moves **only** on approval, it **never goes below zero**, and the history of past years is **kept**.

**Why it matters.** *"HR can trust every balance"* is one of the four goals the managing director named. Trust in a balance means it is right **on every Friday**, not that it is right once. The current spreadsheet is correct only if someone types every slip correctly — and the four incidents are the record of what happens when they do not.

**Satisfied by:** FR-03, FR-10, FR-11 · **Shows:** I-3

### BN-4 — One absence, counted once

**Need.** Two requests from the same person never overlap.

**Why it matters.** An overlapping pair is one absence claimed twice. It corrupts the balance and the factory's shift cover at the same time, and the person who can prevent it — the employee — cannot see the problem in advance unless the system checks.

**Satisfied by:** FR-04, FR-11 · **Shows:** I-2

### BN-5 — The employee can withdraw a request that is no longer needed

**Need.** An employee can cancel **their own** request **while it is pending** — not after a decision.

**Why it matters.** Leave gets cancelled. Without this, a cancelled plan stays on the books until a manager spends a decision on it, and the balance the employee thought they had is not the balance they have. The limit — *while it is pending* — is the point: once a decision exists, it is a record, and a record is not withdrawn, it is superseded.

**Satisfied by:** FR-05, FR-11 · **Shows:** —

### BN-6 — An approval is a document the factory stands behind

**Need.** An approved request becomes a **downloadable letter**, made from a template, **in Bangla or English**, with no unresolved placeholder ever appearing.

**Why it matters.** The letter is the employee's proof. It is what the employee presents elsewhere. A letter that says *"Dear {{name}}"* is not a typo — it is evidence that the approval and the employee were never joined up. The employee's name must be right in the script the employee actually uses.

**Satisfied by:** FR-06, NFR-14 · **Shows:** I-4

### BN-7 — Records are kept, and kept correctly

**Need.** Requests are **retained** after submission and after any decision — never deleted when rejected or cancelled. The record carries **who** decided, **when**, and **any comment**. The status always reflects the request's current and final state.

**Why it matters.** HR's trust in a balance depends on being able to check it. If a rejected or cancelled request vanishes, there is nothing to check against, and a question like *"was this approved?"* has no answer. The decision history on the request record is what makes the record auditable.

**Satisfied by:** FR-11, FR-05 · **Shows:** —

### BN-8 — The business works in the language and time the factory uses

**Need.** Names, letters and searches work in **Bangla as well as English**, from saving to printing. Working days are counted with **Friday and Saturday** as the weekend. Dates and deadlines are judged in **Dhaka time (UTC+6)**.

**Why it matters.** *"Many employees write their names in Bangla."* A system that mangles a Bangla name at the point of saving will mangle it at the point of printing — and the letter is the artefact that leaves the factory. The weekend rule and the timezone rule are the same point: the number the business means is the number the factory recognises.

**Satisfied by:** NFR-11, NFR-12, NFR-14, FR-06, FR-01 · **Shows:** I-1

### BN-9 — The business can trust the records, and can trace who changed them

**Need.** The record of a decision names the manager, the moment and the comment. Logs never hold passwords, tokens or personal data. Every input is checked on the server, and an error is a clear message — **never** a crash or a stack trace.

**Why it matters.** The HR officer's job is to trust the balances. Trust requires that the record behind a balance cannot be quietly altered, and that when something does go wrong there is evidence to look at. A stack trace is also an information leak: it can carry file paths, internals and occasionally data.

**Satisfied by:** FR-11, NFR-06, NFR-07, NFR-09, NFR-13 · **Shows:** —

### BN-10 — The work is visible in one place, and can be handed over

**Need.** The plan, the design, the documents and the tests live in `aidlc-docs/`. The project starts with **one command**. The OpenAPI file is committed. The README says how to set up, run and test it.

**Why it matters.** The business needs a system it can hand to somebody else. A system that only one person can start, with no committed API description and no test instructions, is a prototype — not something the factory can run.

**Satisfied by:** NFR-01, NFR-04, NFR-24, NFR-26, NFR-27 · **Shows:** —

---

## 6. Scope

### 6.1 In scope

| Area | Content |
|------|---------|
| **Applying** | Type, start date, end date, reason; working-day preview; balance shown before sending |
| **Balances** | Per employee, per leave type, per calendar year; movement only on approval; never below zero |
| **Requests** | Submission, overlap prevention, cancellation while pending, retention, decision history |
| **Approval** | Manager decides own team only, never own request; comment required on rejection; balance and working days visible at decision time |
| **Letters** | Bilingual, downloadable, generated on demand from the approved request, no unresolved placeholder |
| **Accounts** | Seeded demo accounts; server-determined role; fixed team assignment |
| **Access** | Own records only; team records for managers; explicit read-only HR access to request records and balances |
| **The four incidents** | Each covered by a named test demonstrating the defect is caught |

### 6.2 Out of scope

From the question paper's **Not in scope** list — **Holiday calendar, half days, carry forward, attendance, email**. FR-10 records that there is **no carry-forward**.

Also excluded, each by a recorded decision:

| Excluded | Source |
|----------|--------|
| Runtime account creation and password reset | D-P1-19 |
| Runtime team-assignment management; HR write over assignments | D-P1-20 |
| Adding, renaming or modifying leave types at runtime; a fourth type without approval | D-P1-06, D-P1-12 |
| Letterhead, address, managing-director signature on the letter | D-P1-14 |
| A separate audit-log table | D-P1-24 |
| A time-based deletion or retention workflow | D-P1-24 |
| Minimum/maximum request duration; limits on pending requests | D-P1-13 |
| Performance SLA, availability guarantee, RTO/RPO targets | D-P1-23, D-P1-26, D-P1-04 |
| Production deployment, Kubernetes, clusters, registries, cloud regions | D-P1-27, D-P1-28, D-P1-31, D-P1-32 |
| Production on-call, PagerDuty, formal production alerting | D-P1-33 |
| Production DR testing schedule, chaos engineering infrastructure, automated failover | D-P1-34 |
| A stored PDF copy at approval time | D-P1-15 |

### 6.3 Explicitly not defined

| Aspect | Position | Source |
|--------|----------|--------|
| **Performance target** | None defined — no response-time, page-load, throughput or concurrent-user target. Scoped for ~120 employees and 8 managers | D-P1-23 |
| **Availability, RTO, RPO** | None defined — best-effort recovery, single PostgreSQL via Docker Compose, no HA, multi-region or automated failover | D-P1-26 |
| **Production readiness** | Not claimed — completion of the Definition of Done implies no deployment, SLA or availability guarantee | D-P1-25 |
| **Change management** | Exempt, N/A — no CAB, no change gate. Rationale documented | D-P1-27 |

---

## 7. Business Rules

The rules the business operates by, as established by the brief, the mentor's instructions and the recorded decisions.

| # | Rule | Source |
|---|------|--------|
| BR-1 | **Friday and Saturday are the weekend.** Only working days count toward a leave balance | Mentor Every-HR line 1 |
| BR-2 | **The leave year is the calendar year**, 1 January to 31 December. A separate balance exists per employee, leave type and calendar year | D-P1-10 |
| BR-3 | **A balance changes only when a request is approved.** Nothing is reserved at submission, so nothing is released on rejection or cancellation | D-P1-09 |
| BR-4 | **A balance never goes below zero.** A request exceeding the available balance is refused | Brief req. 03 |
| BR-5 | **A request may cross the year end.** It is split into one portion per leave year; each portion is deducted from its own year's balance; every year touched must independently have sufficient days; if any one year is short, the whole request is refused — no partial approval | D-P1-02 |
| BR-6 | **No carry-forward.** Each new year starts from the fixed opening value — Annual 10, Sick 10, Casual 5 — illustrative demo values, not confirmed policy | D-P1-21, D-P1-07 |
| BR-7 | **Two requests from the same person never overlap** | Brief req. 04 |
| BR-8 | **Only the employee may cancel their own request, and only while it is Pending** | Brief req. 05, D-P1-08 |
| BR-9 | **A manager may decide only their own team's requests, and never their own** | Brief req. 02 |
| BR-10 | **A rejection requires a comment; an approval may carry one.** The comment is stored on the request and is **not** in the letter | D-P1-16 |
| BR-11 | **Exactly three leave types** — Annual, Sick, Casual — fixed at runtime | D-P1-06, D-P1-12 |
| BR-12 | **Requests are retained** after submission and after any decision, and are never deleted through the application | D-P1-08, D-P1-24 |
| BR-13 | **The request record carries the decision history** — status, decider, timestamp, comment. No separate audit table | D-P1-24 |
| BR-14 | **Each user sees only their own records; a manager only their team's; anyone else's returns 404** | Mentor Every-HR line 3 |
| BR-15 | **The role comes from the account record only.** No role choice at sign-in | D-P1-18 |
| BR-16 | **The HR officer is read-only over all employees' request records and balances**, and that access does not extend to employees' letters | D-P1-11, D-P1-15 |
| BR-17 | **Each employee belongs to exactly one line manager**, assigned in the seed data and fixed | D-P1-20 |
| BR-18 | **The letter contains exactly seven fields** — name, leave type, start date, end date, total working days, status, approval date — identical in both languages, with **no unresolved placeholder ever appearing** | D-P1-14 |
| BR-19 | **The letter is generated on demand** from the retained approved request; no PDF copy is stored at approval time; only the owner may access it | D-P1-15 |
| BR-20 | **Names, letters and searches work in Bangla as well as English**, from saving to printing | Mentor Every-HR line 4 |

---

## 8. Stakeholders And Their Concerns

| Stakeholder | Concern | Where it is answered |
|-------------|---------|---------------------|
| **Managing director** | *"A small system to replace the slips and the spreadsheet"* — employees apply, managers decide, **HR can trust every balance**, an approved request gives a proper letter | §2, BN-1 … BN-4, BN-6 |
| **Employee** | Not losing days they did not take (I-1); knowing the cost before applying; being able to withdraw a request that is no longer needed; getting a letter that names them correctly, in their own script (I-4) | BN-1, BN-5, BN-6, BN-8 |
| **Manager** | Deciding quickly and in one step; seeing the balance before deciding; not being asked to decide their own leave; never seeing another team's records | BN-2, BR-9, BR-10, BR-14 |
| **HR officer** | A balance that can be trusted; knowing the current state of the factory's leave; records that can be checked; not being made an administrator of accounts or teams | BN-3, BN-7, BN-9, BR-16, BR-17 |
| **Trainer / assessor** | A plan before code; documents in `aidlc-docs/` with the BMAD agent named; every rule and edge case tested and named after it; the four incidents as failure cases; no crash or stack trace; clean linters; README with setup, run and test | §1, §4, §5, BR-1 … BR-20 |
| **Factory operations** | A request that is approved means the shift can be covered; no absence counted twice | BN-4, BR-5, BR-7 |

---

## 9. Acceptance At The Business Level

The business accepts the system when — and only when — the following are demonstrably true. The full Definition of Done, including the mentor's checklist, is in `aidlc-docs/aidlc-state.md` under *Definition of Done (D-P1-25)*.

| # | Acceptance statement |
|---|----------------------|
| A-1 | An employee can apply for leave and sees the **working days** and the **balance left** before sending it — and Friday and Saturday are never counted (I-1) |
| A-2 | A manager can decide a request **in a single step**, sees the working days and the current and projected balance, and **cannot** decide their own request or one from another team (I-2, I-3) |
| A-3 | A rejection cannot be completed without a comment; an approval may carry one; neither appears in the letter |
| A-4 | A balance moves **only** on approval, **never** goes below zero, and a request longer than the balance is refused (I-3) |
| A-5 | A request overlapping another of the same employee's is refused, including one starting on the last day of an approved request (I-2) |
| A-6 | An employee can cancel **their own** pending request and **cannot** cancel after a decision |
| A-7 | An approved request produces a **downloadable bilingual letter** with the employee's name correct in Bangla and English and **no unresolved placeholder** (I-4) |
| A-8 | Each user sees only their own records; a manager only their team's; **anyone else's returns 404** |
| A-9 | The HR officer can read every employee's request records and balances, can change nothing, and cannot open employees' letters |
| A-10 | Every one of the four incidents has a **named test** demonstrating the defect is caught, with failing-then-passing evidence |
| A-11 | Every business rule in §7 has at least one test named after it; every endpoint has an API test with good input and with bad input, checking status code and body; the UI flows have browser tests in their own folder |
| A-12 | The mentor's checklist is complete: README with Setup/Usage/Test, `SUBMISSION.md`, all tests passing, clean linter, architecture diagram and ERD in `aidlc-docs/inception/application-design/`, committed OpenAPI file |

---

## 10. Traceability

### 10.1 The four incidents → business problems → needs → requirements

| Incident | Business problem | Needs | Requirements |
|----------|------------------|-------|--------------|
| **I-1** Weekend counted as leave | The business does not agree on what a day of leave is | BN-1, BN-8 | FR-01, FR-10, NFR-11 |
| **I-2** Overlapping requests approved | One absence can be claimed twice | BN-2, BN-4 | FR-04, FR-11 |
| **I-3** 4 days approved with 3 left | The balance is not protected when it matters | BN-2, BN-3 | FR-03, BR-3, BR-4 |
| **I-4** Letter said "Dear {{name}}" | An approval the factory cannot put its name to | BN-6, BN-8 | FR-06, NFR-14 |

### 10.2 The four goals the managing director stated → needs

| Goal from the brief | Needs |
|---------------------|-------|
| *"Employees apply"* | BN-1, BN-5 |
| *"Managers decide"* | BN-2, BN-4 |
| *"HR can trust every balance"* | BN-3, BN-7, BN-9 |
| *"an approved request gives the employee a proper letter"* | BN-6, BN-8 |

### 10.3 Business needs → requirements

| Need | Requirements |
|------|--------------|
| BN-1 | FR-01, UX-01, UX-02 |
| BN-2 | FR-02, UX-03, UX-02 |
| BN-3 | FR-03, FR-10, FR-11 |
| BN-4 | FR-04, FR-11 |
| BN-5 | FR-05, FR-11 |
| BN-6 | FR-06, NFR-14 |
| BN-7 | FR-11, FR-05 |
| BN-8 | NFR-11, NFR-12, NFR-14, FR-06, FR-01 |
| BN-9 | FR-11, NFR-06, NFR-07, NFR-09, NFR-13 |
| BN-10 | NFR-01, NFR-04, NFR-24, NFR-26, NFR-27 |

### 10.4 Decisions used in this BRD

Every decision cited above is recorded in `aidlc-docs/aidlc-state.md` with the user's verbatim reason. **No requirement, business rule or actor in this document exists without a source.**

| Decision | Where it lands |
|----------|----------------|
| D-P1-02 | BR-5, BN-3 |
| D-P1-06, D-P1-12 | BR-11, §6.2 |
| D-P1-07 | BR-6 |
| D-P1-08 | BR-8, BR-12 |
| D-P1-09 | BR-3 |
| D-P1-10 | BR-2 |
| D-P1-11 | BR-16, §3.2 |
| D-P1-13 | §6.2 |
| D-P1-14 | BR-18 |
| D-P1-15 | BR-19, §6.2 |
| D-P1-16 | BR-10 |
| D-P1-18 | BR-15, §3.4 |
| D-P1-19 | §3.4, §6.2 |
| D-P1-20 | BR-17, §3.3 |
| D-P1-21 | BR-6 |
| D-P1-23 | §6.3 |
| D-P1-24 | BR-12, BR-13, §6.2 |
| D-P1-25 | §9 |
| D-P1-26 | §6.3 |
| D-P1-27 | §6.3 |

---

## 11. What This Document Does Not Do

Stated explicitly, so the boundary is auditable.

| Not done here | Why | Where it goes |
|--------------|-----|---------------|
| Product scope, goals, success measures | The BRD answers *who uses the system and which problem each incident shows* — the question paper's instruction | **PRD** — Gate C |
| Technology, database, API surface, entity model, business-rule specification | The SRS is a specification; the mapping and scope boundary are fixed by D-P1-37 | **SRS** — Gate D |
| Personas | | **Personas** — User Stories stage, Gate F |
| Epics and grouping of needs | The question paper says to group needs into epics as part of the story work | **Epics** — User Stories stage, Gate F |
| User stories with Given/When/Then acceptance criteria | | **User Stories** — User Stories stage, Gate F |
| QA checkpoints | Every acceptance criterion becomes a QA checkpoint | **QA Checkpoints** — User Stories stage, Gate F |
| Architecture diagram and ERD | D-P1-37 keeps them in Application Design | **Application Design** — Gate H |
| Any code, dependency install, migration, commit, push or publish | Blocked until the documentation and Application Design approvals are complete | — |

---

## 12. Open Items Carried Forward

Tracked separately from the gates. **Neither blocks a document approval.**

| # | Item | Status |
|---|------|--------|
| 1 | Public GitHub repository | **Open.** Requires the learner's account. Blocks hand-in, not Gate B. No repository, commit, push or publish without explicit approval |
| 2 | `.aidlc/` vs `_bmad/` in `.gitignore` | **Open.** Must be decided before the first commit, so it sits ahead of Construction rather than behind a gate |
| 3 | Excel counterparts (`brd.xlsx` and the rest) | The mentor requires `.md` **and** Excel in `aidlc-docs/`. Produced with the document set at the point the checker reads them |
| 4 | Database rationale in the SRS | Already decided — D-P1-01, PostgreSQL. The reason is written into the SRS at Gate D |

---

## 13. Next Document

**PRD** — authored by the PM (John), at `aidlc-docs/inception/requirements/prd.md`, presented at **Gate C** for its own review and explicit approval. It builds on this BRD's business needs and the approved requirements; it does not restate them.
