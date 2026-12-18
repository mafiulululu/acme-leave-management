# API Specification — Acme Blooms CRM

**Project:** Acme Blooms CRM (Week 2 project)
**Folder:** `project-2-acme-blooms-crm/`
**Branch:** `feature/week-2-crm`
**Date:** 18 December 2026

Base URL in development: `http://localhost:3101` — every path below is prefixed
with `/api`. All bodies are JSON. Timestamps are ISO 8601 in UTC.

Every example below is a real response from the running application.

---

## 1. Authentication

A successful sign-in sets an HttpOnly cookie:

```
Set-Cookie: acme_blooms_session=<token>; Max-Age=28800; Path=/; HttpOnly; SameSite=Lax
```

The credential is read from that cookie first, then from an
`Authorization: Bearer <token>` header for clients that cannot hold a cookie.
Both carry the same signed token.

### 1.1 `POST /api/auth/login` — public

**Request**

```json
{ "email": "owner@acmeblooms.com", "password": "owner-dev-password" }
```

**`200 OK`**

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9…",
  "expiresAt": "2026-12-18T19:47:51.000Z",
  "user": {
    "id": "aeaa6ee4-0476-4627-acc8-de4f9dc8f029",
    "name": "Nusrat Jahan",
    "email": "owner@acmeblooms.com",
    "role": "OWNER"
  }
}
```

**`401 Unauthorized`** — a wrong password, or an email that does not exist. The
message is identical in both cases, so the endpoint never confirms whether an
account exists:

```json
{
  "statusCode": 401,
  "code": "UNAUTHENTICATED",
  "message": "The email or password is not correct.",
  "path": "/api/auth/login",
  "timestamp": "2026-12-18T11:48:05.084Z"
}
```

**`422 Unprocessable Entity`** — the email is malformed or the password empty.

### 1.2 `POST /api/auth/logout`

Clears the cookie. Idempotent — calling it without a session is still `204`.

**`204 No Content`** with `Set-Cookie: acme_blooms_session=; Max-Age=0; …`

### 1.3 `GET /api/auth/me`

**`200 OK`**

```json
{
  "id": "aeaa6ee4-0476-4627-acc8-de4f9dc8f029",
  "name": "Nusrat Jahan",
  "role": "OWNER"
}
```

The identity comes from the verified token, not from a lookup the request can
influence.

### 1.4 `GET /api/health` — public

**`200 OK`** — `{"status":"ok","database":"up"}`. Runs `SELECT 1`.
**`503 Service Unavailable`** — the database is unreachable. The container
healthcheck probes this route, so a healthy container is one that can actually
serve traffic.

---

## 2. Leads

### 2.1 The lead object

```json
{
  "id": "f01ecc33-39ad-4e75-9d50-229d612acbd5",
  "customerName": "Rina Islam",
  "phone": "01711000000",
  "normalizedPhone": "01711000000",
  "source": "PHONE",
  "note": "Wedding on 20 February. Wants a full stage arrangement and bridal bouquet.",
  "expectedAmount": 50000,
  "status": "NEW",
  "lostReason": null,
  "assignedTo": { "id": "6eed0fc4-9c78-4e83-91b9-510d0e261beb", "name": "Karim Rahman" },
  "createdAt": "2026-12-02T11:32:48.711Z",
  "updatedAt": "2026-12-02T11:32:48.711Z",
  "daysSinceActivity": 16,
  "isWaiting": true,
  "allowedNextStatuses": ["PROPOSAL_SENT"]
}
```

| Field | Type | Notes |
| --- | --- | --- |
| `id` | `string` (uuid v4) | |
| `customerName` | `string` | 2–160 characters. |
| `phone` | `string` | Exactly as the user typed it. |
| `normalizedPhone` | `string` | The canonical 11-digit form — the column the unique index covers. |
| `source` | `PHONE` \| `FACEBOOK` \| `WEBSITE` | |
| `note` | `string` | Empty string when none was given. |
| `expectedAmount` | `number` | Whole taka, 1–99,999,999. |
| `status` | `NEW` \| `PROPOSAL_SENT` \| `WON` \| `LOST` | |
| `lostReason` | `string` \| `null` | Non-null only when `status` is `LOST`. |
| `assignedTo` | `{ id, name }` | Exactly one salesperson. |
| `createdAt` | `string` (ISO 8601) | The received date. |
| `updatedAt` | `string` (ISO 8601) | The last activity — what Waiting is measured from. |
| `daysSinceActivity` | `number` | Whole days since `updatedAt`, floored. |
| `isWaiting` | `boolean` | Derived, never stored. `false` for any closed lead. |
| `allowedNextStatuses` | `string[]` | The legal next stages. Empty once closed. |

### 2.2 `GET /api/leads` — list, search, filter, page

**Query parameters**

| Name | Type | Notes |
| --- | --- | --- |
| `search` | `string` | Partial match on customer name **or** phone. Digits are matched against both the stored and the normalised number, so `01711` finds a lead saved as `+8801711000000`. |
| `status` | `NEW` \| `PROPOSAL_SENT` \| `WON` \| `LOST` | |
| `source` | `PHONE` \| `FACEBOOK` \| `WEBSITE` | |
| `assignedToId` | `uuid` | Owner only. A salesperson is always scoped to their own leads regardless. |
| `waiting` | `true` | Open leads untouched for seven days or more. |
| `page` | `integer ≥ 1` | Default 1. |
| `limit` | `integer ≥ 1` | Default 20, maximum 100. |

**`200 OK`** — `GET /api/leads?search=Rina`

```json
{
  "items": [ { "…the lead object above…" } ],
  "total": 1,
  "page": 1,
  "limit": 20,
  "totalPages": 1
}
```

Ordering is `created_at DESC, id DESC` — newest first, with a stable
tie-break. The permission scope is applied in the SQL, so a salesperson's
request never loads another salesperson's rows.

### 2.3 `POST /api/leads` — record a lead (FR-01)

**Request**

```json
{
  "customerName": "Rina Islam",
  "phone": "+8801711000000",
  "source": "PHONE",
  "note": "Wedding on 20 February",
  "expectedAmount": 50000,
  "assignedToId": "6eed0fc4-9c78-4e83-91b9-510d0e261beb"
}
```

| Field | Required | Rules |
| --- | :---: | --- |
| `customerName` | ✅ | 2–160 characters. |
| `phone` | ✅ | Must normalise to a Bangladeshi mobile number. |
| `source` | ✅ | One of the three. |
| `note` | — | At most 2000 characters. |
| `expectedAmount` | ✅ | Whole number, 1–99,999,999. |
| `assignedToId` | — | Owner: any user. Salesperson: only themselves — anything else is `403`. Omitted by a salesperson, it defaults to them. |

**`201 Created`** — the lead object. Every new lead starts in `NEW`; nothing in
the request can change that.

**`409 Conflict`** — the number already belongs to another lead, however it was
typed (FR-02):

```json
{
  "statusCode": 409,
  "code": "DUPLICATE_PHONE",
  "message": "A lead with this phone number already exists (Rina Islam).",
  "field": "phone",
  "path": "/api/leads",
  "timestamp": "2026-12-18T11:44:19.272Z"
}
```

**`422 Unprocessable Entity`** — validation failed. The message names every
offending field:

```json
{
  "statusCode": 422,
  "code": "VALIDATION_FAILED",
  "message": "The customer name must be at least 2 characters.; Enter a valid Bangladeshi mobile number, for example 01711000000.",
  "path": "/api/leads",
  "timestamp": "2026-12-18T11:47:51.514Z"
}
```

A property the DTO does not declare is refused rather than ignored
(`forbidNonWhitelisted`): *"property unknownField should not exist"*.

**`403 Forbidden`** — a salesperson naming someone else as the assignee.

### 2.4 `GET /api/leads/:id`

**`200 OK`** — the lead object.
**`404 Not Found`** — `{"code":"NOT_FOUND","message":"That lead does not exist."}`
**`403 Forbidden`** — another salesperson's lead:
`{"code":"FORBIDDEN","message":"This lead belongs to another salesperson."}`

### 2.5 `PATCH /api/leads/:id` — edit details

Accepts any subset of `customerName`, `phone`, `source`, `note`,
`expectedAmount` and `assignedToId`. The **status is not editable here** — a
pipeline move is its own route with its own rules.

**`200 OK`** — the updated lead. `updatedAt` moves, which clears Waiting.
**`409 Conflict`** — the new phone collides with another lead.
**`403 Forbidden`** — another salesperson's lead, or a non-owner naming a
different assignee.

### 2.6 `PATCH /api/leads/:id/status` — move along the pipeline (FR-03)

**Request**

```json
{ "status": "PROPOSAL_SENT" }
```

For Lost, the reason is required:

```json
{ "status": "LOST", "lostReason": "Too expensive" }
```

**`200 OK`** — the updated lead. The status change and the history entry are
written in one transaction.

**`422 Unprocessable Entity`** — one of three codes:

| `code` | `field` | When |
| --- | --- | --- |
| `INVALID_TRANSITION` | `status` | The pipeline does not allow the move. |
| `LOST_REASON_REQUIRED` | `lostReason` | Moving to Lost without a reason. |
| `LEAD_CLOSED` | `status` | The lead is already Won or Lost. |

```json
{
  "statusCode": 422,
  "code": "INVALID_TRANSITION",
  "message": "A New lead cannot move to Won.",
  "field": "status",
  "path": "/api/leads/f01ecc33-39ad-4e75-9d50-229d612acbd5/status",
  "timestamp": "2026-12-18T11:44:19.874Z"
}
```

**`409 Conflict`** — `STATUS_CHANGED`: someone else moved the lead between the
read and the write. The row is locked for the transaction, so two people cannot
both move the same lead.

A refused move changes nothing and writes no history entry.

### 2.7 `GET /api/leads/:id/history` (FR-08)

**`200 OK`** — oldest first, the creation entry first:

```json
[
  {
    "id": "05a995d6-a056-4d14-81a9-edad94d88eba",
    "previousStatus": null,
    "newStatus": "NEW",
    "changedBy": { "id": "6eed0fc4-9c78-4e83-91b9-510d0e261beb", "name": "Karim Rahman" },
    "changedAt": "2026-12-02T11:32:48.711Z"
  }
]
```

`previousStatus` is `null` on the creation entry, where there is no previous
stage. Each later entry carries the previous status, the new status, who made
the change and when.

---

## 3. Dashboard

### 3.1 `GET /api/dashboard/pipeline` (FR-07)

**`200 OK`**

```json
{
  "stages": [
    { "status": "NEW", "count": 3, "totalAmount": 66500 },
    { "status": "PROPOSAL_SENT", "count": 2, "totalAmount": 117000 },
    { "status": "WON", "count": 1, "totalAmount": 120000 },
    { "status": "LOST", "count": 2, "totalAmount": 63000 }
  ],
  "totalLeads": 8,
  "totalAmount": 366500,
  "openAmount": 183500
}
```

| Field | Meaning |
| --- | --- |
| `stages` | Always all four, in pipeline order, with zeros for empty ones. |
| `totalLeads` | The number of leads the caller may see. |
| `totalAmount` | The whole book — every stage, including Lost. |
| `openAmount` | Still in play — New and Proposal sent only. |

The owner sees every lead; a salesperson sees their own. The scope is applied
in the query, not by filtering the owner's numbers afterwards.

### 3.2 `GET /api/dashboard/salespeople`

**`200 OK`** — the people a lead may be assigned to. The owner receives
everyone; a salesperson receives only themselves.

```json
[
  { "id": "6eed0fc4-…", "name": "Karim Rahman", "role": "SALESPERSON" },
  { "id": "aeaa6ee4-…", "name": "Nusrat Jahan", "role": "OWNER" },
  { "id": "0f3d184b-…", "name": "Sumi Akter", "role": "SALESPERSON" }
]
```

---

## 4. Errors

Every error has the same shape:

```json
{
  "statusCode": 409,
  "code": "DUPLICATE_PHONE",
  "message": "A lead with this phone number already exists (Rina Islam).",
  "field": "phone",
  "path": "/api/leads",
  "timestamp": "2026-12-18T11:44:19.272Z"
}
```

`field` is present only when the refusal is about a specific input, which is
what lets the interface put the message against that field rather than in a
banner.

| Status | `code` | Raised when |
| --- | --- | --- |
| `400` | `BAD_REQUEST` | The request is well-formed but asks for something the rules forbid. |
| `401` | `UNAUTHENTICATED` | No credential, an invalid one, or an expired one. |
| `403` | `FORBIDDEN` | Another salesperson's lead, or a reassignment by a non-owner. |
| `404` | `NOT_FOUND` | No such lead. |
| `409` | `DUPLICATE_PHONE` | The phone number already belongs to another lead. |
| `409` | `STATUS_CHANGED` | Someone else moved the lead between the read and the write. |
| `422` | `VALIDATION_FAILED` | Input failed validation. |
| `422` | `INVALID_TRANSITION` | The pipeline does not allow that move. |
| `422` | `LOST_REASON_REQUIRED` | Lost without a reason. |
| `422` | `LEAD_CLOSED` | An attempt to move a Won or Lost lead. |
| `500` | `INTERNAL_ERROR` | An unexpected failure. The message is generic; the stack goes to the log. |
| `503` | `SERVICE_UNAVAILABLE` | The health check could not reach the database. |

---

## 5. Status transitions

| From | To | Result |
| --- | --- | --- |
| `NEW` | `PROPOSAL_SENT` | ✅ |
| `NEW` | `WON` | ❌ `INVALID_TRANSITION` |
| `NEW` | `LOST` | ❌ `INVALID_TRANSITION` |
| `PROPOSAL_SENT` | `WON` | ✅ |
| `PROPOSAL_SENT` | `LOST` | ✅ with `lostReason` |
| `PROPOSAL_SENT` | `NEW` | ❌ `INVALID_TRANSITION` |
| `WON` | anything | ❌ `LEAD_CLOSED` |
| `LOST` | anything | ❌ `LEAD_CLOSED` |

`allowedNextStatuses` on the lead object always states the same rule, so a
client never has to hardcode the table.

---

## 6. Phone formats accepted

Every one of these is the same customer and normalises to `01711000000`:

```
01711000000        01711-000000        01711 000000
+8801711000000     8801711000000       0088 01711 000000
+880 01711 000000  (0)1711-000000      1711000000
```

Anything that does not reduce to `/^01[3-9]\d{8}$/` is refused with `422`.
