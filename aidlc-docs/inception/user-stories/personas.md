# Personas — Project 1: Leave Management (Acme Textiles)

**BMAD agent: PO (Sofia)**
**Stage:** Inception — User Stories, Part 2 (Gate F)
**Date:** 2026-12-14
**Status:** Generated from the approved Gate E Story Generation Plan — awaiting the user's approval at Gate F

---

## 1. Purpose Of This Document

The mentor's instructions place the personas fourth in the business-document order:

> *"With BMAD agents, turn the brief into documents, in this order: requirements, BRD, PRD, SRS, personas, epics, user stories with acceptance criteria, and QA checkpoints."*

This document names **the people who use the system**, so that the epics, the stories and the QA checkpoints that follow can be written for a named person rather than for an abstract role. It follows `aidlc-docs/inception/plans/story-generation-plan.md` §7, Phase A.

**Sources.** `aidlc-docs/inception/requirements/prd.md` §3 (the three authorised roles) and §3.1 (the stakeholders who are *not* users) · `aidlc-docs/inception/requirements/brd.md` §3.1, §3.2, §8 · `aidlc-docs/inception/requirements/requirements.md` §3 (the actor table) · `aidlc-docs/inception/requirements/srs.md` §2, §3.1, §5 · and the recorded decisions D-P1-11, D-P1-15, D-P1-16, D-P1-18, D-P1-19, D-P1-20, D-P1-22, D-P1-41, D-P1-42.

**No persona is invented.** Every goal, permission and prohibition below is stated in one of the four approved documents and is cited. Where the approved set says nothing, this document says nothing (plan limit **L1**).

---

## 2. How Many Personas There Are, And Why

### 2.1 Three personas, because three roles have accounts

**Three roles have accounts and access rights. No other person does.** (PRD §3; BRD §3.1; `requirements.md` §3.)

| # | Persona | Account role value | Population in this factory |
|---|---------|-------------------|-----------------------------|
| **P-1** | **The Employee** | `EMPLOYEE` | The **120** factory staff who take leave (BRD §2, §3.1) |
| **P-2** | **The Line Manager** | `MANAGER` | The **eight** line managers who sign slips today (BRD §2, §3.1) |
| **P-3** | **The HR Officer** | `HR_OFFICER` | The **one** person who types the slips into the spreadsheet (BRD §2, §3.1) |

### 2.2 Why a manager is not a fourth persona, and not a separate "manager-as-employee" persona

**A manager is also an employee.** A manager applies for leave like anyone else, and their request is decided by **their own** line manager (SRS §3.1; SR-17; BR-9). That single fact is why the personas are **not** grouped by persona — a persona-based grouping would either duplicate the employee's stories for managers, or bury the fact that the manager's own leave runs through the employee path. (Plan §1.2, the rejected option **C**.)

So **P-2 carries both halves**: the deciding half (§4.2) and the employee half (§4.1). The employee-half stories of P-2 are **the same stories** as P-1's — a manager uses them as an employee. The story files therefore name the *capability* rather than duplicating the employee's stories for a second persona.

### 2.3 The HR officer takes no leave of their own

`manager_id` is **null** for the `HR_OFFICER` role (SRS §3.1; SR-17), and the HR officer is a **read-only observer** over records and balances (SRS §3.1; SR-16; D-P1-11). So **P-3 has no leave of their own to apply for** — the employee-side stories do not belong to them. This is not a preference; it is what the specified data model says.

---

## 3. The Stakeholders Who Are **Not** Users

The PRD §3.1 names four stakeholders who matter to the product and have **no account, no role and no access**. They are listed here so their absence from §4 is a recorded decision rather than an omission.

> *"A stakeholder who needs to *see* something in the product does not thereby become a fourth role, and nothing in the build should create one."* — PRD §3.1

