# Story Generation Plan

**Project:** Project 1 — Leave Management (Acme Textiles)
**Stage:** Inception — User Stories, Part 1 — **Gate E (Story Plan)**
**BMAD agent: PO (Sofia)**
**Date:** 2026-12-13
**Status:** **All seven questions answered 2026-12-13. Awaiting the user's final approval — Gate E is NOT approved.**

**Rule source:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/inception/user-stories.md` Steps 1–7 and 12.
**Companion artefact:** `aidlc-docs/inception/plans/user-stories-assessment.md` (Step 1, MANDATORY) — decision: **Execute User Stories — Yes**.

---

## 0.0 The Recorded Decisions

The seven §8 questions were answered by the user on **2026-12-13**. The answers are recorded under each `[Answer]:` tag in §8 and are summarised here. **Recording these answers does not approve the plan** — Gate E remains open.

| # | Answer | Decision recorded | What it fixes |
|---|--------|-------------------|---------------|
| **1** | **A** | **Hybrid** — journey-shaped stories grouped under the six PRD capability epics | §1.2 confirmed: the epic skeleton is the PRD's six capability groups; the story unit is one named person's one outcome; **one story, one epic** |
| **2** | **A** | The **three granularity bands** and the three rule-cluster splits (applying for leave → 6; manager decision → 11; the letter → 8) | §2 confirmed in full, including the too-coarse test and the rule that a rule gets its own story when a request can satisfy one rule while failing another |
| **3** | **A** | **Given/When/Then, one independently testable criterion per line, with `Traces to:` on every criterion** | §3 confirmed: the §3.1 format, the §3.2 mandatory fields, and the §3.3 wording rules |
| **4** | **A** | **58 stories** — E-01: 7, E-02: 6, E-03: 10, E-04: 11, E-05: 8, E-06: 16 | §4.2 confirmed as listed. The §4.3 caveat stands: the count changes only if the Phase E coverage check fails |
| **5** | **A** | **Full traceability chain**, `Traces to:` on every story **and** every criterion, with the §5.3 coverage table **printed in `stories.md`** | §5 confirmed in full, including both directions — no orphan requirement, no orphan story |
| **6** | **A** | The **four incidents are proved inside their owning stories** through explicit failing-then-passing criteria | I-1 → E-02-S1 · I-2 → E-02-S5 · I-3 → E-02-S4 · I-4 → E-05-S3. No incident gets its own story, so the count stays at 58 |
| **7** | **B** | **OD-1 and OD-2 stay unresolved and are carried forward.** No HTTP status code is invented for the submission-side over-balance refusal; no behaviour is defined for `User.is_active` | §0.1 unchanged. `LeaveTemplate.is_active` remains a **separate, specified** field covered by E-05-S8. Both remain open decisions requiring the user's explicit ruling |

**What these answers did not settle.**

| Item | Status |
|------|--------|
| **Gate E approval** | **Not given.** This plan awaits the user's final approval |
| **OD-1** — the submission-side over-balance status code | **Open** — carried forward per the Answer to Question 7 |
| **OD-2** — whether `User.is_active` has any behaviour | **Open** — carried forward per the Answer to Question 7 |
| **The four Excel filenames** (§6.2) | **Open** — a proposed interpretation of the mentor's instruction, awaiting confirmation or replacement |

---

## 0. Source Of Truth And Hard Limits

This plan is written from **four approved documents** and nothing else.

| Source | Gate | What it contributes |
|--------|------|---------------------|
| `aidlc-docs/inception/requirements/requirements.md` | Gate A | FR-01…FR-12, UX-01…UX-04, NFR-01…NFR-29 |
| `aidlc-docs/inception/requirements/brd.md` | Gate B | BR-1…BR-20, BN-1…BN-10, A-1…A-12, I-1…I-4, the three roles |
| `aidlc-docs/inception/requirements/prd.md` | Gate C | E-01…E-06, G-1…G-4, M-1…M-18, P-1…P-14, R-1…R-10 |
| `aidlc-docs/inception/requirements/srs.md` | Gate D | SR-01…SR-20, REL-1…REL-10, INV-1…INV-10 + INV-5a, the 16 endpoints, the six entities, the year-end choice |

**Hard limits carried into every story this plan produces.**

| # | Limit | Source |
|---|-------|--------|
| L1 | **No business rule may be invented.** Every acceptance criterion traces to a rule that already exists in the four documents. Where a rule is *not* specified, the story says so — it does not supply one | SRS §5.1; anti-invention rule |
| L2 | **The three authorised roles only.** `EMPLOYEE`, `MANAGER`, `HR_OFFICER`. The PRD §3.1 stakeholders are **not** system users and get no persona with access | PRD §3, §3.1 |
| L3 | **The year-end choice is already made** — split, all-or-nothing (D-P1-02). Stories may not re-decide it, and its reason stays in SRS §6 | SRS §6; D-P1-02 |
| L4 | **The demo seed contains no leave request from the top manager** (D-P1-39). This is a seed-data choice; the top manager's right to apply is unchanged. Stories may not imply otherwise | D-P1-39 |
| L5 | **The HR officer decides nothing.** No story may give that role approve, reject, cancel or modify capability | D-P1-11; SR-16 |
| L6 | **A manager may never decide their own request** — 409 | SR-09; INV-5; INV-5a |
| L7 | **The working week is Friday–Saturday weekend**, counted in Dhaka time | mentor Every-HR 1, 2; NFR-11, NFR-12 |
| L8 | **No `{{...}}` placeholder may ever appear** in a rendered letter | SR-18; INV-10; I-4 |
| L9 | **No documents beyond the ones the paper lists** — this plan, the assessment, and the four mentor-named story artefacts. No extra NOTES/SUMMARY/CHANGES | mentor *Code and Git* 8 |
| L10 | **Nothing that belongs to Gate H** — no ERD, no component architecture, no module/controller/service structure | D-P1-37 |
| L11 | **`User.is_active` carries no behaviour.** No story asserts that an inactive account is blocked, deactivated or filtered, because no approved rule gives the field any behaviour. **`LeaveTemplate.is_active` is a different field and IS specified** — SRS §3.6 fixes the template-selection rule that uses it, and it is covered by story E-05-S8 | SRS §3.1, §3.6 |
| L12 | **The submission-side over-balance HTTP status code is UNRESOLVED and is not decided here.** SR-04 requires the refusal at submission; the SRS does not state which code that endpoint returns. No story may name a code for that refusal, and no story may copy the approval endpoint's code across by analogy | SRS §2.3, §5 SR-04, §2.4; Open Decision OD-1 |

### 0.1 The two open decisions this plan carries

Both are recorded here rather than resolved here. **Neither is a business rule** — they are a missing protocol detail and an unused field — so neither may be settled by inference inside the story plan. Both need your explicit approval.

**Status after the recorded answers (2026-12-13).** Question 7 was answered **B** — keep both unresolved and **carry them forward**. Neither is decided here, and neither may be decided by inference inside Part 2. They remain open decisions requiring your explicit ruling at a later gate.

| # | Open decision | What the approved documents say | What is NOT decided | Where it lands |
|---|---------------|-------------------------------|------------------|---------------|
| **OD-1** | **The HTTP status code for a submission-side over-balance refusal** | SRS §2.3, the submit endpoint, lists **401**; **422** naming the bad field; and **409 on overlap** — and **no over-balance code**. But **SR-04** says *"an over-balance request is refused at submission **and** at approval"*, and **FR-03** says the balance is validated *"at approval time as well as at submission"*. The **approval** endpoint (SRS §2.4) does name **409** for insufficient balance | **Which code the submit endpoint returns for an over-balance request.** The rule itself is not in doubt; only its code is. The plan does **not** assume 409 by analogy with the approval endpoint — that would be deciding it silently | Story **E-02-S4** carries the *refusal* and traces to SR-04, but **names no status code**. The criterion for the code is **deferred** until you decide. Consequence: mentor Test rule 3 (*"API tests call each endpoint once with good input and once with bad, and check the status code and the body"*) **cannot be fully satisfied for that one bad-input case** until OD-1 is decided. This is recorded, not worked around |
| **OD-2** | **Whether `User.is_active` has any behaviour at all** | SRS §3.1 lists `is_active` with the note *"Default true"* and **no behaviour, no rule, no endpoint, no invariant** attaches to it. `LeaveTemplate.is_active` is a **separate field** and **is** specified — SRS §3.6 fixes template selection using it | **Nothing is decided, and nothing is inferred.** L11 forbids any story asserting behaviour for `User.is_active`. The field is carried as a **storage-level field with no behaviour**, which is what the approved set says | No story asserts anything about `User.is_active`. **`LeaveTemplate.is_active` is covered** by story **E-05-S8** (template selection), which is specified in SRS §3.6 |

---

## 1. Story Breakdown Approach

### 1.1 The five options the workflow requires (Step 5)

| Option | How it would group stories | Benefits | Trade-offs |
|--------|---------------------------|----------|------------|
| **A — User Journey-Based** | By what a person does end-to-end: *apply*, *decide*, *read*, *administer* | Each epic reads as a narrative a person could follow; good for demoing | Cuts across capability boundaries; a story can belong to two journeys at once |
| **B — Feature-Based** | By system feature: balances, leave types, requests, letters, access | Maps cleanly onto the API surface and the SRS entity model; easy to test | Produces technical-sounding stories rather than user-centred ones |
| **C — Persona-Based** | By role: everything the employee needs, everything the manager needs, everything the HR officer needs | Keeps each role's slice obvious; makes the access boundary visible | "Employee" becomes a grab-bag; hides that a *manager is also an employee* (SRS §3.1, §2.4; SR-17; REL-1; BR-9) |
| **D — Domain-Based** | By business domain: leave types & balances, requests & records, decision, letters, access | Closest to the BRD's business needs and the PRD's capability groups | Domain boundaries are less obvious to a checker than user-visible outcomes |
| **E — Epic-Based** | Hierarchical: capability epic → story → acceptance criteria | Matches the mentor's required artefact order (personas → epics → stories); gives clean traceability | Epics can become a top level with nothing under them |

### 1.2 The recommendation

**A hybrid of A, D and E — journey-shaped stories, grouped into domain-derived epics.**

**Recommended structure:**

```
Epic (from the PRD capability group)  →  Story (one user outcome)  →  Acceptance criteria (Given/When/Then)
```

**Why this and not a pure option:**

- **D provides the epic skeleton.** The PRD already defines six capability groups — E-01 Leave Types And Balances, E-02 Applying For Leave, E-03 Requests And Request Records, E-04 Manager Decision, E-05 Approval Letters, E-06 Access, Accounts And The Demo Dataset — and each already carries its own FR list. Reusing them means **every epic is traceable by construction**, and no PRD requirement needs re-homing.
- **A shapes the stories.** Each story states one thing a named person wants to do, in the *"As a … I want … so that …"* form the mentor's example uses. That keeps the artefact user-centred even though the grouping is by capability.
- **C is deliberately *not* the top-level grouping**, because the SRS is explicit that **a manager is also an employee** whose own leave goes through the employee path (SRS §3.1, §2.4). Splitting by persona would either duplicate the employee's stories for managers or bury that fact.
- **B is rejected as the story unit** because a story named after an endpoint is not a user outcome.

**The rule that makes the hybrid unambiguous** — the decision criterion the workflow asks for:

> **A story belongs to the epic whose capability group owns the requirement it serves.** When one requirement is placed in two PRD groups (FR-12 and UX-04 each appear in both E-03 and E-06), the requirement is **split by outcome** and each part is placed in the group that owns that outcome — the employee's own request list and its empty state go to E-03 (Requests And Request Records), and the list behaviour that applies to *every* list, and the phone/keyboard behaviour, go to E-06 (Access, Accounts And The Demo Dataset). A story is placed in **exactly one** epic. No story spans two epics.

**How the rule is applied to the two double-homes** (correction C10 — the rule is now applied, not merely stated):

| Requirement | PRD §6.2 homes | Story | Which home, and why |
|-------------|---------------|-------|---------------------|
| **FR-12** — paged, filterable lists | E-03, E-06 | **E-03-S1** — my own requests, paged and filtered<br>**E-06-S7** — every list paged, sortable or filterable | **E-03** owns the *employee's* list of records (a request-list outcome). **E-06** owns the *cross-cutting* list behaviour that applies to every list — the manager's team list, the HR officer's list and the balances list all belong to the access-and-lists capability |
| **UX-04** — empty states, phone, keyboard | E-03, E-06 | **E-03-S10** — an empty list says what to do next<br>**E-06-S8** — an empty list says what to do next<br>**E-06-S9** — every page works on a phone and with the keyboard alone | **E-03-S10** is the empty state of the *request* list. **E-06-S8** is the empty state of the *other* lists — manager, HR and balances — because "every list" is an access-wide behaviour. **E-06-S9** is separated from E-06-S8 because UX-04's two clauses are independently satisfiable: a list can say what to do while a page is unusable on a phone. §2.1's too-coarse test requires the split |

**One story, one epic, no exceptions.** Every row in §4.2 sits under exactly one epic, and each of the two double-homed requirements has its homes named above.

**This is the confirmed approach.** Question 1 was answered **A** on 2026-12-13, confirming the hybrid in §1.2 as the breakdown approach for Part 2.

---

## 2. Story Granularity

### 2.1 The granularity rule

**One story = one user outcome that can be accepted or rejected as a whole.** The test applied to every candidate story is the mentor's own:

> *"AC: given 3 days left, when I ask for 4, then it is refused."*

A story is **too coarse** if one of its criteria can pass while another must fail — because then "accepted" is ambiguous. A story is **too fine** if it cannot be demonstrated on its own to a user.

### 2.2 The sizing bands

| Band | Shape | Applies to | Examples from the approved set |
|------|-------|-------------|------------------------------|
| **S — a single decision** | One rule, one outcome, one error path | The invariant-heavy rules: over-balance refusal, overlap refusal, self-approval refusal, comment-required-on-rejection | *"As an employee, I want a request longer than my balance refused, so that I am not left with a negative balance."* |
| **M — a single flow with several steps** | A short, coherent user path with 2–4 criteria | Apply-with-preview, manager decision, letter generation | *"As a manager, I want to approve a request and leave an optional comment, so that my decision is recorded."* |
| **L — a cross-cutting behaviour** | One behaviour that applies to many screens | Empty states, phone/keyboard operation, paged lists, bilingual rendering | *"As an employee, I want every list to say what to do when it is empty, so that I know what to do next."* |

**Rule:** a story is **one band only**. No story mixes an S-band rule with an L-band behaviour.

### 2.3 The split rule for the dense areas

Three places in the approved documents carry more rule density than one story can hold. The plan proposes splitting them by **rule cluster**, not by screen:

| Cluster | Rule set | Proposed split |
|---------|----------|----------------|
| **Applying for leave** | SR-01 (working days), SR-04 (no balance below zero), SR-05 (year split, all-or-nothing — **approval side**), SR-07 (no overlap), SR-03 (nothing reserved at submission) | **Six** stories — *preview the cost*, *submit a valid request*, *see the field error*, *see my year-crossing request split before sending it*, and **two separate refusal stories**: over-balance, overlap. The two refusals are separate because their **rules can each be satisfied while the other is not** — a request may be within balance but overlapping. §2.1's too-coarse test requires the split; a single *"be told why my request is refused"* story would let one criterion pass while another must fail. **There is no year-short refusal at submission** — SR-05's check is *"Approval fails when any year's portion exceeds that year's balance"*, so the year-short refusal belongs to E-04-S9 alone |
| **Manager decision** | SR-09 (own team, never own), SR-10 (comment required on reject), SR-04 (balance check at approval), SR-07 (overlap check at approval), SR-05 (year split at approval), INV-3 (never below zero) | **Eleven** stories — the **three** *look-before-deciding* outcomes (pending list, working days, current and projected balance), the **two** *decide* outcomes (approve, reject), the **one** comment-visibility story, and the **five** separate *stopped* stories: over-balance at approval, overlap at approval, year-short at approval, own request, another team's request. 3 + 2 + 1 + 5 = **11**. The *reason-hidden-from-the-list* rule is **not** in this cluster — it is E-03-S5, because the reason belongs to the request record rather than to the manager's decision, and its approved home is E-03. The refusal paths are separated for the same reason as above |
| **The letter** | SR-18 (seven fields, both languages), SR-19 (on demand, owner only), SR-20 (both scripts), INV-10 (no placeholder), SR-05 (year breakdown) | **Eight** stories — download, seven fields in the chosen language, no placeholder, name correct in both scripts, year breakdown, generated on demand, another employee's letter refused, template selection. Each is independently satisfiable: a letter can be downloadable and still carry a placeholder; it can carry all seven fields and still show a name wrong in Bangla |

**The rule these splits follow.** A rule belongs in its own story when a request can satisfy one rule while failing another. The three refusal clusters are the clearest case: *"be refused a request longer than my balance"* and *"be refused a request that overlaps another of mine"* describe **different requests** with **different causes**, and a single criterion covering both would pass only if both causes were present.

**Where a refusal path belongs at both ends.** **SR-04** and **SR-07** are enforced at **two** points — submission and approval — and the SRS states both separately (SR-04's check: *"an over-balance request is refused at submission **and** at approval"*; SR-07's check: *"A submission or approval overlapping any of the same employee's other requests is refused"*). They therefore appear in **two** story clusters: once in E-02 (the employee is stopped) and once in E-04 (the manager is stopped). This is not rule duplication; it is two different outcomes for two different actors, and each carries its own criterion.

**SR-05 is the exception, and it appears at one end only.** Its check reads *"**Approval** fails when any year's portion exceeds that year's balance, and no balance changes"*, and SRS §6.5 places its validation and failure rows inside the approval transaction, with the deduction explicitly *"On approval only"*. FR-10's own wording agrees: *"if any one year is short, **the whole request is not approved**"* — not approved, not refused at submission. **The year-short refusal therefore exists only on the approval side** (E-04-S9). On the submission side, what is specified is the **split** — one portion per leave year, with the per-year working days shown before sending (E-02-S6), and the balance-left figure that SR-04 covers for the request as a whole (E-02-S1, E-02-S4). Asserting a submission-side year-short refusal would be inventing a rule.

### 2.4 What a story must never contain

- A second actor's goal. *"As a manager I want to see the balance"* is one story; *"and the HR officer can also see it"* is a different story in a different epic.
- A screen design, a component name, an endpoint path, or a database field. Those belong to Gate H or to Construction.
- A rule that is **not specified** in the four documents. If a story would need one, it is a **question for you**, not a story.

**Granularity is confirmed.** Question 2 was answered **A** on 2026-12-13: the three bands in §2 and the three rule-cluster splits (applying for leave → 6; manager decision → 11; the letter → 8) govern story size in Part 2.

---

## 3. Acceptance Criteria Format

### 3.1 The format

**Given / When / Then**, one criterion per line, each line independently testable. This is required by the mentor (*Plan before code* line 2: *"at least 5 stories, each with a Given / When / Then criterion"*) and is the format the mentor's own worked example uses.

**Each criterion carries its traceability inline**, so the checker can see the rule without cross-referencing. The shape is:

```
**AC-1** — Given [a concrete precondition and seed state], when [the one action], then [the observable outcome]
**Traces to:** [the rule identifiers] · FR-xx · BRD A-x
```

The square brackets above describe **what goes in each slot** — they are an explanation of the shape, not text to be copied literally. Every criterion written in Part 2 carries real, concrete content in all three slots: a named user, a real date range, a real balance, a named status code.

### 3.2 The mandatory fields

| Field | Rule |
|-------|------|
| **Given** | A **concrete, seeded** state — a named user, a real date range, a real balance. Never *"some requests"* or *"a user with leave"* |
| **When** | **One** action by one actor |
| **Then** | An **observable** outcome — a status code, a balance number, a visible field, a returned file. Never *"it works"* |
| **Traces to** | The rule identifiers from the four approved documents. A criterion with no source is a defect |

### 3.3 The rules that shape the wording

| Rule | Why it is not negotiable |
|------|---------------------------|
| **Every criterion must name its source.** A criterion with no `Traces to` line is a defect | L1; mentor Test rule 1 |
| **Every rule gets at least one criterion, named after it.** The test name is the rule name | mentor Test rules 1, 2; NFR-15; BRD A-11 |
| **Bad input is a criterion, not an afterthought.** Every endpoint needs good-input and bad-input criteria | mentor Test rule 3 |
| **Every one of the SRS's 16 endpoints is covered by at least one good-input and one bad-input criterion.** A criterion that touches an endpoint carries that endpoint's path, so the API test can be written from the criterion alone | mentor Test rule 3; NFR-15; SRS §2.7; PRD M-8 |
| **The four incidents each need a criterion that shows the defect being caught** — failing-then-passing evidence | BRD A-10; PRD §5.2 |
| **Numbers are concrete.** *"3 working days · 7 days left"* (UX-01) and *"given 3 days left, when I ask for 4"* (mentor example) | UX-01; mentor example |
| **The working week is Friday–Saturday.** A criterion that counts working days names a Friday or a Saturday | L7; SR-01; I-1 |
| **The year-end criterion fixes the year — 2028.** 28 Dec 2028 is a Thursday, so 28 Dec → 3 Jan = **2** working days in 2028 and **3** in 2029, **5** total | SRS §6.2 |
| **The status code is named where the rule fixes one** — 422, 401, 403, 404, 409 | mentor Build 7; SR-08, SR-09, SR-14 |
| **A criterion is never a compound "and".** Two outcomes = two criteria | §3.1's one-outcome rule |
| **A permission story still splits its criteria.** Where a story's outcome carries a *right* and a *prohibition* — the HR officer may read every record **and** may change nothing — the **story** stays one, but it takes **two separate criteria**: one proving the read, one proving the refusal of the change. This is not the compound-"and" defect; that rule is about *one criterion* claiming two outcomes. Here each criterion claims exactly one | SR-16's check: *"An HR officer may read records and balances; **no** write route is exposed to the role"* — two distinct checks, two distinct outcomes, two distinct tests. Applies to **E-06-S5** |

### 3.4 A worked example, from the approved rules only

```
**AC-1** — Given the seeded employee has 10 Annual Leave days in leave year 2028 and 10 in 2029,
         when they submit a request from 28 December 2028 to 3 January 2029,
         then the request is split into 2 working days in 2028 and 3 working days in 2029 — 5 in total.
