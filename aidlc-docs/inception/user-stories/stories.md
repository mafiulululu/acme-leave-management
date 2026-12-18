# User Stories — Project 1: Leave Management (Acme Textiles)

**BMAD agent: PO (Sofia)**
**Stage:** Inception — User Stories, Part 2 (Gate F)
**Date:** 2026-12-14
**Status:** Generated from the approved Gate E Story Generation Plan — awaiting the user's approval at Gate F

---

## 1. Purpose And Format

This document carries **58 user stories**, each with **Given / When / Then** acceptance criteria and a `Traces to:` line on **every** criterion.

**The format**, per the approved plan §3.1:

```
**AC-1** — Given [a concrete, seeded state], when [one action by one actor], then [an observable outcome]
**Traces to:** [the rule identifiers] · FR-xx · BRD A-x
```

**The rules the format obeys:**

| Rule | Where it comes from |
|------|---------------------|
| **Given** is a **concrete, seeded** state — a named user, a real date range, a real balance. Never *"some requests"* | Plan §3.2 |
| **When** is **one** action by one actor | Plan §3.2 |
| **Then** is **observable** — a status code, a balance number, a visible field, a returned file. Never *"it works"* | Plan §3.2 |
| **Every criterion carries its source.** A criterion with no `Traces to` line is a defect | Plan §3.2; mentor Test rule 1 |
| **One outcome per criterion.** A criterion is never a compound "and" | Plan §3.3 |
| **A criterion traces to the rule *whose check it performs*** — a submission-side criterion never traces to an approval-side rule | Plan §3.4; SRS §5's Check column |
| **The working week is Friday–Saturday.** A criterion that counts working days names a Friday or a Saturday | Plan §3.3; SR-01 |
| **The year-end criterion fixes the year — 2028.** 28 December 2028 is a Thursday, so 28 Dec → 3 Jan is **2** working days in 2028 and **3** in 2029 — **5** total | Plan §3.3; SRS §6.2 |
| **A status code is named only where an approved rule fixes one** | Plan §3.3; mentor Build 7 |

**Sources.** `aidlc-docs/inception/requirements/requirements.md` (FR-01…FR-12, UX-01…UX-04, NFR-07, NFR-13, NFR-14) · `brd.md` (BR-1…BR-20, BN-1…BN-10, A-1…A-9, I-1…I-4) · `prd.md` (E-01…E-06, G-1…G-4, M-1…M-18) · `srs.md` (SR-01…SR-20, REL-1…REL-10, INV-1…INV-10 + INV-5a, the 17 endpoints) — plus the decisions D-P1-02, D-P1-07, D-P1-09, D-P1-10, D-P1-11, D-P1-12, D-P1-13, D-P1-14, D-P1-15, D-P1-16, D-P1-17, D-P1-18, D-P1-19, D-P1-20, D-P1-21, D-P1-22, D-P1-24, D-P1-39, **D-P1-40**, **D-P1-41**, **D-P1-42**.

**No business rule is invented** (plan limit **L1**). Where the approved set says nothing, this document says nothing.

---

## 2. The Seeded Facts Used By These Criteria

The criteria below are concrete, so these are the concrete seed values they use. They are the mentor's **invented demo values** (NFR-03) and the **illustrative opening balances** (D-P1-07) — not confirmed Acme Textiles policy.

| Fact | Value | Source |
|------|-------|--------|
| The employee | **Rumana Begum** (`EMPLOYEE`), on **Rumana's** line manager **Tanvir Hasan** | Seed; SRS §3.1 |
| The second employee | **Shahidul Islam** (`EMPLOYEE`), on the same manager | Seed |
| The manager | **Tanvir Hasan** (`MANAGER`) | BRD §3.1 |
| The top manager | **Abdul Karim** (`MANAGER`), the single root of the hierarchy (`manager_id` is null) | SRS §3.1; D-P1-39 |
| The HR officer | **Nusrat Jahan** (`HR_OFFICER`) | BRD §3.1 |
| Opening balances, per leave type per calendar year | **Annual 10, Sick 10, Casual 5** | FR-03; SR-06; D-P1-07 |
| The weekend | **Friday and Saturday** | BR-1; NFR-11; SR-01 |
| The working-week demo range | **Thursday 28 December 2028 → Monday 3 January 2029** — 28 Dec 2028 is a **Thursday**, so the 29th and 30th are the weekend | SRS §6.2 |
| The Bangla name | **রুমানা বেগম** | NFR-14; BR-20 |
| The demo dataset | Contains **no leave request from the top manager** | D-P1-39 |
| The four leave types' identifiers | Annual, Sick, Casual — the **only** three | FR-09; SR-11 |

---

## 3. E-01 — Leave Types And Balances

*PRD capability group E-01 · Requirements FR-03, FR-09, FR-10 · Goals G-3 · Incident I-3*

### E-01-S1 — See the fixed list of leave types

**As an employee, I want to see the list of leave types I can apply for, so that I know which types my balance is counted on.**

**Traces to:** FR-09 · SR-11 · BR-11

**AC-1** — Given the seeded database holds exactly three leave types, when Rumana opens the leave-type list, then she sees exactly three entries — Annual Leave, Sick Leave and Casual Leave.
**Traces to:** SR-11 · FR-09 · BR-11

**AC-2** — Given any signed-in user, when they call the leave-type list endpoint, then the request is answered with the three types and a **200** status code.
**Traces to:** SR-11 · NFR-07 · FR-09

**AC-3** — Given a request to the leave-type list endpoint with no valid access token, when it is called, then it is refused with a **401** status code.
**Traces to:** SR-11 · NFR-07 · NFR-13

**AC-4** — Given the three seeded leave types, when any route is called that would create, rename or modify a leave type, then no such route is exposed and the types remain exactly three.
**Traces to:** SR-11 · BR-11 · D-P1-06, D-P1-12

---

### E-01-S2 — See my balance per leave type per leave year

**As an employee, I want to see my balance for each leave type and each leave year, so that I know what I have left.**

**Traces to:** FR-03 · SR-02 · BR-2 · INV-2

**AC-1** — Given Rumana holds an Annual Leave balance of 10 days and a Casual Leave balance of 5 days for leave year 2028, when she opens her balances, then she sees those two balances, each labelled with its leave type and its leave year.
**Traces to:** SR-02 · FR-03 · BR-2 · INV-2

**AC-2** — Given a balance row for a leave type and a calendar year, when the balances are read, then the remaining value shown is **opening days minus used days** for that exact leave type and calendar year.
**Traces to:** SR-02 · INV-2 · FR-03

**AC-3** — Given a signed-in employee, when they call the balances endpoint, then it is answered with their own balances and a **200** status code.
**Traces to:** SR-02 · NFR-07 · FR-03

**AC-4** — Given a signed-in user with no valid access token, when the balances endpoint is called, then it is refused with a **401** status code.
**Traces to:** SR-02 · NFR-07 · SR-14

**AC-5** — Given Rumana holds a balance for 2028, when she opens the balances, then no balance row is shown for a leave type and calendar year she does not hold one for.
**Traces to:** INV-2 · SR-02 · FR-03

---

### E-01-S3 — Have my balance move only when a request is approved

**As an employee, I want my balance to move only when a request is approved, so that a rejected or cancelled request never costs me any days.**

**Traces to:** FR-03 · SR-03 · INV-8 · BR-3 · A-4

**AC-1** — Given Rumana has 10 Annual Leave days in 2028 and 0 used, when she submits a request for 3 working days, then her 2028 Annual Leave balance still shows 10 days left.
**Traces to:** SR-03 · INV-8 · FR-03 · BR-3

**AC-2** — Given Rumana has 10 Annual Leave days in 2028 and 0 used, when her manager rejects that request, then her 2028 Annual Leave balance still shows 10 days left.
**Traces to:** SR-03 · INV-8 · FR-03 · A-4

**AC-3** — Given Rumana has 10 Annual Leave days in 2028 and 0 used, when she cancels that pending request, then her 2028 Annual Leave balance still shows 10 days left.
**Traces to:** SR-03 · INV-8 · FR-03 · A-4

**AC-4** — Given Rumana has 10 Annual Leave days in 2028 and 0 used, when her manager approves that 3-working-day request, then her 2028 Annual Leave balance shows **7** days left.
**Traces to:** SR-03 · INV-8 · FR-03 · BR-3 · A-4

---

### E-01-S4 — Be refused a request longer than my balance

**As an employee, I want a request longer than my balance to be refused, so that I am never left with a negative balance.**

**Traces to:** FR-03 · SR-04 · INV-3 · BR-4 · A-4

**AC-1** — Given Rumana has 3 Annual Leave days left in 2028, when she submits a request for 4 working days, then the submission is refused with a **409** status code.
**Traces to:** SR-04 · FR-03 · INV-3 · BR-4 · **D-P1-40**

**AC-2** — Given Rumana has 3 Annual Leave days left in 2028 and a request for 4 working days has been refused at submission, when her 2028 Annual Leave balance is read, then it still shows **3** days left and no days were reserved.
**Traces to:** SR-03 · SR-04 · INV-8 · FR-03

**AC-3** — Given a request is refused at submission because the working days exceed the balance, when the refusal is returned, then it names insufficient balance as the reason.
**Traces to:** SR-04 · FR-03 · NFR-07

**AC-4** — Given Rumana has 3 Annual Leave days left in 2028 and 0 used, when her manager approves a 4-working-day request for her, then the approval is refused with a **409** status code.
**Traces to:** SR-04 · FR-03 · INV-3 · BR-4 · A-4

**AC-5** — Given an approval is refused because the balance is insufficient, when the employee's balance is read afterwards, then it is unchanged.
**Traces to:** SR-03 · INV-3 · INV-8 · SR-04

---

### E-01-S5 — Have my leave year run from 1 January to 31 December

**As an employee, I want the leave year to be the calendar year, so that I can tell which year's balance a request draws on.**

**Traces to:** FR-10 · SR-02 · BR-2

**AC-1** — Given the leave year is the calendar year, when a balance row is created for 2028, then its leave year is **2028** and it covers 1 January to 31 December 2028.
**Traces to:** SR-02 · FR-10 · BR-2 · D-P1-10

**AC-2** — Given a request from 1 January 2029 to 31 January 2029, when it is submitted, then it draws on the **2029** balance and not on the 2028 balance.
**Traces to:** SR-02 · FR-10 · BR-2

---

### E-01-S6 — Have my request split across the years it touches

**As an employee, I want a request that crosses the year end split into one portion per leave year, so that one continuous absence is still one request.**

