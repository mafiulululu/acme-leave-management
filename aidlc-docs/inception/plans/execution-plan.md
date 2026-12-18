# Execution Plan

**Project 1 — Leave Management (Acme Textiles)**
**Stage:** Inception — Workflow Planning (Gate G)
**Created:** 2026-12-15
**Author:** Architect (Winston) / PO (Sofia)
**Status:** AWAITING USER APPROVAL — Gate G has not closed

---

## Detailed Analysis Summary

### Transformation Scope

**Not applicable — this is a greenfield project.** `aidlc-docs/aidlc-state.md` records `Brownfield: false` and `Reverse Engineering Needed: No`. There is no existing code, no build system and no project structure. The Reverse Engineering stage was correctly skipped at Workspace Detection, and there is no brownfield transformation scope, no related-component identification, no component relationship graph and no package change sequence to analyse. Steps 2.1, 2.3 and 5 of `workflow-planning.md` are **brownfield-only** and do not apply.

What does apply is the **greenfield build scope**, fixed by the approved documents and the three source files:

| Aspect | Fixed value | Source |
|--------|-------------|--------|
| Project type | **Greenfield** — new system for one factory | `aidlc-state.md` § Workspace State |
| Back end | **NestJS (Node.js)** in `api/` | **D-P1-01** |
| Web front end | **React (Next.js)** in `web/` | **D-P1-01** |
| UI tests | **Playwright** in `e2e/` | **D-P1-01**; mentor Test rule 4 |
| Database | **PostgreSQL**, with the five reasons in SRS §1.2 | SRS §1; mentor Build line 2 |
| Run locally | **Docker Compose** — one command, `docker compose up` | **D-P1-31**; mentor Build line 4 |
| Capabilities in scope | **6** — E-01…E-06 (PRD §6) | PRD §6 |
| Stories in scope | **58** across the 6 capabilities | Gate E plan; `epics.md` |
| Acceptance criteria | **261**, each with one QA checkpoint | Gate F, approved 2026-12-15 |
| API endpoints | **16** (1 auth + 8 employee + 4 manager + 3 HR) | SRS §2.7 |
| Logical entities | **6** — User, LeaveType, LeaveRequest, LeaveBalance, LeaveRequestYearSplit, LeaveTemplate | SRS §3 |

### Change Impact Assessment

This is a **new system**, so "change" here means "what the build must cover", assessed against the approved requirements.

#### Impact Areas

| # | Impact area | Assessment |
|---|-------------|------------|
| 1 | **User-facing changes** | **Yes — and substantial.** Three authorised roles (Employee, Line Manager, HR Officer) each get their own screens. FR-01…FR-12 and UX-01…UX-04 define a leave request form with a live working-days-and-balance preview, a manager decision view with the comment box in place, an approval-letter PDF, and a record list that is paged and filterable. The four incidents in the brief are the user's definition of done. |
| 2 | **Structural changes** | **Yes — but that structure is the Application Design stage's output, not this plan's.** The component/service/module boundaries, the ERD and the architecture diagram are explicitly excluded from the SRS by **D-P1-37** and belong to Gate H. The only structural facts fixed so far are the three-folder repository shape (`api/`, `web/`, `e2e/`) and the container topology from **D-P1-01** and **D-P1-31**. |
| 3 | **Data model changes** | **Yes.** Six entities, four of which carry real invariants: `LeaveBalance` never below zero and moves only on approval (SR-02, SR-03), `LeaveRequest` holds its decision history and is never deleted (SR-01, SR-12, D-P1-24), `LeaveRequestYearSplit` splits a request across calendar years (SR-05), `LeaveTemplate` carries the bilingual letter template (SR-17). The schema is created by **migrations** and loaded with **invented seed data** so the app is tryable at once (mentor Build line 3). |
| 4 | **API changes** | **Yes — 16 endpoints, all new.** 1 authentication, 8 employee, 4 manager, 3 HR officer. Every route is checked on the server, deny by default (SECURITY-06, SECURITY-08). Object-level access answers **404, never 403** (NFR-13, BR-14). Eight error shapes are in play: 401, 403, 404, 409, 422 plus the specific cases — **409** for overlap (FR-04), for submission-side over-balance (**D-P1-40**) and for approval-side over-balance (SR-04), and **401** for an inactive account (**D-P1-41**). The OpenAPI document is committed and must match every endpoint. |
| 5 | **NFR impact** | **Yes — 29 NFRs**, plus three enabled extension baselines (**D-P1-03**, **D-P1-04**, **D-P1-05**). But the NFR *positions* are already decided and unusually quiet: **no** performance target (D-P1-23), **no** availability, RTO or RPO target (D-P1-26), **no** production-readiness claim (D-P1-25), and **no** production deployment (D-P1-27, D-P1-28, D-P1-31, D-P1-32). Quality is judged against the **functional** requirements and the mentor's own thresholds: **API 80%, web 65%** coverage, complexity ≤ 15 per function, under 5% duplication, no linter rule switched off. |

