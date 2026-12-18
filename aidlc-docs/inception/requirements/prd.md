# PRD — Product Requirements Document
## Project 1: Leave Management (Acme Textiles)

**BMAD agent: PM**
**Stage:** Inception — Requirements Analysis (Gate C)
**Date:** 2026-12-13
**Status:** Awaiting user review and approval

---

## 1. Purpose Of This Document

The mentor's instructions place the PRD third in the business-document order:

> *"With BMAD agents, turn the brief into documents, in this order: requirements, BRD, PRD, SRS, personas, epics, user stories with acceptance criteria, and QA checkpoints."*

The BRD (Gate B, approved) answered the question paper's first instruction — *"who uses the system and which problem each incident above shows"*. It produced **business needs**, not product scope.

This document turns those needs into **product scope**: what the product delivers, how that scope is grouped into capabilities, what it deliberately does not deliver, and how we will know it worked. It builds on the approved BRD and the approved requirements; it does not restate them.

**The distinction this document maintains.** The **BRD** describes the business. The **PRD** describes the product built for that business. The **SRS** (Gate D) describes the specification. Where this document needs a rule, it cites the requirement ID rather than rewriting it.

**Sources.** Business scope derives from `inputs/hr-question-paper-project-1.md`. Format and deliverable obligations derive from `inputs/hr-module-common-instructions.md`. Assessment rules derive from `inputs/erp-assessment-dos-and-donts 2.srt`. Everything already fixed comes from `requirements.md` (Gate A, approved), `brd.md` (Gate B, approved) and the 38 recorded decisions.

---

## 2. Product Vision

> *"Employees apply, managers decide, HR can trust every balance, and an approved request gives the employee a proper letter."*
> — the managing director's four goals, from the brief

**What this product is.** A small, self-contained leave system for a garment factory of 120 people. It replaces a paper-slip-and-Friday-spreadsheet process with one where the working-day count, the balance and the approval are computed by the system and the letter is generated from the decision that was actually made.

**What this product is not.** It is not an attendance system, not a holiday calendar, not a payroll engine, and not an enterprise HR suite. It is a small system for one factory, built to a fixed brief.

**The problem, in one paragraph.** Today, a leave request is a piece of paper whose truth lives in someone's memory and in a spreadsheet typed once a week. The employee applies blind — they do not know how many working days they are spending or what is left. The manager decides without seeing the balance. The balance changes after the fact, or not at all. When the request is approved, the employee gets a hand-signed slip rather than a letter the factory stands behind. Four times last month this failed in four different ways, and every one of those failures was a **rule that nobody had written down anywhere**.

**The product thesis.** Each of those four failures was a missing rule, and each missing rule has an owner, a check and a test. This product is those rules made executable.

---

## 3. The Three Authorised System Roles

This section is deliberately narrow. **Three roles have accounts and access rights. No other person does.**

| # | Authorised role | Sign-in | Can do | Cannot do |
|---|-----------------|----------|--------|-----------|
| 1 | **Employee** | Yes — email + password | Apply for leave with a type, start date, end date and reason; see the working-day cost and the balance before sending; see their own requests and balances; cancel their own request while it is pending; generate and download their own approval letter | Approve or reject anything; see anyone else's records or letter |
| 2 | **Manager** | Yes — email + password | See the pending requests of their own team; approve or reject each one in a single step; add a comment (required on rejection, optional on approval); see their team's records and balances | Decide their own request; act on another team's request; access any employee's letter; create accounts; change team assignments |
| 3 | **HR officer** | Yes — email + password | **Read-only** over every employee's request records and balances — an explicit role-based access exception | Create, approve, reject or modify anything; access employees' approval letters; create accounts; change team assignments |

**The role is server-determined.** The role comes **exclusively from the role stored in the account record**. There is no role choice at sign-in and no user can select or change their role there. Accounts exist **only** through the database seed process — one HR officer, eight managers and the demo employees. **No role has an account-creation permission**, and runtime account creation and password reset are not included. (FR-07, FR-08; D-P1-18, D-P1-19, D-P1-20)

**The access boundary.** Each user sees only their own records; a manager sees only their team's; **anyone else's records answer 404**, not 403 — the system does not confirm that a record exists. The HR officer is the one deliberate exception, and their read access **does not extend to employees' approval letters**. (FR-02, FR-06, FR-07; NFR-13; D-P1-11, D-P1-15)

