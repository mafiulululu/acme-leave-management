# Epics — Project 1: Leave Management (Acme Textiles)

**BMAD agent: PO (Sofia)**
**Stage:** Inception — User Stories, Part 2 (Gate F)
**Date:** 2026-12-14
**Status:** Generated from the approved Gate E Story Generation Plan — awaiting the user's approval at Gate F

---

## 1. Purpose Of This Document

The question paper says to group the needs into epics:

> *"Group the needs below into epics, such as leave types and balances, requests, approval and letters."* — question paper

This document does that, and it does nothing else. Each epic below is **one of the PRD's six capability groups**, re-stated with the requirement list the PRD already assigns it, and the stories that belong to it.

**Sources.** `aidlc-docs/inception/requirements/prd.md` §6 (the six capability groups), §6.1 (the summary table), §6.2 (which requirement is where), §11 (traceability) · `aidlc-docs/inception/plans/story-generation-plan.md` §1.2 (the grouping rule), §4.2 (the 58 stories and their requirement coverage), §7 Phase B.

**No epic is invented.** The PRD already fixed the product-level grouping; this document refines it with the stories, and adds no new capability.

---

## 2. The Grouping Rule

The approved plan's §1.2 fixes the approach as a **hybrid** — journey-shaped stories grouped under the PRD's six capability groups. The rule that makes it unambiguous:

> **A story belongs to the epic whose capability group owns the requirement it serves.** When one requirement is placed in two PRD groups, the requirement is **split by outcome** and each part is placed in the group that owns that outcome. A story is placed in **exactly one** epic. No story spans two epics. (Plan §1.2)

### 2.1 The two double-homed requirements, and where each half went

| Requirement | PRD §6.2 homes | The split | Why this way |
|-------------|---------------|------------|--------------|
| **FR-12** — paged, filterable lists | E-03, E-06 | **E-03-S1** — *my own requests*, paged and filtered<br>**E-06-S7** — *every list* paged, sortable or filterable | **E-03** owns the employee's own list of records — a request-list outcome. **E-06** owns the cross-cutting list behaviour that applies to *every* list: the manager's team list, the HR officer's list and the balances list |
| **UX-04** — empty states, phone, keyboard | E-03, E-06 | **E-03-S10** — an empty *request* list says what to do<br>**E-06-S8** — an empty *other* list says what to do<br>**E-06-S9** — every page works on a phone and with the keyboard alone | **E-03-S10** is the empty state of the request list. **E-06-S8** is the empty state of the manager's, HR's and balances' lists, because "every list" is an access-wide behaviour. **E-06-S9** is separate from E-06-S8 because UX-04's two clauses are independently satisfiable — a list can say what to do while a page is unusable on a phone |

### 2.2 The two rules that are applied at one end only

| Rule | Where it applies | Where it does **not** | Why |
|------|------------------|-----------------------|-----|
| **SR-04** (never below zero) and **SR-07** (no overlap) | **At both ends.** E-02 (the employee is stopped at submission) and E-04 (the manager is stopped at approval) | — | Not rule duplication — **two different outcomes for two different actors**, each with its own criterion. SRS §5 SR-04's check reads *"refused at submission **and** at approval"*; SR-07's reads *"A submission or approval overlapping any of the same employee's other requests is refused"* |
| **SR-05** (the year split) | **At one end only** — E-01-S6 (the split), E-04-S3 and **E-04-S9** (the approval-side refusal) | **No submission-side criterion asserts a year-short refusal** | SR-05's check reads *"**Approval** fails when any year's portion exceeds that year's balance"*, and SRS §6.5 places the validation inside the approval transaction. FR-10's own wording agrees: *"if any one year is short, the whole request is **not approved**"*. What is specified on the submission side is the **split** — one portion per leave year (E-02-S6) |

---

## 3. The Six Epics At A Glance