#### Application Layer Impact

| Aspect | Assessment |
|--------|------------|
| **Code changes** | All new. NestJS modules for auth, leave types, balances, requests, working-day/year-split computation, manager decisions, letter generation (PDF), HR read surfaces; Next.js pages for the three roles; a shared working-day calculation, because the mentor's rule is that the count is computed by **one rule wherever it is displayed** (SRS §2.3). |
| **Dependencies** | NestJS, Next.js, React, a PostgreSQL driver, a migration tool, a PDF library, a test runner, and **`fast-check`** for property-based testing (PBT-09 names `fast-check` for the TypeScript stack). All packages must carry no known high or critical security holes, and the lock file must be committed (mentor Code and Git line 7; NFR-22). |
| **Configuration** | `.env.example` committed with **every** setting; `.env`, passwords, keys and tokens **never** committed (NFR-05). Rate limiting on the sign-in endpoint (SECURITY-11). A `.dockerignore` beside **each** Dockerfile, covering `.git` and `.env` (NFR-10). |
| **Testing** | 261 QA checkpoints become the **regression suite** (mentor Test rule 6). Every acceptance criterion and edge case gets a test **named after it**. Unit tests per business rule, away from the database and network. API tests: each endpoint once with good input and once with bad, checking **status code and body**. UI tests in a real browser in `e2e/`. Property-based tests **complement** the example-based ones and never replace them (PBT-10). |

#### Infrastructure Layer Impact

| Aspect | Assessment |
|--------|------------|
| **Deployment model** | **Multi-container Docker Compose** for the local demo environment (**D-P1-31**). Kubernetes, clusters, registries and cloud regions are **out of scope**. |
| **Networking** | Compose service ports opened narrowly; **no `0.0.0.0/0` on the database** (SECURITY-07). TLS in transit (SECURITY-01). |
| **Storage** | One PostgreSQL container with **volume persistence**, automated backups, a retention policy and a documented validation process (RESILIENCY-12). |
| **Migrations** | The schema is created by **migrations** with **invented seed data** so the app is tryable at once (NFR-03; mentor Build line 3). Per **D-P1-29**, migrations **must include reversal scripts where reversal is technically safe and applicable, and those scripts must be tested**; for **destructive or non-reversible data changes**, a **backup-and-restore recovery procedure** is documented instead. The project does **not** claim every migration can be safely reversed. Code reverts by Git reversion (D-P1-29). |
| **Scaling** | **No auto-scaling** — one instance of each service, no cluster (D-P1-31, RESILIENCY-09). The practical expression is container resource limits and documented upstream limits. |

#### Operations Layer Impact

| Aspect | Assessment |
|--------|------------|
| **Monitoring** | Structured logs with timestamp, correlation ID, level and message; **never** passwords, tokens or personal data (SECURITY-03, NFR-09). Metrics and a dashboard definition for the three Compose services (RESILIENCY-05). Distributed tracing is **N/A** — the architecture is not multi-service. |
| **Logging** | Structured; correlation IDs carry a request across the stack. |
| **Alerting** | Alarms for database backup failure and error-rate degradation (RESILIENCY-07); security events — login failure, access denied — generate alerts (SECURITY-14). **No** production alerting, no PagerDuty, no on-call (D-P1-33). |
| **Deployment** | GitHub Actions: install → lint → test → build, plus the Playwright `e2e/` suite. **Validation only** — no production deployment, no deployment credentials, no production infrastructure (D-P1-28, D-P1-30). |