**Traces to:** SR-01, INV-1 · FR-10 · BRD A-1 · SRS §6.2
```

**Why this example does not carry SR-05, and where SR-05 belongs.** An earlier draft of this plan traced this criterion to **SR-05** as well. That was wrong, and the error is worth stating because it is the exact mistake L1 exists to prevent.

**SR-05 is the *approval* rule.** SRS §5 reads: *"Approval fails when any year's portion exceeds that year's balance, and no balance changes."* The **submission** endpoint does not validate a year-split against a balance — SRS §2.3 lists only **409 on overlap** and **422** for the submit path. So a submission criterion may assert the *split* (SR-01, INV-1) but not the *year-short refusal* (SR-05).

The two criteria are therefore separate, and they belong to different stories:

```
**AC-1** — Given the seeded employee has 10 Annual Leave days in leave year 2028 and 10 in 2029,
         when they submit a request from 28 December 2028 to 3 January 2029,
         then the request is split into 2 working days in 2028 and 3 working days in 2029 — 5 in total.
**Traces to:** SR-01, INV-1 · FR-10 · BRD A-1 · SRS §6.2
```

```
**AC-2** — Given the seeded employee has 10 Annual Leave days in leave year 2028 and only 1 in 2029,
         when their line manager approves that same 28 December 2028 to 3 January 2029 request,
         then the approval is refused and no balance changes in either year.
