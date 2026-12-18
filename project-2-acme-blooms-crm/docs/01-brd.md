# Business Requirements Document — Acme Blooms CRM

**Project:** Acme Blooms CRM (Week 2 project)
**Folder:** `project-2-acme-blooms-crm/`
**Branch:** `feature/week-2-crm`
**Date:** 18 December 2026

---

## 1. The business

Acme Blooms is a flower shop. Enquiries arrive by phone, through the shop's
Facebook page and through its website. Each enquiry is a customer who wants
flowers for an occasion and has a budget in mind.

## 2. The problem

Enquiries are recorded in a notebook and in each salesperson's own memory. That
causes four specific failures:

1. **Two people call the same customer.** Nothing records who owns an enquiry,
   so two salespeople ring the same person, sometimes with different prices.
2. **The same customer is saved twice.** A number typed as `01711-000000` on
   Tuesday and `+8801711000000` on Friday looks like two customers, so the
   shop's numbers are wrong and nobody knows the customer's real history.
3. **Nobody knows where an enquiry stands.** There is no record of whether a
   proposal went out, so a customer who was quoted last week is never called
   back.
4. **The owner cannot see the money.** There is no way to ask how many enquiries
   are open, what they are worth, or which ones have been ignored for a week.

## 3. The objective

Give the shop one place where every enquiry is recorded once, owned by exactly
one salesperson, and moved through a visible pipeline — so that no customer is
called twice, no enquiry is lost, and the owner can see what the pipeline is
worth.

## 4. Who uses it

| Role | Who | What they need |
| --- | --- | --- |
| **Owner** | The shop's owner | To see every enquiry, the pipeline's value, and to decide who handles what. |
| **Salesperson** | The shop's sales staff | To see only their own enquiries, record new ones, and move them along. |

There are no other roles. There is no customer-facing portal, no sign-up and no
public form in this project.

## 5. What the system must do

| ID | Requirement | Why the business needs it |
| --- | --- | --- |
| FR-01 | Record a lead: customer name, phone number, source (Phone / Facebook / Website), note, expected amount in BDT, assigned salesperson, creation date. | So an enquiry is captured once, completely, at the moment it arrives. |
| FR-02 | Refuse a phone number that already belongs to another lead, however it is typed. | So one customer is one lead, and the pipeline numbers are true. |
| FR-03 | Move a lead through New → Proposal sent → Won or Lost. Lost requires a reason. Won and Lost are final. | So everyone can see where an enquiry stands, and a closed deal is never quietly reopened. |
| FR-04 | Search leads by customer name or phone number, partially, newest first, respecting who is allowed to see what. | So a customer on the phone can be found in seconds. |
| FR-05 | The owner sees every lead and manages assignment; a salesperson sees only leads assigned to them. | So a salesperson's book is their own, and the owner keeps oversight. |
| FR-06 | Show the date every lead was received, and mark a lead **Waiting** when it has been untouched for seven days. | So an enquiry nobody has chased is visible before the customer goes elsewhere. |
| FR-07 | Show, per stage, how many leads there are and their total expected amount. The owner sees all; a salesperson sees their own. | So the owner knows what the pipeline is worth. |
| FR-08 | Keep a history of every lead: previous status, new status, who made the change, and when. Show it on the lead's details screen. | So "who moved this and when" always has an answer. |

## 6. Business rules

1. A lead has exactly one assigned salesperson at all times.
2. Every new lead starts in **New**. Nothing in the request can change that.
3. The only legal moves are New → Proposal sent, Proposal sent → Won, and
   Proposal sent → Lost. There are no others.
4. A lead marked Lost must carry a reason. A reason is only ever stored on a
   Lost lead.
5. Won and Lost are terminal. A closed lead is never reopened.
6. A phone number identifies a customer. Two leads may never share one,
   regardless of how each was typed.
7. A salesperson cannot see, edit, move or reassign another salesperson's lead.
8. Only the owner may reassign a lead between salespeople.
9. Waiting is not a stage and is not stored. A lead is Waiting when it is open
   and nothing has touched it for seven days; a closed lead is never Waiting.

## 7. Out of scope

The following are deliberately **not** built. They were not asked for and would
add surface area without serving the objective.

- Reminders, notifications, or any scheduled messaging
- Teams, departments, or any hierarchy below the two roles
- Quotations, invoices, or payment tracking
- Email or Facebook integration — the source is recorded, not connected
- File uploads or attachments
- Any other ERP module (inventory, HR, payroll, leave)
- Reporting beyond the per-stage numbers in FR-07, exports, or dashboards for
  other roles

## 8. Success criteria

The system is successful when a shop can run a week of enquiries through it and
answer these questions without opening a notebook:

- Who is responsible for this customer? (FR-01, FR-05)
- Have we already spoken to this person? (FR-02, FR-04)
- Where does this enquiry stand, and who put it there? (FR-03, FR-08)
- What is in the pipeline, and what is it worth? (FR-07)
- Which customers have we not chased this week? (FR-06)

## 9. Constraints

- The application must run from a single `docker compose up` on a developer's
  machine, with no cloud services.
- No secret may be committed to the repository; every credential comes from the
  environment.
- The CRM must live entirely inside `project-2-acme-blooms-crm/` and must not
  touch the existing Leave Management project in the same repository.