### Risk Assessment

| Dimension | Assessment | Basis |
|-----------|------------|-------|
| **Risk level** | **Medium** | A new system with a well-specified, fully-traced scope, but 261 acceptance criteria, 16 endpoints and a bilingual PDF artefact. The scope is not ambiguous; the volume is real. |
| **Rollback complexity** | **Moderate** | Code reverts by Git reversion; safe migrations have tested reversal scripts; destructive changes use a backup-and-restore runbook (**D-P1-29**). The rollback procedure is recorded in `aidlc-state.md` (§ Rollback Procedure). |
| **Testing complexity** | **Complex** | 261 named example-based tests, plus property-based testing on the balance invariant, overlap, working-day count and year-split (PBT-01…PBT-10, full enforcement per D-P1-05), plus 32 API good/bad pairs and a Playwright suite. |
| **Scope risk** | **Low** | 58 stories, 261 criteria and 266 QA checkpoints, each traced to an approved FR/UX/NFR/SR/BR/INV, with an open-question discipline that has held since Gate A. No orphan requirement and no invented rule. |
| **Delivery risk** | **Medium** | The PRD §10.1 cut order exists for this reason. If time runs short, the order is fixed in the approved PRD and is not re-opened here. |
| **Biggest single risk** | **The four incidents.** They are the user's own definition of success (PRD §5.2), and each is proved by a story inside its owning capability. A build that passes its tests but reproduces any of them has failed. |

### Extension Rule Compliance

All three extensions were opted into at Requirements Analysis and are enforced. Their applicability was assessed there and is recorded in `aidlc-state.md`; this plan does not change any of it.

| Extension | Status at this stage | Bearing on the plan |
|-----------|---------------------|--------------------|
| **Security Baseline** (SECURITY-01…15) | **Applicable — 14, with SECURITY-02 N/A** (no load balancer, API gateway or CDN) | Binds every Construction and Code Generation step: deny-by-default authorisation, object-level 404, server-side validation, no stack traces, rate limiting on sign-in, hashed passwords, no default credentials, fail-closed error handling |
| **Resiliency Baseline** (RESILIENCY-01…15) | **Directional design-time guidance** per D-P1-04 condition (a) — RESILIENCY-08 N/A (no cloud region, D-P1-32) | Steers Application Design and Construction: structured logging, fail-closed errors, the manual rollback runbook, the lightweight incident/COE process, health checks, dependency timeouts, backups and restore, and the limited local resiliency test scenarios |
| **Property-Based Testing** (PBT-01…10) | **Full enforcement — all ten applicable** (D-P1-05) | Binds Functional Design (PBT-01 property identification), NFR Requirements (PBT-09 → `fast-check`), Code Generation (PBT-02…PBT-07) and Build and Test (PBT-08 shrinking, seed, CI). PBT-10 holds: it complements, never replaces, the named example-based tests |

**Non-compliance found at this stage: none.** No extension rule is violated by this plan, and no extension rule is widened by it.

---

## Workflow Visualization