| # | Epic | Origin | Needs | Goals | Requirements (PRD §6.2) | Incidents | Stories | Size |
|---|------|--------|-------|-------|--------------------------|-----------|---------|------|
| **E-01** | Leave Types And Balances | **The brief's** group | BN-3, BN-8 | G-3 | FR-03, FR-09, FR-10 | I-3 | **7** | Large |
| **E-02** | Applying For Leave | **The brief's** group (requests) | BN-1 | G-1 | FR-01, UX-01, UX-02 | I-1 | **6** | Large |
| **E-03** | Requests And Request Records | **The brief's** group (requests) | BN-4, BN-5, BN-7 | G-1, G-3 | FR-04, FR-05, FR-11, FR-12, UX-04 | I-2 | **10** | Large |
| **E-04** | Manager Decision | **The brief's** group (approval) | BN-2, BN-9 | G-2 | FR-02, UX-03 | I-2, I-3 | **11** | Large |
| **E-05** | Approval Letters | **The brief's** group (letters) | BN-6, BN-8 | G-4 | FR-06 | I-4 | **8** | Medium |
| **E-06** | Access, Accounts And The Demo Dataset | **Added** in PRD §6 — covers FR-07, FR-08 and the access boundary, which the brief's three groups do not hold | BN-7, BN-9, BN-10 | G-2, G-3 | FR-07, FR-08, FR-12, UX-04 | — | **16** | Large |
| | | | | | | | **58** | |

**Why E-06 was added** (PRD §6.1): the brief's three groups have no home for sign-in, seeded accounts, the fixed team assignment, or the 404 access boundary — and the mentor's instructions make all four mandatory. E-06 gives them a single home. **It creates no new functionality** — every rule in it is already fixed by FR-07, FR-08 and the mentor's Every-HR line 3.

---

## 4. The Epics

### 4.1 E-01 — Leave Types And Balances

**Delivers** (PRD §6). A fixed set of exactly three leave types — Annual Leave, Sick Leave, Casual Leave — loaded through seed data and not changeable at runtime by any role. A balance per employee, per leave type, per calendar year. The balance moves **only on approval** and **never below zero**.

**Why it is one capability** (PRD §6). The leave type and the balance are the same thing viewed from two sides: the type is the axis a balance is counted on. A product that could add a type without adding a balance, or a balance without a type, would be incoherent.

**PRD capability group:** E-01 · **Business needs:** BN-3, BN-8 · **Product goals:** G-3 · **Incidents:** I-3 · **Size:** Large
**Requirements:** FR-03, FR-09, FR-10

**Stories (7):**

| Story | User outcome | Persona | Traces to |
|-------|--------------|---------|-----------|
| **E-01-S1** | See the fixed list of leave types | P-1, P-2 | FR-09 · SR-11 · BR-11 |
| **E-01-S2** | See my balance per leave type per leave year | P-1, P-2, P-3 | FR-03 · SR-02 · BR-2 · INV-2 |
| **E-01-S3** | Have my balance move only when a request is approved | P-1, P-2, P-3 | FR-03 · SR-03 · INV-8 · BR-3 · A-4 |
| **E-01-S4** | Be refused a request longer than my balance | P-1, P-3 | FR-03 · SR-04 · INV-3 · BR-4 · A-4 |
| **E-01-S5** | Have my leave year run from 1 January to 31 December | P-1, P-2 | FR-10 · SR-02 · BR-2 |
| **E-01-S6** | Have my request split across the years it touches | P-1, P-2 | FR-10 · SR-05 · REL-6 · INV-1 · INV-2 · BR-5 |
| **E-01-S7** | Start each new year with the opening balance, keeping last year's as history | P-1, P-3 | FR-10 · SR-06 · BR-6 |

**Specified rules carried here:** SR-01 (working days), SR-02 (the leave year), SR-03 (movement only on approval), SR-04 (never below zero), SR-05 (the year split), SR-06 (no carry-forward), SR-11 (three fixed types) · INV-1, INV-2, INV-3, INV-8 · REL-2, REL-5, REL-6, REL-7, REL-8 · BR-2, BR-3, BR-4, BR-5, BR-6, BR-11.