### 3.1 Other Stakeholders — Not System Users

These people matter to the product and have a clear interest in it, but **they have no account, no role and no access**. The distinction matters: a stakeholder who needs to *see* something in the product does not thereby become a fourth role, and nothing in the build should create one.

| Stakeholder | What they care about | How they are served — **without an account** |
|-------------|--------------------|--------------------------------------------------|
| **Managing director** | *"A small system to replace the slips and the spreadsheet"* — employees apply, managers decide, HR can trust every balance, an approved request gives a proper letter | They asked for the system; they do not use it. They are served by the **outcomes** — the four goals in §2 — and by the mentor's acceptance evidence, not by a dashboard |
| **Trainer / assessor** | A plan before code; documents in `aidlc-docs/` each naming its BMAD agent; every rule and edge case tested and named after it; the four incidents as failure cases; no crash or stack trace; clean linters; README with Setup / Usage / Test; `SUBMISSION.md` filled in | They are served by the **deliverable set** and the **test evidence** — `aidlc-docs/`, the named tests, the committed OpenAPI file, the completed `SUBMISSION.md` (NFR-15, NFR-24, NFR-25, NFR-27) |
| **Factory operations** | A request that is approved means the shift can be covered; no absence counted twice | They are served by **the accuracy of the record** — one absence is counted once (FR-04), and the balance the manager decided against is the balance that is true (FR-03). No operations screen, no new role |
| **The employee's family or bank / doctor / visa office** | The employee needs a document that names them correctly | They are served by **the letter the employee downloads** (FR-06) — not by the system |

**Rule for the build.** If a later request appears to need a fourth role, a manager administration screen, an operations view, or a director dashboard, that is a **scope change** and it goes to §9 (Out of Scope) or to a new approval — it is not quietly added.

---

## 4. Product Goals

The goals come straight from the brief's four goals and are restated here as product outcomes, not features.

| # | Goal | What it means for the product | Measured by |
|---|------|-----------------------------|-------------|
| **G-1** | **Employees apply** | Applying is possible without a paper slip, and the employee knows the cost **before** they commit | FR-01, UX-01, UX-02 · A-1 · I-1 |
| **G-2** | **Managers decide** | A manager can decide in one step, with the working days and the balance in front of them, and only on their own team | FR-02, UX-03 · A-2, A-3 · I-2, I-3 |
| **G-3** | **HR can trust every balance** | The balance is right every time it is read — it moves only on approval and never below zero | FR-03, FR-10, FR-11 · A-4, A-5 · I-3 |
| **G-4** | **An approved request gives the employee a proper letter** | The letter comes from the decision, in the employee's own script, and never shows an unresolved placeholder | FR-06 · A-7 · I-4 |

**Product non-goals** are in §9. They are not deferrals to a later phase — they are outside this product.

---

## 5. Success Measures — How We Will Know It Worked

### 5.1 What "success" means here, and what it does not

**There is no performance target, no SLA and no availability target, and none is invented here.** D-P1-23 records that no response-time, page-load, throughput or concurrent-user target is defined. D-P1-26 records that no RTO or RPO targets are set. D-P1-25 records that completion does **not** imply production readiness, deployment, a performance SLA or availability guarantees.

That is not a gap in this document. It is the decision that this product is judged on **whether it does the right thing**, not on how fast it does it. The success measures below are therefore all **behavioural** — each one is something a person can watch happen or a test can prove.

### 5.2 The four incidents are the success measures

The brief says the four incidents are the first failure cases. They are also the sharpest possible success test: **each one was a real, observed failure of the current process.** If the product does not demonstrably prevent all four, it has not succeeded, regardless of anything else.

| # | Incident | Success measure | Proven by | Requirement |
|---|----------|-----------------|----------|-------------|
| **M-1** | Weekend counted as leave — an employee lost three days instead of one | A request from Thursday to Monday costs **3 working days, not 5**, and Friday and Saturday are never counted anywhere in the product | A named test asserting the count; visible working-day preview before submission; the balance it debits | FR-01, FR-10; NFR-11 · A-1 |
| **M-2** | Two overlapping requests were approved | A request that overlaps another of the same employee's is **refused** — including one starting on the last day of an approved request | A named test asserting the refusal at both submission and approval | FR-04 · A-5 |
| **M-3** | Four days approved with three left | A balance **never goes below zero**; with 3 days left, a request for 4 is **refused**, and the check happens **at approval** | A named test asserting the refusal; the balance moves only on approval | FR-03 · A-4 |
| **M-4** | A letter began *"Dear {{name}}"* | **No unresolved placeholder ever appears** in a generated letter; a Bangla name prints correctly in both scripts | A named test asserting no placeholder survives; a rendered bilingual letter | FR-06; NFR-14 · A-7 |