```mermaid
flowchart TD
    Start(["User Request"])

    subgraph INCEPTION["INCEPTION PHASE"]
        WD["Workspace Detection<br/><b>COMPLETED</b>"]
        RE["Reverse Engineering<br/><b>SKIP</b>"]
        RA["Requirements Analysis<br/><b>COMPLETED</b>"]
        US["User Stories<br/><b>COMPLETED</b>"]
        WP["Workflow Planning<br/><b>COMPLETED</b>"]
        AD["Application Design<br/><b>EXECUTE</b>"]
        UG["Units Generation<br/><b>EXECUTE</b>"]
    end

    subgraph CONSTRUCTION["CONSTRUCTION PHASE"]
        FD["Functional Design<br/><b>EXECUTE</b>"]
        NFRA["NFR Requirements<br/><b>EXECUTE</b>"]
        NFRD["NFR Design<br/><b>EXECUTE</b>"]
        ID["Infrastructure Design<br/><b>EXECUTE</b>"]
        CG["Code Generation<br/><b>EXECUTE</b>"]
        BT["Build and Test<br/><b>EXECUTE</b>"]
    end

    subgraph OPERATIONS["OPERATIONS PHASE"]
        OPS["Operations<br/><b>PLACEHOLDER</b>"]
    end

    Start --> WD
    WD --> RA
    RA --> US
    US --> WP
    WP --> AD
    AD --> UG
    UG --> FD
    FD --> NFRA
    NFRA --> NFRD
    NFRD --> ID
    ID --> CG
    CG --> BT
    BT --> End(["Complete"])

    style WD fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style RA fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style US fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style WP fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style AD fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style UG fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style FD fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style NFRA fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style NFRD fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style ID fill:#FFA726,stroke:#E65100,stroke-width:3px,stroke-dasharray: 5 5,color:#000
    style CG fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style BT fill:#4CAF50,stroke:#1B5E20,stroke-width:3px,color:#fff
    style RE fill:#BDBDBD,stroke:#424242,stroke-width:2px,stroke-dasharray: 5 5,color:#000
    style Start fill:#CE93D8,stroke:#6A1B9A,stroke-width:3px,color:#000
    style End fill:#CE93D8,stroke:#6A1B9A,stroke-width:3px,color:#000

    linkStyle default stroke:#333,stroke-width:2px
```

**Text alternative** — for readers whose viewer cannot render Mermaid:

```
Phase 1: INCEPTION
- Stage 1: Workspace Detection  (COMPLETED)
- Stage 2: Reverse Engineering   (SKIP — greenfield, no existing code)
- Stage 3: Requirements Analysis (COMPLETED — Gates A, B, C, D approved 2026-12-13)
- Stage 4: User Stories          (COMPLETED — Gate E 2026-12-13, Gate F 2026-12-15)
- Stage 5: Workflow Planning     (COMPLETED — this plan, Gate G)
- Stage 6: Application Design    (EXECUTE)
- Stage 7: Units Generation      (EXECUTE)

Phase 2: CONSTRUCTION
- Stage 8:  Functional Design       (EXECUTE — per unit)
- Stage 9:  NFR Requirements        (EXECUTE — per unit)
- Stage 10: NFR Design              (EXECUTE — per unit)
- Stage 11: Infrastructure Design   (EXECUTE — per unit)
- Stage 12: Code Generation         (EXECUTE — per unit, always)
- Stage 13: Build and Test          (EXECUTE — always)

Phase 3: OPERATIONS
- Stage 14: Operations               (PLACEHOLDER — future expansion)
```

---

## Phases to Execute

### 🔵 INCEPTION PHASE

- [x] Workspace Detection (COMPLETED — 2026-12-11)
- [x] Reverse Engineering (SKIPPED — greenfield; `Brownfield: false`)
- [x] Requirements Analysis (COMPLETED — Gates A, B, C, D all approved 2026-12-13)
- [x] User Stories (COMPLETED — Gate E approved 2026-12-13; Gate F approved 2026-12-15)
- [x] Execution Plan (IN PROGRESS — this document; Gate G)
- [ ] Application Design — **EXECUTE**
  - **Rationale:** All four of `workflow-planning.md` Step 3.2's EXECUTE conditions hold. **New components and services are needed** — 16 endpoints across four role groups, six entities, a shared working-day and year-split calculation, and a PDF generation path; nothing of this exists. **Component methods and business rules need definition** — the SRS fixes the rules (SR-01…SR-20) but not the method signatures or the service boundaries that invoke them. **A service layer is required** — role-scoped authorisation, object-level 404 enforcement, and the shared balance computation are orchestration concerns, not endpoint code. **Component dependencies need clarification** — the balance, the request record and the letter template interact in ways that are not yet written down. The mentor's *Plan before code* rule 4 also requires the **architecture diagram** and the **ERD**, both of which belong to this stage by **D-P1-37** and are the direct output of it. `application-design.md` Step 3's four mandatory artefacts — `components.md`, `component-methods.md`, `services.md`, `component-dependency.md` — plus the consolidating `application-design.md` all apply.
