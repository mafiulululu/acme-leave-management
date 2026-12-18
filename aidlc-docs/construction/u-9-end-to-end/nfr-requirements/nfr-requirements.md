# NFR Requirements — U-9 End-to-End

**Stage:** Construction — NFR Requirements
**Unit:** U-9 End-to-End
**Date:** 2026-12-15
**Plan:** `aidlc-docs/construction/plans/u-9-end-to-end-nfr-requirements-plan.md`
**Owns:** **No component.** `components.md` §4 records `e2e/` as **not a component** — it is the Playwright test suite, not a component of the running system
**Services:** *(none)* · **Transactions:** *(none)* · **Depends on:** **U-1 … U-8, running.** U-9 runs against the assembled stack, as a client

> This document writes **allocation and references**, never **new rules**. Every non-functional requirement below is read from an approved artefact and cited. Where an approved source is silent, the silence is recorded as an open parameter rather than filled.
>
> **The governing workflow** is `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/nfr-requirements.md`. Its eight question categories are the section order below.

---

## 1. What this document is

The approved Gate G plan records this stage as *"largely a confirmation and a per-unit allocation rather than an invention"*: the 29 NFRs are already specified at `requirements.md` §6.1, and the technology is already fixed by D-P1-01. **This document allocates the applicable ones to this unit and records the positions the stage must not invent.**

| | |
|---|---|
| **The NFR weight this unit carries** | **Verification and release confidence.** It is where the coverage floor is measured, where the per-endpoint good-input/bad-input rule is enforced, where the one-command regression rule lives, and where the project's only browser-level execution runs — against a black-box contract that may not reach past the authorization layer |
| **Gate F baseline** | **0 stories · 0 acceptance criteria · 0 numbered checkpoints.** U-9 owns no component, so no story's AC-1 surface resolves to it — **a consequence of the approved map, not a gap** |
| **What it actually owns** | **Execution** — the **253** API-level and the **6** browser-level checkpoints, **261** in total |
| **Unit boundary conditions** | 10 — `unit-of-work.md` §6.3.9 |
| **Carries** | **Open Item 25** — the logout coverage gap. No checkpoint is created for `POST /api/auth/logout`, so the suite covers **sixteen of seventeen** endpoints |
| **The absence that is a design fact** | **U-9 is not a container.** D-P1-01 and D-P1-31 fix three — `web`, `api`, PostgreSQL — and `e2e/` is not one of them |
| **What it allocates** | NFR-05, NFR-07, NFR-09, NFR-13, NFR-14, NFR-15, NFR-16, NFR-17, NFR-18, NFR-19, NFR-20, NFR-21, NFR-22 |
| **Extension rules it carries** | SECURITY-08, -10 · PBT-09 |

---

## 2. Scalability Requirements

| Requirement | Position | Source |
|---|---|---|
| **Design load** | **~120 employees and 8 managers** | D-P1-23 |
| **What the suite runs** | **261** checkpoints against the assembled stack — **253** API-level and **6** browser-level — and it adds **no component, service or transaction of its own** | `unit-of-work.md` §6.2, §6.3.9 row 1 · `u-9-…-functional-design/business-logic-model.md` §3 |
| **The 253 by surface** | **226** `*(API)*` · **12** `*(model)*` · **8** `*(no route)*` · **2** `*(repo)*` · **2** `*(model + API)*` · **2** `*(runtime)*` · **1** `*(web)*`-adjacent — with the **6** browser-level checkpoints as the whole `*(web)*` set | `u-9-…-functional-design/business-logic-model.md` §3.1, §3.2 · `qa-checkpoints.md` §2 |
| **Does the suite hold a full result set?** | **No.** It is a **black-box client**: it drives the browser, the browser drives the stack, and the suite asserts against whatever response the API returned. Every list response is `{ items, page, pageSize, total }`, and the suite pages through nothing of its own | `component-dependency.md` §5, §11 constraints 4 and 8 · `component-methods.md` §1 convention 6 · SRS §2.1 |
| **Suite run-time budget, parallelism or worker count, test-data volume** | **None defined by any approved source**, and none invented | D-P1-23 · `u-9-…-nfr-requirements-plan.md` Q1 |
| **The default `pageSize` and its maximum** | **Not fixed by any approved source**; the suite asserts against whatever the API returned | See §10 |