**The evidence standard.** Each of the four needs **failing-then-passing evidence** — a test that demonstrably catches the defect, not merely a passing assertion. This is D-P1-25's requirement and it is the single most important quality bar in the product.

### 5.3 The other product success measures

| # | Measure | Target | Source |
|---|---------|--------|--------|
| **M-5** | Every one of the brief's **six numbered functional requirements** demonstrably works | 6 / 6 | D-P1-25; question paper |
| **M-6** | Every one of the brief's **four UX requirements** demonstrably works | 4 / 4 | D-P1-25; question paper |
| **M-7** | Every acceptance criterion and edge case has at least one test, **named after it** | 100% of criteria and edge cases | NFR-15; mentor Test rule 1 |
| **M-8** | Each endpoint is called once with **good** input and once with **bad** input, checking status code **and** body | Every endpoint | NFR-15; mentor Test rule 3 |
| **M-9** | Each **business rule** in BRD §7 has a unit test **away from the database and the network** | 20 / 20 rules | NFR-15; mentor Test rule 2 |
| **M-10** | The main flows run in a **real browser**, in their own folder, listed as a part in `SUBMISSION.md` | The employee apply flow, the manager decide flow and the letter download flow | NFR-15; mentor Test rule 4 |
| **M-11** | Every test passes and the **linter reports no errors** | Zero failures, zero lint errors | NFR-17; NFR-20 |
| **M-12** | Code coverage per part | **API 80%, web 65%** — mentor-mandated, not invented | NFR-17; D-P1-23 |
| **M-13** | Code is plain | Each function's **complexity ≤ 15**; **under 5%** duplicated | NFR-19; mentor Code and Git line 3 |
| **M-14** | A clear error, never a crash | Every input error returns **422 / 401 / 403 / 404 / 409** — **never** a crash or a stack trace | NFR-07; mentor Build line 7 |
| **M-15** | Access is enforced server-side | Every route checked; each role allowed only its own actions; anyone else's records **404** | NFR-06, NFR-13 |
| **M-16** | The project starts with **one command** and the checker can run the tests on a fresh clone | `docker compose up`; `make install` / `make test` or the stack's own command | NFR-04, NFR-18 |
| **M-17** | The deliverable set is complete and readable by the checker | `README.md` ≥150 words with Setup / Usage / Test; `SUBMISSION.md` filled with no `<...>` left; OpenAPI file committed ≤4 folders deep; architecture diagram **and** ERD in `aidlc-docs/inception/application-design/` | NFR-01, NFR-24, NFR-26, NFR-27 |
| **M-18** | Every business document names its BMAD agent and no template line survives | Requirements, BRD, PRD, SRS, personas, epics, stories, QA checkpoints | NFR-25 |

### 5.4 Success measures that are explicitly **not** claimed

| Not claimed | Why |
|--------------|-----|
| Response-time, page-load, throughput or concurrent-user target | D-P1-23 — none defined, and none invented |
| Availability guarantee, RTO/RPO | D-P1-26 — best-effort recovery only |
| Production readiness or a deployment | D-P1-25 — completion is an acceptance state, not an operational state |
| User adoption or satisfaction score | No survey, instrument or feedback mechanism is in scope; the brief does not ask for one |

---

## 6. Product Scope — Six Capability Groups

The question paper says: *"Group the needs below into epics, such as leave types and balances, requests, approval and letters."* This section is the **product-level grouping** of the BRD's needs into capabilities. It fixes what each capability delivers and how big it is.

> **Boundary note.** The question paper's suggested groups are **leave types and balances**, **requests**, and **approval and letters**. Three more are needed to cover what the brief and the mentor's instructions actually require — otherwise those requirements would have no home. The six groups below are marked with which came from the brief and which were added, and why. The **epic artefacts themselves** (the detailed epic documents) are produced in the **User Stories stage at Gate F**; this section fixes the *product grouping* that those epics will refine.

### E-01 — Leave Types And Balances