- [ ] Units Generation — **EXECUTE**
  - **Rationale:** Step 3.3's EXECUTE conditions hold. **New data models or schemas** — six entities and their relationships are specified but the migration shapes and the seed-data structure are not yet modelled. **API changes or new endpoints** — all 16 are new. **Complex algorithms or business logic** — the working-day count (Friday–Saturday weekend), the year-split across calendar years, the overlap rule and the balance invariant are exactly the kind of logic that benefits from an explicit unit boundary. **Multiple packages require changes** — `api/`, `web/` and `e2e/` are three distinct parts (D-P1-01). The prerequisite is also met: `units-generation.md` lists *Application Design stage REQUIRED* as a prerequisite, and Application Design executes immediately before it. The stage's three mandatory artefacts — `unit-of-work.md`, `unit-of-work-dependency.md` and `unit-of-work-story-map.md` — will map all 58 stories onto units with no story left unassigned.

### 🟢 CONSTRUCTION PHASE

- [ ] Functional Design — **EXECUTE**
  - **Rationale:** Per-unit, and the per-unit model is exactly what Units Generation produces. This is where the 20 SR rules, the four REL relationships and the ten INV invariants become executable domain models and validation logic. PBT-01 binds here — the properties to be tested are identified during design, not after.
- [ ] NFR Requirements — **EXECUTE**
  - **Rationale:** Per-unit. PBT-09 binds here, and it is where `fast-check` is recorded as the property-based testing framework choice — in the **new `tech-stack-decisions.md` artefact** at `aidlc-docs/construction/{unit-name}/nfr-requirements/tech-stack-decisions.md`, as PBT-09 itself requires: *"the selection is recorded in the tech stack decisions"*. **The approved SRS is not modified to carry it.** The mentor's Build line 2 obliges the **database choice and its reason** to be written into the SRS — already satisfied at SRS §1.1 and §1.2 — and says nothing about the test framework. The framework choice is already fixed by D-P1-01 (TypeScript) plus PBT-09's own language table, so it is not a new open question; the runner itself (Jest or Vitest) remains a Construction-stage implementation detail. The 29 NFRs are already specified, so this stage is largely a confirmation and a per-unit allocation rather than an invention. Note the recorded positions: **no** performance target (D-P1-23) and **no** availability/RTO/RPO target (D-P1-26) — this stage must not invent either.
- [ ] NFR Design — **EXECUTE**
  - **Rationale:** Per-unit, and it follows NFR Requirements. It is where the NFR patterns are written into the design and where the enabled extension baselines are given their concrete form — the security controls, the structured-logging and correlation-ID scheme, the fail-closed error handling (SECURITY-15), and the health-check and backup-restore designs (RESILIENCY-05, RESILIENCY-06, RESILIENCY-12, RESILIENCY-13).
- [ ] Infrastructure Design — **EXECUTE**
  - **Rationale:** Per-unit, and there is real infrastructure to design even though it is a local Compose topology: the three-container Compose file, the migration strategy, the PostgreSQL volume and backup/restore design (RESILIENCY-12, RESILIENCY-13), the narrow port exposure (SECURITY-07), the health checks (RESILIENCY-06), and the CI/CD validation pipeline (D-P1-28, D-P1-30). It is not skipped, because the alternative would be to leave the container topology, the persistence model and the pipeline implicit.
- [ ] Code Generation — **EXECUTE (ALWAYS)**
  - **Rationale:** Implementation planning and code generation needed. This is where the 261 named example-based tests, the property-based tests (PBT-02…PBT-07) and the 32 API good/bad pairs are written, and where the OpenAPI document is generated to match every endpoint.