| Stakeholder | What they care about | How they are served — **without an account** | Persona? |
|-------------|---------------------|--------------------------------------------------|---------|
| **Managing director** | *"A small system to replace the slips and the spreadsheet"* — employees apply, managers decide, HR can trust every balance, an approved request gives a proper letter | The **outcomes** in PRD §2 and the mentor's acceptance evidence — **not** a dashboard (PRD §3.1) | **No** |
| **Trainer / assessor** | A plan before code; documents in `aidlc-docs/` each naming its BMAD agent; every rule and edge case tested and named after it; the four incidents as failure cases; no crash or stack trace; clean linters; README with Setup / Usage / Test; `SUBMISSION.md` filled in | The **deliverable set** and the **test evidence** (NFR-15, NFR-24, NFR-25, NFR-27) | **No** |
| **Factory operations** | A request that is approved means the shift can be covered; no absence counted twice | The **accuracy of the record** — one absence counted once (FR-04), and the balance the manager decided against is the balance that is true (FR-03) | **No** |
| **The employee's family or bank / doctor / visa office** | The employee needs a document that names them correctly | **The letter the employee downloads** (FR-06) — not by the system | **No** |

**The build rule that follows.** *"If a later request appears to need a fourth role, a manager administration screen, an operations view, or a director dashboard, that is a **scope change** and it goes to §9 (Out of Scope) or to a new approval — it is not quietly added."* (PRD §3.1)

**Verified.** No persona in §4 grants any of these four an account, a role, a route or a read of any record. No story in `stories.md` serves one of them. (Plan checklist A.4.)

---

## 4. The Three Personas

### 4.1 P-1 — The Employee

> *"The 120 factory staff who take leave"* — BRD §3.1

**Archetype.** The person who fills in the paper slip today, and who today learns what a request costs **after** the balance has already moved. They are the one who knows which days they meant to be away — and the system, not them, is what cannot currently say how many working days that is.

**The problem this persona brings.** *"The employee applies blind — they do not know how many working days they are spending or what is left."* (PRD §2)

#### Goals

| # | Goal | Source |
|---|------|--------|
| **G-1.1** | Apply for leave with a **type, start date, end date and a reason**, and see **how many working days it uses and what the balance will be left** **before** sending it | FR-01; UX-01; BN-1; SR-01 |
| **G-1.2** | Have **Friday and Saturday never counted**, so the cost shown is the cost the factory recognises | FR-01; NFR-11; BR-1; SR-01; **I-1** |
| **G-1.3** | Be **told plainly which field is wrong** when something is wrong, and **keep what they typed** | UX-02; NFR-07; BRD A-11 |
| **G-1.4** | See **their own requests**, paged and filterable, and open one to see its working days, its balance impact and **who decided it, when and why** | FR-11; FR-12; SR-12; SR-13; BN-7 |
| **G-1.5** | **Cancel their own request** while it is still pending | FR-05; SR-08; BN-5; BRD A-6 |
| **G-1.6** | See **their own balance per leave type per leave year**, and see it move **only when a request is approved** | FR-03; FR-10; SR-02; SR-03; INV-8; BN-3 |
| **G-1.7** | Never be left with a **negative balance** — be **refused** a request longer than the balance, at submission and at approval | FR-03; SR-04; INV-3; BRD A-4; **I-3** |
| **G-1.8** | Never have **one absence claimed twice** — be refused a request that overlaps another of theirs | FR-04; SR-07; INV-4; BRD A-5; **I-2** |
| **G-1.9** | Get a **proper letter** for an approved request — **downloadable, in Bangla or English of their choosing, with their name correct in both scripts and no unresolved placeholder** | FR-06; SR-18; SR-19; SR-20; INV-10; BR-18; BRD A-7; **I-4** |
| **G-1.10** | Have a request that **crosses the year end** handled as one continuous absence, split per year, with **no partial approval** | FR-10; SR-05; REL-6; INV-1; D-P1-02 |

#### What they may see

| What | Source |
|------|--------|
| **Their own** leave requests, paged and filterable by status | FR-11; FR-12; SRS §2.3 |
| One of **their own** requests, with its working days, balance impact and decision history | FR-11; SRS §2.3 |
| **Their own** balances, per leave type per leave year | FR-03; SRS §2.3 |
| The **three fixed leave types** | FR-09; SR-11; SRS §2.3 |
| The **letter for their own approved request** — and nothing else | FR-06; SR-19; SRS §2.3 |