**Delivers.** A fixed set of exactly three leave types — Annual Leave, Sick Leave, Casual Leave — loaded through seed data and not changeable at runtime by any role. A balance per employee, per leave type, per calendar year. The balance moves **only on approval** and **never below zero**.

**Why it is one capability.** The leave type and the balance are the same thing viewed from two sides: the type is the axis a balance is counted on. A product that could add a type without adding a balance, or a balance without a type, would be incoherent.

**Business needs served:** BN-3, BN-8 · **Product goals:** G-3
**Requirements:** FR-03, FR-09, FR-10 · **Incident:** I-3 · **Size:** Large — it holds the year-splitting rule and the never-below-zero invariant

### E-02 — Applying For Leave

**Delivers.** An employee submits a request with a type, a start date, an end date and a reason. The form shows the **working days** and the **balance left** as soon as both dates are picked. Errors appear beside the field that caused them, in plain words, and the form keeps what was typed.

**Why it is one capability.** The preview is not a nicety bolted onto a form — it is the thing that stops an employee applying blind, and it is the first half of fixing I-1. Splitting it from the submission flow would leave a preview without an action.

**Business needs served:** BN-1 · **Product goals:** G-1
**Requirements:** FR-01, UX-01, UX-02 · **Incident:** I-1 · **Size:** Large

### E-03 — Requests And Request Records

**Delivers.** The request lifecycle — submit, pending, approve, reject, cancel — with **overlap refused at submission**, **cancellation only while pending**, **exactly four statuses**, and **records retained** after submission and after any decision. The request record carries the decision history: status, who decided, when, and any comment. No record is ever deleted through the application. No separate audit table.

**Why it is one capability.** Overlap, cancellation and retention are all statements about *the request record over time*. Separating them would split one lifecycle across three capabilities and make the invariant — "an absence is counted once" — impossible to state in one place.

**Business needs served:** BN-4, BN-5, BN-7 · **Product goals:** G-1, G-3
**Requirements:** FR-04, FR-05, FR-11, FR-12 · **Incident:** I-2 · **Size:** Large

### E-04 — Manager Decision

**Delivers.** The manager sees **pending requests first** and decides each one **in a single step**, with the **comment box right there**. A comment is **required on rejection**, optional on approval. The manager sees the requested working days, the current balance and the projected balance at decision time. The manager can act **only on their own team** and **never on their own request**.

**Why it is one capability.** Deciding is one atomic act — look, judge, comment, decide — and splitting the comment box from the decision would put a required field behind an extra step, which is exactly the deferral that lets slips go unactioned.

**Business needs served:** BN-2, BN-9 · **Product goals:** G-2
**Requirements:** FR-02, UX-03 · **Incidents:** I-2, I-3 · **Size:** Large

### E-05 — Approval Letters

**Delivers.** An approved request becomes a **downloadable PDF letter** made from a template, generated **on demand** from the retained approved request. Exactly seven fields, identical in both languages. **Bangla or English**, chosen by the employee. **No unresolved placeholder ever appears.** No letterhead, address or signature line. Only the request's owner may access it.

**Why it is one capability.** The letter is the product's only artefact that leaves the factory, and every rule about it — the source of truth, the seven fields, the two scripts, the placeholder ban — is about *one document*. Splitting the template from the generation would put the placeholder defect back where it started.

**Business needs served:** BN-6, BN-8 · **Product goals:** G-4
**Requirements:** FR-06 · **Incident:** I-4 · **Size:** Medium

### E-06 — Access, Accounts And The Demo Dataset

**Delivers.** Sign-in with email and password, the role taken **from the account record only**, no role choice at sign-in. Seeded accounts — one HR officer, eight managers, the demo employees — with **no role able to create accounts**. Fixed team assignments. The **404 access boundary**, with the HR officer's read-only exception that stops short of letters. Invented seed data and migrations so the app can be tried at once.

**Why it is one capability.** Accounts, roles, team assignment and the access boundary are a single authorisation model. Splitting them would make "who may see this" impossible to answer in one place — and "who may see this" is the rule the mentor states once and the incidents all break.

**Business needs served:** BN-7, BN-9, BN-10 · **Product goals:** G-2, G-3
**Requirements:** FR-07, FR-08, FR-12 · **Size:** Large

### 6.1 Capability Summary