---

### 4.2 E-02 — Applying For Leave

**Delivers** (PRD §6). An employee submits a request with a type, a start date, an end date and a reason. The form shows the **working days** and the **balance left** as soon as both dates are picked. Errors appear beside the field that caused them, in plain words, and the form keeps what was typed.

**Why it is one capability** (PRD §6). The preview is not a nicety bolted onto a form — it is the thing that stops an employee applying blind, and it is the first half of fixing I-1. Splitting it from the submission flow would leave a preview without an action.

**PRD capability group:** E-02 · **Business needs:** BN-1 · **Product goals:** G-1 · **Incidents:** I-1 · **Size:** Large
**Requirements:** FR-01, UX-01, UX-02

**Stories (6):**

| Story | User outcome | Persona | Traces to |
|-------|--------------|---------|-----------|
| **E-02-S1** | Preview my working days and balance left before sending | P-1, P-2 | FR-01 · UX-01 · SR-01 · BR-1 · A-1 · **I-1** |
| **E-02-S2** | Submit a request with type, dates and reason | P-1, P-2 | FR-01 · SR-01 · INV-1 |
| **E-02-S3** | See an error beside the field that caused it, keeping what I typed | P-1, P-2 | UX-02 · NFR-07 |
| **E-02-S4** | Be refused a request longer than my balance, and told why | P-1 | FR-03 · SR-04 · A-4 · **I-3** |
| **E-02-S5** | Be refused a request that overlaps another of mine, and told why | P-1 | FR-04 · SR-07 · INV-4 · A-5 · **I-2** |
| **E-02-S6** | See my year-crossing request split into one portion per leave year before sending it | P-1, P-2 | FR-10 · SR-02 · REL-6 · INV-1 |

**Specified rules carried here:** SR-01 (working days), SR-04 (never below zero — **the submission-side refusal**), SR-07 (no overlap — **the submission-side refusal**), SR-02, SR-03 · INV-1, INV-3, INV-4 · REL-2, REL-6 · BR-1, BR-4, BR-5 · A-1, A-4, A-5.

**Note on E-02-S4.** The submission-side over-balance refusal answers **409 Conflict** — decided by the user in **D-P1-40** (SRS §2.3; SR-04). The code was decided, **not** inferred by analogy with the approval endpoint.

---

### 4.3 E-03 — Requests And Request Records

**Delivers** (PRD §6). The request lifecycle — submit, pending, approve, reject, cancel — with **overlap refused at submission**, **cancellation only while pending**, **exactly four statuses**, and **records retained** after submission and after any decision. The request record carries the decision history: status, who decided, when, and any comment. No record is ever deleted through the application. No separate audit table.

**Why it is one capability** (PRD §6). Overlap, cancellation and retention are all statements about *the request record over time*. Separating them would split one lifecycle across three capabilities and make the invariant — "an absence is counted once" — impossible to state in one place.

**PRD capability group:** E-03 · **Business needs:** BN-4, BN-5, BN-7 · **Product goals:** G-1, G-3 · **Incidents:** I-2 · **Size:** Large
**Requirements:** FR-04, FR-05, FR-11, FR-12, UX-04

**Stories (10):**