#### What they may do

| What | Source |
|------|--------|
| Submit a leave request | FR-01; SRS §2.3 |
| See the working days and balance left **before** sending | FR-01; UX-01; SRS §2.3 |
| Cancel **their own** request while it is `PENDING` | FR-05; SR-08; SRS §2.3 |
| Generate and download **their own** approval letter, choosing Bangla or English | FR-06; SRS §2.3 |
| Sign in with email and password | FR-07; SR-15; SRS §2.2 |

#### What they may **not** do

| Prohibition | Source |
|-------------|--------|
| **Approve or reject anything** | BRD §3.1; PRD §3; `requirements.md` §3 |
| **See anyone else's records** — another employee's record answers **404**, not 403 | BR-14; NFR-13; SR-14; PRD §3 |
| **See anyone else's letter** — a letter belongs to its owner alone | FR-06; SR-19; BR-16; D-P1-15 |
| Choose or change a role at sign-in | FR-07; SR-15; BR-15; D-P1-18 |
| Create an account, or reset a password | FR-08; D-P1-19; SRS §2.6 |
| Change a team assignment | FR-08; D-P1-20; SRS §2.6 |
| Add, rename or modify a leave type | FR-09; BR-11; D-P1-06, D-P1-12 |
| Cancel a request once a decision exists | FR-05; SR-08; BRD A-6 |
| Have **their own** request decided by themselves | SR-09; INV-5; BR-9 |

#### The failures this persona's stories must prevent

| Incident | The failure | Where it is proved |
|----------|-------------|---------------------|
| **I-1** | The weekend was counted as leave — three days lost instead of one | **E-02-S1** — the preview |
| **I-2** | Two overlapping requests were approved | **E-02-S5** — the overlap refusal |
| **I-3** | Four days approved with three left | **E-02-S4** — the over-balance refusal |

---

### 4.2 P-2 — The Line Manager

> *"The eight line managers who sign slips today"* — BRD §3.1

**Archetype.** The person who signs the slip, and who today decides **without seeing the balance**. Their job is to say yes or no to leave for their own team, quickly, and they are the one control point the whole process turns on.

**The problem this persona brings.** *"The manager decides without seeing the balance. The balance changes after the fact, or not at all."* (PRD §2) And: *"Deciding is one atomic act — look, judge, comment, decide."* (PRD §6, E-04)

#### Goals

| # | Goal | Source |
|---|------|--------|
| **G-2.1** | See **their own team's pending requests first** | FR-02; UX-03; SR-09; BRD A-2 |
| **G-2.2** | See the **requested working days**, the **current balance** and the **projected balance after approval** before deciding — **per affected year** for a multi-year request | FR-02; SR-01; SR-05; INV-3; BRD A-2 |
| **G-2.3** | **Decide each request in a single step**, with the **comment box right there** — no second page, no modal | FR-02; UX-03; SR-10; BRD A-3 |
| **G-2.4** | **Approve**, optionally with a comment, and have the **balance move only then** | FR-02; SR-03; SR-10; INV-8; BRD A-4 |
| **G-2.5** | **Reject with a reason** — a rejection that **cannot be completed without a comment** | FR-02; SR-10; INV-6; BRD A-3 |
| **G-2.6** | Have their comment **stored on the request** and visible to the employee and HR — and **kept out of the letter** | FR-02; SR-10; BR-10; D-P1-16 |
| **G-2.7** | Be **stopped** from approving a request longer than the balance, from approving an overlapping request, and from approving a request that crosses a short year | FR-02; FR-03; FR-04; FR-10; SR-04; SR-05; SR-07; INV-3; INV-4; BRD A-2, A-4, A-5; **I-3** |
| **G-2.8** | Never be asked to decide **their own** request | FR-02; SR-09; INV-5; INV-5a; BR-9; BRD A-2 |
| **G-2.9** | Never act on **another team's** request | FR-02; SR-09; SR-14; BRD A-2 |
| **G-2.10** | See the **leave reason in the request details** — it belongs there, not in the pending list | FR-02; D-P1-22 |
| **G-2.11** | Apply for **their own** leave through the employee path, with their own line manager deciding it | SRS §3.1; SR-09; SR-17; BR-9 |
| **G-2.12** | Have **their team's records and balances** visible, and **no other team's** | FR-12; SR-14; BRD A-8 |