**Traces to:** FR-10 · SR-05 · REL-6 · INV-1 · INV-2 · BR-5

**AC-1** — Given the seeded employee has 10 Annual Leave days in leave year 2028 and 10 in 2029, when they submit a request from 28 December 2028 to 3 January 2029, then the request is split into 2 working days in 2028 and 3 working days in 2029 — **5 in total**.
**Traces to:** SR-01, INV-1 · FR-10 · BRD A-1 · SRS §6.2

**AC-2** — Given a request that does not cross the year end, when its split is read, then it has exactly one portion row.
**Traces to:** REL-6 · INV-1 · SR-05

**AC-3** — Given a request split into two portions, when the split rows are read, then the sum of their working days equals the request's own working days.
**Traces to:** INV-1 · SR-05 · FR-10

**AC-4** — Given a request split into two portions, when each portion is read, then each portion names the balance of the employee's own leave type and that portion's calendar year.
**Traces to:** REL-6, REL-7, INV-2 · SR-05 · FR-10

**AC-5** — Given a request that does not cross the year end, when the request is approved, then only one year is touched by the deduction.
**Traces to:** SR-05 · SR-03 · INV-8 · FR-10

---

### E-01-S7 — Start each new year with the opening balance, keeping last year's as history

**As an employee, I want each new year to start from the fixed opening balance while last year stays as history, so that my old records are still there.**

**Traces to:** FR-10 · SR-06 · BR-6

**AC-1** — Given the start of calendar year 2029, when a new year's balance row is created for an employee and leave type, then it starts at the fixed opening value — Annual 10, Sick 10, Casual 5.
**Traces to:** SR-06 · BR-6 · FR-10 · D-P1-07

**AC-2** — Given a 2028 balance that has been used down, when the 2029 balance is created, then the 2028 balance is unchanged.
**Traces to:** SR-06 · FR-10 · BR-6

**AC-3** — Given a request approved in 2028, when the employee's records are read in 2029, then that request is still retrievable.
**Traces to:** SR-12 · SR-06 · FR-10 · FR-11

**AC-4** — Given the opening balances shown to a user, when the balance is displayed, then it is labelled as an illustrative demo value rather than confirmed HR policy.
**Traces to:** SR-06 · FR-03 · BR-6 · D-P1-07

---

## 4. E-02 — Applying For Leave

*PRD capability group E-02 · Requirements FR-01, UX-01, UX-02 · Goals G-1 · Incident I-1*

### E-02-S1 — Preview my working days and balance left before sending

**As an employee, I want to see how many working days my request costs and what will be left, so that I do not apply blind.**

**Traces to:** FR-01 · UX-01 · SR-01 · BR-1 · A-1 · I-1

**AC-1** — Given Rumana picks Thursday 28 December 2028 and Monday 3 January 2029 for an Annual Leave request, when the preview is requested, then it shows **3 working days** for a request that starts on 28 December 2028 — Friday 29 December and Saturday 30 December are not counted.
**Traces to:** SR-01 · FR-01 · UX-01 · BR-1 · **I-1**

**AC-2** — Given Rumana has 10 Annual Leave days in 2028 and 0 used, when the preview is requested for a 3-working-day range in 2028, then it shows the balance left after it — **7 days**.
**Traces to:** UX-01 · FR-03 · BR-1 · A-1

**AC-3** — Given the preview is requested, when the response is returned, then it names the working days and the balance left, and creates **no** leave request.
**Traces to:** UX-01 · FR-01 · SR-03

**AC-4** — Given both dates are picked, when the preview is requested, then the working days and balance left are shown without the request being sent.
**Traces to:** UX-01 · FR-01

**AC-5** — Given the same date range is previewed and then submitted, when both are compared, then they show the same working-day count.
**Traces to:** SR-01 · FR-01 · INV-1

**AC-6** — Given a preview request with no valid access token, when it is called, then it is refused with a **401** status code.
**Traces to:** NFR-07 · FR-01 · SR-15

**AC-7** — Given a preview request with a missing end date, when it is called, then it is refused with a **422** status code naming `end_date`.
**Traces to:** NFR-07 · UX-02 · FR-01

---

### E-02-S2 — Submit a request with type, dates and reason

**As an employee, I want to submit a leave request with a type, dates and a reason, so that my manager has what they need to decide.**

**Traces to:** FR-01 · SR-01 · INV-1

**AC-1** — Given Rumana submits an Annual Leave request from 3 January 2029 to 5 January 2029 with a reason, when the request is accepted, then it is created with status **PENDING** and a recorded working-day count of **3**.
**Traces to:** FR-01 · SR-01 · INV-1

**AC-2** — Given a request is created, when it is read back, then it carries the leave type, the start date, the end date and the reason.
**Traces to:** FR-01 · SR-01 · REL-3

**AC-3** — Given a request is created, when it is read back, then its working-day count excludes Friday and Saturday.
**Traces to:** SR-01 · FR-01 · NFR-11

**AC-4** — Given a valid submission, when it is accepted, then the response carries a **201** status code.
**Traces to:** FR-01 · NFR-07

**AC-5** — Given a submission with no valid access token, when it is called, then it is refused with a **401** status code.
**Traces to:** NFR-07 · FR-01 · SR-15

**AC-6** — Given a submission with an end date earlier than the start date, when it is called, then it is refused with a **422** status code naming `end_date`.
**Traces to:** NFR-07 · UX-02 · SRS §3.3

---

### E-02-S3 — See an error beside the field that caused it, keeping what I typed

**As an employee, I want the error to appear beside the field that caused it and my typing to survive, so that I can fix one thing without starting again.**

**Traces to:** UX-02 · NFR-07

**AC-1** — Given Rumana has typed a reason of "Fever — going to the doctor", when she enters an end date earlier than the start date and submits, then the error appears beside the end-date field and the message reads in plain words that the end date must be on or after the start date.
**Traces to:** UX-02 · NFR-07

**AC-2** — Given a submission is refused with a **422**, when the form is re-read, then the typed reason, the chosen leave type and the typed dates are all still there.
**Traces to:** UX-02 · NFR-07

**AC-3** — Given a submission is refused with a **422**, when the response is read, then it names the offending field rather than returning a general failure.
**Traces to:** UX-02 · NFR-07

**AC-4** — Given a submission is refused, when the error is returned, then it is a clear message and **never** a crash or a stack trace.
**Traces to:** NFR-07 · BR-9 · mentor Build 7

---

### E-02-S4 — Be refused a request longer than my balance, and told why

**As an employee, I want a request longer than my balance to be refused at submission with the reason, so that I learn it before a manager spends a decision on it.**

**Traces to:** FR-03 · SR-04 · A-4 · I-3

**AC-1** — Given Rumana has 3 Annual Leave days left in 2028, when she submits a request for 4 working days, then the submission is refused with a **409** status code.
**Traces to:** SR-04 · FR-03 · INV-3 · BR-4 · **D-P1-40**

**AC-2** — Given a submission is refused because the working days exceed the balance, when the response body is read, then it names insufficient balance as the reason.
**Traces to:** SR-04 · FR-03 · NFR-07 · A-4

**AC-3** — Given Rumana has 3 Annual Leave days left in 2028, when her 4-working-day submission is refused, then her balance still shows **3** days left and no days are reserved.
**Traces to:** SR-03 · SR-04 · INV-8 · FR-03

**AC-4** — Given a request within the balance is submitted by the same employee on the same dates, then it is accepted — the refusal is caused by the balance and not by the request itself.
**Traces to:** SR-04 · FR-03 · A-4

---

### E-02-S5 — Be refused a request that overlaps another of mine, and told why

**As an employee, I want a request that overlaps another of mine to be refused, so that one absence is never claimed twice.**

**Traces to:** FR-04 · SR-07 · INV-4 · A-5 · I-2

**AC-1** — Given Rumana holds an approved Annual Leave request from 3 January 2029 to 7 January 2029, when she submits a request from 5 January 2029 to 9 January 2029, then the submission is refused with a **409** status code.
**Traces to:** SR-07 · FR-04 · INV-4 · BR-7 · **I-2**

**AC-2** — Given Rumana holds an approved request ending 7 January 2029, when she submits a request starting on **7 January 2029** — the last day of the approved one — then the submission is refused with a **409** status code.
**Traces to:** SR-07 · FR-04 · INV-4 · A-5 · **I-2**

**AC-3** — Given a submission is refused for overlap, when the response body is read, then it names the overlapping request as the reason.
**Traces to:** SR-07 · FR-04 · NFR-07 · A-5

**AC-4** — Given Rumana holds an approved request from 3 January 2029 to 7 January 2029, when she submits a request from 8 January 2029 to 10 January 2029, then it is accepted — the refusal is caused by the overlap and not by the request itself.
**Traces to:** SR-07 · FR-04 · A-5

**AC-5** — Given a submission is refused for overlap, when the employee's balances are read, then no days were reserved or moved.
**Traces to:** SR-03 · SR-07 · INV-8 · FR-03

---

### E-02-S6 — See my year-crossing request split into one portion per leave year before sending it

**As an employee, I want to see my year-crossing request split per leave year before I send it, so that I know which year's balance it draws on.**

**Traces to:** FR-10 · SR-02 · REL-6 · INV-1

**AC-1** — Given Rumana has 10 Annual Leave days in 2028 and 10 in 2029, when she previews a request from 28 December 2028 to 3 January 2029, then the preview shows **2 working days in 2028** and **3 working days in 2029**.
**Traces to:** SR-01, INV-1, REL-6 · FR-10 · SRS §6.2

**AC-2** — Given a preview of a request that does not cross the year end, then the preview shows a single portion for one leave year.
**Traces to:** REL-6 · SR-02 · FR-10

**AC-3** — Given a year-crossing request is submitted, when its split is read, then it holds one portion row per calendar year the request touches.
**Traces to:** REL-6 · INV-1 · FR-10

**AC-4** — Given a request within the balance in every year it touches is submitted, then it is accepted — the split itself is not a refusal.
**Traces to:** SR-05 · FR-10 · BR-5

---

## 5. E-03 — Requests And Request Records

*PRD capability group E-03 · Requirements FR-04, FR-05, FR-11, FR-12, UX-04 · Goals G-1, G-3 · Incident I-2*

### E-03-S1 — See my own requests, paged and filtered

**As an employee, I want to see my own requests as a paged, filterable list, so that I can find the one I am looking for.**

**Traces to:** FR-11 · FR-12 · SR-12 · REL-2

**AC-1** — Given Rumana holds three requests, when she opens her request list, then all three are listed and no one else's request appears.
**Traces to:** SR-12 · FR-11 · SR-14 · REL-2