| # | Capability | Origin | Needs | Goals | Requirements | Incident | Size |
|---|------------|--------|-------|-------|--------------|----------|------|
| **E-01** | Leave Types And Balances | **The brief's** group | BN-3, BN-8 | G-3 | FR-03, FR-09, FR-10 | I-3 | Large |
| **E-02** | Applying For Leave | **The brief's** group (requests) | BN-1 | G-1 | FR-01, UX-01, UX-02 | I-1 | Large |
| **E-03** | Requests And Request Records | **The brief's** group (requests) | BN-4, BN-5, BN-7 | G-1, G-3 | FR-04, FR-05, FR-11, FR-12 | I-2 | Large |
| **E-04** | Manager Decision | **The brief's** group (approval) | BN-2, BN-9 | G-2 | FR-02, UX-03 | I-2, I-3 | Large |
| **E-05** | Approval Letters | **The brief's** group (letters) | BN-6, BN-8 | G-4 | FR-06 | I-4 | Medium |
| **E-06** | Access, Accounts And The Demo Dataset | **Added** — covers FR-07, FR-08 and the access boundary, which the brief's three groups do not hold | BN-7, BN-9, BN-10 | G-2, G-3 | FR-07, FR-08, FR-12 | — | Large |

**Why E-06 was added.** The brief's three groups have no home for sign-in, seeded accounts, the fixed team assignment, or the 404 access boundary — and the mentor's instructions make all four mandatory. Leaving them ungrouped would either strand those requirements or bury them inside a capability that does not own them. E-06 gives them a single home and states them once. It creates **no new functionality** — every rule in it is already fixed by FR-07, FR-08 and the mentor's Every-HR line 3.

### 6.2 Which requirements are where

| Requirement | Capability |
|-------------|------------|
| FR-01 | E-02 |
| FR-02 | E-04 |
| FR-03 | E-01 |
| FR-04 | E-03 |
| FR-05 | E-03 |
| FR-06 | E-05 |
| FR-07 | E-06 |
| FR-08 | E-06 |
| FR-09 | E-01 |
| FR-10 | E-01 |
| FR-11 | E-03 |
| FR-12 | E-03, E-06 |
| UX-01 | E-02 |
| UX-02 | E-02 |
| UX-03 | E-04 |
| UX-04 | E-03, E-06 |

Every functional and UX requirement lands in exactly one primary capability. **No requirement is homeless.**

---

## 7. Product Principles

The decisions that shaped the product, and that a later change should have to argue with.

| # | Principle | What it means | Source |
|---|-----------|---------------|--------|
| **P-1** | **Count working days, never calendar days** | Friday and Saturday are the weekend. Every number the product shows is a working-day number | NFR-11; mentor Every-HR line 1 |
| **P-2** | **A balance moves only on approval** | Nothing is reserved at submission, so nothing is released on rejection or cancellation. The balance the manager sees at decision time is the balance that counts | FR-03; D-P1-09 |
| **P-3** | **The balance never goes below zero** | Enforced at approval as well as submission, because the request may predate other approvals | FR-03 |
| **P-4** | **One absence is counted once** | Overlap is refused at submission, so it is caught before a manager spends a decision on it | FR-04 |
| **P-5** | **The letter comes from the decision** | Generated on demand from the retained approved request, so the approval and the document cannot drift apart | FR-06; D-P1-15 |
| **P-6** | **Say no quietly, not loudly** | Anyone else's records answer **404**, not 403. The system does not confirm that a record exists | NFR-13 |
| **P-7** | **The employee is the one who knows** | They see the working days and the balance before committing, and they can withdraw a pending request | FR-01, FR-05; UX-01 |
| **P-8** | **Decide in one step** | The comment box is beside the decision, not behind it | UX-03 |
| **P-9** | **Both scripts are first-class** | Bangla and English work from saving to printing — not as an afterthought on the letter | NFR-14 |
| **P-10** | **A record is kept, not deleted** | Requests are retained after any decision; the record carries the decision history. No audit table, no deletion workflow | FR-11; D-P1-24 |
| **P-11** | **A clear error, never a crash** | 422 naming the bad fields; 401, 403, 404, 409. No stack trace reaches the user | NFR-07 |
| **P-12** | **The rules are demonstrable** | Every rule and edge case has a test named after it, and the four incidents carry failing-then-passing evidence | NFR-15; D-P1-25 |
| **P-13** | **The demo value is labelled as such** | Opening balances are illustrative demo values, not a claim about Acme Textiles' real policy | FR-03; D-P1-07 |
| **P-14** | **No feature without a rule behind it** | Nothing is in the product that a decision or a source line does not establish | AI-DLC anti-invention rule |