| Story | User outcome | Persona | Traces to |
|-------|--------------|---------|-----------|
| **E-03-S1** | See my own requests, paged and filtered | P-1, P-2 | FR-11 · FR-12 · SR-12 · REL-2 |
| **E-03-S2** | Open one request and see its working days | P-1, P-2 | FR-11 · SR-01 |
| **E-03-S3** | Open one request and see its balance impact | P-1, P-2 | FR-11 · SR-03 · INV-2 |
| **E-03-S4** | Open one request and see its decision history | P-1, P-2, P-3 | FR-11 · SR-13 · INV-7 · BR-13 |
| **E-03-S5** | See the reason on the request details, not on the list | P-1, P-2 | FR-02 |
| **E-03-S6** | Cancel my own pending request | P-1, P-2 | FR-05 · SR-08 · BR-8 · A-6 |
| **E-03-S7** | Be refused a cancel once a decision exists | P-1, P-2 | FR-05 · SR-08 · INV-9 · A-6 |
| **E-03-S8** | See my request kept with its four possible statuses | P-1, P-3 | FR-11 · SR-08 · SR-12 · INV-9 · BR-12 |
| **E-03-S9** | Be refused a request that overlaps another of mine | P-1 | FR-04 · SR-07 · INV-4 · BR-7 · A-5 |
| **E-03-S10** | See an empty list say what to do next | P-1, P-2 | UX-04 |

**Specified rules carried here:** SR-07 (no overlap — **the submission-side refusal**), SR-08 (cancel only while pending), SR-12 (retention), SR-13 (the decision history), SR-01, SR-03 · INV-2, INV-7, INV-9 · REL-2 · BR-7, BR-8, BR-12, BR-13 · A-5, A-6.

**Note on E-03-S5.** The leave **reason** is visible to the requester and to the HR officer, and in the **request details** — **not** in the manager's pending list (SRS §3.3; D-P1-22; FR-02).

---

### 4.4 E-04 — Manager Decision

**Delivers** (PRD §6). The manager sees **pending requests first** and decides each one **in a single step**, with the **comment box right there**. A comment is **required on rejection**, optional on approval. The manager sees the requested working days, the current balance and the projected balance at decision time. The manager can act **only on their own team** and **never on their own request**.

**Why it is one capability** (PRD §6). Deciding is one atomic act — look, judge, comment, decide — and splitting the comment box from the decision would put a required field behind an extra step, which is exactly the deferral that lets slips go unactioned.

**PRD capability group:** E-04 · **Business needs:** BN-2, BN-9 · **Product goals:** G-2 · **Incidents:** I-2, I-3 · **Size:** Large
**Requirements:** FR-02, UX-03

**Stories (11):**

| Story | User outcome | Persona | Traces to |
|-------|--------------|---------|-----------|
| **E-04-S1** | See my team's pending requests first | P-2 | FR-02 · UX-03 · SR-09 |
| **E-04-S2** | See the requested working days before deciding | P-2 | FR-02 · SR-01 |
| **E-04-S3** | See the current and projected balance per affected year before deciding | P-2 | FR-02 · SR-05 · INV-3 · A-2 |
| **E-04-S4** | Approve a request in one step, with the comment box there | P-2 | FR-02 · UX-03 · SR-10 · A-2 |
| **E-04-S5** | Reject a request, with a comment required | P-2 | FR-02 · UX-03 · SR-10 · INV-6 · A-3 |
| **E-04-S6** | Have my comment shown to the employee and HR, but not in the letter | P-2 | FR-02 · FR-06 · SR-10 · BR-10 |
| **E-04-S7** | Be stopped from approving a request longer than the balance | P-2 | FR-02 · FR-03 · SR-04 · INV-3 · A-2 · A-4 |
| **E-04-S8** | Be stopped from approving a request that overlaps another | P-2 | FR-02 · FR-04 · SR-07 · INV-4 · A-2 · A-5 |
| **E-04-S9** | Be stopped from approving a request that crosses a short year | P-2 | FR-02 · FR-10 · SR-05 · A-2 |
| **E-04-S10** | Be stopped from deciding my own request | P-2 | FR-02 · SR-09 · INV-5 · INV-5a · BR-9 · A-2 |
| **E-04-S11** | Be stopped from deciding another team's request | P-2 | FR-02 · SR-14 · SR-09 · A-2 |

