# Documentation Summary — U-3 Access and Accounts

**Unit:** `u-3-access-and-accounts`
**Stage:** Construction — Code Generation, **Part 2 (Generation)**, Step 15
**Date:** 2026-12-17
**Plan step:** §3.1 **Step 15 — Documentation Generation**
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/code-generation.md` Step 11 — documentation is **markdown only**, under `aidlc-docs/construction/{unit-name}/code/`; the OpenAPI document itself is application code and lives at the workspace root

---

## 1. What Step 15 generated

| File | What it is | Traces to |
|---|---|---|
| `api/openapi.yaml` | The **initial shared OpenAPI document** — 17 operations across 16 paths, 12 local `$ref`s, OpenAPI 3.0.3 | D-UG-01 · NFR-01 · SRS §2.1, §2.7, §7.1 · `unit-of-work.md` §5.6 · `domain-entities.md` §8 |
| `README.md` (workspace root) | The **U-3 row** added to the Layout table, a new "U-3 — Access and Accounts" section, and the test counts refreshed | NFR-01 · plan §3.1 Step 15 · mentor Build line 1 |

**No other file was touched.** `api/package.json` remains byte-unchanged (D-CG-02) — the document is hand-authored YAML, and no OpenAPI tooling was installed (plan §6.1, `tech-stack-decisions.md` §3).

### 1.1 The file path, and why it is not in `aidlc-docs/`

`NFR-01` fixes the **name** (`openapi` / `swagger` / `api-docs`), the **extension** (`.yaml` / `.yml` / `.json`), the **depth** (at most four folders) and the **content** (every endpoint). **D-UG-01** fixes the **authoring unit**. **No approved decision fixes the path** — `domain-entities.md` §9, `nfr-requirements.md` §10 and `tech-stack-decisions.md` §6 all record that silence.

`api/openapi.yaml` is plan §2.2 row 12's placement choice: one folder deep from `api/`, inside the four-folder limit, and committed beside the code it describes. It is **application code**, so it sits at the workspace root and never in `aidlc-docs/` (Code Location Rules).

---

## 2. The three full paths and the fourteen stubs

`components.md` §5 maps all 17 SRS endpoints to a boundary component and a service method. **U-3 owns three of them** and writes those in full; the other fourteen are stubs.

| Owning unit | Operations | Written as | Why |
|---|---|---|---|
| **U-3** Access and Accounts | 3 | **Full** — request schema, response schema, headers, every status code | This unit owns C-1, C-2 and C-3 and has generated their code |
| **U-4** Employee Leave | 6 | Stub — method, path, access rule, status codes | C-4 and C-5 are U-4's; their schemas are U-4's to author |
| **U-5** Manager Decisions | 4 | Stub | C-6 is U-5's |
| **U-6** HR Records | 3 | Stub | C-7 is U-6's |
| **U-7** Letters | 1 | Stub | C-8 is U-7's |

**16 paths carry 17 operations.** `/api/leave-requests` is one path with two operations (`GET` and `POST`), which is why the path count and the operation count differ — the SRS counts **operations**, and its total of 17 is unchanged.

**A stub is not a placeholder for the endpoint's design.** Every stub carries the method, the path, the access rule and **every status code the SRS fixes for it**, so the contract's *shape* is already right and only the schemas are absent. Each stub's `description` names the unit that completes it, so no stub can be mistaken for a finished contract.

### 2.1 The three full contracts

| Operation | What the document fixes |
|---|---|
| `POST /api/auth/login` | `SignInRequest` with `additionalProperties: false` and **no `role` property**; `SignInResponse` with `token`, `expiresAt` and `user.{id, fullName, role}`; a `Set-Cookie` response header; `security: []` overriding the document's global requirement, because this is the one route that takes no credential; **401** and **422** |
| `POST /api/auth/logout` | **204** with **no body** and a `Set-Cookie` clearing header; **401** from the guard; the description states that it **revokes nothing** and that a captured JWT stays valid until expiry (SRS §3.7 · `components.md` §6.1) |
| `GET /api/leave-types` | An array of **exactly three** `LeaveType` items (`minItems: 3`, `maxItems: 3`) with `id`, `code`, `nameEn`, `nameBn`; **401**; the description states that no create, update or delete route exists |

### 2.2 The shared components every operation reuses

| Component | What it is | Why it is shared |
|---|---|---|
| `securitySchemes.cookieAuth` | The access-token cookie, `in: cookie`, `name: access_token` | The cookie is the only credential the API ever issues; its name is configuration and `access_token` is the fallback the controller applies |
| `securitySchemes.bearerAuth` | `Authorization: Bearer` | `readCredential` reads the cookie **first**, then the bearer header — plan §6.4, the user's approved position |
| `parameters.RecordId` | The `{id}` path parameter, `format: uuid` | Every primary key is `uuid` (`application-design.md` §4.1); one definition instead of eight copies (NFR-19) |
| `schemas.Role` | The three-value enum | SRS §3.1 · D-P1-18 — read from the account record only |
| `schemas.ErrorPayload` | `{ code, message, field? }` | `domain-entities.md` §7 — **the body is always this shape**, on every endpoint, so the four stub responses reuse it rather than restating it |
| `responses.{Unauthorized, Forbidden, NotFound, Conflict, UnprocessableEntity, InternalError}` | The six status codes | One definition each, referenced by all 17 operations — the document states the **404-never-403** rule, the **401-before-403** order and the **fail-closed** 500 once, in the place each belongs |

**No `$ref` is broken.** All 12 local references resolve; every response key is a three-digit status code; there is no operation outside the SRS's 17 and none of the 17 missing.

---

## 3. The boundary condition this step closes

| # | Condition | Where it lives | Asserted by |
|---|---|---|---|
| **16** | U-3 authors the initial shared OpenAPI document | `api/openapi.yaml` | The structural check in §5 below |

**This was the last open one.** Rows 5, 6, 13 and 15 closed at Step 6; rows 7 and 8 closed on both halves — the guard half at Step 6, the service half at Step 3. **All sixteen are now accounted for.**

---

## 4. What this step decided, and what it refused to

### 4.1 Decided — placement only

| Decision | Choice | Why it is not an invention |
|---|---|---|
| The file path | `api/openapi.yaml` | NFR-01 fixes the name, extension, depth and content; the path is a placement choice recorded in plan §2.2 row 12 |
| The OpenAPI version | `3.0.3` | No approved source fixes a version. 3.0.3 is the version the document's own constructs require — `securitySchemes` of type `apiKey` in a cookie, and `$ref` to shared responses, are both 3.0 constructs |
| The server URL | `http://localhost:3001` | The published host port is **D-CG-09**'s own value, read from `docker-compose.yml`. The base path `/api` is carried by every path rather than by the server URL, so each path reads exactly as SRS §2 writes it |
| The `info.version` | `0.3.0` | U-3 is the third unit generated. It is a document version, not a release version — no approved source fixes one |