**AC-2** — Given Rumana holds requests in more than one status, when she filters the list by status, then only the requests with the chosen status are returned.
**Traces to:** FR-12 · SR-12 · mentor Build 8

**AC-3** — Given Rumana holds more requests than fit on one page, when she opens her request list, then the list is paged and the response names the total and the page.
**Traces to:** FR-12 · mentor Build 8 · SR-12

**AC-4** — Given a signed-in employee, when they call the request-list endpoint, then it is answered with **200** status code.
**Traces to:** FR-12 · NFR-07

**AC-5** — Given a request to the request-list endpoint with no valid access token, when it is called, then it is refused with a **401** status code.
**Traces to:** NFR-07 · NFR-13 · SR-15

---

### E-03-S2 — Open one request and see its working days

**As an employee, I want to open one of my requests and see its working days, so that I know exactly what I asked for.**

**Traces to:** FR-11 · SR-01

**AC-1** — Given Rumana holds a request from 3 January 2029 to 5 January 2029, when she opens it, then it shows **3 working days**.
**Traces to:** SR-01 · FR-11 · NFR-11

**AC-2** — Given Rumana opens her own request, then the working days shown exclude Friday and Saturday.
**Traces to:** SR-01 · FR-11 · NFR-11

**AC-3** — Given a signed-in employee, when they open one of their own requests, then the request-detail endpoint is answered with a **200** status code.
**Traces to:** FR-11 · NFR-07

**AC-4** — Given a signed-in employee, when they open **another employee's** request, then it is refused with a **404** status code — never 403.
**Traces to:** SR-14 · FR-11 · NFR-13 · BR-14

---

### E-03-S3 — Open one request and see its balance impact

**As an employee, I want to open one of my requests and see its balance impact, so that I know what it costs me.**

**Traces to:** FR-11 · SR-03 · INV-2

**AC-1** — Given Rumana holds a pending request for 3 working days of Annual Leave, when she opens it, then the balance impact shown is **3 working days against her Annual Leave balance for that leave year**.
**Traces to:** FR-11 · SR-03 · INV-2

**AC-2** — Given the request is still pending, when its balance impact is shown, then it is shown as an impact and **no days have been deducted**.
**Traces to:** SR-03 · INV-8 · FR-03 · FR-11

**AC-3** — Given the request has been approved, when its balance impact is shown, then the days are shown as deducted from the employee's balance for that leave type and leave year.
**Traces to:** SR-03 · INV-8 · FR-03 · FR-11

---

### E-03-S4 — Open one request and see its decision history

**As an employee, I want to open one of my requests and see who decided it, when and why, so that I know what happened.**

**Traces to:** FR-11 · SR-13 · INV-7 · BR-13

**AC-1** — Given a request rejected by Tanvir Hasan with the comment "Cover is short that week", when Rumana opens it, then the record shows the status **REJECTED**, the decider, the decision time and the comment.
**Traces to:** SR-13 · FR-11 · BR-13 · INV-7

**AC-2** — Given a request rejected with a comment, when the HR officer reads that record, then the comment and the decider are shown to the HR officer.
**Traces to:** SR-13 · SR-16 · FR-11 · BR-13

**AC-3** — Given a request that is still pending, when it is read, then it shows **no** decider and **no** decision time.
**Traces to:** INV-7 · SR-08 · FR-11

**AC-4** — Given a request that has been decided, when it is read, then it shows **both** a decider and a decision time.
**Traces to:** INV-7 · SR-13 · FR-11

**AC-5** — Given a rejected request, when it is read, then it carries a non-empty manager comment.
**Traces to:** INV-6 · SR-10 · FR-11 · SR-13

**AC-6** — Given a request that was cancelled, when it is read, then it is still retrievable by its owner with status **CANCELLED**.
**Traces to:** SR-12 · INV-9 · FR-11

**AC-7** — Given a request that was rejected, when it is read, then it is still retrievable by its owner with status **REJECTED**.
**Traces to:** SR-12 · INV-9 · FR-11

---

### E-03-S5 — See the reason on the request details, not on the list

**As an employee, I want the leave reason shown on the request details and not in the manager's pending list, so that my reason stays with my request.**

**Traces to:** FR-02

**AC-1** — Given Tanvir Hasan opens the details of a team member's request, then the reason is shown there.
**Traces to:** FR-02 · D-P1-22 · SR-13

**AC-2** — Given Tanvir Hasan opens his team's pending list, then no request in that list shows the leave reason.
**Traces to:** FR-02 · D-P1-22 · mentor Build 8

**AC-3** — Given Tanvir Hasan opens his team's pending list, then each entry shows the employee's name, the leave type, the dates and the requested working days.
**Traces to:** FR-02 · UX-03 · D-P1-22

**AC-4** — Given a request's reason, when the HR officer reads that record, then the reason is visible to the HR officer.
**Traces to:** FR-02 · SR-16 · SRS §3.3

---

### E-03-S6 — Cancel my own pending request

**As an employee, I want to cancel my own request while it is still pending, so that a plan I no longer need stops waiting for a decision.**

**Traces to:** FR-05 · SR-08 · BR-8 · A-6

**AC-1** — Given Rumana holds a request with status **PENDING**, when she cancels it, then the cancel endpoint is answered with a **200** status code and the request's status becomes **CANCELLED**.
**Traces to:** SR-08 · FR-05 · BR-8 · A-6

**AC-2** — Given Rumana cancels her pending request, when her balances are read, then they are unchanged.
**Traces to:** SR-03 · INV-8 · FR-03 · FR-05

**AC-3** — Given Rumana holds a pending request, when the cancel endpoint is called with no valid access token, then it is refused with a **401** status code.
**Traces to:** NFR-07 · SR-08 · SR-15

**AC-4** — Given a request belongs to Shahidul Islam, when Rumana calls the cancel endpoint for it, then it is refused with a **404** status code.
**Traces to:** SR-08 · SR-14 · FR-05 · NFR-13

---

### E-03-S7 — Be refused a cancel once a decision exists

**As an employee, I want to be stopped from cancelling once a decision exists, so that a decided request stays a record.**

**Traces to:** FR-05 · SR-08 · INV-9 · A-6

**AC-1** — Given Rumana's request has status **APPROVED**, when she calls the cancel endpoint, then it is refused with a **409** status code.
**Traces to:** SR-08 · FR-05 · INV-9 · A-6

**AC-2** — Given Rumana's request has status **REJECTED**, when she calls the cancel endpoint, then it is refused with a **409** status code.
**Traces to:** SR-08 · FR-05 · INV-9 · A-6

**AC-3** — Given a cancel is refused because a decision exists, when the request is read, then its status and its decider are unchanged.
**Traces to:** INV-7 · INV-9 · SR-08 · FR-11

---

### E-03-S8 — See my request kept with its four possible statuses

**As an employee, I want my request kept with one of four statuses, so that I can always see what happened to it.**

**Traces to:** FR-11 · SR-08 · SR-12 · INV-9 · BR-12

**AC-1** — Given a request is read, then its status is one of exactly four — **PENDING, APPROVED, REJECTED, CANCELLED**.
**Traces to:** SR-08 · FR-11 · BR-12 · D-P1-08

**AC-2** — Given a request is cancelled, when it is read later, then it is still retrievable with status **CANCELLED** and has not been deleted.
**Traces to:** SR-12 · INV-9 · FR-11 · BR-12

**AC-3** — Given a request is rejected, when it is read later, then it is still retrievable with status **REJECTED** and has not been deleted.
**Traces to:** SR-12 · INV-9 · FR-11 · BR-12

**AC-4** — Given the request list is read, when a cancelled request is listed, then it appears with status **CANCELLED**.
**Traces to:** SR-12 · FR-11 · SR-08

**AC-5** — Given any request in any status, when it is read, then the status reflects the request's current and final state.
**Traces to:** SR-08 · INV-7 · FR-11 · SR-13

---

### E-03-S9 — Be refused a request that overlaps another of mine

**As an employee, I want an overlapping request refused, so that my own absences are never counted twice.**

**Traces to:** FR-04 · SR-07 · INV-4 · BR-7 · A-5

**AC-1** — Given Rumana holds a pending request from 3 January 2029 to 7 January 2029, when she submits a request from 7 January 2029 to 9 January 2029, then the submission is refused with a **409** status code.
**Traces to:** SR-07 · FR-04 · INV-4 · BR-7 · A-5

**AC-2** — Given the overlap refusal is returned, when the response body is read, then it names the overlap as the reason.
**Traces to:** SR-07 · FR-04 · NFR-07

**AC-3** — Given the overlap refusal is returned, when the balances are read, then no days were reserved or moved.
**Traces to:** SR-03 · SR-07 · INV-8 · FR-03

**AC-4** — Given two requests of **different** employees overlap in date, when the second is submitted, then it is accepted — the overlap rule applies to one employee's own requests.
**Traces to:** SR-07 · FR-04 · INV-4

---

### E-03-S10 — See an empty list say what to do next

**As an employee, I want an empty request list to say what to do, so that I know what I can do rather than seeing a blank screen.**

**Traces to:** UX-04

**AC-1** — Given Rumana has never submitted a request, when she opens her request list, then it shows a message that says what to do next rather than an empty screen.
**Traces to:** UX-04 · FR-11

**AC-2** — Given an empty list is shown, when its message is read, then it names the action the employee can take.
**Traces to:** UX-04

**AC-3** — Given an empty list is shown, when it is read, then it names **no** request record that does not exist.
**Traces to:** UX-04 · SR-12 · FR-11

---

## 6. E-04 — Manager Decision

*PRD capability group E-04 · Requirements FR-02, UX-03 · Goals G-2 · Incidents I-2, I-3*

### E-04-S1 — See my team's pending requests first

**As a manager, I want to land on my team's pending requests, so that the requests waiting for me are the first thing I see.**

**Traces to:** FR-02 · UX-03 · SR-09

**AC-1** — Given Tanvir Hasan has two pending requests and one already-approved request from his team, when he opens his pending list, then the two pending requests are listed and the approved one is not in that list.
**Traces to:** UX-03 · FR-02 · SR-09

**AC-2** — Given Tanvir Hasan opens his pending list, then every request in it belongs to a member of his own team.
**Traces to:** SR-09 · FR-02 · BR-9 · BRD A-2

**AC-3** — Given Tanvir Hasan opens his pending list, when it is returned, then the response carries a **200** status code.
**Traces to:** FR-02 · NFR-07