#### What they may see

| What | Source |
|------|--------|
| **Their own team's** pending requests, pending first, paged and filterable by status | FR-02; UX-03; SRS §2.4 |
| One of **their own team's** requests, with the working days, the current balance and the projected balance, and **the leave reason** | FR-02; D-P1-22; SRS §2.4 |
| **Their team's** records and balances | FR-12; BRD §3.1; BRD A-8 |

#### What they may do

| What | Source |
|------|--------|
| **Approve** a request of their own team, with an **optional** comment | FR-02; SR-10; SRS §2.4 |
| **Reject** a request of their own team, with a **required** comment | FR-02; SR-10; SRS §2.4 |
| Sign in with email and password | FR-07; SR-15; SRS §2.2 |
| Submit **their own** leave request, through the employee path | SRS §3.1; SR-17 |

#### What they may **not** do

| Prohibition | Source |
|-------------|--------|
| **Decide their own request** — the server refuses it with **409** | FR-02; SR-09; INV-5; BR-9; SRS §2.4 |
| **Act on another team's request** — it answers **404** | FR-02; SR-09; SR-14; BRD A-8 |
| **Access any employee's approval letter** | BRD §3.1; BR-16; FR-06; D-P1-15 |
| **Create accounts** or **change team assignments** | FR-08; D-P1-19, D-P1-20; SRS §2.6 |
| Choose or change a role at sign-in | FR-07; SR-15; D-P1-18 |
| Complete a **rejection without a comment** — it answers **422** | FR-02; SR-10; BRD A-3 |
| Approve a request that is **not pending** | SRS §2.4; SR-09 |
| Add, rename or modify a leave type | FR-09; BR-11 |

#### The failures this persona's stories must prevent

| Incident | The failure | Where it is proved |
|----------|-------------|---------------------|
| **I-2** | Two overlapping requests were approved | **E-04-S8** — the manager is stopped from approving an overlap |
| **I-3** | Four days approved with three left | **E-04-S7** — the manager is stopped from approving over the balance |

---

### 4.3 P-3 — The HR Officer

> *"The one person who types the slips into the spreadsheet"* — BRD §3.1

**Archetype.** The person who, every Friday, types a stack of paper into a spreadsheet and carries the whole factory's balances in her head. She is not a manager of leave and never will be — she is the one who has to be **able to trust** what the system says.

**The problem this persona brings.** *"The balance changes after the fact, or not at all."* (PRD §2) The HR officer's need is not speed; it is **confidence**: that every balance she reads is right, and that there is a record she can check it against.

#### Goals

| # | Goal | Source |
|---|------|--------|
| **G-3.1** | Read **every employee's request records**, paged and filterable by status, employee and leave type | FR-12; SR-16; BN-3; SRS §2.5 |
| **G-3.2** | Read **every employee's balances**, per leave type per leave year | FR-03; SR-16; BN-3; SRS §2.5 |
| **G-3.3** | Read **one employee's request record with its decision history** — who decided, when, and any comment | FR-11; SR-13; SR-16; BN-7; SRS §2.5 |
| **G-3.4** | Be **sure the balance she reads is right** — a balance that moves **only on approval** and **never below zero** | FR-03; SR-03; SR-04; INV-3; INV-8; BRD A-4; **I-3** |
| **G-3.5** | **Change nothing** — no create, approve, reject, cancel or modify route is exposed to the role | SR-16; D-P1-11; BRD A-9; SRS §2.5 |
| **G-3.6** | Know that **records are kept** — a rejected or cancelled request is retained with its final status, and the request record carries the decision history | FR-11; SR-12; SR-13; INV-9; BN-7 |

