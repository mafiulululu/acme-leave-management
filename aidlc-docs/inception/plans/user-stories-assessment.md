# User Stories Assessment

**Project:** Project 1 — Leave Management (Acme Textiles)
**Stage:** Inception — User Stories, Part 1 (Gate E — Story Plan)
**Date:** 2026-12-13
**Rule source:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/inception/user-stories.md` Step 1 (MANDATORY) and `core-workflow.md` §User Stories

---

## Request Analysis

- **Original Request:** Build the leave-management system for Acme Textiles — a garment factory with 120 employees, eight line managers and one HR officer — replacing a Friday spreadsheet transcription, and fixing the four recorded incidents (weekend counted as leave; overlapping requests approved; four days approved with three left; a letter issued as *"Dear {{name}}"*).
- **User Impact:** **Direct.** Every feature in scope is exercised by a human through a screen or an API: an employee applies, a manager decides, the HR officer reads. Nothing in the approved scope is an internal-only change.
- **Complexity Level:** **Complex.** The approved SRS carries 20 executable business rules (SR-01…SR-20), 10 relationships (REL-1…REL-10), 11 invariants (INV-1…INV-10 plus INV-5a), 16 API endpoints, six logical entities, four roles' worth of access boundary, and a calendar-sensitive year-end rule with a worked 2028 example.
- **Stakeholders:** The three authorised system roles — `EMPLOYEE`, `MANAGER`, `HR_OFFICER` (PRD §3) — plus the trainer as checker, and the mentor whose instructions define the deliverable set and the test rules.

---

## Assessment Criteria Met

- [x] **High Priority: New user-facing features** — the entire product is new. FR-01…FR-12 (Requirements §4) describe user-facing capability that does not exist yet.
- [x] **High Priority: Changes affecting user workflows** — the request replaces a paper slip and a manual Friday spreadsheet transcription with an interactive workflow (BRD §2, §3).
- [x] **High Priority: Multiple user types involved** — three authorised roles with materially different rights, plus non-user stakeholders (PRD §3.1) who must *not* acquire accounts.
- [x] **High Priority: Complex business requirements with acceptance-criteria needs** — 20 business rules, each of which the mentor's Test rule 1 requires to carry at least one named test. Stories with Given/When/Then criteria are the vehicle for those.
- [x] **High Priority: Cross-functional team collaboration required** — the mentor requires personas, epics, stories and QA checkpoints as four separate artefacts written by one BMAD agent and read by a checker.
- [x] **Medium Priority — Complexity factors present:** business logic is complex and multi-scenario (SR-05 all-or-nothing year-end splitting); changes span multiple user touchpoints (apply → preview → decide → letter); requirements have ambiguity that stories would clarify (the open N1–N5 observations and the §10 open items); the change has significant business impact and risk (all four incidents are the product's proof, per PRD §5.2).

### Benefits Expected

| Benefit | Basis |
|---------|-------|
| Every acceptance criterion becomes a **named test** | mentor Test rule 1; NFR-15; the mentor's own example *"AC: given 3 days left, when I ask for 4, then it is refused. QA: 3 passes, 4 fails."* |
| The four incidents become **provably closed** | PRD §5.2 makes M-1…M-4 the success measures; stories are how each incident's fix is demonstrated |
| The **role boundary** becomes checkable — 404 for others' records, 403 for a wrong role, 409 for self-approval | mentor Every-HR line 3; NFR-13; SR-09, SR-14, SR-16 |
| The **"You decide" year-end rule** becomes testable against a fixed calendar year | SRS §6.2 — 2028 gives 2 working days in 2028 and 3 in 2029, total 5 |
| **Shared understanding** between the writer, the builder and the checker | PRD §5.4, BRD §11 |
| Acceptance criteria become the **QA checkpoint** set | mentor Test rule 6 — the checkpoints become the regression suite |

---

## Decision

**Execute User Stories:** **Yes.**

**Reasoning:** This request meets **six** of the six High Priority indicators and every applicable Medium Priority complexity factor. It is the opposite of the skip case — it is not pure refactoring, not an isolated bug fix, not infrastructure, not developer tooling and not documentation-only. It is a new, multi-role, rule-heavy product where the mentor's Test rules, the PRD's success measures and the four incidents all depend on acceptance criteria existing in a testable form. The AI-DLC core workflow's default rule applies: *"When in doubt, include user stories AND ask clarifying questions."*

**The four approved documents are the source of truth.** Requirements (`requirements.md`), BRD (`brd.md`), PRD (`prd.md`) and SRS (`srs.md`) were each approved at their own gate — Gates A, B, C and D on 2026-12-13 — and every story, epic, persona and QA checkpoint must trace back to them. **No business rule may be introduced that is not already stated in those documents.**

---

## Expected Outcomes

- A **story plan** that fixes the breakdown approach, granularity, acceptance-criteria format, proposed story count and traceability method — approved at Gate E before a single story is written.
- **Personas** for the three authorised roles that keep the PRD §3.1 distinction intact — stakeholders who are not system users must **not** acquire personas with access.
- **Epics** that mirror the PRD's six capability groups (E-01…E-06) unless the user directs otherwise.
- **User stories** that satisfy INVEST, each with Given/When/Then acceptance criteria, in the mentor's required `aidlc-docs/inception/user-stories/stories.md`.
- **QA checkpoints** in `aidlc-docs/inception/user-stories/qa-checkpoints.md` that become the one-command regression suite.
- A **traceability chain** from each story back to the FR / UX / NFR / BR / SR it serves, so no approved requirement is left without a story and no story exists without an approved requirement behind it.

---

## Constraints Carried Into the Story Plan

| Constraint | Source |
|------------|--------|
| **At least 5 stories**, each with a Given/When/Then criterion | mentor *Plan before code* line 2 |
| Each business document carries the `BMAD agent:` line and the agent's name | mentor *Plan before code* line 3 |
| No `<...>` template line may remain; a blank answer counts as missing | mentor *Plan before code* line 3; *Hand in* checklist |
| **No additional documents** beyond the ones the paper lists | mentor *Code and Git* line 8 |
| `.md` **and** Excel counterparts in `aidlc-docs/` | mentor *Plan before code* line 2 |
| The three authorised roles stay distinct from other stakeholders | PRD §3, §3.1; BRD §3 |
| The **"You decide" year-end choice and its reason** already live in the SRS and may not be re-decided | SRS §6; D-P1-02 |
| The demo seed contains **no leave request from the top manager** — a seed-data choice, not a restriction | D-P1-39 |
| Every question is asked in a **file**, never in chat, using the `[Answer]:` tag format | `common/question-format-guide.md` |

---

## A Note On The Number Of Story Files

The **mentor** requires **four** story documents — personas, epics, user stories with acceptance criteria, and QA checkpoints — in `.md` **and** Excel, kept at their names and folders *"because the checker reads them there"*.

The **AI-DLC user-stories workflow**, Part 2, names two of them by filename (`stories.md`, `personas.md`) and describes the rest in prose.

**No conflict exists.** The mentor is the binding document list; D-P1-36 already recorded the mentor's four paths and their owning BMAD agent (PO — Sofia). **Four files are produced.** The workflow's two filenames are honoured exactly; the mentor's two further documents are produced at the mentor's paths. No file outside the mentor's list is created (mentor *Code and Git* line 8).