**AC-4** — Given Rumana, who is an employee, calls the manager pending-list endpoint, then it is refused with a **403** status code.
**Traces to:** SR-09 · NFR-06 · FR-02 · NFR-07

**AC-5** — Given a request to the manager pending-list endpoint with no valid access token, when it is called, then it is refused with a **401** status code.
**Traces to:** NFR-07 · SR-09 · SR-15

---

### E-04-S2 — See the requested working days before deciding

**As a manager, I want to see the working days a request asks for before I decide, so that I judge the real cost.**

**Traces to:** FR-02 · SR-01

**AC-1** — Given a team member's request from 3 January 2029 to 5 January 2029, when Tanvir Hasan opens its details, then it shows **3 working days**.
**Traces to:** SR-01 · FR-02 · NFR-11

**AC-2** — Given the request's range covers a Friday and a Saturday, when the working days are shown, then neither the Friday nor the Saturday is counted.
**Traces to:** SR-01 · FR-02 · NFR-11 · **I-1**

**AC-3** — Given a signed-in manager, when they open a request of their own team, then the request-detail endpoint is answered with a **200** status code.
**Traces to:** FR-02 · NFR-07

**AC-4** — Given a request of **another** team, when Tanvir Hasan opens its details, then it is refused with a **404** status code.
**Traces to:** SR-09 · SR-14 · FR-02 · NFR-13

---

### E-04-S3 — See the current and projected balance per affected year before deciding

**As a manager, I want to see the current balance and the balance after approval, per affected year, so that I decide against the balance that will actually be left.**

**Traces to:** FR-02 · SR-05 · INV-3 · A-2

**AC-1** — Given a team member holds 5 Annual Leave days left in 2028 and requests 3 working days, when Tanvir Hasan opens the details, then he sees the current balance of **5** and the projected balance of **2**.
**Traces to:** FR-02 · SR-05 · INV-3 · BRD A-2

**AC-2** — Given a request crosses the year end, when Tanvir Hasan opens the details, then the working-day breakdown and the remaining balance are shown **per affected year**.
**Traces to:** FR-02 · SR-05 · INV-1 · FR-10

**AC-3** — Given the request is still pending, when the projected balance is shown, then it is a projection and the employee's actual balance is still the current one.
**Traces to:** SR-03 · INV-8 · FR-02 · FR-03

**AC-4** — Given a request that would take the balance below zero, when the projected balance is shown, then it shows a value below zero.
**Traces to:** INV-3 · SR-04 · FR-02 · FR-03

---

### E-04-S4 — Approve a request in one step, with the comment box there

**As a manager, I want to approve a request in a single step with the comment box beside me, so that a decision is not deferred behind another screen.**

**Traces to:** FR-02 · UX-03 · SR-10 · A-2

**AC-1** — Given a team member's pending request, when Tanvir Hasan approves it with an optional comment, then the approve endpoint is answered with a **200** status code and the request's status becomes **APPROVED**.
**Traces to:** FR-02 · SR-10 · UX-03 · BRD A-2

**AC-2** — Given the decision screen is shown, then the comment box is visible **on the decision step itself**, with no second page and no modal in between.
**Traces to:** UX-03 · FR-02

**AC-3** — Given a request is approved, when the employee's balance is read, then it has moved down by the request's working days for that leave type and leave year.
**Traces to:** SR-03 · INV-8 · FR-03 · BRD A-4

**AC-4** — Given an approval carries a comment, when the request is read, then the comment is stored on the request.
**Traces to:** SR-10 · FR-02 · BR-10

**AC-5** — Given a manager calls the approve endpoint with no valid access token, then it is refused with a **401** status code.
**Traces to:** NFR-07 · SR-09 · SR-15

**AC-6** — Given Rumana, who is an employee, calls the approve endpoint, then it is refused with a **403** status code.
**Traces to:** SR-09 · NFR-06 · FR-02 · NFR-07

**AC-7** — Given a request of **another** team, when Tanvir Hasan calls the approve endpoint, then it is refused with a **404** status code.
**Traces to:** SR-09 · SR-14 · FR-02 · NFR-13

**AC-8** — Given a request that has already been decided, when the approve endpoint is called, then it is refused with a **409** status code.
**Traces to:** SR-09 · SRS §2.4 · INV-7

---

### E-04-S5 — Reject a request, with a comment required

**As a manager, I want a rejection to require a comment, so that the employee always knows why the request was refused.**

**Traces to:** FR-02 · UX-03 · SR-10 · INV-6 · A-3

**AC-1** — Given a team member's pending request, when Tanvir Hasan rejects it with the comment "Cover is short that week", then the reject endpoint is answered with a **200** status code and the request's status becomes **REJECTED**.
**Traces to:** FR-02 · SR-10 · INV-6 · BRD A-3

**AC-2** — Given Tanvir Hasan calls the reject endpoint with no comment, then it is refused with a **422** status code and the request's status stays **PENDING**.
**Traces to:** SR-10 · INV-6 · NFR-07 · BRD A-3

**AC-3** — Given a request is rejected, when the employee's balance is read, then it is unchanged.
**Traces to:** SR-03 · INV-8 · FR-03 · FR-02

**AC-4** — Given a request is rejected, when it is read, then it carries a non-empty manager comment.
**Traces to:** INV-6 · SR-10 · FR-11

**AC-5** — Given a manager calls the reject endpoint with no valid access token, then it is refused with a **401** status code.
**Traces to:** NFR-07 · SR-09 · SR-15

**AC-6** — Given a request of **another** team, when Tanvir Hasan calls the reject endpoint, then it is refused with a **404** status code.
**Traces to:** SR-09 · SR-14 · FR-02 · NFR-13

**AC-7** — Given a request that has already been decided, when the reject endpoint is called, then it is refused with a **409** status code.
**Traces to:** SR-09 · SRS §2.4 · INV-7

---

### E-04-S6 — Have my comment shown to the employee and HR, but not in the letter

**As a manager, I want my comment recorded on the request for the employee and HR, and kept out of the letter, so that my reason is documented without appearing on the official document.**

**Traces to:** FR-02 · FR-06 · SR-10 · BR-10

**AC-1** — Given a request was rejected with the comment "Cover is short that week", when Rumana opens the request, then she sees that comment.
**Traces to:** SR-10 · FR-02 · BR-10

**AC-2** — Given a request was rejected with a comment, when the HR officer reads that record, then the comment is shown to the HR officer.
**Traces to:** SR-10 · SR-16 · BR-10 · FR-02

**AC-3** — Given an approved request carries a manager comment, when the owner downloads the letter, then the letter contains **no** comment.
**Traces to:** SR-10 · FR-06 · BR-10 · INV-10

**AC-4** — Given an approved request carries a manager comment, when the request record is read, then the comment is still stored on the request.
**Traces to:** SR-10 · FR-11 · BR-13

---

### E-04-S7 — Be stopped from approving a request longer than the balance

**As a manager, I want to be stopped from approving a request longer than the employee's balance, so that no balance ever goes below zero.**

**Traces to:** FR-02 · FR-03 · SR-04 · INV-3 · A-2 · A-4

**AC-1** — Given a team member holds 3 Annual Leave days left and a 4-working-day request, when Tanvir Hasan approves it, then the approval is refused with a **409** status code.
**Traces to:** SR-04 · FR-03 · INV-3 · BR-4 · BRD A-4 · **I-3**

**AC-2** — Given the approval is refused for insufficient balance, when the employee's balance is read, then it is unchanged and still shows **3** days left.
**Traces to:** SR-03 · INV-3 · INV-8 · FR-03

**AC-3** — Given the approval is refused for insufficient balance, when the request is read, then its status is still **PENDING**.
**Traces to:** INV-7 · SR-08 · FR-11

**AC-4** — Given a request whose working days equal the remaining balance exactly, when it is approved, then the approval succeeds and the balance reaches **0**.
**Traces to:** SR-04 · INV-3 · FR-03 · SR-03

---

### E-04-S8 — Be stopped from approving a request that overlaps another

**As a manager, I want to be stopped from approving a request that overlaps another of that employee's, so that one absence is never counted twice.**

**Traces to:** FR-02 · FR-04 · SR-07 · INV-4 · A-2 · A-5

**AC-1** — Given a team member holds an approved request from 3 January 2029 to 7 January 2029 and a second pending request from 5 January 2029 to 9 January 2029, when Tanvir Hasan approves the second, then the approval is refused with a **409** status code.
**Traces to:** SR-07 · FR-04 · INV-4 · BR-7 · BRD A-5 · **I-2**

**AC-2** — Given the second request starts on the **last day** of the approved one, when it is approved, then the approval is refused with a **409** status code.
**Traces to:** SR-07 · FR-04 · INV-4 · A-5 · **I-2**

**AC-3** — Given the approval is refused for overlap, when the employee's balance is read, then it is unchanged.
**Traces to:** SR-03 · INV-8 · SR-07 · FR-03

**AC-4** — Given the approval is refused for overlap, when the request is read, then its status is still **PENDING**.
**Traces to:** INV-7 · SR-08 · FR-11

---

### E-04-S9 — Be stopped from approving a request that crosses a short year

**As a manager, I want to be stopped from approving a request when one of the years it touches is short, so that no partial approval leaves the record contradicting the absence.**

**Traces to:** FR-02 · FR-10 · SR-05 · A-2

**AC-1** — Given a team member holds 10 Annual Leave days in 2028 and only **1** in 2029, when Tanvir Hasan approves that employee's request from 28 December 2028 to 3 January 2029, then the approval is refused.
**Traces to:** SR-05 · FR-10 · BR-5 · SRS §6.2 Case B

**AC-2** — Given the approval is refused because a year is short, when both years' balances are read, then **neither** balance changed.
**Traces to:** SR-05 · SR-03 · INV-8 · INV-3

**AC-3** — Given the approval is refused because a year is short, when the request is read, then its status is still **PENDING**.
**Traces to:** INV-7 · SR-08 · FR-11

**AC-4** — Given a team member holds 10 days in **both** 2028 and 2029, when Tanvir Hasan approves that same request, then the approval succeeds, 2 working days are deducted from 2028 and 3 from 2029.
**Traces to:** SR-05 · SR-01 · INV-1 · SRS §6.2 Case A

**AC-5** — Given the approval is refused because a year is short, when the refusal is returned, then it says the whole request is refused and **not** partially approved.
**Traces to:** SR-05 · FR-10 · BR-5 · NFR-07

---

### E-04-S10 — Be stopped from deciding my own request

**As a manager, I want to be stopped from deciding my own leave request, so that no request is decided by the person who asked for it.**