**Specified rules carried here:** SR-09 (own team, never own), SR-10 (comment required on rejection), SR-04 (never below zero — **the approval-side refusal**), SR-07 (no overlap — **the approval-side refusal**), SR-05 (the year split — **the approval-side refusal**), SR-01 · INV-3, INV-4, INV-5, INV-5a, INV-6 · BR-9, BR-10 · A-2, A-3, A-4, A-5.

**The five "stopped" stories are separate on purpose** (plan §2.3). An over-balance request, an overlapping request, a year-crossing short request, the manager's own request and another team's request are **different requests with different causes**, and a single criterion covering them would pass only if all five causes were present.

---

### 4.5 E-05 — Approval Letters

**Delivers** (PRD §6). An approved request becomes a **downloadable PDF letter** made from a template, generated **on demand** from the retained approved request. Exactly seven fields, identical in both languages. **Bangla or English**, chosen by the employee. **No unresolved placeholder ever appears.** No letterhead, address or signature line. Only the request's owner may access it.

**Why it is one capability** (PRD §6). The letter is the product's only artefact that leaves the factory, and every rule about it — the source of truth, the seven fields, the two scripts, the placeholder ban — is about *one document*. Splitting the template from the generation would put the placeholder defect back where it started.

**PRD capability group:** E-05 · **Business needs:** BN-6, BN-8 · **Product goals:** G-4 · **Incidents:** I-4 · **Size:** Medium
**Requirements:** FR-06

**Stories (8):**

| Story | User outcome | Persona | Traces to |
|-------|--------------|---------|-----------|
| **E-05-S1** | Download the letter for my approved request | P-1 | FR-06 · SR-19 · BR-19 |
| **E-05-S2** | Get the letter with exactly its seven fields in my chosen language | P-1 | FR-06 · SR-18 · SR-20 · NFR-14 · BR-18 · A-7 |
| **E-05-S3** | Get the letter with no unresolved placeholder | P-1 | FR-06 · SR-18 · INV-10 · A-7 · **I-4** |
| **E-05-S4** | Get the letter with my name correct in both scripts | P-1 | FR-06 · SR-20 · NFR-14 · A-7 |
| **E-05-S5** | See the working-day breakdown by calendar year on a multi-year letter | P-1 | FR-06 · FR-10 · SR-05 · INV-1 |
| **E-05-S6** | Get the letter generated on demand, with no copy stored | P-1, P-3 | FR-06 · SR-19 |
| **E-05-S7** | Be refused another employee's letter | P-2, P-3 | FR-06 · SR-14 · SR-19 |
| **E-05-S8** | Get the letter in the template for my leave type, or the generic one | P-1 | FR-06 · SR-18 · REL-9 |

**Specified rules carried here:** SR-18 (seven fields, both languages), SR-19 (on demand, owner only), SR-20 (both scripts), SR-05 (the year breakdown) · INV-1, INV-10 · REL-9 · BR-18, BR-19 · A-7.

**Note on E-05-S8.** The template selection rule is specified in SRS §3.6 — the render picks the **leave-type-specific** template for the request's locale when one exists and falls back to the **generic** template for that locale. The chosen template is **active** (`LeaveTemplate.is_active = true`). `LeaveTemplate.is_active` is a **different field** from `User.is_active`, and it is specified and covered here.

---

### 4.6 E-06 — Access, Accounts And The Demo Dataset

**Delivers** (PRD §6). Sign-in with email and password, the role taken **from the account record only**, no role choice at sign-in. Seeded accounts — one HR officer, eight managers, the demo employees — with **no role able to create accounts**. Fixed team assignments. The **404 access boundary**, with the HR officer's read-only exception that stops short of letters. Invented seed data and migrations so the app can be tried at once.

**Why it is one capability** (PRD §6). Accounts, roles, team assignment and the access boundary are a single authorisation model. Splitting them would make "who may see this" impossible to answer in one place — and "who may see this" is the rule the mentor states once and the incidents all break.