---

## 3. Performance Requirements

| Requirement | Position | Source |
|---|---|---|
| **Response time, page-load, throughput, concurrent users** | **None defined.** D-P1-23 records that none exists. **This stage must not invent one** | D-P1-23 · `requirements.md` §6.3 · SRS §7.4 |
| **Suite-duration budget, per-test timeout, CI time limit** | **None defined by any approved source.** The suite is run by one command, and **no bound is placed on how long that command takes** | NFR-16, NFR-18 · `u-9-…-nfr-requirements-plan.md` Q3 |
| **Does the suite duplicate any computation?** | **No, structurally.** The working-day rule is backend-only and there is **no shared package between `api/` and `web/`** — so `e2e/` cannot import it either, and `component-dependency.md` constraint 8 forbids importing `api/` internals in any case. **A checkpoint asserts the figure the API returned; it never recomputes one.** This is what makes the suite an independent check rather than a second implementation that happens to agree | `application-design.md` §6.10 · `component-dependency.md` §11 constraint 8 · `unit-of-work.md` §6.3.9 row 5 |

---

## 4. Availability Requirements

| Requirement | Position | Source |
|---|---|---|
| **Availability, RTO, RPO** | **None defined.** D-P1-26 records no guaranteed recovery objectives and best-effort recovery | D-P1-26 · `requirements.md` §6.3 |
| **Does this unit carry an availability obligation?** | **No.** U-9 is **not a container** — D-P1-01 and D-P1-31 fix three and `e2e/` is not one of them. **There is no service of U-9's own to be available** | D-P1-26 · D-P1-01, D-P1-31 · `components.md` §4 · `unit-of-work.md` §6.3.9 row 6 |
| **What happens when the stack is not running?** | **The approved sources do not state a readiness policy, and none is invented.** U-9 **requires** the running stack and sits in **wave 4** of the approved build order — after U-7, which needs U-4 — and cannot start before U-1 … U-8 are complete. SRS §7.2 requires the UI tests to carry **config that starts the app they test**, which is the only approved statement about how the stack comes up for the suite. **No health-check, wait-for-ready, retry or backoff policy is specified** | D-UG-02 · SRS §7.2 · NFR-15 · mentor Test rule 4 · `unit-of-work.md` §6.3.9 row 3 |

---

## 5. Security Requirements

### 5.1 The black-box contract — the suite may not reach past the authorization layer

| Obligation | Source |
|---|---|
| The `e2e/` dependency matrix marks **`api/` internals with ✗ and PostgreSQL with ✗** | `component-dependency.md` §5, §11 constraints 4 and 8 |
| The suite reaches the stack **only through the browser**, and the browser reaches it through `web/`. **Nothing in `e2e/` short-circuits that path** | `component-dependency.md` §5, §10 · D-4 |
| Therefore **no checkpoint can prove an authorization rule by calling past it** — every refusal it observes is the one a real user would receive | `unit-of-work.md` §6.3.9 rows 4, 5 |

### 5.2 The object-level 404 rule — SECURITY-08, NFR-13

| Obligation | Source |
|---|---|
| **This is where SECURITY-08's object-level authorization is evidenced.** Another employee's request answers **404**, indistinguishable from one that does not exist: **QA-068, QA-110, QA-121, QA-128, QA-157, QA-180, QA-181, QA-210** | SECURITY-08 · NFR-13 · SRS §2.1 · `component-methods.md` §1.3 |
| **The suite asserts the status and the body**, so a 403 leaking in place of a 404 would **fail** the checkpoint rather than pass it | NFR-15 · mentor Test rule 3 |

### 5.3 Deny by default — the routes that must not exist

| Obligation | Source |
|---|---|
| The register carries **8** `*(no route)*` rows — **QA-004, QA-196, QA-237, QA-238, QA-239, QA-240, QA-248, QA-250** — each proving a route the system must **not** have. **A route that must not exist and does is a failing checkpoint** | `qa-checkpoints.md` §2 · SRS §2.1 |
| **QA-208 proves the HR officer has no write route** | `qa-checkpoints.md` §2 · D-P1-39 · SRS §2.5 |

### 5.4 The credential the suite uses