**Traces to:** FR-02 · SR-09 · INV-5 · INV-5a · BR-9 · A-2

**AC-1** — Given Tanvir Hasan has submitted his own leave request, when he calls the approve endpoint for it, then it is refused with a **409** status code.
**Traces to:** SR-09 · INV-5 · BR-9 · FR-02 · BRD A-2

**AC-2** — Given Tanvir Hasan has submitted his own leave request, when he calls the reject endpoint for it, then it is refused with a **409** status code.
**Traces to:** SR-09 · INV-5 · BR-9 · FR-02 · BRD A-2

**AC-3** — Given the self-approval is refused, when the request is read, then it carries **no** decider and its status is still **PENDING**.
**Traces to:** INV-5, INV-7 · SR-08 · FR-11

**AC-4** — Given a request record, when it is read, then its decider is never the same person as its owner.
**Traces to:** INV-5, INV-5a · REL-4 · BR-9

**AC-5** — Given a manager's own request is decided, when the decision history is read, then it names the deciding manager — not the requester.
**Traces to:** SR-13 · INV-5 · FR-11 · BR-13

---

### E-04-S11 — Be stopped from deciding another team's request

**As a manager, I want to be stopped from acting on another team's request, so that each manager decides only their own team.**

**Traces to:** FR-02 · SR-14 · SR-09 · A-2

**AC-1** — Given a request belongs to another manager's team, when Tanvir Hasan calls the approve endpoint for it, then it is refused with a **404** status code.
**Traces to:** SR-09 · SR-14 · FR-02 · BRD A-2

**AC-2** — Given a request belongs to another manager's team, when Tanvir Hasan calls the reject endpoint for it, then it is refused with a **404** status code.
**Traces to:** SR-09 · SR-14 · FR-02 · BRD A-2

**AC-3** — Given a request of another team is refused with **404**, then the refusal does not confirm that the record exists.
**Traces to:** SR-14 · NFR-13 · BR-14 · FR-02

**AC-4** — Given a request of another team, when Tanvir Hasan opens its details, then it is refused with a **404** status code.
**Traces to:** SR-09 · SR-14 · FR-02 · NFR-13

---

## 7. E-05 — Approval Letters

*PRD capability group E-05 · Requirement FR-06 · Goal G-4 · Incident I-4*

### E-05-S1 — Download the letter for my approved request

**As an employee, I want to download the letter for my approved request, so that I have the document the factory stands behind.**

**Traces to:** FR-06 · SR-19 · BR-19

**AC-1** — Given Rumana's request has status **APPROVED**, when she calls the letter endpoint for it, then it is answered with a **200** status code and a PDF body.
**Traces to:** SR-19 · FR-06 · BR-19

**AC-2** — Given Rumana's request is still **PENDING**, when she calls the letter endpoint for it, then it is refused with a **404** status code.
**Traces to:** SR-19 · FR-06 · SRS §2.3

**AC-3** — Given a signed-in employee calls the letter endpoint with no valid access token, then it is refused with a **401** status code.
**Traces to:** SR-19 · NFR-07 · SR-15

**AC-4** — Given the letter is returned, when it is downloaded, then it is a PDF and it is the **only** route that returns a non-JSON body.
**Traces to:** SR-19 · FR-06 · SRS §2.3

---

### E-05-S2 — Get the letter with exactly its seven fields in my chosen language

**As an employee, I want the letter to carry exactly its seven fields, in the language I choose, so that it is complete and readable.**

**Traces to:** FR-06 · SR-18 · SR-20 · NFR-14 · BR-18 · A-7

**AC-1** — Given a letter is rendered, when it is read, then it carries exactly **seven** fields — employee name, leave type, start date, end date, total working days, approval status, approval date.
**Traces to:** SR-18 · BR-18 · FR-06 · BRD A-7

**AC-2** — Given Rumana chooses English, when the letter is rendered, then it is in English with those seven fields.
**Traces to:** SR-18 · SR-20 · FR-06

**AC-3** — Given Rumana chooses Bangla, when the letter is rendered, then it is in Bangla with the **same seven** fields.
**Traces to:** SR-18 · SR-20 · NFR-14 · FR-06

**AC-4** — Given the letter is rendered in English and in Bangla, when the two are compared, then they carry the same seven fields.
**Traces to:** SR-18 · BR-18 · FR-06

**AC-5** — Given a letter is rendered, when it is read, then it contains **no** letterhead, **no** address and **no** signature line.
**Traces to:** SR-18 · D-P1-14 · BR-18 · FR-06

---

### E-05-S3 — Get the letter with no unresolved placeholder

**As an employee, I want no unresolved placeholder ever to appear on my letter, so that the document I hand to a bank or a doctor is not wrong.**

**Traces to:** FR-06 · SR-18 · INV-10 · A-7 · I-4

**AC-1** — Given a letter is rendered, when its text is read, then it contains **no** `{{...}}` placeholder.
**Traces to:** INV-10 · SR-18 · FR-06 · **I-4**

**AC-2** — Given a letter is rendered, when its text is read, then it does not begin with the text "Dear {{name}}".
**Traces to:** INV-10 · SR-18 · FR-06 · **I-4**

**AC-3** — Given a letter is rendered, when each of the seven fields is read, then each carries a value drawn from the retained approved request.
**Traces to:** INV-10 · SR-18 · SR-19 · FR-06

**AC-4** — Given the request was approved with a manager comment, when the letter is rendered, then no `{{...}}` placeholder appears anywhere in it.
**Traces to:** INV-10 · SR-10 · FR-06

---

### E-05-S4 — Get the letter with my name correct in both scripts

**As an employee, I want my name printed correctly in Bangla as well as English, so that the letter names me properly.**

**Traces to:** FR-06 · SR-20 · NFR-14 · A-7

**AC-1** — Given the seeded employee's name is stored as **রুমানা বেগম**, when the Bangla letter is rendered, then it shows **রুমানা বেগম** — not the English form and not an empty or corrupted value.
**Traces to:** SR-20 · NFR-14 · FR-06 · BRD A-7

**AC-2** — Given the same employee's name is stored in English, when the English letter is rendered, then it shows the English form.
**Traces to:** SR-20 · NFR-14 · FR-06

**AC-3** — Given the Bangla name is saved, when it is read back, then it is unchanged — the name round-trips through saving and printing.
**Traces to:** SR-20 · NFR-14 · BR-20

**AC-4** — Given a Bangla name is typed into the search field, when the search is run, then the matching record is found.
**Traces to:** SR-20 · BR-20 · NFR-14

---

### E-05-S5 — See the working-day breakdown by calendar year on a multi-year letter

**As an employee, I want my multi-year letter to show the working-day breakdown per year, so that the letter matches the year-end split that was approved.**

**Traces to:** FR-06 · FR-10 · SR-05 · INV-1

**AC-1** — Given a request from 28 December 2028 to 3 January 2029 was approved, when the letter is rendered, then it shows **2 working days in 2028** and **3 working days in 2029**.
**Traces to:** SR-05, INV-1 · FR-10 · SRS §6.2

**AC-2** — Given a request that does not cross the year end, when the letter is rendered, then it shows the total working days for that single leave year.
**Traces to:** SR-05 · FR-06 · FR-10

**AC-3** — Given a multi-year letter, when its breakdown is read, then the portions sum to the request's total working days.
**Traces to:** INV-1 · SR-05 · FR-10

---

### E-05-S6 — Get the letter generated on demand, with no copy stored

**As an employee, I want my letter generated when I ask for it, so that it always reflects the approval that was actually made.**

**Traces to:** FR-06 · SR-19

**AC-1** — Given a request was approved, when the letter is requested twice, then each response is generated from the retained approved request.
**Traces to:** SR-19 · FR-06 · BR-19

**AC-2** — Given an approved request has had its letter downloaded, when the stored data is examined, then **no** PDF copy of the letter is held for that request.
**Traces to:** SR-19 · BR-19 · D-P1-15 · FR-06

**AC-3** — Given an approved request's letter is rendered, when the request record is read, then the letter's seven fields come from that record rather than from a separately stored document.
**Traces to:** SR-19 · INV-10 · FR-06 · P-5

**AC-4** — Given a request is rejected, when the letter endpoint is called for it, then it is refused with a **404** status code and **no** file is produced.
**Traces to:** SR-19 · FR-06 · SRS §2.3

---

### E-05-S7 — Be refused another employee's letter

**As a manager or the HR officer, I want another employee's letter refused, so that the document that leaves the factory belongs only to its owner.**

**Traces to:** FR-06 · SR-14 · SR-19

**AC-1** — Given a request belongs to Shahidul Islam, when Tanvir Hasan calls the letter endpoint for it, then it is refused with a **404** status code.
**Traces to:** SR-19 · SR-14 · FR-06 · NFR-13

**AC-2** — Given a request belongs to any employee, when Nusrat Jahan the HR officer calls the letter endpoint for it, then it is refused with a **404** status code.
**Traces to:** SR-16, SR-19 · FR-06 · BR-16 · D-P1-15

**AC-3** — Given the HR officer requests a letter, then the refusal does not confirm that the record exists.
**Traces to:** SR-14 · NFR-13 · BR-14 · FR-06

**AC-4** — Given the request's owner calls the letter endpoint for their own approved request, then it is answered with a **200** status code.
**Traces to:** SR-19 · FR-06 · SR-14

---

### E-05-S8 — Get the letter in the template for my leave type, or the generic one

**As an employee, I want the letter to use the template for my leave type when one exists, and the generic one otherwise, so that the wording matches the leave I am taking.**

**Traces to:** FR-06 · SR-18 · REL-9

**AC-1** — Given an active Annual Leave template exists for the requested locale, when an Annual Leave letter is rendered, then the **leave-type-specific** template is used.
**Traces to:** REL-9 · SR-18 · FR-06

**AC-2** — Given no active template exists for that leave type in that locale, when the letter is rendered, then the **generic** template for that locale is used.
**Traces to:** REL-9 · SR-18 · FR-06

**AC-3** — Given the chosen template, when it is rendered, then it is one whose `is_active` value is **true**.
**Traces to:** REL-9 · SRS §3.6 · FR-06

**AC-4** — Given the chosen template is rendered, when the letter is read, then it holds the same seven fields as every other rendering.
**Traces to:** SR-18 · INV-10 · FR-06

---

## 8. E-06 — Access, Accounts And The Demo Dataset

*PRD capability group E-06 · Requirements FR-07, FR-08, FR-12, UX-04 · Goals G-2, G-3*

### E-06-S1 — Sign in with email and password