#### What they may see

| What | Source |
|------|--------|
| **Every** employee's request records, paged and filterable | SR-16; SRS §2.5 |
| **Every** employee's balances, per leave type per leave year | SR-16; SRS §2.5 |
| One employee's request record **with its decision history** | FR-11; SR-13; SRS §2.5 |
| The request **reason** — visible to the requester and to the HR officer | SRS §3.3 (`reason`); D-P1-22 |
| The **manager's comment** — visible to the employee and to the HR officer | FR-02; SR-10; BR-10 |

#### What they may do

| What | Source |
|------|--------|
| **Read** request records and balances | SR-16; D-P1-11; SRS §2.5 |
| Sign in with email and password | FR-07; SR-15; SRS §2.2 |
| **Nothing else.** There is **no write endpoint** for this role | SR-16; SRS §2.5 |

#### What they may **not** do

| Prohibition | Source |
|-------------|--------|
| **Create, approve, reject, cancel or modify anything** | SR-16; D-P1-11; BRD A-9; SRS §2.5 |
| **Access employees' approval letters** — a letter request as the HR officer answers **404** | SR-16; SR-19; BR-16; FR-06; D-P1-15; SRS §2.5 |
| **Create accounts** or **change team assignments** | FR-08; D-P1-19, D-P1-20; BRD §3.1; SRS §2.6 |
| Choose or change a role at sign-in | FR-07; SR-15; D-P1-18 |
| Add, rename or modify a leave type | FR-09; BR-11 |
| Take leave of their own through this system | SRS §3.1 (`manager_id` is null for `HR_OFFICER`); SR-17 |

#### The failure this persona's stories must prevent

| Incident | The failure | Where it is proved |
|----------|-------------|---------------------|
| **I-3** | Four days approved with three left — the balance went negative, and the Friday spreadsheet was wrong | **E-01-S3**, **E-01-S4**, **E-04-S7** — the balance moves only on approval, and never below zero |

---

## 5. The Three Shared Rules

These three rules are **the same for every persona**, and they are stated here once so that no story has to restate them.

| # | Rule | Why it is shared | Source |
|---|------|-----------------|--------|
| **R-S1** | **The role comes from the account record only.** There is no role choice at sign-in, and no user may select or change their role there | It is a property of **authentication**, not of any one role's job | FR-07; SR-15; BR-15; D-P1-18; SRS §2.2 |
| **R-S2** | **Each user sees only their own records; a manager only their team's; anyone else's answers 404, never 403** | It is the **access boundary**, and the HR officer is the one deliberate exception | BR-14; NFR-13; SR-14; PRD §3; BRD §3.2 |
| **R-S3** | **Accounts exist only through the seed process.** One HR officer, eight managers and the demo employees. No role has an account-creation permission, and runtime account creation and password reset are not included | It is a property of **how accounts come into existence**, shared by all three roles | FR-08; SR-17; D-P1-19, D-P1-20; BRD §3.4; SRS §2.6 |

---

## 6. The Inactive-Account Contract — One Note That Applies To All Three Personas

`User.is_active = false` is now **specified** (D-P1-41, D-P1-42; SRS §2.2, §3.1). It is recorded here because it changes what each persona can do, and because the plan's limit **L11** required it to be carried with no behaviour until the decision was made — it now has one.