| Obligation | Source |
|---|---|
| **The seed's, from the environment.** **QA-245** proves the initial passwords come from **environment only**, and **QA-244** proves **no plain-text password is in the seed or the repository** — the two `*(repo)*` rows | QA-244, QA-245 · FR-08 · NFR-05 · mentor Build 5 |
| **No approved source states how the suite obtains a credential at run time beyond that**, and no mechanism is invented | See §10 |
| **The seed's shapes are U-1's; its creation and application remain under the user's control** | `unit-of-work.md` §6.3.1 |

### 5.5 No secret committed or logged

| Obligation | Source |
|---|---|
| **QA-244** and **QA-245** are the two `*(repo)*` rows, and **QA-246** is the single `*(runtime)*` row — the logs of the running application hold **no passwords or tokens** | QA-244, QA-245, QA-246 · NFR-05, NFR-09 · FR-08, BR-9 · mentor Build 5, mentor Build 10 |
| **No approved component owns logging, and none owns the committed contents of the repository**, so **no component is cited for these three rows and none is invented**; they are carried with their stories and are **not re-homed** | `unit-of-work-story-map.md` §1.4 · `u-9-…-functional-design/business-logic-model.md` §4 |

### 5.6 Supply chain — SECURITY-10, NFR-22

| Obligation | Source |
|---|---|
| Packages with **no known high or critical security holes**; the **lock file is committed** | NFR-22 |
| Exact versions or lock files; a **configured dependency vulnerability scanner**; official or verified registries only; **no `latest` tags** | SECURITY-10 |
| **The scanner and SBOM tool are not named by any approved source** — carried from U-1's plan, not invented here | See §10 |

---

## 6. Tech Stack Selection

| Decision | Position | Source |
|---|---|---|
| **The suite** | **Playwright**, fixed by D-P1-01 — the `e2e/` suite is Playwright and **nothing else is named** | D-P1-01 |
| **Is it a container?** | **No.** D-P1-01 and D-P1-31 fix three containers; `e2e/` is not one of them. It runs from the host or a test runner against the **published `web` port** | D-P1-31 · `components.md` §4 · `component-dependency.md` §10 · `unit-of-work.md` §6.3.9 row 6 |
| **The published `web` port number** | **A deployment value no approved source fixes**, and none is invented | See §10 |
| **The Playwright spec file layout** | **Recorded as Construction's work**, and not fixed here | `unit-of-work.md` §5.3 |
| **The property-based testing framework** | **`fast-check`** — see `tech-stack-decisions.md` | PBT-09 · D-P1-01 |
| **The test runner for the unit tests** | **Not chosen here** — Jest or Vitest remains a Construction-stage implementation detail | `execution-plan.md` |

---

## 7. Reliability Requirements

| Requirement | Position | Source |
|---|---|---|
| **What a refusal test asserts** | **The status code and the body — both, on every refusal.** The API's error payload is `{ code, message, field? }`, so a bad-input test checks the status **and** the reason `code`, and a **422** test checks the `field` too | NFR-15 · mentor Test rule 3 · NFR-07 · UX-02 · `component-methods.md` §1.1 · SRS §2.1 |
| **How the suite tells the several 409 reasons apart** | **By the reason `code` in the body** — already decided, self-approval, cancel after a decision, overlap and insufficient balance all answer 409, and the payload's `code` distinguishes them. **This is precisely why a refusal test must assert the body and not the status alone.** The suite does **not** map a `code` to a status; that mapping is the API's, done once in C-15 | `component-methods.md` §1.1, §1.2, §16 · SRS §2.1 |
| **Does U-9 define coverage?** | **No.** The approved checkpoint set is Gate F's — **261** numbered rows plus **QA-192a … QA-192e**, **266** rows in total. U-9 **runs** them; it does not decide what they are. **No row is added, removed or renumbered**, and **no checkpoint is created for `POST /api/auth/logout`** — creating one would be a new Gate F artefact. Each unit's own unit tests are **additional** to the 261, not a substitute for them | `unit-of-work.md` §3.9, §6.2, §6.3.9 · `unit-of-work-story-map.md` §1.5, §2 U-9 · `qa-checkpoints.md` §1, §2, §6 |
| **What is preserved verbatim** | **Moving where a checkpoint *runs* is not moving what it *proves*.** The **definition**, the **test name** (`qa_<story>_<slug>`), the **`Proves` column** and the **criterion↔checkpoint pairing** are all preserved exactly | `unit-of-work.md` §6.2, §6.3.9 row 7, §7.2 · `qa-checkpoints.md` §1, §4 |
| **The numbering rule** | The suite uses the **SRS's SR/INV numbering only** — the numbering `stories.md` and `qa-checkpoints.md` §4.1/§4.2 already use — and does **not** propagate the design layer's divergent labels | `unit-of-work.md` §7.2 · `u-9-…-functional-design/business-logic-model.md` §13 |
| **What the suite needs from the seed** | A **runnable dataset**: the three leave types; one HR officer, eight managers and the demo employees; the fixed `manager_id` tree rooted at exactly one top manager; the opening balance rows at the fixed values — **Annual 10, Sick 10, Casual 5**; and the `en`/`bn` template set. **By D-P1-39 the demo seed contains no leave request from the top manager**, so no request is ever awaiting a decider above them (QA-236) | D-P1-07, D-P1-14, D-P1-19, D-P1-20, D-P1-21, D-P1-39 · SR-06, SR-11, SR-17 · `unit-of-work.md` §6.3.1 |

