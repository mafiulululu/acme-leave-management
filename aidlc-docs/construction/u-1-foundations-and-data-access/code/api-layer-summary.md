# API Layer Summary — U-1 Foundations and Data Access

**Unit:** `u-1-foundations-and-data-access`
**Stage:** Construction — Code Generation, **Part 2 (Generation)**, Step 7
**Date:** 2026-12-17
**Plan step:** §3.1 **Step 7 — API Layer Summary**
**Governing workflow:** `.aidlc/aidlc-rules/aws-aidlc-rule-details/construction/code-generation.md` Step 11 — documentation is **markdown only**

---

## 1. What Step 5 generated

**C-15 — Error Handling**, the cross-cutting component U-1 owns. Four files under `api/src/common/errors/`.

| File | What it carries | Traces to |
|---|---|---|
| `domain-errors.ts` | The abstract `DomainError` and its six subclasses — `UnauthenticatedError`, `ForbiddenRoleError`, `NotFoundError`, `ValidationError`, `ConflictError`, `UnprocessableError` | `component-methods.md` §1.2 · `domain-entities.md` §4.1 |
| `status-map.ts` | `STATUS_BY_ERROR` — the fixed six-row map · `TYPED_ERROR_CLASSES` · `statusForTypedError` · `GENERIC_FAILURE_STATUS` / `_CODE` / `_MESSAGE` · the `ErrorPayload` interface | `business-logic-model.md` §5.2, §5.3, §5.4 |
| `global-exception.filter.ts` | `GlobalExceptionFilter.catch(exception, host): void` — the five-step algorithm | `business-logic-model.md` §5.1 · `components.md` C-15 |
| `index.ts` | The barrel re-export | — |

## 2. The five-step algorithm as generated

`business-logic-model.md` §5.1 states the algorithm; `catch` implements it in the same order.

| # | Step | How it is implemented |
|---|---|---|
| 1 | Receive the exception | `@Catch()` — catches everything; the parameter is `unknown`, so no throwable is assumed to be an `Error` |
| 2 | A typed domain error maps to its fixed status | `statusForTypedError(exception)` reads the fixed map; the payload carries the error's own `code` and `message`, plus `field` **only when the error carries one** |
| 3 | The validation pipe's malformed input answers **422** naming the field | `readValidationFailure` reads the pipe's own 422 body, takes the first message (string or array), and names the field as the token before the first space |
| 4 | Otherwise answer the generic failure | The log line carries the detail; the response carries `GENERIC_FAILURE_STATUS`, `GENERIC_FAILURE_CODE` and `GENERIC_FAILURE_MESSAGE` — **no stack trace, no database message, no internal path, no framework version** |
| 5 | Write the response | `write` — `response.status(status).json(payload)`. The body is always `{ code, message, field? }` |

**One branch sits between steps 3 and 4 and is not a sixth rule.** A framework `HttpException` that is neither a typed domain error nor the validation pipe's 422 — a route that does not exist, a body-parser rejection — keeps the framework's own status. Its reason code comes from `codeForStatus`, and `safeMessageFor` replaces the message with the generic one on any 5xx, so a framework exception can never leak an internal detail. **This is the fail-closed requirement applied to the framework's own exceptions, not a new mapping.**

## 3. The fixed typed-error map — six rows, generated verbatim

| Typed error | Status | `field` present? |
|---|---|---|
| `UnauthenticatedError` | **401** | no |
| `ForbiddenRoleError` | **403** | no |
| `NotFoundError` | **404** | no |
| `ValidationError` | **422** | **yes** |
| `ConflictError` | **409** | no |
| `UnprocessableError` | **422** | **yes** |

**The 409 is shared by three distinct reasons** — overlap, insufficient balance, already decided — and **the reason code distinguishes them in the payload, never the status code.** `ConflictError` takes the reason code as a constructor argument.

**`code` is the reason code, never a status code.** The payload shape is `{ code: string, message: string, field?: string }` — `business-logic-model.md` §5.3.

## 4. The generic failure — D-CG-07

| | |
|---|---|
| Status | **HTTP 500** |
| Body | `{ "code": "INTERNAL_ERROR", "message": "An unexpected error occurred" }` |

`business-logic-model.md` §5.4 recorded the fail-closed requirement but no approved source fixed the literal status or payload. **The user fixed both on 2026-12-17 — D-CG-07.** Plan §8's entry for the generic failure's literal status code is closed.

**A constraint violation is not a typed error.** A repository does not translate one (`business-rules.md` §2.3), so it reaches this filter unhandled and is answered as the generic failure — the database message never reaches the client.

## 5. What Step 6 tested — 28 assertions in one suite

`api/tests/common/errors/global-exception.filter.spec.ts`. The Register's C-15 marker prescribes example-based assertions: *"The mapping is a fixed table, and a fixed table has no input space to generate over."* **Boundary condition 11** — `business-rules.md` §1.

| Suite | What it asserts |
|---|---|
| **the typed-error map, one assertion per row** | `it.each` over all six errors with their expected statuses; `TYPED_ERROR_CLASSES` has length 6; each is written with the fixed payload — a string `code` and a `message` |
| **the field is present only on the 422 cases** | named on `ValidationError` and on `UnprocessableError`; **absent** on a 404 and on a 409 |
| **the reason code is never a status code** | the payload's `code` is a string, not a number; the three reasons sharing the 409 produce three distinct codes |
| **the validation pipe branch answers 422 naming the field** | an array `message` and a single-string `message` both yield `VALIDATION_ERROR`, the first message and the field name |
| **the generic failure fails closed** | the fixed status and payload for an unhandled error; **no stack trace**; **no database message**; a non-`Error` throw; a constraint violation answered as 500, not a typed error |
| **a framework HttpException keeps the framework status** | a route that does not exist answers 404 with `NOT_FOUND`; a 5xx framework exception never leaks its message |

**These are U-1's own unit tests, additional to the 261 approved checkpoints.** No checkpoint was created, renumbered or redefined.

## 6. The bootstrap — `api/src/main.ts`

Three things are fixed in `main.ts` and nowhere else:

- **`app.setGlobalPrefix('api')`** — SRS §2.1, NFR-01.
- **The global validation pipe** — D-CG-06 (`class-validator` + `class-transformer`), configured with `whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`, and `errorHttpStatusCode: HttpStatus.UNPROCESSABLE_ENTITY` so malformed input answers **422**, not NestJS's default 400. The `exceptionFactory` flattens the constraint messages into the pipe's `message`, which C-15's step 3 reads.
- **`app.useGlobalFilters(new GlobalExceptionFilter())`** — C-15, the one place besides the HTTP boundary where a status code is chosen.

**CORS is deliberately absent.** The policy is fixed and closed — the web container's origin only, never `SameSite=None`, never `*` on an authenticated endpoint — but the literal origin is a deployment value with no approved value, and enforcing it is U-3's (SECURITY-08 · Open Item 31 item 4). `main.ts` records that in a comment rather than inventing an origin.

## 7. The boundary U-1 does not cross

- **No service and no domain rule chooses a status code.** C-15 and the HTTP boundary are the only two places (`business-rules.md` §3.1).
- **No DTO was generated.** The DTO shapes belong to the units that own the endpoints — U-3 … U-7.
- **No endpoint was generated.** U-1 owns no controller.
- **No CORS origin, no health-endpoint path, no log destination.** All open parameters, all owned elsewhere.