| Persona | What deactivation changes for them |
|---------|-----------------------------------|
| **P-1 · P-2 · P-3** (all of them) | **Every new sign-in is blocked** and `POST /api/auth/login` answers **401** — the same response as for bad credentials, so the endpoint does not confirm whether the account exists (D-P1-41; SRS §2.2) |
| **P-1 · P-2** | A token **issued before** deactivation **stays effective until its normal expiry**. It is not revoked early, and no new token is issued (D-P1-42; SRS §3.1) |
| **P-1 · P-2** | **Leave-related actions continue** while that token remains valid — applying for leave, approving or rejecting **where their existing role already permits it**, cancelling their own request, and downloading **their own** letter. **No new role and no new permission is granted or implied** (D-P1-42) |
| **P-1 · P-2 · P-3** | **Read access continues** to the user's own records and to any record their role already authorises, while the token remains valid. The rules are unchanged (D-P1-42; SR-14) |
| **P-1 · P-2 · P-3** | **Visibility is unchanged** — an inactive user remains visible in the manager's pending list, in a request's decider information and in search results (D-P1-42) |
| **P-2 · P-3** (active) | **Active Managers and HR keep their existing access** to an inactive user's **historical requests and balances** — a manager to their own team's records, the HR officer to all employees' requests and balances (D-P1-42; SR-16) |
| **P-3** | **Letters stay owner-only.** Deactivation widens no boundary: the HR officer's read-only access **does not extend to employees' letters**, and a manager cannot access an employee's letter either (D-P1-42; SR-19; SR-16; FR-06) |

**Deactivation is not a sanction.** It changes what a **new** sign-in may do, and nothing else. (SRS §3.1)

**`LeaveTemplate.is_active` is a different field.** It is on a different entity, it **is** specified, and it is covered by **E-05-S8** (template selection; SRS §3.6). The two fields are not the same rule.

---

## 7. Persona → Story Map

Every persona has **at least one** story, and every story names the persona it serves. (Plan checklist A.5.)

### 7.1 The map by epic