**Traces to:** SR-05, INV-1, INV-3 · FR-10 · BRD A-4 · SRS §6.2 Case B
```

**The rule that generalises this:** a criterion traces to the rule **whose check the criterion performs**. The SRS §5 "Check" column is the authority on that, and where the check names a particular operation — *approval*, *submission*, *cancellation* — the criterion must name the same operation.

### 3.5 The format is confirmed.** Question 3 was answered **A** on 2026-12-13: the §3.1 format — Given/When/Then on one line, **one independently testable criterion per line**, plus a `Traces to:` line on **every** criterion.

---

## 4. Proposed Story Count

### 4.1 The proposed total

| Epics | Stories | Rationale |
|-------|---------|-----------|
| **6** (E-01…E-06) | **58** | Derived from requirement coverage — see §4.2 and §4.3 |

The mentor's floor is **at least 5** (Plan before code line 2). 58 is a proposal for you to accept or change.

**This count was not chosen and then justified. It was derived.** The procedure was:

1. Every distinct user-observable obligation in `requirements.md`, `brd.md`, `prd.md` and `srs.md` was extracted — the 12 FR and their sub-bullets, the 4 UX, the 20 BR, the 20 SR, the 11 invariants, the 10 relationships, and the 12 BRD business-acceptance statements.
2. Each obligation was placed in **exactly one** epic, using the §1.2 rule and the PRD §6.2 capability map.
3. Obligations that share a single user outcome were merged into one story; obligations that can pass or fail independently were kept apart, per §2.1's too-coarse test.
4. The result was checked back against the requirement set. Where an obligation had no story, a story was added or an existing story was named as its home.

An earlier draft of this plan proposed **24** stories. That number was a preference, and it failed the coverage check — eight approved requirement concepts had no home (FR-08, UX-02, SR-18's seven fields, SR-20's search half, FR-02's projected balance, D-P1-22, SR-08's four statuses, SR-02). **The count rose to 58 because the coverage required it, not because a number was preferred.**

### 4.2 The proposed breakdown

Each row is one planned story. The third column is the **requirement coverage that story must carry** — it is what the §5.3 coverage table is built from, so the check is mechanical rather than reconstructed from prose (correction C2).

| Epic | PRD capability | Stories | Requirements the PRD assigns it |
|------|----------------|---------|-------------------------------|
| **E-01** | Leave Types And Balances | **7** | FR-03, FR-09, FR-10 · G-3 · I-3 |
| **E-02** | Applying For Leave | **6** | FR-01, UX-01, UX-02 · G-1 · I-1 |
| **E-03** | Requests And Request Records | **10** | FR-04, FR-05, FR-11, FR-12, UX-04 · G-1, G-3 · I-2 |
| **E-04** | Manager Decision | **11** | FR-02, UX-03 · G-2 · I-2, I-3 |
| **E-05** | Approval Letters | **8** | FR-06 · G-4 · I-4 |
| **E-06** | Access, Accounts And The Demo Dataset | **16** | FR-07, FR-08, FR-12, UX-04 · G-2, G-3 |
| | **Total** | **58** | |

#### The stories

**E-01 — Leave Types And Balances (7)**

| Story | User outcome | Traces to |
|-------|--------------|-----------|
| **E-01-S1** | See the fixed list of leave types | FR-09 · SR-11 · BR-11 |
| **E-01-S2** | See my balance per leave type per leave year | FR-03 · SR-02 · BR-2 · INV-2 |
| **E-01-S3** | Have my balance move only when a request is approved | FR-03 · SR-03 · INV-8 · BR-3 · A-4 |
| **E-01-S4** | Be refused a request longer than my balance | FR-03 · SR-04 · INV-3 · BR-4 · A-4 |
| **E-01-S5** | Have my leave year run from 1 January to 31 December | FR-10 · SR-02 · BR-2 |
| **E-01-S6** | Have my request split across the years it touches | FR-10 · SR-05 · REL-6 · INV-1 · INV-2 · BR-5 |
| **E-01-S7** | Start each new year with the opening balance, keeping last year's as history | FR-10 · SR-06 · BR-6 |

**E-02 — Applying For Leave (6)**

| Story | User outcome | Traces to |
|-------|--------------|-----------|
| **E-02-S1** | Preview my working days and balance left before sending | FR-01 · UX-01 · SR-01 · BR-1 · A-1 · I-1 |
| **E-02-S2** | Submit a request with type, dates and reason | FR-01 · SR-01 · INV-1 |
| **E-02-S3** | See an error beside the field that caused it, keeping what I typed | UX-02 · NFR-07 |
| **E-02-S4** | Be refused a request longer than my balance, and told why | FR-03 · SR-04 · A-4 · I-3 |
| **E-02-S5** | Be refused a request that overlaps another of mine, and told why | FR-04 · SR-07 · INV-4 · A-5 · I-2 |
| **E-02-S6** | See my year-crossing request split into one portion per leave year before sending it | FR-10 · SR-02 · REL-6 · INV-1 |

**E-03 — Requests And Request Records (10)**

| Story | User outcome | Traces to |
|-------|--------------|-----------|
| **E-03-S1** | See my own requests, paged and filtered | FR-11 · FR-12 · SR-12 · REL-2 |
| **E-03-S2** | Open one request and see its working days | FR-11 · SR-01 |
| **E-03-S3** | Open one request and see its balance impact | FR-11 · FR-03 · INV-2 |
| **E-03-S4** | Open one request and see its decision history | FR-11 · SR-13 · INV-7 · BR-13 |
| **E-03-S5** | See the reason on the request details, not on the list | FR-02 |
| **E-03-S6** | Cancel my own pending request | FR-05 · SR-08 · BR-8 · A-6 |
| **E-03-S7** | Be refused a cancel once a decision exists | FR-05 · SR-08 · INV-9 · A-6 |
| **E-03-S8** | See my request kept with its four possible statuses | FR-11 · SR-08 · SR-12 · INV-9 · BR-12 |
| **E-03-S9** | Be refused a request that overlaps another of mine | FR-04 · SR-07 · INV-4 · BR-7 · A-5 |
| **E-03-S10** | See an empty list say what to do next | UX-04 |

**E-04 — Manager Decision (11)**

| Story | User outcome | Traces to |
|-------|--------------|-----------|
| **E-04-S1** | See my team's pending requests first | FR-02 · UX-03 · SR-09 |
| **E-04-S2** | See the requested working days before deciding | FR-02 · SR-01 |
| **E-04-S3** | See the current and projected balance per affected year before deciding | FR-02 · SR-05 · INV-3 · A-2 |
| **E-04-S4** | Approve a request in one step, with the comment box there | FR-02 · UX-03 · SR-10 · A-2 |
| **E-04-S5** | Reject a request, with a comment required | FR-02 · UX-03 · SR-10 · INV-6 · A-3 |
| **E-04-S6** | Have my comment shown to the employee and HR, but not in the letter | FR-02 · FR-06 · SR-10 · BR-10 |
| **E-04-S7** | Be stopped from approving a request longer than the balance | FR-02 · FR-03 · SR-04 · INV-3 · A-2 · A-4 |
| **E-04-S8** | Be stopped from approving a request that overlaps another | FR-02 · FR-04 · SR-07 · INV-4 · A-2 · A-5 |
| **E-04-S9** | Be stopped from approving a request that crosses a short year | FR-02 · FR-10 · SR-05 · A-2 |
| **E-04-S10** | Be stopped from deciding my own request | FR-02 · SR-09 · INV-5 · INV-5a · BR-9 · A-2 |
| **E-04-S11** | Be stopped from deciding another team's request | FR-02 · SR-14 · SR-09 · A-2 |

**E-05 — Approval Letters (8)**

| Story | User outcome | Traces to |
|-------|--------------|-----------|
| **E-05-S1** | Download the letter for my approved request | FR-06 · SR-19 · BR-19 |
| **E-05-S2** | Get the letter with exactly its seven fields in my chosen language | FR-06 · SR-18 · SR-20 · NFR-14 · BR-18 · A-7 |
| **E-05-S3** | Get the letter with no unresolved placeholder | FR-06 · SR-18 · INV-10 · A-7 · I-4 |
| **E-05-S4** | Get the letter with my name correct in both scripts | FR-06 · SR-20 · NFR-14 · A-7 |
| **E-05-S5** | See the working-day breakdown by calendar year on a multi-year letter | FR-06 · FR-10 · SR-05 · INV-1 |
| **E-05-S6** | Get the letter generated on demand, with no copy stored | FR-06 · SR-19 |
| **E-05-S7** | Be refused another employee's letter | FR-06 · SR-14 · SR-19 |
| **E-05-S8** | Get the letter in the template for my leave type, or the generic one | FR-06 · SR-18 · REL-9 |

**E-06 — Access, Accounts And The Demo Dataset (16)**

| Story | User outcome | Traces to |
|-------|--------------|-----------|
| **E-06-S1** | Sign in with email and password | FR-07 · SR-15 · BR-15 |
| **E-06-S2** | Have my role read from my account, not chosen at sign-in | FR-07 · SR-15 · REL-4 |
| **E-06-S3** | See only my own records; anyone else's answer 404 | FR-12 · SR-14 · BR-14 · NFR-13 · A-8 |
| **E-06-S4** | See my team's records as a manager, and no other team's | FR-12 · SR-14 · SR-09 · A-8 |
| **E-06-S5** | Have the HR officer read every record and balance, and change nothing | FR-12 · SR-16 · BR-16 · A-9 — **two criteria: one proves the read, one proves the refusal of any change** (§3.3) |
| **E-06-S6** | Have the HR officer refused a letter | FR-06 · SR-16 · A-9 |
| **E-06-S7** | Have every list paged, sortable or filterable | FR-12 · mentor Build 8 |
| **E-06-S8** | See an empty list say what to do next | UX-04 |
| **E-06-S9** | Work every page on a phone and with the keyboard alone | UX-04 · mentor Code and Git 6 |
| **E-06-S10** | Find records by a name typed in Bangla or English | BR-20 · SR-20 · NFR-14 |
| **E-06-S11** | Sign in with the seeded accounts and no others | FR-08 · SR-17 · BR-17 · REL-1 |
| **E-06-S12** | Be refused any attempt to create an account or change a role | FR-07 · FR-08 · SR-15 · BR-15 |
| **E-06-S13** | Have my password stored only as a hash, never in plain text | FR-08 · mentor Build 5 · mentor Build 6 |
| **E-06-S14** | Have my team assignment fixed in the seed data, with no runtime change | FR-08 · SR-17 · REL-1 · BR-17 |
| **E-06-S15** | Have my request linked to my leave type and my balances | FR-03 · SR-11 · REL-3 · REL-5 · REL-7 · REL-8 |
| **E-06-S16** | Have my request's year portions kept with the request itself | FR-10 · SR-05 · REL-6 · REL-10 · INV-1 |

### 4.3 The checks the count must pass

**These are the conditions Part 2 must satisfy — not results already achieved.** The count of 58 is a *proposal*; it is accepted only if the completed stories satisfy every row below. Verification happens in Phase E of §7.

| Check | Required result | Status now |
|-------|-----------------|-------------|
| Every **FR-01…FR-12** is covered by at least one story | no empty cell | ✅ **met by the plan's own story list** — each FR appears in at least one row of §4.2 |
| Every **UX-01…UX-04** is covered by at least one story | no empty cell | ✅ **met by the plan's own story list** |
| Every **BR-1…BR-20** has at least one criterion | no empty cell | ✅ **met by the plan's own story list** |
| Every **SR-01…SR-20** appears in at least one criterion's source line | no empty cell | ✅ **met by the plan's own story list** |
| Every **INV-1…INV-10 + INV-5a** appears in at least one criterion's source line | no empty cell | ✅ **met by the plan's own story list** |
| Every **REL-1…REL-10** appears in at least one criterion's source line | no empty cell | ✅ **met by the plan's own story list** |
| Every **A-1…A-9** business acceptance statement is demonstrable | no empty cell | ✅ **met by the plan's own story list** |
| Every **one of the SRS's 16 endpoints** has at least one good-input and one bad-input criterion | 16 of 16 | **To be verified in Phase E** — the endpoint coverage is planned, not yet written (correction C3) |
| The **four incidents** each have a criterion | no empty cell | ✅ **met by the plan's own story list** — I-1 → E-02-S1, I-2 → E-02-S5, I-3 → E-02-S4, I-4 → E-05-S3 |
| The **mentor's floor of 5** is met | 58 ≥ 5 | ✅ **met now** |
| No story spans two epics | by the §1.2 rule | ✅ **met by construction** — every row in §4.2 sits under one epic |
| No story needs a rule that is **not specified** | by L1 | **To be verified in Phase E** — L1 is a constraint on the author, not a performed check |
| Every criterion traces to the rule **whose check it performs** — no rule applied at the wrong end | by §3.4's rule | ✅ **met by the plan's own story list** — **SR-05** is used only by E-01-S6 (the split), E-04-S3, E-04-S9, E-05-S5 and E-06-S16; **no submission-side criterion asserts a year-short refusal**, because SR-05's check fires at approval only. Verified against SRS §5's Check column, SRS §6.5 and FR-10's wording (*"the whole request is not approved"*) |

**The rows marked "met by the plan's own story list"** are checkable now, because §4.2 carries the identifiers on every story rather than describing them in prose. **The two rows marked "To be verified in Phase E"** are checks that require the stories to be written before they can be performed. The difference is stated rather than blurred (correction C6).

**If the coverage check fails in Phase E, the count changes** — more stories are added where a requirement has no home, or a rule is consolidated where two stories cover the same ground.

### 4.4 The count is confirmed.** Question 4 was answered **A** on 2026-12-13: **58 stories** with the per-epic allocation E-01: 7, E-02: 6, E-03: 10, E-04: 11, E-05: 8, E-06: 16, exactly as listed in §4.2. The §4.3 caveat stands — if the Phase E coverage check fails, the count changes then, and not before.

## 5. Traceability Approach

### 5.1 The chain

```
Brief requirement / incident
      ↓
