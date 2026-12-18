# HR module · Project question paper

---

## Project 1

### Leave Management

For: Employees and their managers · project-1  

#### The brief

Acme Textiles is a garment factory with 120 employees, eight line managers and one HR officer. Today leave works on paper: an employee fills in a slip, the manager signs it, and every Friday the HR officer types the slips into a spreadsheet that holds everyone's balance.

Last month this went wrong four times. The spreadsheet counted a weekend as leave, so an employee lost three days instead of one. A manager approved two requests that overlapped by a day. Another manager approved four days for someone who had only three left. Then an approval letter went out that began "Dear {{name}}", because the template was never filled in.

The managing director wants a small system to replace the slips and the spreadsheet. Employees apply, managers decide, HR can trust every balance, and an approved request gives the employee a proper letter. The factory's weekend is Friday and Saturday, and many employees write their names in Bangla.

#### Your task

Build the leave system for Acme Textiles: a REST API with a database, plus a small web page or Swagger UI for the flows below.

#### How to start

Begin with the BRD: who uses the system and which problem each incident above shows. Group the needs below into epics, such as leave types and balances, requests, approval and letters. Each need becomes one or more user stories; give each story acceptance criteria in Given / When / Then, and turn each criterion into a QA checkpoint you will test. The four incidents in the brief are your first failure cases.

#### What they ask for

01 Employees apply for leave with a type, a start date, an end date and a reason, and see how many working days it uses before sending it.
   *For example: Thursday to Monday is 3 working days, not 5.*
02 Managers approve or reject requests from their own team only, never their own, and add a comment.
   *For example: Approving a request from another team is refused.*
03 Each employee has a balance per leave type per year. It changes only when a request is approved, and never goes below zero.
   *For example: 10 days left and 3 approved leaves 7; a request for 8 more is refused.*
04 Two requests from the same person never overlap.
   *For example: A request that starts on the last day of an approved one is refused.*
05 An employee can cancel their own request while it is pending, not after a decision.
06 An approved request becomes a letter made from a template, ready to download.
   *For example: A name in Bangla prints correctly, and no letter ever shows {{...}}.*

#### How it should feel to use

- The apply form shows the working days and the balance left as soon as both dates are picked.
  *For example: "3 working days · 7 days left after this"*
- An error appears beside the field that caused it, in plain words, and the form keeps what was typed.
  *For example: "The end date must be on or after the start date."*
- A manager sees pending requests first and decides each one in a single step, with the comment box right there.
- Lists say what to do when they are empty, and every page works on a phone and with the keyboard alone.
  *For example: "No requests yet. Apply for leave."*

#### You decide

- What happens to a request that crosses the year end.
  *For example: 28 Dec to 3 Jan is split across both years, or refused.*
Write the choice and the reason in your SRS.

#### Not in scope

Holiday calendar, half days, carry forward, attendance, email.

Read the detailed spec: file:///Users/bs01616/app/docker/www/bs23/lnd-gh-actions-checker/docs/read.html?doc=modules-hr-projects-project-1-brief