| Epic | P-1 Employee | P-2 Line Manager | P-3 HR Officer |
|------|---------------|-------------------|----------------|
| **E-01** Leave Types And Balances | E-01-S1, E-01-S2, E-01-S3, E-01-S4, E-01-S5, E-01-S6, E-01-S7 | E-01-S1, E-01-S2, E-01-S3, E-01-S5, E-01-S6 | E-01-S2, E-01-S3, E-01-S4, E-01-S7 |
| **E-02** Applying For Leave | E-02-S1, E-02-S2, E-02-S3, E-02-S4, E-02-S5, E-02-S6 | E-02-S1, E-02-S2, E-02-S3, E-02-S6 | — |
| **E-03** Requests And Request Records | E-03-S1, E-03-S2, E-03-S3, E-03-S4, E-03-S5, E-03-S6, E-03-S7, E-03-S8, E-03-S9, E-03-S10 | E-03-S1, E-03-S2, E-03-S3, E-03-S4, E-03-S5, E-03-S6, E-03-S7, E-03-S10 | E-03-S4, E-03-S8 |
| **E-04** Manager Decision | — *(no story — the employee does not decide)* | E-04-S1, E-04-S2, E-04-S3, E-04-S4, E-04-S5, E-04-S6, E-04-S7, E-04-S8, E-04-S9, E-04-S10, E-04-S11 | — |
| **E-05** Approval Letters | E-05-S1, E-05-S2, E-05-S3, E-05-S4, E-05-S5, E-05-S6, E-05-S8 | E-05-S7 *(a manager cannot open an employee's letter)* | E-05-S6 *(the HR officer cannot open a letter)*, E-05-S7 |
| **E-06** Access, Accounts And The Demo Dataset | E-06-S1, E-06-S2, E-06-S3, E-06-S7, E-06-S8, E-06-S9, E-06-S10, E-06-S11, E-06-S12, E-06-S13, E-06-S14, E-06-S15, E-06-S16 | E-06-S1, E-06-S2, E-06-S3, E-06-S4, E-06-S7, E-06-S8, E-06-S9, E-06-S10, E-06-S11, E-06-S12, E-06-S13, E-06-S14, E-06-S15, E-06-S16 | E-06-S1, E-06-S2, E-06-S3, E-06-S5, E-06-S6, E-06-S7, E-06-S8, E-06-S9, E-06-S10, E-06-S11, E-06-S12, E-06-S13, E-06-S14 |

**A manager is also an employee.** P-2 therefore appears in the employee rows of E-01, E-02 and E-03 — a manager reads balances, applies for leave through the employee path, and reads request records. The epics' **Persona** column is the single source this map is derived from; §7.1 and §7.2 are two views of it and agree with it exactly.

### 7.2 The map by persona

| Persona | Stories served | Count |
|---------|----------------|-------|
| **P-1 · The Employee** | E-01-S1, E-01-S2, E-01-S3, E-01-S4, E-01-S5, E-01-S6, E-01-S7 · E-02-S1, E-02-S2, E-02-S3, E-02-S4, E-02-S5, E-02-S6 · E-03-S1, E-03-S2, E-03-S3, E-03-S4, E-03-S5, E-03-S6, E-03-S7, E-03-S8, E-03-S9, E-03-S10 · E-05-S1, E-05-S2, E-05-S3, E-05-S4, E-05-S5, E-05-S6, E-05-S8 · E-06-S1, E-06-S2, E-06-S3, E-06-S7, E-06-S8, E-06-S9, E-06-S10, E-06-S11, E-06-S12, E-06-S13, E-06-S14, E-06-S15, E-06-S16 | **43** |
| **P-2 · The Line Manager** | E-01-S1, E-01-S2, E-01-S3, E-01-S5, E-01-S6 · E-02-S1, E-02-S2, E-02-S3, E-02-S6 · E-03-S1, E-03-S2, E-03-S3, E-03-S4, E-03-S5, E-03-S6, E-03-S7, E-03-S10 · E-04-S1, E-04-S2, E-04-S3, E-04-S4, E-04-S5, E-04-S6, E-04-S7, E-04-S8, E-04-S9, E-04-S10, E-04-S11 · E-05-S7 · E-06-S1, E-06-S2, E-06-S3, E-06-S4, E-06-S7, E-06-S8, E-06-S9, E-06-S10, E-06-S11, E-06-S12, E-06-S13, E-06-S14, E-06-S15, E-06-S16 | **43** |
| **P-3 · The HR Officer** | E-01-S2, E-01-S3, E-01-S4, E-01-S7 · E-03-S4, E-03-S8 · E-05-S6, E-05-S7 · E-06-S1, E-06-S2, E-06-S3, E-06-S5, E-06-S6, E-06-S7, E-06-S8, E-06-S9, E-06-S10, E-06-S11, E-06-S12, E-06-S13, E-06-S14 | **21** |

**Every one of the 58 stories names at least one of the three personas.** No story serves a stakeholder from §3. No story serves a persona that does not exist.

**The counts overlap on purpose.** 43 + 43 + 21 = 107, which is more than 58, because a story may serve more than one persona — E-06-S1 (sign in) serves all three; E-04-S1 (approve a request) serves only P-2. A story is counted once per persona it serves, so the three counts are **not** a partition of the 58.

---

## 8. What This Document Does Not Do

| Not done here | Why | Where it goes |
|--------------|-----|---------------|
| Epics with their requirement lists | Produced at Gate F from the approved plan's §4.2 | **`epics.md`** |
| Stories with Given / When / Then acceptance criteria | Produced at Gate F | **`stories.md`** |
| QA checkpoints | Each acceptance criterion becomes a QA checkpoint | **`qa-checkpoints.md`** |
| Screen designs, wireframes, layouts, component names | A persona is an archetype, not a screen | **Application Design** — Gate H |
| Endpoint paths, payload shapes, database fields | Specification level belongs to the approved SRS | **SRS** — Gate D, already approved |
| Any new role, permission, capability or actor | The anti-invention rule; a fourth role is a scope change | — |
| Any business rule not already approved | Plan limit **L1** | — |

---

## 9. Next Document

**Epics** — authored by the PO (Sofia), at `aidlc-docs/inception/user-stories/epics.md`. It carries the six capability epics `E-01` … `E-06` from the approved PRD §6, each with the FR list that PRD §6.2 already assigns it, and places every one of the 58 stories in **exactly one** epic.