**PRD capability group:** E-06 · **Business needs:** BN-7, BN-9, BN-10 · **Product goals:** G-2, G-3 · **Incidents:** — · **Size:** Large
**Requirements:** FR-07, FR-08, FR-12, UX-04

**Stories (16):**

| Story | User outcome | Persona | Traces to |
|-------|--------------|---------|-----------|
| **E-06-S1** | Sign in with email and password | P-1, P-2, P-3 | FR-07 · SR-15 · BR-15 |
| **E-06-S2** | Have my role read from my account, not chosen at sign-in | P-1, P-2, P-3 | FR-07 · SR-15 · REL-4 |
| **E-06-S3** | See only my own records; anyone else's answer 404 | P-1, P-2, P-3 | FR-12 · SR-14 · BR-14 · NFR-13 · A-8 |
| **E-06-S4** | See my team's records as a manager, and no other team's | P-2 | FR-12 · SR-14 · SR-09 · A-8 |
| **E-06-S5** | Have the HR officer read every record and balance, and change nothing — **two criteria** (§6.1) | P-3 | FR-12 · SR-16 · BR-16 · A-9 |
| **E-06-S6** | Have the HR officer refused a letter | P-3 | FR-06 · SR-16 · A-9 |
| **E-06-S7** | Have every list paged, sortable or filterable | P-1, P-2, P-3 | FR-12 · mentor Build 8 |
| **E-06-S8** | See an empty list say what to do next | P-1, P-2, P-3 | UX-04 |
| **E-06-S9** | Work every page on a phone and with the keyboard alone | P-1, P-2, P-3 | UX-04 · mentor Code and Git 6 |
| **E-06-S10** | Find records by a name typed in Bangla or English | P-1, P-2, P-3 | BR-20 · SR-20 · NFR-14 |
| **E-06-S11** | Sign in with the seeded accounts and no others | P-1, P-2, P-3 | FR-08 · SR-17 · BR-17 · REL-1 |
| **E-06-S12** | Be refused any attempt to create an account or change a role | P-1, P-2, P-3 | FR-07 · FR-08 · SR-15 · BR-15 |
| **E-06-S13** | Have my password stored only as a hash, never in plain text | P-1, P-2, P-3 | FR-08 · mentor Build 5 · mentor Build 6 |
| **E-06-S14** | Have my team assignment fixed in the seed data, with no runtime change | P-1, P-2, P-3 | FR-08 · SR-17 · REL-1 · BR-17 |
| **E-06-S15** | Have my request linked to my leave type and my balances | P-1, P-2 | FR-03 · SR-11 · REL-3 · REL-5 · REL-7 · REL-8 |
| **E-06-S16** | Have my request's year portions kept with the request itself | P-1, P-2 | FR-10 · SR-05 · REL-6 · REL-10 · INV-1 |