---

## 8. User Experience Direction

The four UX requirements are already fixed in `requirements.md`. This section states the **direction** they imply, so the design stage inherits a consistent view rather than four disconnected rules.

| Principle | Direction | Requirement |
|-----------|-----------|-------------|
| **Show the cost as it is computed** | The working days and the balance left appear **as soon as both dates are picked** — not on submit, not after a page load. *For example: "3 working days · 7 days left after this"* | UX-01 |
| **Errors belong to fields, in plain words** | The message sits **beside the field that caused it**, and the form **keeps what was typed** — losing a typed reason because one date was wrong is its own failure. *For example: "The end date must be on or after the start date."* | UX-02 |
| **Pending first, decide in one step** | The manager lands on pending requests and the comment box is **right there** — no second page, no modal between the request and the decision | UX-03 |
| **Empty states say what to do** | Every list says what to do when empty. *For example: "No requests yet. Apply for leave."* | UX-04 |
| **Phone and keyboard work** | Every page is readable on a phone and usable with the keyboard alone. Real labels, one style, no filler text, no random gradients, no emoji as icons | UX-04; mentor Code and Git line 6 |
| **Both scripts render** | Names, letters and searches work in Bangla as well as English, from saving to printing | NFR-14 |

**Not a design document.** The personas, the screens, the epics and the stories are the User Stories stage's work (Gates E and F). This section fixes the direction so those artefacts are consistent with each other.

---

## 9. Out Of Scope

### 9.1 From the brief's own Not in scope list

**Holiday calendar · half days · carry forward · attendance · email.** FR-10 records that there is **no carry-forward**; the other four are not built.

### 9.2 Excluded by decision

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
| A fourth system role, or any dashboard for a non-user stakeholder | §3.1 |
| User adoption, satisfaction surveys, feedback capture | §5.4 |

### 9.3 Product non-goals — the product this is not

| This product is **not** | Because |
|-----------------------|---------|
| A general HR suite | The brief asks for a small leave system for one factory |
| An attendance or time-tracking system | Explicitly out of scope |
| A payroll engine | Nothing in the brief connects leave to pay |
| A workflow platform with configurable forms | The leave types, the statuses and the rules are all fixed |
| An enterprise multi-tenant product | One factory, 120 employees, one HR officer, seeded accounts only |
| A reporting or analytics product | No report is requested; HR reads the records directly |

---

## 10. Risks

The risks the brief and the recorded decisions already make visible. Each carries the mitigation that is **already** in scope — none asks for new work.

| # | Risk | Likelihood | Impact | Mitigation already in scope |
|---|------|-----------|--------|------------------------------|
| **R-1** | The weekend is counted as calendar days somewhere in the code — reproducing I-1 | Medium | High — the exact defect that happened | P-1 and NFR-11 make Friday/Saturday the weekend a single stated rule; M-1 requires a named test; working-day counting gets unit tests away from the database and network (M-9) |
| **R-2** | The balance moves at submission instead of approval, so cancelling releases days that were never deducted | Medium | High — balances become wrong in the other direction | P-2 and D-P1-09 fix the single movement point; FR-03 states it; M-9 covers it as a business rule |
| **R-3** | A second request slips past the overlap check | Medium | High — reproduces I-2, double-counts an absence | P-4; overlap is checked at submission **and** approval; M-2 requires a named test, including the last-day case |
| **R-4** | A placeholder survives into a generated letter — reproducing I-4 | Low | High — an official-looking, wrong document leaves the factory | P-5 — the letter is generated from the retained approved request, never from a partially-filled template; M-4 requires a no-placeholder test and a rendered bilingual letter |
| **R-5** | The access boundary leaks — a manager sees another team, or HR opens an employee's letter | Medium | High — a privacy breach in a factory of 120 | P-6 (404 not 403), NFR-06 (every route checked server-side), NFR-13; M-15; the HR exception explicitly stops short of letters |
| **R-6** | Scope creep from a plausible-sounding extra — a dashboard, a fourth role, a holiday calendar | **High** | Medium — every hour of it comes out of the hours that build the four incident fixes | §3.1's rule, §9's non-goals, and D-P1-38's per-document approval gates |
| **R-7** | The demo seed values are read as real Acme Textiles policy | Medium | Medium — the assessment credits honesty about what is a demo choice | P-13; FR-03 and FR-10 label the values as illustrative, and BRD BR-6 repeats it |
| **R-8** | Time-zone handling drifts, so a deadline lands on the wrong day | Low | Medium — a decision made on the wrong date | NFR-08 (UTC storage, company time zone) and NFR-12 (Dhaka UTC+6) |
| **R-9** | The deliverable set is complete but unreadable — no `BMAD agent:` line, a leftover `<...>`, an Excel file missing | Low | High — the checker reads specific files | M-17, M-18, NFR-25, NFR-27; every document carries its agent line and no template line survives |
| **R-10** | Time runs short and the incident fixes get cut | Low | **Critical** — the incidents are the product's proof | The mentor's rule is to cut scope, and §9 marks exactly what may be cut; the incidents, E-01, E-02, E-04 and E-05 are not in that set |