---

## 8. Maintainability Requirements

| Requirement | Position | Source |
|---|---|---|
| **Named tests** | Every acceptance criterion and edge case has at least one test named after it; API tests call each endpoint once with good input and once with bad, checking status code and body | NFR-15 · mentor Test rules 1, 3 |
| **Unit tests away from the database and the network** | Unit tests cover each business rule away from the database and the network | NFR-15 · mentor Test rule 2 |
| **UI tests start the app** | The UI tests carry **config that starts the app they test** | NFR-15 · mentor Test rule 4 · SRS §7.2 |
| **The regression suite** | The QA checkpoints **are** the regression suite, run by **one command** before each push — `make test` if a root Makefile has a test target, otherwise the stack's own command in each part's folder. **Every bug fixed gets a test that would have caught it, added to the register before the fix is closed** | NFR-16, NFR-18 · mentor Test rule 6 · `qa-checkpoints.md` §7 · `unit-of-work.md` §6.3.9 rows 8, 10 |
| **Coverage** | **API 80%, web 65%**. The coverage report is written **for each part**, and before hand-in every test passes and the linter reports no errors. **U-9 is where the measurement is taken, not where the threshold is set** | NFR-17 · D-P1-23 · SRS §7.2 · mentor Test rule 8 · `unit-of-work.md` §6.3.9 row 9 |
| **Code quality** | Short functions, one shared piece instead of copies, no dead code or debug lines, comments only for *why*; complexity **≤ 15** per function; **under 5%** duplication | NFR-19 |
| **Linter discipline** | **No linter rule is switched off** | NFR-20 |
| **Repository hygiene** | **No AI tool folder, its skills or its settings is committed** | NFR-21 |
| **Supply chain** | Packages with no known high or critical security holes; the lock file committed | NFR-22 |
| **The suite's own structural obligation** | **The black-box contract.** A helper that reached into `api/` would break constraint 8 — which is why the suite's independence is a maintainability property as well as a security one | `component-dependency.md` §11 constraint 8 |
| **The `data-testid` dependency** | `code-generation.md`'s Automation Friendly Code Rules fix four things — `data-testid` on interactive elements (buttons, inputs, links, forms); naming `{component}-{element-role}`; **no dynamic or auto-generated ids**; and **values stable across code changes**, changed only when the element's purpose changes. **The obligation is carried by U-8**, which owns the UI; **U-9 consumes the attributes and fixes none of them.** The six checkpoints that depend on them are **QA-116 and QA-223 … QA-227** | `code-generation.md` Automation Friendly Code Rules · `unit-of-work.md` §3.8, §6.3.8 row 9 · `u-8-…-functional-design/frontend-components.md` §7 |
| **The surfaces no component owns** | Two `*(repo)*` rows and one `*(runtime)*` row run against things **no component owns** — QA-244 and QA-245 against the committed repository, QA-246 against the running application's logs. **The suite runs them without giving them an owner**: a surface naming no component is still a surface a checkpoint runs against. **No component is cited for them and none is invented** | `unit-of-work.md` §6.2 · `unit-of-work-story-map.md` §1.4 · `u-9-…-functional-design/business-rules.md` §4.1 |