**As an employee, I want to sign in with my email address and password, so that the system knows who I am.**

**Traces to:** FR-07 · SR-15 · BR-15

**AC-1** — Given a seeded account's correct email and password, when they are submitted to the login endpoint, then it is answered with a **200** status code and an access token.
**Traces to:** SR-15 · FR-07 · BR-15

**AC-2** — Given a correct email with a wrong password, when they are submitted, then the request is refused with a **401** status code and **no** token is issued.
**Traces to:** NFR-07 · FR-07 · mentor Build 7

**AC-3** — Given a malformed login body, when it is submitted, then the request is refused with a **422** status code naming the bad field.
**Traces to:** NFR-07 · FR-07 · mentor Build 7

**AC-4** — Given a signed-in user's details, when the login response is read, then it carries the user's identity and their role.
**Traces to:** SR-15 · FR-07 · BR-15

**AC-5** — Given a seeded account whose `is_active` value is **false**, when its correct email and password are submitted to the login endpoint, then the request is refused with the **same 401 status code** as for invalid credentials and **no** token is issued.
**Traces to:** SR-15 · FR-07 · NFR-07 · **D-P1-41**

---

### E-06-S2 — Have my role read from my account, not chosen at sign-in

**As an employee, I want my role decided by my account record, so that nobody can pick a role to gain access.**

**Traces to:** FR-07 · SR-15 · REL-4

**AC-1** — Given Rumana signs in, when the login response is read, then the role shown is **EMPLOYEE** — the role stored on her account record.
**Traces to:** SR-15 · REL-4 · FR-07 · D-P1-18

**AC-2** — Given Tanvir Hasan signs in, when the login response is read, then the role shown is **MANAGER**.
**Traces to:** SR-15 · REL-4 · FR-07 · D-P1-18

**AC-3** — Given Nusrat Jahan signs in, when the login response is read, then the role shown is **HR_OFFICER**.
**Traces to:** SR-15 · REL-4 · FR-07 · D-P1-18

**AC-4** — Given the login request body carries a role field, when the request is submitted, then the role field is ignored and the role comes from the account record.
**Traces to:** SR-15 · REL-4 · FR-07 · D-P1-18

**AC-5** — Given a signed-in user, when any route that would set or change a role is called, then no such route is exposed.
**Traces to:** SR-15 · BR-15 · FR-07 · SRS §2.6

---

### E-06-S3 — See only my own records; anyone else's answer 404

**As an employee, I want to see only my own records, so that other people's leave is not mine to see.**

**Traces to:** FR-12 · SR-14 · BR-14 · NFR-13 · A-8

**AC-1** — Given a request belongs to Shahidul Islam, when Rumana opens it, then it is refused with a **404** status code.
**Traces to:** SR-14 · BR-14 · NFR-13 · BRD A-8

**AC-2** — Given another employee's record is refused, then the refusal is **404** and never **403**, so the system does not confirm that the record exists.
**Traces to:** SR-14 · NFR-13 · BR-14 · FR-12

**AC-3** — Given Rumana opens her own request list, then it contains only requests she owns.
**Traces to:** SR-14 · REL-2 · FR-12 · BRD A-8

**AC-4** — Given any signed-in user calls a record-scoped route for a record that is not theirs and is not within their role's access, then the answer is **404**.
**Traces to:** SR-14 · SR-16 · NFR-13 · FR-12

---

### E-06-S4 — See my team's records as a manager, and no other team's

**As a manager, I want to see my own team's records and no other team's, so that each manager decides only their own people.**

**Traces to:** FR-12 · SR-14 · SR-09 · A-8

**AC-1** — Given Tanvir Hasan's team contains Rumana and Shahidul Islam, when he opens his team's list, then it contains requests from both of them and from nobody else.
**Traces to:** SR-09 · SR-14 · FR-12 · BRD A-8

**AC-2** — Given a request belongs to another manager's team, when Tanvir Hasan opens it, then it is refused with a **404** status code.
**Traces to:** SR-09 · SR-14 · NFR-13 · BRD A-8

**AC-3** — Given Tanvir Hasan opens a request of his own team, then the response carries a **200** status code.
**Traces to:** SR-09 · FR-12 · NFR-07

**AC-4** — Given a manager's own request, when it appears in the team's list, then it is visible to the manager but the manager cannot decide it.
**Traces to:** SR-09 · INV-5 · BR-9 · FR-02

---

### E-06-S5 — Have the HR officer read every record and balance, and change nothing

**As the HR officer, I want to read every employee's records and balances, so that I can trust every balance I read.**

**Traces to:** FR-12 · SR-16 · BR-16 · A-9

*This story carries **two criteria** — one proving the read, one proving the refusal of any change — because SR-16's check names two distinct outcomes ("an HR officer may read records and balances; **no** write route is exposed to the role"). Plan §3.3.*

**AC-1** — Given Nusrat Jahan signs in, when she calls the HR request-list endpoint, then it is answered with a **200** status code and every employee's requests, paged and filterable by status, employee and leave type.
**Traces to:** SR-16 · FR-12 · BR-16 · BN-3

**AC-2** — Given Nusrat Jahan signs in, when she calls the HR balances endpoint, then it is answered with a **200** status code and every employee's balances, per leave type per leave year.
**Traces to:** SR-16 · FR-03 · BR-16 · BN-3

**AC-3** — Given Nusrat Jahan calls the HR request-detail endpoint for one employee's request, then it is answered with a **200** status code and shows the decision history.
**Traces to:** SR-16 · SR-13 · FR-11 · BR-16

**AC-4** — Given the HR officer is signed in, when any create, approve, reject, cancel or modify route is called, then no such route is exposed to that role and the request is refused with a **403** status code.
**Traces to:** SR-16 · D-P1-11 · BRD A-9 · NFR-06

**AC-5** — Given the HR officer is signed in, when the balances are read, then no balance is changed by the read.
**Traces to:** SR-03 · INV-8 · SR-16 · FR-03

---

### E-06-S6 — Have the HR officer refused a letter

**As the HR officer, I want to be refused an employee's letter, so that the one document that leaves the factory stays with its owner.**

**Traces to:** FR-06 · SR-16 · A-9

**AC-1** — Given Nusrat Jahan calls the letter endpoint for any employee's approved request, then it is refused with a **404** status code.
**Traces to:** SR-16, SR-19 · FR-06 · BR-16 · D-P1-15

**AC-2** — Given the HR officer can read every employee's request record, when the record is read, then it carries no letter content.
**Traces to:** SR-16 · BR-16 · FR-06 · INV-10

**AC-3** — Given the HR officer's read access, when the refusal is returned, then it does not confirm that the letter exists.
**Traces to:** SR-14 · NFR-13 · BR-14 · FR-06

**AC-4** — Given the request's owner calls the letter endpoint for their own approved request, then it is answered with a **200** status code.
**Traces to:** SR-19 · FR-06 · SR-16

---

### E-06-S7 — Have every list paged, sortable or filterable

**As an employee, I want every list paged and filterable, so that a growing list never becomes unusable.**

**Traces to:** FR-12 · mentor Build 8

**AC-1** — Given the employee's own request list holds more entries than fit on one page, when it is requested, then it is paged and the response names the total and the page.
**Traces to:** FR-12 · mentor Build 8 · SR-12

**AC-2** — Given the manager's pending list holds more entries than fit on one page, when it is requested, then it is paged.
**Traces to:** FR-12 · mentor Build 8 · SR-09

**AC-3** — Given the HR officer's request list holds more entries than fit on one page, when it is requested, then it is paged.
**Traces to:** FR-12 · mentor Build 8 · SR-16

**AC-4** — Given the balances list holds more entries than fit on one page, when it is requested, then it is paged.
**Traces to:** FR-12 · mentor Build 8 · SR-02

**AC-5** — Given any list endpoint, when it is called with a filter for a status, an employee or a leave type, then the returned entries are restricted to that filter.
**Traces to:** FR-12 · mentor Build 8 · SR-16

**AC-6** — Given any list endpoint, when it is called with a page number, then the returned entries are that page of the sorted result.
**Traces to:** FR-12 · mentor Build 8 · NFR-01

---

### E-06-S8 — See an empty list say what to do next

**As an employee, I want every empty list to say what to do, so that I am never left with a blank screen.**

**Traces to:** UX-04

**AC-1** — Given a manager's pending list is empty, when it is shown, then it says what to do rather than showing an empty screen.
**Traces to:** UX-04 · SR-09 · FR-12

**AC-2** — Given the HR officer's request list is empty, when it is shown, then it says what to do rather than showing an empty screen.
**Traces to:** UX-04 · SR-16 · FR-12

**AC-3** — Given the balances list is empty, when it is shown, then it says what to do rather than showing an empty screen.
**Traces to:** UX-04 · SR-02 · FR-03

**AC-4** — Given an empty list is shown, when its message is read, then it names the action available to that user.
**Traces to:** UX-04

---

### E-06-S9 — Work every page on a phone and with the keyboard alone

**As an employee, I want every page usable on a phone and with the keyboard alone, so that the system is usable whatever device I have.**

**Traces to:** UX-04 · mentor Code and Git 6

**AC-1** — Given any page of the system, when it is viewed on a phone-sized screen, then its content is readable without horizontal scrolling.
**Traces to:** UX-04 · mentor Code and Git 6

**AC-2** — Given any page of the system, when it is operated with the keyboard alone, then every control is reachable and operable without a mouse.
**Traces to:** UX-04 · mentor Code and Git 6

**AC-3** — Given any page of the system, when it is read, then every input has a real label and no placeholder is doing the label's job.
**Traces to:** UX-04 · mentor Code and Git 6

**AC-4** — Given any page of the system, when it is read, then it uses one consistent style, with no filler text, no random gradients and no emoji used as icons.
**Traces to:** UX-04 · mentor Code and Git 6

---

### E-06-S10 — Find records by a name typed in Bangla or English

**As an employee, I want to search for a record by a name typed in Bangla or English, so that I can find the person I mean.**

**Traces to:** BR-20 · SR-20 · NFR-14

**AC-1** — Given a record's name is stored in Bangla, when that name is typed into the search field, then the matching record is returned.
**Traces to:** SR-20 · BR-20 · NFR-14

**AC-2** — Given a record's name is stored in English, when that name is typed into the search field, then the matching record is returned.
**Traces to:** SR-20 · BR-20 · NFR-14

**AC-3** — Given a name is typed in Bangla, when it is saved, then it round-trips unchanged through saving and printing.
**Traces to:** SR-20 · NFR-14 · BR-20