**Specified rules carried here:** SR-15 (the role comes from the account), SR-14 (own records only, 404), SR-16 (the HR officer's read-only exception), SR-17 (the fixed hierarchy), SR-20 (bilingual), SR-11, SR-05 · REL-1, REL-3, REL-4, REL-5, REL-6, REL-7, REL-8, REL-10 · INV-1 · BR-14, BR-15, BR-16, BR-17, BR-20 · A-8, A-9.

### 6.1 The one permission story that carries two criteria

**E-06-S5** is one story with **two separate criteria** — one proving the HR officer can read every record and balance, one proving the refusal of any change. This is **not** the compound-"and" defect: that rule (plan §3.3) is about *one criterion* claiming two outcomes. Here each criterion claims exactly one outcome, and the story stays one because the outcome — *"the HR officer observes and changes nothing"* — is one outcome. SRS §5 SR-16's check reads *"An HR officer may read records and balances; **no** write route is exposed to the role"* — two distinct checks, two distinct outcomes, two distinct tests.

---

## 5. The Placement Checks

### 5.1 Every story is in exactly one epic

| Epic | Stories | Count |
|------|---------|-------|
| E-01 | E-01-S1 … E-01-S7 | 7 |
| E-02 | E-02-S1 … E-02-S6 | 6 |
| E-03 | E-03-S1 … E-03-S10 | 10 |
| E-04 | E-04-S1 … E-04-S11 | 11 |
| E-05 | E-05-S1 … E-05-S8 | 8 |
| E-06 | E-06-S1 … E-06-S16 | 16 |
| | **Total** | **58** |

**No story appears in two epics.** No story is placed in an epic other than the one whose ID it carries.

### 5.2 No epic is empty, and no story is orphaned

| Check | Result |
|-------|--------|
| Every epic has at least one story | **Pass** — 7, 6, 10, 11, 8, 16 |
| Every story belongs to an epic | **Pass** — 58 of 58 |
| Every story traces to at least one approved requirement | **Pass** — no story's `Traces to` line is empty |
| The two double-homed requirements are split, not duplicated | **Pass** — FR-12 → E-03-S1 + E-06-S7; UX-04 → E-03-S10 + E-06-S8 + E-06-S9 |
| The 58 total matches the approved plan's §4.2 | **Pass** |

### 5.3 The requirements land where the PRD already put them

| Requirement | PRD §6.2 | Epic here | Same? |
|-------------|----------|-----------|-------|
| FR-01 | E-02 | E-02 | ✅ |
| FR-02 | E-04 | E-04 | ✅ |
| FR-03 | E-01 | E-01 (and E-02-S4, E-04-S7 carry the rule at each end) | ✅ |
| FR-04 | E-03 | E-03 (and E-02-S5, E-04-S8 carry the rule at each end) | ✅ |
| FR-05 | E-03 | E-03 | ✅ |
| FR-06 | E-05 | E-05 (and E-04-S6, E-06-S6 carry the comment and the HR letter boundary) | ✅ |
| FR-07 | E-06 | E-06 | ✅ |
| FR-08 | E-06 | E-06 | ✅ |
| FR-09 | E-01 | E-01 (and E-06-S15 carries the type↔request link) | ✅ |
| FR-10 | E-01 | E-01 (and E-02-S6, E-04-S9, E-05-S5, E-06-S16 carry the split) | ✅ |
| FR-11 | E-03 | E-03 | ✅ |
| FR-12 | E-03, E-06 | E-03 (E-03-S1) + E-06 (E-06-S7) | ✅ split as §2.1 |
| UX-01 | E-02 | E-02 | ✅ |
| UX-02 | E-02 | E-02 | ✅ |
| UX-03 | E-04 | E-04 | ✅ |
| UX-04 | E-03, E-06 | E-03 (E-03-S10) + E-06 (E-06-S8, E-06-S9) | ✅ split as §2.1 |

**No requirement is homeless, and no epic gains a requirement the PRD did not give it.**

---

## 6. What This Document Does Not Do

| Not done here | Why | Where it goes |
|--------------|-----|---------------|
| Stories with their Given / When / Then acceptance criteria | Produced at Gate F | **`stories.md`** |
| QA checkpoints | Each acceptance criterion becomes a QA checkpoint | **`qa-checkpoints.md`** |
| Estimates, sprint points, team assignment | Not specified in any approved document | **Workflow Planning** — Gate G |
| Backlog refinement, release planning, dependencies between stories | Not specified in any approved document | **Workflow Planning** — Gate G |
| Screen designs, layouts, component names | A persona and an epic are not screens | **Application Design** — Gate H |
| Any new capability, requirement, actor or business rule | The anti-invention rule | — |

---

## 7. Next Document

**User Stories** — authored by the PO (Sofia), at `aidlc-docs/inception/user-stories/stories.md`. It carries all **58** stories in the *"As a … I want … so that …"* form, each with a `Traces to:` line, each with Given / When / Then acceptance criteria and a `Traces to:` line on **every** criterion, and the §5.3 coverage table printed in the same file.