### 8.1 The logout coverage gap — Open Item 25, stated and not filled

`POST /api/auth/logout` was added to the SRS at Gate H on 2026-12-15 (Gate H item U-1, decision B) and has **no Gate F story, no acceptance criterion and no QA checkpoint**. `qa-checkpoints.md` §5 records **sixteen of seventeen** endpoints covered; the sixteen covered endpoints each keep their good-input checkpoint and at least one bad-input checkpoint.

**No checkpoint is created here.** Creating one would be a new Gate F artefact, and this stage writes references and allocation, never new rules. **Whether the Gate F endpoint-coverage tables in `stories.md` §10 and `qa-checkpoints.md` §5 are amended from sixteen to seventeen is the user's call** — `application-design.md` §8.3 reports them as affected and left unmodified.

---

## 9. Usability Requirements

| Requirement | Position | Source |
|---|---|---|
| **The six browser-level checkpoints** | **QA-116** — the manager's decision step carries the comment box (E-04-S4 AC-2 · UX-03 · FR-02) · **QA-223** — the empty list names the available action (E-06-S8 AC-4 · UX-04) · **QA-224** — any page on a phone-sized screen is readable without horizontal scrolling (E-06-S9 AC-1) · **QA-225** — every control is reachable and operable with the keyboard alone (E-06-S9 AC-2) · **QA-226** — every input has a real label and no placeholder does the label's job (E-06-S9 AC-3) · **QA-227** — one consistent style, no filler text, no random gradients, no emoji as icons (E-06-S9 AC-4). **All six run in a real browser**, and they are the whole `*(web)*` set in the register | `qa-checkpoints.md` §2.4, §2.6 · UX-03, UX-04 · SRS §7.2, §8.1 · NFR-15 · mentor Test rule 4 |
| **NFR-14 — bilingual** | Names, letters and searches work in **Bangla as well as English**, from saving to printing. The register carries it as the two `*(model + API)*` rows, **QA-171 and QA-230** — the Bangla name round trip, proving the model and the API together. **The suite asserts the round trip; it does not define the bilingual rule**, which belongs to U-7's template set and U-8's rendering | NFR-14 · SRS §3.6 · `qa-checkpoints.md` §2 |
| **UI** | **None of its own.** U-9 owns no component. It exercises the UI **U-8** builds, against the API contract **U-3, U-4, U-5, U-6 and U-7** contribute | `components.md` §4 · D-UG-01 |

---

## 10. The positions this stage must not invent

| Not invented | Why |
|---|---|
| **Any performance target** | D-P1-23 records that none is defined |
| **Any availability, RTO or RPO target** | D-P1-26 records that none is defined |
| **Coverage for `POST /api/auth/logout`** | **Open Item 25.** No story, criterion or checkpoint is created, and U-9 does not fill the gap |
| **Whether the Gate F endpoint-coverage tables in `stories.md` §10 and `qa-checkpoints.md` §5 are amended from sixteen to seventeen** | `application-design.md` §8.3 reports them as affected and left unmodified — **the user's call** |
| **The SR/INV numbering conflict** | `unit-of-work.md` §7.2 reports the design layer's divergence from the SRS and leaves it to the user. **U-9 uses the SRS's numbering only** |
| **The suite's run-time budget, worker count and per-test timeout** | No approved source states one |
| **A readiness, health-check, wait or retry policy for the stack** | SRS §7.2 requires config that starts the app; no approved source states a wait policy |
| **How the suite obtains a credential at run time** | QA-245 fixes that the initial passwords come from the environment; no approved source states the mechanism beyond that |
| **The published `web` port number** | A deployment value; no approved source fixes it |
| **The dependency vulnerability scanner and SBOM tool** | SECURITY-10 requires one; no approved source names it — carried from U-1 |
| **The default `pageSize` and its maximum** | No approved value; the suite asserts against whatever the API returned |
| **The individual `data-testid` strings** | The **rule** is fixed by `code-generation.md`; the values are U-8's and a Code Generation detail |
| **The Playwright spec file layout** | `unit-of-work.md` §5.3 records it as Construction's work |
| **The test-runner choice for the unit tests** | Construction-stage implementation detail. The `e2e/` suite itself is fixed as **Playwright** by D-P1-01 |
| **The seed's creation and application** | The seed's **shapes** are U-1's; its creation and application remain under the user's control |