**AC-4** — Given a search is run by a manager, when the results are returned, then they are restricted to that manager's own team.
**Traces to:** SR-09 · SR-14 · SR-20 · FR-12

---

### E-06-S11 — Sign in with the seeded accounts and no others

**As an employee, I want to sign in with a seeded account, so that the demo data is consistent with who I am.**

**Traces to:** FR-08 · SR-17 · BR-17 · REL-1

**AC-1** — Given the seed has loaded one HR officer, eight managers and the demo employees, when the accounts are listed, then exactly those roles and counts are present.
**Traces to:** FR-08 · SR-17 · BR-17 · D-P1-19

**AC-2** — Given every seeded employee, when their record is read, then it names exactly one line manager.
**Traces to:** SR-17 · REL-1 · BR-17 · FR-08

**AC-3** — Given the seeded hierarchy, when it is read, then it forms a finite tree rooted at exactly one top manager whose `manager_id` is null.
**Traces to:** SR-17 · REL-1 · INV-5a · D-P1-39

**AC-4** — Given the HR officer's account, when it is read, then its `manager_id` is null.
**Traces to:** SR-17 · REL-1 · BR-17 · FR-08

**AC-5** — Given the demo seed data, when it is examined, then it contains **no leave request** from the single top manager.
**Traces to:** D-P1-39 · SR-17 · REL-1

---

### E-06-S12 — Be refused any attempt to create an account or change a role

**As an employee, I want there to be no way to create an account or change a role, so that nobody can grant themselves access.**

**Traces to:** FR-07 · FR-08 · SR-15 · BR-15

**AC-1** — Given any signed-in role, when any account-creation route is called, then no such route is exposed and the request is refused with a **404** status code.
**Traces to:** FR-08 · D-P1-19 · BR-15 · SRS §2.6

**AC-2** — Given any signed-in role, when any route that would set or change a role is called, then no such route is exposed and the request is refused with a **404** status code.
**Traces to:** SR-15 · FR-07 · BR-15 · SRS §2.6

**AC-3** — Given any signed-in role, when any password-reset route is called, then no such route is exposed.
**Traces to:** FR-08 · D-P1-19 · SRS §2.6

**AC-4** — Given any signed-in role, when any route that would manage a team assignment is called, then no such route is exposed.
**Traces to:** FR-08 · D-P1-20 · SR-17 · SRS §2.6

**AC-5** — Given the seeded accounts are unchanged, when they are listed, then their count and roles are unchanged.
**Traces to:** FR-08 · SR-17 · BR-17 · D-P1-19

---

### E-06-S13 — Have my password stored only as a hash, never in plain text

**As an employee, I want my password stored only as a hash, so that it cannot be read back from the database.**

**Traces to:** FR-08 · mentor Build 5 · mentor Build 6

**AC-1** — Given a seeded account, when its stored password value is examined, then it is a hash and **not** the plain-text password.
**Traces to:** FR-08 · mentor Build 5 · SRS §3.1

**AC-2** — Given an account is created in the seed, then its password is at least **8 characters** long.
**Traces to:** FR-08 · SRS §3.1

**AC-3** — Given the seed data and the repository, when they are examined, then no plain-text password appears in either.
**Traces to:** FR-08 · mentor Build 5 · NFR-05

**AC-4** — Given the initial passwords, when their source is examined, then it is local environment configuration and the passwords are not committed or exposed in the README.
**Traces to:** FR-08 · mentor Build 5 · NFR-05

**AC-5** — Given the application's logs, when they are examined, then they hold no passwords and no tokens.
**Traces to:** NFR-09 · BR-9 · mentor Build 10

---

### E-06-S14 — Have my team assignment fixed in the seed data, with no runtime change

**As an employee, I want my team assignment fixed in the seed data, so that who my manager is does not drift.**

**Traces to:** FR-08 · SR-17 · REL-1 · BR-17

**AC-1** — Given the seeded accounts, when the hierarchy is read, then every employee names exactly one line manager and every manager except the top one names one too.
**Traces to:** SR-17 · REL-1 · BR-17 · FR-08

**AC-2** — Given any signed-in role, when any route that would change a team assignment is called, then no such route is exposed.
**Traces to:** SR-17 · FR-08 · D-P1-20 · SRS §2.6

**AC-3** — Given a user's record, when it is read, then its `manager_id` is never equal to its own `id`.
**Traces to:** INV-5a · SR-17 · REL-1

**AC-4** — Given the HR officer is signed in, when they call a route that would write a team assignment, then it is refused with a **403** status code.
**Traces to:** SR-16 · D-P1-20 · FR-08 · NFR-06

---

### E-06-S15 — Have my request linked to my leave type and my balances

**As an employee, I want my request tied to my leave type and to my balances, so that the balance I am spending is the balance the request is counted against.**

**Traces to:** FR-03 · SR-11 · REL-3 · REL-5 · REL-7 · REL-8

**AC-1** — Given a request is created, when it is read, then it names exactly one leave type.
**Traces to:** REL-3 · SR-11 · FR-03

**AC-2** — Given a balance row is read, then it names exactly one leave type and one calendar year, and the three are unique together.
**Traces to:** REL-5, REL-8 · SR-02 · FR-03

**AC-3** — Given a request is approved, then each of its year portions is deducted from the balance of that employee's leave type and that portion's year.
**Traces to:** REL-7 · SR-05 · INV-2 · FR-10

**AC-4** — Given a request touches a leave year for which the employee holds no balance row, then the request is refused rather than approved against a missing balance.
**Traces to:** INV-2 · SR-05 · FR-03 · INV-3

**AC-5** — Given an approval is refused, when the balances are read, then no balance changed.
**Traces to:** SR-03 · INV-8 · INV-3 · FR-03

---

### E-06-S16 — Have my request's year portions kept with the request itself

**As an employee, I want my request's year portions kept with the request, so that the split that was approved cannot drift from the request.**

**Traces to:** FR-10 · SR-05 · REL-6 · REL-10 · INV-1

**AC-1** — Given a request that crosses the year end, when its split rows are read, then there is one row per calendar year the request touches.
**Traces to:** REL-6 · INV-1 · FR-10 · SR-05

**AC-2** — Given a request that does not cross the year end, when its split rows are read, then it has exactly one row.
**Traces to:** REL-6 · SR-05 · FR-10

**AC-3** — Given a request's split rows, when their working days are summed, then the sum equals the request's own working days.
**Traces to:** INV-1 · SR-05 · FR-10

**AC-4** — Given a request's split rows are read, then each row names the balance it deducts from — the employee's own leave type and that portion's year.
**Traces to:** REL-7 · INV-2 · SR-05 · FR-03

**AC-5** — Given the request is read, then its year portions are present — they are owned by the request and removed only with it, which never happens through the application.
**Traces to:** REL-10 · INV-9 · SR-12 · FR-11

---

## 9. Coverage Table

The §5.3 coverage table, printed here so one file carries the whole check. **No empty cell in either direction.**

### 9.1 Direction one — no orphan requirement