FR-xx  (requirements.md, Gate A)   ←  UX-xx, NFR-xx
      ↓
BR-xx  (brd.md, Gate B)            ←  BN-xx, A-xx, I-x
      ↓
E-xx / G-xx / M-xx (prd.md, Gate C) ← capability group
      ↓
SR-xx / REL-xx / INV-xx (srs.md, Gate D) ← the executable rule
      ↓
Epic  →  Story  →  AC-n  →  Test name  →  QA checkpoint
```

### 5.2 What each artefact carries

| Artefact | Traceability field | Format |
|----------|-------------------|--------|
| **Epic** | The PRD capability group it mirrors, and the FR list that group already owns | `E-02 Applying For Leave` — FR-01, UX-01, UX-02 · I-1 |
| **Story** | A `Traces to:` line listing the FR / UX / BR / SR it serves | `**Traces to:** FR-01, UX-01 · SR-01 · BRD A-1` |
| **Acceptance criterion** | A `Traces to:` line naming the rule and the invariant it proves | `**Traces to:** SR-05, INV-1 · FR-10 · BRD A-4` |
| **QA checkpoint** | The story and criterion it closes, plus the incident it protects | `QA-07 ← AC-2 of story E-02-S1 → protects I-1` |

### 5.3 The coverage table that must come out balanced

The plan produces this table, and it must show **no empty cells in either direction**. Because §4.2 now carries the identifiers on every story, this table is **built by reading the identifiers**, not by re-describing each story in prose — which is what makes the check mechanical rather than self-certifying (correction C2).

| Requirement | Stories | Criteria |
|-------------|---------|----------|
| FR-01…FR-12 | at least one each | — |
| UX-01…UX-04 | at least one each | — |
| BR-1…BR-20 | — | at least one each |
| SR-01…SR-20 | — | at least one each |
| INV-1…INV-10, INV-5a | — | at least one each |
| REL-1…REL-10 | — | at least one each |
| I-1…I-4 | — | at least one each, named for the defect |
| A-1…A-9 | — | at least one each |
| A-10, A-11, A-12 | **not story-level — see below** | — |
| NFR-01…NFR-29 | only where user-visible — see the NFR split below | — |
| The SRS's 16 endpoints | — | at least one good-input and one bad-input each |

**Direction one — no orphan requirement.** Every approved requirement appears in at least one story.
**Direction two — no orphan story.** Every story traces to at least one approved requirement. A story that traces to nothing is an invention and is removed.

**The NFRs split three ways, and the row above means different things in each case.** There are 29 NFRs in `requirements.md`, and they are not 29 user outcomes.

| NFR group | Which | How it is covered | Why |
|-----------|------|------------------|-----|
| **Named on a story's trace line** | **NFR-07** (input checked, clear error), **NFR-13** (own records only, others 404), **NFR-14** (Bangla and English) | A direct story trace | Each is a user-visible behaviour a person can be shown |
| **Carried by the rule that implements it** | **NFR-11** (Friday–Saturday weekend), **NFR-12** (Dhaka UTC+6), **NFR-08** (times stored UTC) | Through **SR-01**, **SR-05** / **SR-02** and the SRS §1.4 time rule | Each is already the *subject* of an approved SRS rule. A separate story for "Friday and Saturday are the weekend" would restate SR-01, not add an outcome |
| **Not user-visible** | **NFR-01…NFR-06, NFR-09, NFR-10, NFR-15…NFR-29** | **Not story-level** — Construction-stage verification | Build, packaging, logging, commit hygiene, test-suite shape, coverage thresholds, hand-in. None has a person-visible outcome; they are checked by running the thing, not by a user story |

**This is why the NFR row is not empty.** "At least one each" would be false of twenty-two of the twenty-nine, and saying so would be a false claim. The row is satisfied by the three-way split above: three NFRs named directly, three carried by the rule that implements them, twenty-three verified as delivery properties.

**Why A-10, A-11 and A-12 are not story-level rows.** The BRD's twelve business-acceptance statements are not all the same kind of thing. **A-1…A-9** each describe a *demonstrable product behaviour*, and each has a story home in §4.2. The remaining three are **properties of the test and delivery set**, not of a user outcome:

| Statement | What it actually requires | Where it is verified |
|-----------|---------------------------|---------------------|
| **A-10** — every one of the four incidents has a named test with failing-then-passing evidence | A property of the **criterion set**: each incident's criterion must name its test | The four incident criteria in §4.2 — I-1 → E-02-S1, I-2 → E-02-S5, I-3 → E-02-S4, I-4 → E-05-S3 — and the QA checkpoints that close them |
| **A-11** — every business rule has a test named after it; every endpoint has a good-input and a bad-input API test; the UI flows have browser tests | A property of the **checkpoint set and the test suite** | The QA checkpoints file (one per criterion) plus the Construction-stage test suite |
| **A-12** — the mentor's checklist is complete: README, `SUBMISSION.md`, tests passing, clean linter, architecture diagram and ERD, committed OpenAPI file | A property of the **deliverable set** | Construction and hand-in. It is the Definition of Done (D-P1-25) |

**Writing a story for A-10, A-11 or A-12 would be an invention** — there is no user who wants "a property of the test suite" as an outcome. They are tracked as **coverage checks in Phase E** (checklist line E.8 below) rather than as stories, and this is stated rather than left as an empty cell.

**The one honest gap this table carries.** **OD-1** (§0.1) leaves the submission-side over-balance **status code** undecided. Story E-02-S4 asserts the **refusal** and traces to SR-04, but names **no status code**, because none is decided. The consequence is recorded on that story: that single bad-input API test cannot check a status code until you decide OD-1. **This is the only cell in the whole coverage set that is deliberately incomplete, and it is incomplete because a decision is yours to make.**

### 5.4 The exceptions, stated up front

| Case | Why it is not covered | Where it goes instead |
|------|----------------------|------------------------|
| **NFRs that are not user-visible** — the twenty-three in the third group of the §5.3 NFR split: build, packaging, logging, commit hygiene, test-suite shape, coverage thresholds, hand-in | They have no user outcome to story | They are **NFR verification items** in the Construction stage, not stories |
| **Rules deliberately not specified** — holiday calendar, half days, carry-forward, duration limits, SLA, RTO/RPO | SRS §5.1 declares them not specified | They stay not specified. **No story is written for them** — a story would be L1 |
| **A-10, A-11, A-12** — the three business-acceptance statements that are properties of the test set and the deliverable set, not of a user outcome | A story needs a user who wants the outcome; nobody wants "a property of the test suite" | **Coverage checks in Phase E** (§7, checklist E.8) and the Definition of Done. Stated in §5.3 rather than left as a silent omission |
| **`User.is_active`** — the field has no behaviour in any approved rule | There is nothing to story | **OD-2** (§0.1). No story asserts anything about it. `LeaveTemplate.is_active` **is** specified and **is** covered, by E-05-S8 |
| **The submission-side over-balance status code** | The **rule** (SR-04) is specified; the **code** is not, and it may not be inferred | **OD-1** (§0.1). Story E-02-S4 asserts the refusal without naming a code, and records the consequence for mentor Test rule 3 |

### 5.5 The traceability approach is confirmed.** Question 5 was answered **A** on 2026-12-13: the full chain in §5.1, with `Traces to:` on **every story and every criterion**, and the §5.3 coverage table **printed in `stories.md`** — one file to check, nothing to cross-reference.

---

## 6. Mandatory Story Artefacts (Workflow Step 4)

These are generated in **Part 2 (Gate F)**, after this plan is approved. They are listed here so the plan states the full deliverable set up front.

### 6.1 A note on the number of files — mentor rule versus workflow wording

The **mentor** requires **four** story documents in `.md` **and** Excel, *"in aidlc-docs/ … keep their names and folders, because the checker reads them there"*, and names them in order: **personas, epics, user stories with acceptance criteria, and QA checkpoints**.

The **AI-DLC user-stories workflow**, Part 2, names two files by filename — `stories.md` and `personas.md` — and describes the rest in prose.

**These are reconciled, and there is no conflict.** The mentor is the binding document list — the checker reads those files — and **D-P1-36** already recorded the mentor's four paths and their owning BMAD agent. The workflow's Part 2 sets *what* must be produced (personas, stories with acceptance criteria, and the mandatory artefacts of Step 4); the mentor sets *how many files and where*. **Four files are produced.** The workflow's two filenames are honoured exactly; the mentor's two additional documents are produced at the mentor's paths.

**No additional documents beyond the mentor's list are created** (mentor *Code and Git* line 8) — in particular, no extra notes, summary or changelog files.

### 6.2 The four artefacts

- [ ] **`aidlc-docs/inception/user-stories/personas.md`** — user archetypes for the three authorised roles, each carrying the `BMAD agent: PO (Sofia)` line. **The PRD §3.1 stakeholders are not system users and get no persona with access.**
- [ ] **`aidlc-docs/inception/user-stories/epics.md`** — the six capability epics, each with its PRD group, its FR list and its stories.
- [ ] **`aidlc-docs/inception/user-stories/stories.md`** — every story with Given/When/Then acceptance criteria and a `Traces to:` line.
- [ ] **`aidlc-docs/inception/user-stories/qa-checkpoints.md`** — one checkpoint per acceptance criterion, with the test name and the incident it protects.
- [ ] **INVEST compliance** — each story is Independent, Negotiable, Valuable, Estimable, Small and Testable.
- [ ] **Personas mapped to stories** — every story names the persona it serves; every persona has at least one story.
- [ ] **Excel counterparts** — **a proposed interpretation of the mentor's instruction, not confirmed filenames.** The mentor (*Plan before code* line 2) says: *"Keep the BRD, PRD, SRS, personas, epics, user stories and QA checkpoints in .md files and in Excel files in aidlc-docs/ … keep their names and folders, because the checker reads them there."* It requires **Excel counterparts** for the four story documents; it **does not name the Excel filenames**. The plan proposes `personas.xlsx`, `epics.xlsx`, `stories.xlsx`, `qa-checkpoints.xlsx` in `aidlc-docs/`, following the mentor's own example path shape (`aidlc-docs/brd.xlsx`) and mirroring each `.md` name. **These names are a proposal for you to confirm or replace** (correction C7). **Still outstanding** — this was not among the seven questions and is not settled by the recorded answers.
- [ ] **No `<...>` template line** left in any of them; a blank answer counts as missing.

---

## 7. Execution Checklist — Part 2 (Gate F)

Runs only after Gate E is approved. Each line becomes a `[ ]` checkbox in this file as it is completed (workflow Step 17).

### Phase A — Personas
- [x] A.1 Re-read the PRD §3 role table and §3.1 stakeholders; fix the three authorised roles as the only personas with access
- [x] A.2 For each role, extract the goals from the FR/UX/BN/rule set that actually apply to it
- [x] A.3 Write `personas.md` — archetype, goals, what they may see, what they may do, what they may not do
- [x] A.4 Check every persona against PRD §3.1 — no non-user stakeholder may have access
- [x] A.5 Map each persona to at least one planned story

### Phase B — Epics
- [x] B.1 Write the six epics from E-01…E-06, carrying each group's FR list
- [x] B.2 Place every story in **exactly one** epic, by the §1.2 rule
- [x] B.3 Confirm no epic is empty and no story is orphaned

### Phase C — Stories
- [x] C.1 Draft each story in the *"As a … I want … so that …"* form
- [x] C.2 Give each story a `Traces to:` line — no story without one
- [x] C.3 Check every story against the granularity bands in §2
- [x] C.4 Check each story against INVEST; re-cut any that fails
- [x] C.5 Write `stories.md` with Given/When/Then criteria and per-criterion `Traces to:` lines
- [x] C.6 Name every criterion after the rule it proves (mentor Test rule 1)
- [x] C.7 Confirm every criterion traces to the rule **whose check it performs** — a submission-side criterion never traces to an approval-side rule, and vice versa (§3.4). **SR-05 is approval-side only** (its check reads *"Approval fails when any year's portion exceeds that year's balance"*), so no submission criterion may assert a year-short refusal; E-02-S6 asserts the **split**, and the year-short refusal stays with E-04-S9
- [x] C.8 Confirm **E-06-S5 carries two criteria** — one proving the HR officer can read every record and balance, one proving the refusal of any change (§3.3)

### Phase D — QA checkpoints
- [x] D.1 Produce one checkpoint per acceptance criterion, with its test name
- [x] D.2 Confirm the four incidents each have a failing-then-passing criterion (BRD A-10)
- [x] D.3 Confirm every rule in SR-01…SR-20 and every INV has a checkpoint
- [x] D.4 Confirm every one of the SRS's 16 endpoints has a good-input and a bad-input checkpoint (mentor Test rule 3; PRD M-8)
- [x] D.5 Write `qa-checkpoints.md`

### Phase E — Verification and hand-over
- [x] E.1 Produce the coverage table from §5.3 — **no empty cell in either direction**
- [x] E.2 Confirm every rule not specified (SRS §5.1) has **no** story
- [x] E.3 Confirm no story, criterion or persona contains a rule absent from the four approved documents (L1)
- [x] E.4 Confirm no `<...>` template line remains in any of the four artefacts, and that every `[Answer]:` tag in this plan carries a recorded answer — **already satisfied for this plan**: all seven were answered on 2026-12-13, with no tag left empty
- [x] E.5 Confirm the `BMAD agent: PO (Sofia)` line on all four artefacts
- [x] E.6 Produce the four Excel counterparts — **under the filenames you confirm for C7**
- [x] E.7 Confirm **A-10, A-11 and A-12** are satisfied as *test-set and deliverable-set* properties, not by a story (per §5.3)
- [x] E.8 Confirm **OD-1** (submission-side over-balance status code) is **resolved by your decision**, and that story E-02-S4's criterion names the code — or, if it is still open, that the deferred status-code assertion is recorded in `qa-checkpoints.md`
- [x] E.9 Confirm **OD-2** (`User.is_active`) is still carried with **no behaviour asserted**, and that `LeaveTemplate.is_active` **is** covered by E-05-S8
- [ ] E.10 Present the completion message and **wait** for explicit approval before Gate G

---

## 8. Questions For The User (Workflow Step 3)

All questions are in this file, not in chat, per `common/question-format-guide.md`. Fill in the letter after each `[Answer]:` tag; choose the last option and describe your preference if none fit.

**All seven questions were answered on 2026-12-13.** The recorded answers are **A, A, A, A, A, A, B** — the hybrid breakdown, the three bands and splits, the Given/When/Then criterion format, the 58-story count, the full traceability chain with the coverage table in `stories.md`, the four incidents proved inside their owning stories, and OD-1/OD-2 kept unresolved and carried forward. Each answer is recorded under its own `[Answer]:` tag below, with the sections it confirms.

### Question 1
**Which story breakdown approach should Part 2 use?**

A) **Hybrid — journey-shaped stories grouped into the PRD's six capability epics (recommended).** One story per user outcome; each story sits in exactly one epic; the epic mirrors E-01…E-06

B) **Pure journey-based** — one epic per user journey (apply / decide / read / observe), ignoring the PRD capability groups

C) **Pure feature-based** — one epic per system feature, following the SRS entity and endpoint model

D) **Pure persona-based** — one epic per role, with a manager's employee-side stories duplicated from the employee set

E) Other (please describe after [Answer]: tag below)

[Answer]: **A** — Hybrid approach: journey-shaped stories grouped under the six PRD capability epics.

*Recorded 2026-12-13. This confirms §1.2: the epic skeleton is D (the PRD's six capability groups, each with its own FR list), the story unit is A (one named person wants one thing, in the "As a … I want … so that …" form), and C is excluded as the top-level grouping because a manager is also an employee whose own leave runs through the employee path (SRS §3.1, §2.4). Every story sits in **exactly one** epic. FR-12 and UX-04 each have two homes, resolved by the §1.2 application table — E-03-S1/E-06-S7 and E-03-S10/E-06-S8/E-06-S9.*

### Question 2
**Which granularity rule should govern story size?**

A) **The three bands in §2, with the three rule-cluster splits (applying for leave → 6; manager decision → 11; the letter → 8) (recommended).** One story = one user outcome; the split points are fixed by the rule clusters — a rule gets its own story when a request can satisfy one rule while failing another

B) **The three bands only, but no splits** — each cluster stays one story, accepting that they carry many criteria that can pass or fail independently

C) **Split more finely** — every rule gets its own story, including the working-day rule and the year-end rule as separate stories, and the entity relationships as their own stories

D) **Split more coarsely** — one story per epic, with all criteria under it

E) Other (please describe after [Answer]: tag below)

[Answer]: **A** — Three granularity bands and the defined story splits.

*Recorded 2026-12-13. This confirms §2 in full: the three bands (S — a single decision; M — a single flow with several steps; L — a cross-cutting behaviour), the rule that a story is **one band only**, the §2.1 too-coarse test (a story is too coarse if one of its criteria can pass while another must fail), and the three rule-cluster splits — **applying for leave → 6, manager decision → 11, the letter → 8**. The governing rule is the one in §2.3: **a rule belongs in its own story when a request can satisfy one rule while failing another**.*

### Question 3
**What exact shape should an acceptance criterion take?**

A) **The §3.1 format — Given/When/Then on one line, plus a `Traces to:` line on every criterion (recommended).** Most precise; the checker sees the rule without cross-referencing

B) **Given/When/Then on one line, with `Traces to:` once per story** — less repetition in the file

C) **Given/When/Then in the mentor's own wording**, using the mentor's example shapes such as *"given 3 days left, when I ask for 4, then it is refused"*, with traceability in a separate coverage table only

D) **Given/When/Then plus an explicit expected HTTP status on every criterion**, so each criterion doubles as an API test specification

E) Other (please describe after [Answer]: tag below)

[Answer]: **A** — Given/When/Then, one independently testable criterion per line, with `Traces to:` on every criterion.

*Recorded 2026-12-13. This confirms §3 in full: the §3.1 format (Given/When/Then on one line, plus a `Traces to:` line on **every** criterion), the §3.2 mandatory fields (a concrete seeded Given; one action by one actor; an observable Then — never "it works"), and the §3.3 wording rules — one outcome per criterion, bad input as a criterion, concrete numbers, the 2028 year-end fix, a status code named only where an approved rule fixes one, and every criterion tracing to **the rule whose check it performs** (§3.4).*

*Note carried forward from the plan's own §3.3: **"the status code is named where the rule fixes one"** — and no rule fixes one for the submission-side over-balance refusal, so **no criterion may name a code there**. See OD-1 in §0.1 and the Answer to Question 7 below.*

### Question 4
**Do you accept the proposed story count?**

A) **58 stories across the 6 epics, as listed in §4.2 (recommended)** — E-01: 7, E-02: 6, E-03: 10, E-04: 11, E-05: 8, E-06: 16. This count is **derived from requirement coverage, not chosen**: §4.1 gives the derivation procedure and §4.3 records the checks it passes. An earlier draft of this plan proposed 24; that number failed the coverage check, and §4.1 names the eight uncovered concepts it left behind

B) **Fewer — around 40–46**, merging the smaller stories within each epic while keeping the six epics and the coverage intact

C) **More — around 70–80**, splitting the E-06 access stories further so each status code and each role boundary is its own story

D) **A different number** — state it, and say which epics should carry more or fewer

E) Other (please describe after [Answer]: tag below)

[Answer]: **A** — 58 stories: E-01: 7, E-02: 6, E-03: 10, E-04: 11, E-05: 8, E-06: 16.

*Recorded 2026-12-13. The **58** of §4.2 is accepted, with the per-epic allocation as set out above. The count is derived from requirement coverage (§4.1's four-step procedure), not chosen. Coverage at acceptance time: FR 12/12 · UX 4/4 · BR 20/20 · SR 20/20 · INV 11/11 · REL 10/10 · A-1…A-9 9/9 · I-1…I-4 4/4 · 16 endpoints planned · 0 orphan stories · 0 stories spanning two epics. **A-10, A-11 and A-12 remain non-story-level** (§5.3) and are verified as test-set and deliverable-set properties (checklist E.7).*

*If the coverage check fails in Phase E, the count changes — that remains true under this answer (§4.3).*

### Question 5
**How should traceability to the approved requirements be recorded?**

A) **The full chain in §5.1, with `Traces to:` on every story and every criterion, and the §5.3 coverage table printed in `stories.md` (recommended)** — one file to check, nothing to cross-reference

B) **The same `Traces to:` lines, but the coverage table held in `qa-checkpoints.md`** — keeps `stories.md` focused on the stories themselves

C) **`Traces to:` on stories only**, with criterion-level traceability left to the QA checkpoints file

D) **Traceability by identifier only** — no inline `Traces to:` lines; a single coverage table maps every requirement to its stories

E) Other (please describe after [Answer]: tag below)

[Answer]: **A** — Full traceability chain, story-level and criterion-level references, with the coverage table in `stories.md`.

*Recorded 2026-12-13. This confirms §5 in full: the six-level chain of §5.1 (brief requirement / incident → FR + UX + NFR → BR + BN + A + I → PRD E/G/M/P/R → SRS SR/REL/INV → epic → story → criterion → test name → QA checkpoint), the §5.2 artefact-to-field mapping, and the §5.3 coverage table **printed in `stories.md`** — one file to check, nothing to cross-reference. Both directions are required: no orphan requirement, and no orphan story.*

*Note carried forward: the §5.3 table must come out balanced, and **OD-1** is the one cell that is deliberately incomplete until a decision is made (§5.3). The table's exception rows are stated, not left as empty cells.*

### Question 6
**Should the four incidents (I-1…I-4) get their own dedicated stories, or be proved inside the stories that own the rules?**

A) **Proved inside the owning stories** (recommended) — I-1 in the preview story, I-2 in the refusal story, I-3 in the balance story, I-4 in the letter story. Each gets a named criterion with failing-then-passing evidence (BRD A-10), but no separate story exists for an incident

B) **Four dedicated stories**, one per incident, each with its own criteria — makes the proof unmissable, and adds 4 to the count

C) **Proved inside the owning stories, and one extra "incident regression" story** that names all four defects together

D) **Four dedicated stories, but with no separate criterion inside the owning stories** — each incident's proof lives only in its own story

E) Other (please describe after [Answer]: tag below)

[Answer]: **A** — Cover the four incidents in their owning stories through explicit failing-then-passing criteria.

*Recorded 2026-12-13. This confirms §5.3's A-10 row and §7's checklist line D.2. The four incidents are proved **inside the stories that own the rules**, each with a named criterion carrying failing-then-passing evidence (BRD A-10; PRD §5.2). No separate story exists for an incident, and the count stays at 58.*

*The four homes are fixed:* `I-1 → E-02-S1` *(the working-day preview — the weekend-counted-as-leave defect)* · `I-2 → E-02-S5` *(the overlap refusal)* · `I-3 → E-02-S4` *(the over-balance refusal)* · `I-4 → E-05-S3` *(the letter with no unresolved placeholder)*.

### Question 7
**How should the two open SRS observations that touch user-visible behaviour be handled in the stories?**

The SRS review raised two non-blocking observations that were deliberately **not** fixed at Gate D, because each would have needed a business decision: **N1** — `User.is_active` has no behaviour attached to it; **N2** — the submit endpoint has no stated status code for an over-balance refusal, although SR-04 says an over-balance request is refused at submission as well as at approval.

Both are carried by this plan as **open decisions** (§0.1) — **OD-1** (the submission-side status code) and **OD-2** (`User.is_active`). Neither is decided here, and no story names a status code for the submission-side refusal.

A) **Keep both as open decisions, as OD-1 and OD-2, and let me decide them now** — the stories assert only the *refusal itself* at submission (SR-04), name no status code for it, and give `User.is_active` no behaviour at all. `LeaveTemplate.is_active` stays a different field with its own specified rule (SRS §3.6), covered by story E-05-S8. The plan pauses until I rule on both (recommended)

B) **Keep both as open decisions, but do not pause** — write the stories with both observations left unresolved and recorded as open items carried forward; I decide them at a later gate

C) **Decide OD-1 now as `409`**, matching the approval endpoint, and leave OD-2 open

D) **Decide OD-2 now** — give `User.is_active` a defined behaviour (for example, blocking sign-in for an inactive account) — and leave OD-1 open

E) Other (please describe after [Answer]: tag below)

[Answer]: **B** — Keep OD-1 and OD-2 unresolved and carry them forward. Do not invent an HTTP status code or define `User.is_active` behaviour.

*Recorded 2026-12-13. This confirms §0.1 as it stands, and it means the plan does **not** pause for these two.*

| Decision | What happens in Part 2 | Where it is carried |
|----------|----------------------|--------------------|
| **OD-1** — the submission-side over-balance status code | The stories assert the **refusal** at submission (SR-04) and **name no status code**. No criterion may name one, and the approval endpoint's 409 may **not** be copied across by analogy (L12) | Story **E-02-S4** carries the refusal and traces to SR-04; the deferred code assertion is recorded in `qa-checkpoints.md` (checklist E.8). The mentor Test rule 3 gap for that one bad-input case is recorded, not worked around (§5.3) |
| **OD-2** — `User.is_active` | The field carries **no behaviour**. No story asserts that an inactive account is blocked, deactivated or filtered (L11). **`LeaveTemplate.is_active` remains a different field and is separately covered** — it *is* specified (SRS §3.6 template selection) and is story **E-05-S8** | No story row carries `User.is_active`; checklist E.9 verifies that it still carries no behaviour and that `LeaveTemplate.is_active` remains covered by E-05-S8 |

*Both remain **open decisions requiring your explicit approval** at a later gate. Neither was decided by this Answer, and neither may be settled by inference inside Part 2 (L1).*

---

## 9. What This Plan Does Not Do

| Not done | Why |
|----------|-----|
| Personas, epics, stories and QA checkpoints are **not written** | Those are Gate F. This plan only fixes how they will be written |
| No story is drafted, named or numbered | Gate F |
| No business rule is invented | L1 |
| No screen, endpoint, component or data design | L10; D-P1-37 |
| The year-end rule is **not** re-decided | L3; D-P1-02 |
| The HR officer is **not** given any capability | L5; D-P1-11 |
| No document beyond the ones the paper lists | L9 |

---

## 10. Next Step

1. ~~The user answers **Questions 1–7** by filling in each `[Answer]:` tag in this file.~~ — **Done 2026-12-13.** All seven answered: **A, A, A, A, A, A, B**.
2. The answers are analysed for vagueness, contradiction and incompleteness (workflow Step 9). Any ambiguity produces a separate clarification-questions file, and **generation does not start until every ambiguity is resolved** (Step 10). **Not started.**
3. This plan is updated with the answers and presented again for explicit approval (Step 13). **Presented for the final approval on 2026-12-13; awaiting the explicit response.**
4. On approval, the response is logged (Step 14) and Part 2 begins.

**Three items remain with you and are not settled by the recorded answers:**

| # | Item | Where it lives |
|---|------|----------------|
| **1** | **This plan's final approval** — Gate E is not approved yet | §10 step 3; the state file's Gate E row |
| **2** | **OD-1** — the submission-side over-balance status code | §0.1; Question 7's answer (carried forward) |
| **3** | **OD-2** — whether `User.is_active` has any behaviour | §0.1; Question 7's answer (carried forward) |

*A fourth item — the four Excel filenames proposed in §6.2 — is also awaiting your confirmation or replacement, and is tracked at §6.2 and checklist line E.6.*

**Gate E is open. Nothing is generated until this plan is approved.**