### 10.1 If time runs short

The mentor's instruction is explicit: **cut scope, and cut it from the edges.** The cut order is fixed here so the decision does not get made under pressure:

1. **Cut from §9** — the exclusions stay excluded; nothing new is added.
2. **Cut the optional polish** — but keep the four UX requirements, because they are graded and they are what makes the product usable.
3. **Never cut** E-01 through E-05, the four incident tests, the 404 access boundary, or the mentor's deliverable list. These are the acceptance state (D-P1-25).

---

## 11. Traceability

### 11.1 The brief's requirements → product scope

| Brief item | Where it lands | Requirement |
|------------|----------------|-------------|
| **01** Apply with type, start, end, reason; working days before sending | E-02 | FR-01, UX-01, UX-02 |
| **02** Manager approves/rejects own team only, never own, adds comment | E-04 | FR-02, UX-03 |
| **03** Balance per type per year; changes only on approval; never below zero | E-01 | FR-03, FR-10 |
| **04** No overlapping requests | E-03 | FR-04 |
| **05** Cancel own request while pending, not after | E-03 | FR-05 |
| **06** Approved request → letter from a template, downloadable | E-05 | FR-06 |
| **UX 1** Working days and balance left as soon as both dates are picked | E-02 | UX-01 |
| **UX 2** Error beside the field, plain words, form keeps what was typed | E-02 | UX-02 |
| **UX 3** Pending first, decide in one step, comment box right there | E-04 | UX-03 |
| **UX 4** Empty lists say what to do; phone and keyboard work | E-03, E-06 | UX-04 |
| **"You decide"** Year-end crossing | E-01 | FR-10; D-P1-02 — the choice and its reason are in `requirements.md` §7 and go into the SRS |
| **Not in scope** | §9.1 | — |

### 11.2 The brief's incidents → capabilities → measures

| Incident | Capability | Measure | Requirement |
|----------|------------|---------|-------------|
| **I-1** Weekend counted as leave | E-01, E-02 | M-1 | FR-01, FR-10; NFR-11 |
| **I-2** Overlapping requests approved | E-03, E-04 | M-2 | FR-04 |
| **I-3** Four days approved with three left | E-01, E-04 | M-3 | FR-03 |
| **I-4** Letter said "Dear {{name}}" | E-05 | M-4 | FR-06; NFR-14 |

### 11.3 The four goals → needs → capabilities

| Goal | Needs | Capabilities |
|------|-------|--------------|
| **G-1** Employees apply | BN-1, BN-5 | E-02, E-03 |
| **G-2** Managers decide | BN-2, BN-4, BN-9 | E-04, E-06 |
| **G-3** HR can trust every balance | BN-3, BN-7, BN-9, BN-10 | E-01, E-03, E-06 |
| **G-4** A proper letter | BN-6, BN-8 | E-05, E-01 |

### 11.4 Business needs → capabilities

| Need | Capability |
|------|------------|
| BN-1 The employee knows the cost before committing | E-02 |
| BN-2 The manager can decide quickly, and only on their own team | E-04, E-06 |
| BN-3 The balance is right, and the employee can trust it | E-01, E-03 |
| BN-4 One absence, counted once | E-03, E-04 |
| BN-5 The employee can withdraw a request that is no longer needed | E-03 |
| BN-6 An approval is a document the factory stands behind | E-05 |
| BN-7 Records are kept, and kept correctly | E-03, E-06 |
| BN-8 The business works in the language and time the factory uses | E-01, E-05, E-06 |
| BN-9 The business can trust the records, and trace who changed them | E-03, E-06 |
| BN-10 The work is visible in one place, and can be handed over | E-06 |