| Requirement | Stories | Criteria |
|-------------|---------|----------|
| **FR-01** | E-02-S1, E-02-S2 | 11 |
| **FR-02** | E-03-S5, E-04-S1 … E-04-S11 | 47 |
| **FR-03** | E-01-S2, E-01-S3, E-01-S4, E-02-S4, E-04-S3, E-04-S7, E-06-S15 | 30 |
| **FR-04** | E-02-S5, E-03-S9, E-04-S8 | 13 |
| **FR-05** | E-03-S6, E-03-S7 | 11 |
| **FR-06** | E-04-S6, E-05-S1 … E-05-S8, E-06-S6 | 34 |
| **FR-07** | E-06-S1, E-06-S2, E-06-S12 | 14 |
| **FR-08** | E-06-S11, E-06-S12, E-06-S13, E-06-S14 | 18 |
| **FR-09** | E-01-S1 | 4 |
| **FR-10** | E-01-S5, E-01-S6, E-01-S7, E-02-S6, E-04-S9, E-05-S5, E-06-S16 | 26 |
| **FR-11** | E-03-S1 … E-03-S4, E-03-S8 | 26 |
| **FR-12** | E-03-S1, E-06-S3, E-06-S4, E-06-S5, E-06-S7 | 25 |
| **UX-01** | E-02-S1 | 7 |
| **UX-02** | E-02-S3 | 4 |
| **UX-03** | E-04-S1, E-04-S4, E-04-S5 | 15 |
| **UX-04** | E-03-S10, E-06-S8, E-06-S9 | 8 |
| **BR-1** | E-02-S1 | 1 |
| **BR-2** | E-01-S2, E-01-S5 | 6 |
| **BR-3** | E-01-S3 | 4 |
| **BR-4** | E-01-S4 | 5 |
| **BR-5** | E-01-S6, E-02-S6, E-04-S9 | 13 |
| **BR-6** | E-01-S7 | 4 |
| **BR-7** | E-03-S9 | 4 |
| **BR-8** | E-03-S6 | 4 |
| **BR-9** | E-04-S10 | 5 |
| **BR-10** | E-04-S6 | 4 |
| **BR-11** | E-01-S1 | 2 |
| **BR-12** | E-03-S8 | 5 |
| **BR-13** | E-03-S4 | 4 |
| **BR-14** | E-06-S3 | 4 |
| **BR-15** | E-06-S1, E-06-S2, E-06-S12 | 10 |
| **BR-16** | E-06-S5 | 4 |
| **BR-17** | E-06-S11, E-06-S14 | 8 |
| **BR-18** | E-05-S2 | 4 |
| **BR-19** | E-05-S1, E-05-S6 | 7 |
| **BR-20** | E-06-S10 | 4 |
| **SR-01** | E-02-S1, E-02-S2, E-03-S2, E-04-S2 | 11 |
| **SR-02** | E-01-S2, E-01-S5, E-02-S6, E-06-S7 | 9 |
| **SR-03** | E-01-S3, E-02-S4, E-03-S3, E-04-S3 | 11 |
| **SR-04** | E-01-S4, E-02-S4, E-04-S7 | 12 |
| **SR-05** | E-01-S6, E-02-S6, E-04-S3, E-04-S9, E-05-S5, E-06-S16 | 19 |
| **SR-06** | E-01-S7 | 4 |
| **SR-07** | E-02-S5, E-03-S9, E-04-S8 | 13 |
| **SR-08** | E-03-S6, E-03-S7, E-03-S8 | 11 |
| **SR-09** | E-04-S1, E-04-S11, E-06-S4, E-06-S10 | 15 |
| **SR-10** | E-04-S4, E-04-S5, E-04-S6 | 11 |
| **SR-11** | E-01-S1, E-06-S15 | 7 |
| **SR-12** | E-03-S1, E-03-S4, E-03-S8 | 12 |
| **SR-13** | E-03-S4 | 4 |
| **SR-14** | E-03-S2, E-04-S11, E-05-S7, E-06-S3, E-06-S4 | 17 |
| **SR-15** | E-06-S1, E-06-S2, E-06-S12 | 11 |
| **SR-16** | E-06-S5, E-06-S6 | 6 |
| **SR-17** | E-06-S11, E-06-S12, E-06-S14 | 12 |
| **SR-18** | E-05-S2, E-05-S3, E-05-S8 | 11 |
| **SR-19** | E-05-S1, E-05-S6, E-05-S7 | 10 |
| **SR-20** | E-05-S2, E-05-S4, E-06-S10 | 10 |
| **INV-1** | E-01-S6, E-02-S6, E-04-S3, E-05-S5, E-06-S16 | 15 |
| **INV-2** | E-01-S2, E-01-S6, E-03-S3, E-06-S15 | 12 |
| **INV-3** | E-01-S4, E-02-S4, E-04-S3, E-04-S7, E-06-S15 | 13 |
| **INV-4** | E-02-S5, E-03-S9, E-04-S8 | 12 |
| **INV-5** | E-04-S10 | 3 |
| **INV-5a** | E-04-S10, E-06-S11, E-06-S14 | 6 |
| **INV-6** | E-04-S5, E-03-S4 | 6 |
| **INV-7** | E-03-S4, E-03-S7, E-03-S8, E-04-S4, E-04-S7, E-04-S8, E-04-S9, E-04-S10 | 15 |
| **INV-8** | E-01-S3, E-03-S3, E-04-S3, E-04-S7, E-06-S15 | 11 |
| **INV-9** | E-03-S7, E-03-S8, E-06-S16 | 9 |
| **INV-10** | E-05-S3, E-04-S6, E-06-S6 | 9 |
| **REL-1** | E-06-S11, E-06-S14 | 7 |
| **REL-2** | E-03-S1, E-02-S2 | 6 |
| **REL-3** | E-06-S15, E-02-S2 | 6 |
| **REL-4** | E-06-S2 | 3 |
| **REL-5** | E-06-S15 | 3 |
| **REL-6** | E-01-S6, E-02-S6, E-05-S5, E-06-S16 | 14 |
| **REL-7** | E-06-S15, E-01-S6 | 6 |
| **REL-8** | E-06-S15 | 2 |
| **REL-9** | E-05-S8 | 4 |
| **REL-10** | E-06-S16 | 1 |
| **I-1** | E-02-S1, E-04-S2 | 2 |
| **I-2** | E-02-S5, E-03-S9, E-04-S8 | 3 |
| **I-3** | E-01-S4, E-02-S4, E-04-S7 | 3 |
| **I-4** | E-05-S3 | 3 |
| **A-1** | E-02-S1 | 2 |
| **A-2** | E-04-S1, E-04-S3, E-04-S4, E-04-S7, E-04-S8, E-04-S9, E-04-S10, E-04-S11 | 20 |
| **A-3** | E-04-S5 | 5 |
| **A-4** | E-01-S3, E-01-S4, E-02-S4, E-04-S7 | 13 |
| **A-5** | E-02-S5, E-03-S9, E-04-S8 | 13 |
| **A-6** | E-03-S6, E-03-S7 | 8 |
| **A-7** | E-05-S2, E-05-S3, E-05-S4 | 9 |
| **A-8** | E-06-S3, E-06-S4 | 8 |
| **A-9** | E-06-S5, E-06-S6 | 8 |
| **A-10** | *not story-level — a property of the criterion set; verified in `qa-checkpoints.md`* | — |
| **A-11** | *not story-level — a property of the checkpoint set and the test suite* | — |
| **A-12** | *not story-level — a property of the deliverable set* | — |
| **NFR-07** | E-02-S3, and the error criteria throughout | 20+ |
| **NFR-13** | E-06-S3 | 4 |
| **NFR-14** | E-05-S2, E-05-S4, E-06-S10 | 9 |
| **NFR-01, NFR-05, NFR-06, NFR-09** | *not user-visible — carried by the rules that implement them; verified at Construction* | — |
| **NFR-08, NFR-11, NFR-12** | *carried by SR-01, SR-02 / SR-05 and the SRS §1.4 time rule* | — |
| **NFR-15 … NFR-29** | *not user-visible — delivery and test-suite properties; verified at Construction* | — |
| **The SRS's 17 endpoints** | each of the sixteen covered at Gate F has at least one good-input and one bad-input criterion — see §10 | 16 of 17 |

### 9.2 Direction two — no orphan story

Every one of the 58 stories traces to at least one approved requirement. The full list, with each story's rule identifiers, is in `epics.md` §4 and in each story's own `Traces to:` line. **No story traces to nothing.**

| Count | Value |
|-------|-------|
| Stories | **58** |
| Stories with a non-empty `Traces to:` line | **58** |
| Orphan stories | **0** |

---

## 10. Endpoint Coverage — Sixteen Of The Seventeen Endpoints

Sixteen of the SRS's 17 endpoints — every one of the sixteen covered at Gate F — have at least one **good-input** and one **bad-input** criterion, so the API test can be written from the criterion alone (mentor Test rule 3; PRD M-8).

| # | Endpoint | Good-input criterion | Bad-input criterion |
|---|----------|----------------------|---------------------|
| 1 | `POST /api/auth/login` | E-06-S1 AC-1 | E-06-S1 AC-2 (401), E-06-S1 AC-3 (422), E-06-S1 AC-5 (401, inactive account — D-P1-41) |
| 2 | `GET /api/leave-types` | E-01-S1 AC-2 | E-01-S1 AC-3 (401) |
| 3 | `GET /api/leave-requests` | E-03-S1 AC-4 | E-03-S1 AC-5 (401) |
| 4 | `POST /api/leave-requests` | E-02-S2 AC-4 (201) | E-02-S2 AC-5 (401), E-02-S2 AC-6 (422), E-02-S4 AC-1 (409), E-02-S5 AC-1 (409) |
| 5 | `GET /api/leave-requests/:id` | E-03-S2 AC-3 | E-03-S2 AC-4 (404) |
| 6 | `POST /api/leave-requests/preview` | E-02-S1 AC-3 | E-02-S1 AC-6 (401), E-02-S1 AC-7 (422) |
| 7 | `POST /api/leave-requests/:id/cancel` | E-03-S6 AC-1 | E-03-S6 AC-3 (401), E-03-S6 AC-4 (404), E-03-S7 AC-1 (409) |
| 8 | `GET /api/balances` | E-01-S2 AC-3 | E-01-S2 AC-4 (401) |
| 9 | `GET /api/leave-requests/:id/letter` | E-05-S1 AC-1 | E-05-S1 AC-2 (404), E-05-S1 AC-3 (401), E-05-S7 AC-1 (404) |
| 10 | `GET /api/manager/leave-requests` | E-04-S1 AC-3 | E-04-S1 AC-4 (403), E-04-S1 AC-5 (401) |
| 11 | `GET /api/manager/leave-requests/:id` | E-04-S2 AC-3 | E-04-S2 AC-4 (404) |
| 12 | `POST /api/manager/leave-requests/:id/approve` | E-04-S4 AC-1 | E-04-S4 AC-5 (401), E-04-S4 AC-6 (403), E-04-S4 AC-7 (404), E-04-S4 AC-8 (409), E-04-S7 AC-1 (409), E-04-S8 AC-1 (409), E-04-S9 AC-1 (refused), E-04-S10 AC-1 (409) |
| 13 | `POST /api/manager/leave-requests/:id/reject` | E-04-S5 AC-1 | E-04-S5 AC-2 (422), E-04-S5 AC-5 (401), E-04-S5 AC-6 (404), E-04-S5 AC-7 (409), E-04-S10 AC-2 (409) |
| 14 | `GET /api/hr/leave-requests` | E-06-S5 AC-1 | E-06-S5 AC-4 (403 — no write route) |
| 15 | `GET /api/hr/leave-requests/:id` | E-06-S5 AC-3 | E-06-S5 AC-4 (403 — no write route) |
| 16 | `GET /api/hr/balances` | E-06-S5 AC-2 | E-06-S5 AC-4 (403 — no write route) |

**16 of 17.** No covered endpoint is untested, and no covered endpoint is covered by only one kind of input.

**The seventeenth endpoint is not covered here.** `POST /api/auth/logout` was added to the SRS at Gate H on 2026-12-15 (Gate H item U-1, decision B). It is not covered by any Gate F story, acceptance criterion or QA checkpoint in this document. No logout checkpoint was created at Gate F, and none is created here; the endpoint's verification belongs to a later gate.

**Note on endpoints 14–16.** The HR officer's three endpoints have a **read** that succeeds and a **write** that is refused. The bad-input case for each is the refusal of the write route the role must not have (E-06-S5 AC-4) — and for the HR officer's read access, the object-level bad input is the letter, refused with **404** (E-06-S6 AC-1). This is what SRS §2.5 and SR-16 specify; there is no other error path for a role that may only read.

---

## 11. What This Document Does Not Do

| Not done here | Why | Where it goes |
|--------------|-----|---------------|
| QA checkpoints | Each acceptance criterion becomes a QA checkpoint | **`qa-checkpoints.md`** |
| Estimates, points, dependencies, release order | Not specified in any approved document | **Workflow Planning** — Gate G |
| Screen designs, wireframes, component names | A story states an outcome, not a screen | **Application Design** — Gate H |
| Endpoint payloads, request/response shapes, controllers, services | Specification level belongs to the approved SRS | **SRS** — Gate D, already approved |
| The ERD or the architecture diagram | D-P1-37 keeps them in Application Design | **Application Design** — Gate H |
| Any code, test file, migration, dependency install, commit or push | Blocked until the documentation and Application Design approvals are complete | — |
| Any rule not already approved | Plan limit **L1** | — |

---

## 12. Next Document

**QA Checkpoints** — authored by the PO (Sofia), at `aidlc-docs/inception/user-stories/qa-checkpoints.md`. It carries **one checkpoint per acceptance criterion** with its test name, the four incidents' failing-then-passing evidence, every `SR-01…SR-20` and every `INV` covered, and 16 of the SRS's 17 endpoints with a good-input and a bad-input checkpoint. The seventeenth, `POST /api/auth/logout`, was added at Gate H on 2026-12-15 and has no Gate F story, acceptance criterion or checkpoint.