### 4.2 Refused

| Not done | Why |
|---|---|
| No schema for any of the fourteen stub operations | The schemas belong to the unit that owns the endpoint. Inventing one here would pre-empt U-4 … U-7's own design |
| No Swagger UI route, no API-docs endpoint | `logical-components.md` §3 — the document is a **committed file, not a served one** |
| No OpenAPI tooling, no generator, no validator dependency | Plan §6.1 — **no dependency was added**; `package.json` is untouched and D-CG-02 stands |
| No `role` property on `SignInRequest` | D-P1-18 — the role is read from the account record and from nowhere else. `additionalProperties: false` is the document's statement of U-1's `forbidNonWhitelisted: true` pipe |
| No literal `code` values for the three leave types | `domain-entities.md` §9 — the literal strings are a seed value with no approved value |
| No token lifetime, issuer, audience or signing algorithm | Open parameters. The document names the cookie and the bearer header, and fixes no value |
| No 429 response anywhere | The approved error map has no 429; a tripped sign-in limiter answers 401 |
| No requirement, rule, entity, field, endpoint or status code invented | The three authoritative inputs and the approved artefacts are the only source |

---

## 5. Verification

The document is hand-authored YAML with no generator behind it, so it is checked **structurally**, by parsing it and asserting against the approved endpoint map.

| Check | Result |
|---|---|
| Parses as YAML | **Yes** — `js-yaml` is already in `api/node_modules` as a transitive dependency of the installed toolchain; **no package was added and no package file was edited** |
| `openapi` version | `3.0.3` |
| **All 17 SRS operations present** | **Yes** — every one of `components.md` §5's 17 method+path pairs resolves |
| **No operation outside the 17** | **None** |
| Path count / operation count | 16 / 17 — `/api/leave-requests` carries two operations, so the SRS's count of 17 operations is preserved |
| Local `$ref`s resolve | **12 of 12**, none broken |
| Response keys | Every one is a three-digit status code |
| `POST /api/auth/login` is unauthenticated | `security: []` overrides the document's global requirement |
| The two `Set-Cookie` headers | Present on login's 200 and logout's 204 |
| `SignInRequest` declares `email` and `password` only | **Yes** — and `additionalProperties: false` |
| `GET /api/leave-types` returns exactly three | `minItems: 3`, `maxItems: 3` |
| `npx tsc --noEmit -p tsconfig.json` | **clean** |
| `npx eslint "{src,tests}/**/*.ts"` | **clean** — 0 errors, 0 warnings |
| `npx jest` | **16 suites, 395 tests, all passing** |

The OpenAPI document is not collected by Jest, so the suite count is unchanged by this step. **No U-1 or U-2 test was modified and none regressed.**

---

## 6. What remains for U-3

**Plan §3.1's seventeen generation steps are all closed.** Steps 1–7, 15 and 17 are executed; Steps 8–14 and 16 are **NOT APPLICABLE**, recorded as such rather than skipped. U-3 owns no repository, no frontend, no data model and no deployment artefact.

What remains is the workflow's own closing sequence — `code-generation.md` Part 2, Steps 12–16, which are not generation steps and are numbered in a separate space from plan §3.1's:

| Workflow step | What |
|---|---|
| **12** | Update progress — plan §3.1's checkboxes for Steps 15 and 17, and `aidlc-state.md` |
| **13** | Continue or complete — every applicable step is done, so this completes |
| **14** | The completion message — `# 💻 Code Generation Complete - u-3-access-and-accounts` |
| **15** | Wait for explicit approval — the workflow forbids proceeding without it |
| **16** | Record the approval in `audit.md` and `aidlc-state.md` |

**U-3 generates no migration.** U-1's plan Step 14 remains HELD under Open Item 31 item 5 and is not U-3's to discharge.