- [ ] Build and Test — **EXECUTE (ALWAYS)**
  - **Rationale:** Build, test and verification needed. The 261 QA checkpoints become the regression suite run by **one command** before each push (mentor Test rule 6). Coverage must reach **API 80%, web 65%** (mentor Test rule 8). PBT-08 binds here — shrinking enabled, the seed logged on failure, property-based tests in CI.

### 🟡 OPERATIONS PHASE

- [ ] Operations — **PLACEHOLDER**
  - **Rationale:** The AI-DLC rules file defines this stage as a placeholder for future deployment and monitoring workflows. **No production deployment exists** (D-P1-27, D-P1-28, D-P1-31, D-P1-32), no on-call, no PagerDuty, no production alerting (D-P1-33), and **no production-readiness claim is made** (D-P1-25). Nothing in this project may be added to it.

---

## Package Change Sequence

**Not applicable.** This is a greenfield project with no existing packages to change in sequence, and `workflow-planning.md` Step 5 and the Package Change Sequence section are both brownfield-only.

**No approved decision fixes a build order for the three parts.** D-P1-01 fixes the **folder layout** — `api/`, `web/`, `e2e/` — and its recorded consequences derive the `SUBMISSION.md` `parts` block, the OpenAPI document's location and the `.dockerignore` placement. It does **not** fix an order, and no other approved document states one.

The order that will hold is a **dependency order**, not an approved decision: `web/` calls the API's OpenAPI contract, and `e2e/` exercises both. That order is **derived and presented for approval during Units Generation**, in `unit-of-work.md` and `unit-of-work-dependency.md` — it is **not treated here as a previously approved decision**. `docker compose up` starts the whole stack regardless of the order the parts are built in.

## Multi-Module Coordination

Also brownfield-only in the rules file, but two coordination facts carry forward from the approved documents and constrain the unit decomposition:

| Aspect | Position |
|--------|----------|
| **Shared contracts** | The **working-days and balance figures are computed by one rule wherever they are displayed** (SRS §2.3) — the submission endpoint, the preview endpoint and the manager's decision view must agree exactly. This is a shared-component dependency that crosses the API and the web layers. |
| **Single owner of the balance** | The balance moves **only on approval** (SR-02, SR-03) and **never below zero**. The submit, preview, approve, reject and cancel paths all read it; only one path writes it. This must not be split across units. |
| **The letter reads the approved request** | The letter is generated **on demand** from the retained approved request (PRD E-05). No stored PDF copy exists at approval time (D-P1-15), so the letter path has a one-way dependency on the request record. |

---

## Estimated Timeline

| Aspect | Value |
|--------|-------|
| **Total phases** | **14** — 5 in Inception (2 conditional), 6 in Construction, 1 placeholder in Operations, plus the completed Inception stages |
| **Stages still to execute** | **9** — Application Design, Units Generation, Functional Design, NFR Requirements, NFR Design, Infrastructure Design, Code Generation, Build and Test, plus the Operations placeholder |
| **Stages to skip** | **1** — Reverse Engineering (greenfield) |
| **Estimated duration** | **Not estimated here.** A duration estimate would require a throughput assumption — team size, working pattern and per-stage velocity — that no approved source states. The AI-DLC rules require the plan to be presented for approval; inventing a schedule would be inventing a business constraint. **The PRD §10.1 cut order is the only delivery-order commitment that exists**, and it is already fixed in the approved PRD. |

---

## Success Criteria

- **Primary Goal** — the four incidents in the brief do not recur, and each is proved inside its owning capability. This is the user's own definition of success (PRD §5.2), and it is not restated here as a new target.
- **Key Deliverables**
  1. **58 stories** with 261 acceptance criteria, each traced to an approved requirement and each carrying exactly one named QA checkpoint — already produced and approved at Gate F.
  2. **A working system** across three parts — `api/` (NestJS, 16 endpoints), `web/` (Next.js), `e2e/` (Playwright) — started by one command, `docker compose up`.
  3. **A PostgreSQL schema** created by migrations and loaded with invented seed data, so the app is tryable at once.
  4. **A bilingual approval letter** as a downloadable PDF, with exactly seven fields, in Bangla or English, with no unresolved placeholder.
  5. **A test suite** where every acceptance criterion has a test named after it, unit tests cover each business rule, each endpoint is called once with good input and once with bad, and the UI flows run in a real browser.
  6. **The mentor's documentation set** — requirements, BRD, PRD, SRS, personas, epics, user stories, QA checkpoints — in `.md` and Excel under `aidlc-docs/`, plus the architecture diagram and the ERD in `aidlc-docs/inception/application-design/`.