---

## 11. Extension compliance

### 11.1 Security Compliance

| Rule | Status at this unit |
|---|---|
| SECURITY-01 Encryption | **Not this unit's** — U-1's store |
| SECURITY-02 Access logging on network intermediaries | **N/A** — no load balancer, API gateway or CDN exists |
| SECURITY-03 Application-level logging | **Not this unit's** — U-1's boundary. **QA-246 is the `*(runtime)*` row that proves it**, and no component owns logging, so none is cited |
| SECURITY-04 HTTP security headers | **Not this unit's** — U-8's HTML-serving endpoints |
| SECURITY-05 Input validation | **Not this unit's primary surface** — U-4 owns the 422 contract. **This unit's contribution is the assertion**: a bad-input checkpoint checks the status **and** the reason `code`, and a 422 checks the `field` |
| SECURITY-06 Least-privilege access policies | **Not this unit's** — U-3's role boundary. **QA-208 proves the HR officer has no write route** |
| SECURITY-07 Restrictive network configuration | **Not this unit's** — U-1's Compose posture |
| **SECURITY-08** Application-level access control | **Applicable — obligations allocated in §5.2 and §5.3.** The object-level 404 rule is evidenced by eight checkpoints, and deny-by-default by the eight `*(no route)*` rows. **The guard itself is U-3's** |
| SECURITY-09 Security hardening | **Not this unit's** — U-1's error boundary |
| **SECURITY-10** Software supply chain security | **Applicable — obligations allocated in §5.6** |
| SECURITY-11 Secure design principles | **Not this unit's** — U-3's sign-in boundary |
| SECURITY-12 Authentication and credential management | **Not this unit's** — U-3's, with U-1's storage half. **This unit's contribution is §5.4** — the seed's credential, from the environment |
| SECURITY-13 Software and data integrity verification | **Not this unit's** — U-5's decision fields |
| SECURITY-14 Alerting and monitoring | **Not this unit's** — U-1's log boundary |
| SECURITY-15 Exception handling and fail-safe defaults | **Not this unit's** — U-1's C-15. **This unit's contribution is the assertion rule in §7** — the status **and** the body, on every refusal |

**No security rule is non-compliant at this unit.** Two rules — SECURITY-08 and SECURITY-10 — are allocated here in full.

### 11.2 Resiliency Compliance

| Rule | Status at this unit |
|---|---|
| RESILIENCY-01 … RESILIENCY-15 | **No rule-level surface at this unit.** U-9 is not a container and holds no state of its own — it runs against the assembled stack as a black-box client. RESILIENCY-08 is **N/A** project-wide |
| RESILIENCY-02, -03, -04, -09, -11, -14, -15 | **Guidance** — answered by Q26–Q33, steering design only, no certified target |

**The baseline is directional design-time guidance** per D-P1-04 condition (a). It certifies nothing.

### 11.3 PBT Compliance

| Rule | Status at this unit |
|---|---|
| **PBT-09** Framework selection | **Compliant** — `fast-check` selected and recorded in `tech-stack-decisions.md` |
| PBT-01, -02, -03, -04, -05, -06, -07, -08, -10 | **Not this stage's** — they bind at Functional Design, Code Generation and Build and Test |

**This unit holds no property-based tests of its own — and that is a consequence of what U-9 is.** Its **261** checkpoints are example-based, each named after the acceptance criterion or rule it closes. **The property surface lives in the units:** PBT-02's round trip in U-7, PBT-03's balance invariant and PBT-04's stability in U-2, PBT-06's state-machine sequence in U-5. **PBT-09 binds at this stage regardless**, because the framework selection is a project-level obligation.

**PBT-01 is reported, not fixed.** No artefact in the nine units carries the required "Testable Properties" heading. The approved Functional Design artefacts are preserved unchanged by the user's authorization, so **no artefact is modified**; the gap is carried into the stage report. See the U-2 plan's Q17 and U-2's `nfr-requirements.md` §8.1.

---

**End of `nfr-requirements.md` for U-9.**