Every business need from the BRD lands in at least one capability. **No need is homeless.**

### 11.5 Decisions that shape this PRD

| Decision | Where it lands here |
|----------|-------------------|
| D-P1-02 | E-01 · §11.1 · FR-10 — the year-end split |
| D-P1-06, D-P1-12 | E-01 · §9.2 — three fixed leave types |
| D-P1-07 | E-01 · P-13 · R-7 — the illustrative demo values |
| D-P1-08 | E-03 — the four statuses and retention |
| D-P1-09 | E-01 · P-2 · R-2 — balance moves only on approval |
| D-P1-10 | E-01 — the calendar leave year |
| D-P1-11 | §3 · §3.1 — the HR read-only exception |
| D-P1-13 | E-03 · §9.2 — no duration or pending-request limits |
| D-P1-14 | E-05 · §9.2 — the seven fields, no letterhead |
| D-P1-15 | E-05 · P-5 — on-demand generation, owner-only access |
| D-P1-16 | E-04 — comment required on rejection |
| D-P1-18, D-P1-19 | E-06 · §3 — role from the account record; seeded accounts only |
| D-P1-20 | E-06 · §3 — fixed team assignment |
| D-P1-21 | E-01 — no carry-forward, history retained |
| D-P1-23 | §5.1 · §5.4 · M-12 — no performance target; coverage thresholds are the quality bar |
| D-P1-24 | E-03 · P-10 — the record carries the decision history |
| D-P1-25 | §5.2 · §10 · D-P1-25's two halves — the Definition of Done |
| D-P1-26 | §5.1 · §5.4 — no availability or RTO/RPO targets |
| D-P1-27 | §5.4 · §9.2 — change management is exempt |

---

## 12. Open Items

None of these blocks the PRD approval. Each is tracked elsewhere or is a later-stage deliverable.

| # | Item | Status |
|---|------|--------|
| 1 | Public GitHub repository | **Open.** Requires the learner's account. Blocks hand-in, not Gate C. No repository, commit, push or publish without explicit approval |
| 2 | `.aidlc/` vs `_bmad/` in `.gitignore` | **Open.** Must be decided before the first commit, so it sits ahead of Construction rather than behind a gate |
| 3 | Excel counterparts (`prd.xlsx` and the rest) | The mentor requires `.md` **and** Excel in `aidlc-docs/`. Produced with the document set at the point the checker reads them |
| 4 | The database rationale in the SRS | Already decided — D-P1-01, PostgreSQL. The reason is written into the SRS at Gate D |
| 5 | The year-end choice and its reason in the SRS | Already decided — D-P1-02. The reason is written into the SRS at Gate D, as the question paper requires |

---

## 13. What This Document Does Not Do

| Not done here | Why | Where it goes |
|--------------|-----|---------------|
| Detailed technology specification, database schema, API endpoints, entity model | A PRD states what the product does, not how it is built | **SRS** — Gate D |
| Personas | | **Personas** — User Stories stage, Gate F |
| The full epic documents with stories, acceptance criteria and estimates | This PRD fixes the **product grouping**; the epic artefacts are the story stage's work | **Epics** — User Stories stage, Gate F |
| User stories with Given / When / Then acceptance criteria | | **User Stories** — User Stories stage, Gate F |
| QA checkpoints | Each acceptance criterion becomes a QA checkpoint | **QA Checkpoints** — User Stories stage, Gate F |
| Screen designs and wireframes | §8 states the **direction** the UX requirements imply | **User Stories / Application Design** — Gates F and H |
| Architecture diagram and ERD | D-P1-37 keeps them in Application Design | **Application Design** — Gate H |
| Any code, dependency install, migration, commit, push or publish | Blocked until the documentation and Application Design approvals are complete | — |

---

## 14. Next Document

**SRS** — authored by the Architect, at `aidlc-docs/inception/requirements/srs.md`, presented at **Gate D** for its own review and explicit approval. It specifies the product this PRD defines: the database choice and its reason, the API surface, the logical entity and field model, spec-level relationships, and the business rules. Detailed ERD diagrams and component or service architecture stay in Application Design (D-P1-37).