- **Quality Gates**
  1. **Every approval gate in this plan is honoured.** Gate G now; Gate H after Application Design; Units Generation; then the per-unit Construction gates.
  2. **Coverage** — API 80%, web 65%, the mentor's own thresholds.
  3. **Code plainness** — complexity ≤ 15 per function, under 5% duplication, no dead code, no debug lines, comments only for *why*.
  4. **No linter rule switched off** to hide a warning; every test passes and the linter reports no errors before hand-in.
  5. **Security** — the 14 applicable SECURITY rules hold, and no secret is ever committed.
  6. **Property-based testing** — PBT-01…PBT-10 as specified, with PBT-10 holding: the named example-based tests are never replaced by property tests.

---

## What This Plan Does Not Do

| Not done | Why |
|----------|-----|
| **No requirement, rule, endpoint, entity, persona, story, criterion or checkpoint was added, changed or removed** | The plan is a *sequencing* document. Its inputs are the approved documents, and it derives nothing new from them |
| **No success threshold was set** | D-P1-23 and D-P1-26 record that there is **no** performance target and **no** availability, RTO or RPO target. The mentor's rule requires baselines to be collected before thresholds are defined. The PRD's M-1…M-18 measures are already the agreed framing and are not altered |
| **No duration was estimated** | No approved source states throughput, team size or velocity. Inventing one would be inventing a business constraint |
| **No priority order was invented** | The delivery cut order is **PRD §10.1**, already approved; this plan points at it rather than restating or re-ranking it |
| **No brownfield analysis was written** | The project is greenfield. Steps 2.1, 2.3 and 5 of `workflow-planning.md` are brownfield-only |
| **No approved source document was modified** | `requirements.md`, `brd.md`, `prd.md`, `srs.md`, `personas.md`, `epics.md`, `stories.md` and `qa-checkpoints.md` are all unchanged by this stage |
| **The approved Story Generation Plan was not modified** | Gate E approved it as it stands; Gate G does not touch it |
| **No code, test, migration, dependency install, commit or push** | The engagement's standing restrictions, and the user's instruction for this stage |
| **Gate H, Units Generation and Construction were not started** | The user instructed: *"Do not start Gate H, Units Generation, Construction, implementation, database migrations, dependency installation, commits or pushes."* They are **recommended** here and wait for approval |

---

## Traceability Of This Plan To The Approved Documents

| Plan element | Source |
|--------------|--------|
| 16 API endpoints, 8 error shapes, the 409/401 decisions | SRS §2; D-P1-40; D-P1-41 |
| 6 logical entities and their invariants | SRS §3; SR-01…SR-20 |
| 6 capability groups, 58 stories, the cut order | PRD §6; PRD §10.1; Gate E plan; Gate F artefacts |
| The four incidents as the success measure | PRD §5.2; BRD I-1…I-4 |
| Stack, repository shape, run command | D-P1-01; D-P1-31; SRS §7.1 |
| The three extension baselines and their binding stages | D-P1-03, D-P1-04, D-P1-05; `aidlc-state.md` § Extension Configuration |
| No performance target; no RTO/RPO; no production readiness | D-P1-23; D-P1-26; D-P1-25 |
| Architecture diagram and ERD belong to Gate H | D-P1-37; mentor *Plan before code* rule 4 |
| Testing obligations and coverage thresholds | mentor Test rules 1–8; NFR-15…NFR-18 |

---

**Gate G is open. This plan awaits the user's explicit approval before Application Design may begin.**
