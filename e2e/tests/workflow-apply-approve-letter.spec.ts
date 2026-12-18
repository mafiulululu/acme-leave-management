import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { signIn, signInAs, WORKFLOW_PAIRS, type Account } from './helpers';

/**
 * The core browser workflow, end to end, against the assembled stack:
 *
 *   employee applies (with live preview) → manager approves with a comment →
 *   balance moves → employee sees the decided request and downloads the
 *   English and Bangla letter PDFs → HR sees the record read-only.
 *
 * Re-runnable against a persistent database. The seeded Annual balance is
 * finite (10 days a year) and an APPROVED request keeps its dates blocked, so
 * the spec tries each seeded employee in turn, against the first leave year
 * that still has a balance row and a free Mon–Wed (3 working days — the first
 * weeks of the year are chosen first so the free block is found at once).
 * The balance is read from the employee's own balance list and every figure is
 * asserted relative to that reading. Nothing is rejected or cleaned up: the
 * spec only ever submits a Mon–Wed no existing request blocks.
 */
const LEAVE_TYPE_LABEL = 'Annual Leave — বার্ষিক ছুটি';
const REASON = 'E2E workflow: family visit.';
const COMMENT = 'Approved — enjoy the trip.';
const DAYS = 3;
/** The years a run may use — the seed creates the current and the next year. */
const YEARS = [new Date().getFullYear(), new Date().getFullYear() + 1];

function isoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/** The ANNUAL row for the leave year on /balances: [opening, used, remaining]. */
async function readAnnualBalance(
  page: import('@playwright/test').Page,
  year: number,
): Promise<number[]> {
  await page.goto('/balances');
  const row = page.locator('tr', { hasText: 'ANNUAL' }).filter({ hasText: String(year) });
  await expect(row).toBeVisible();
  const cells = await Promise.all(
    ['Opening', 'Used', 'Remaining'].map((label) =>
      row.locator(`td[data-label="${label}"]`).innerText(),
    ),
  );
  const figures = cells.map((text) => Number(text.trim()));
  expect(figures.every(Number.isInteger), 'balance cells must be integers').toBe(true);
  return figures;
}

/** The leave years the signed-in employee holds an ANNUAL balance for. */
async function annualYears(page: import('@playwright/test').Page): Promise<number[]> {
  await page.goto('/balances');
  await page.waitForLoadState('networkidle');
  const rows = page.locator('tr', { hasText: 'ANNUAL' });
  const years: number[] = [];
  for (let i = 0; i < (await rows.count()); i++) {
    const text = await rows.nth(i).innerText();
    const match = text.match(/\b(20\d{2})\b/);
    if (match) {
      years.push(Number(match[1]));
    }
  }
  return [...new Set(years)].sort((left, right) => left - right);
}

/**
 * The first Mon–Wed inside the year that no PENDING or APPROVED request of the
 * signed-in employee blocks, or null when none is left. The employee's request
 * list is walked page by page; the rendered date range is parsed back to ISO.
 */
async function findFreeWeek(
  page: import('@playwright/test').Page,
  year: number,
): Promise<{ start: string; end: string } | null> {
  await page.goto('/requests');
  await page.getByTestId('filter-year-input').fill(String(year));
  await page.waitForLoadState('networkidle');
  await expect(
    page.getByTestId('employee-requests-list').or(page.getByTestId('empty-state')),
  ).toBeVisible();

  const blocks: Array<{ start: string; end: string }> = [];
  if ((await page.getByTestId('empty-state').count()) === 0) {
    for (let guard = 0; guard < 30; guard++) {
      const rows = page.locator('[data-testid="employee-requests-list"] tbody tr');
      const count = await rows.count();
      for (let r = 0; r < count; r++) {
        const row = rows.nth(r);
        const status = (await row.locator('.badge').innerText()).trim();
        if (status !== 'Pending' && status !== 'Approved') {
          continue;
        }
        const dates = (await row.locator('td[data-label="Dates"]').innerText()).trim();
        const parts = dates.split('\u2013').map((part) => part.trim());
        const start = new Date(`${parts[0]} UTC`);
        const end = new Date(`${parts[parts.length - 1]} UTC`);
        if (!Number.isNaN(start.getTime()) && !Number.isNaN(end.getTime())) {
          blocks.push({ start: isoDate(start), end: isoDate(end) });
        }
      }
      const next = page.getByTestId('paged-list-next');
      if ((await next.count()) === 0 || (await next.isDisabled())) {
        break;
      }
      await next.click();
      await page.waitForLoadState('networkidle');
    }
  }

  const overlaps = (start: string, end: string): boolean =>
    blocks.some((block) => block.start <= end && block.end >= start);

  for (let cursor = new Date(Date.UTC(year, 0, 1)); cursor.getUTCFullYear() === year; ) {
    if (cursor.getUTCDay() === 1) {
      const start = isoDate(cursor);
      const endDate = new Date(cursor);
      endDate.setUTCDate(endDate.getUTCDate() + 2);
      if (endDate.getUTCFullYear() === year && !overlaps(start, isoDate(endDate))) {
        return { start, end: isoDate(endDate) };
      }
      cursor = new Date(endDate);
    }
    cursor.setUTCDate(cursor.getUTCDate() + 1);
  }
  return null;
}

/** Signs an employee out and waits for the sign-in page. */
async function signOut(page: import('@playwright/test').Page): Promise<void> {
  await page.getByTestId('auth-signout-button').click();
  await expect(page).toHaveURL(/\/login$/);
}

test('employee applies, manager approves, balance moves, letters download, HR read-only', async ({
  page,
}) => {
  // Choose the first seeded employee who holds an ANNUAL balance for a leave
  // year that still has room for a Mon–Wed and a free Mon–Wed to spend it on.
  // Every attempt is skipped without a write.
  let employee: Account | null = null;
  let manager: Account | null = null;
  let window: { start: string; end: string } | null = null;
  let year = 0;
  let before: number[] = [];

  for (const pair of WORKFLOW_PAIRS) {
    await signInAs(page, pair.employee);
    const balanceYears = (await annualYears(page)).filter((candidate) => YEARS.includes(candidate));
    for (const candidateYear of balanceYears) {
      const balance = await readAnnualBalance(page, candidateYear);
      if (balance.length < 3 || balance[2] < DAYS) {
        continue;
      }
      const candidate = await findFreeWeek(page, candidateYear);
      if (candidate === null) {
        continue;
      }
      employee = pair.employee;
      manager = pair.manager;
      window = candidate;
      year = candidateYear;
      before = balance;
      break;
    }
    if (employee !== null) {
      break;
    }
    await signOut(page);
  }

  expect(employee, 'a seeded employee needs a free Mon–Wed and 3 Annual days').not.toBeNull();
  expect(manager).not.toBeNull();
  expect(window).not.toBeNull();
  expect(before.length).toBe(3);

  // The employee is already signed in from the search loop.
  const opening = before[0];
  const usedBefore = before[1];
  const remainingBefore = before[2];
  expect(remainingBefore).toBe(opening - usedBefore);

  await page.goto('/requests/new');
  await page.getByTestId('employee-leave-type-select').selectOption({ label: LEAVE_TYPE_LABEL });
  await page.getByTestId('employee-start-date-input').fill(window!.start);
  await page.getByTestId('employee-end-date-input').fill(window!.end);

  // Live preview comes from the server: 3 working days over the range and the
  // projected Annual balance for the year (remaining now → remaining after).
  await expect(page.getByText('3 working days over the range.')).toBeVisible();
  const splitRow = page.locator('.table-responsive tr', { hasText: String(year) });
  await expect(splitRow).toContainText(String(remainingBefore));
  await expect(splitRow).toContainText(String(remainingBefore - DAYS));

  await page.getByTestId('employee-reason-input').fill(REASON);
  await page.getByTestId('employee-submit-button').click();
  await expect(page).toHaveURL(/\/requests\/[0-9a-f-]+$/);
  const requestId = page.url().split('/').pop() as string;

  await expect(page.locator('.badge', { hasText: 'Pending' })).toBeVisible();
  await expect(page.getByText(REASON)).toBeVisible();

  // Balance is untouched while pending.
  expect(await readAnnualBalance(page, year)).toEqual(before);

  await signOut(page);

  // ----------------------------------------------------------------- manager
  await signInAs(page, manager!);
  await page.goto(`/manager/${requestId}`);

  const decision = page.getByTestId('manager-decision-view');
  await expect(decision).toBeVisible();
  await expect(decision).toContainText(REASON);
  await expect(decision).toContainText('Balance after');
  const decisionRow = decision.locator('tr', { hasText: String(year) });
  await expect(decisionRow).toContainText(String(remainingBefore));
  await expect(decisionRow).toContainText(String(remainingBefore - DAYS));

  await decision.getByTestId('manager-comment-input').fill(COMMENT);
  await decision.getByTestId('manager-approve-button').click();
  await expect(page.getByText('The request was approved.')).toBeVisible();
  await expect(page.locator('.badge', { hasText: 'Approved' })).toBeVisible();
  // After approval the decision controls are gone and the comment is shown.
  await expect(decision.getByTestId('manager-approve-button')).toHaveCount(0);
  await expect(decision).toContainText(COMMENT);

  await signOut(page);

  // -------------------------------------------------- employee sees decision
  await signInAs(page, employee!);
  await page.goto(`/requests/${requestId}`);
  await expect(page.locator('.badge', { hasText: 'Approved' })).toBeVisible();
  await expect(page.getByText(COMMENT)).toBeVisible();

  // Balance moved: Annual used +3, remaining −3, opening unchanged.
  expect(await readAnnualBalance(page, year)).toEqual([
    opening,
    usedBefore + DAYS,
    remainingBefore - DAYS,
  ]);

  // Letters: English and Bangla both download as PDFs.
  await page.goto(`/requests/${requestId}`);
  for (const locale of ['en', 'bn']) {
    await page.getByTestId('employee-letter-locale-select').selectOption(locale);
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByTestId('employee-letter-download').click(),
    ]);
    const path = await download.path();
    expect(path).not.toBeNull();
    const bytes = readFileSync(path as string);
    expect(bytes.subarray(0, 5).toString('latin1')).toBe('%PDF-');
    expect(bytes.length).toBeGreaterThan(1000);
  }

  // Role boundary: the employee cannot see HR surfaces.
  await page.goto('/hr');
  await expect(page.getByText('Your role may not view this page.')).toBeVisible();

  await signOut(page);

  // --------------------------------------------------------------------- HR
  await signIn(page, 'hr');
  await expect(page).toHaveURL(/\/hr$/);
  await expect(page.getByTestId('hr-requests-list')).toBeVisible();
  await page.goto(`/hr/${requestId}`);
  await expect(page.getByRole('heading', { name: 'Leave request record' })).toBeVisible();
  await expect(page.getByText(COMMENT)).toBeVisible();
  // Read-only: no decision controls, no letter control.
  await expect(page.getByTestId('manager-approve-button')).toHaveCount(0);
  await expect(page.getByTestId('manager-reject-button')).toHaveCount(0);
  await expect(page.getByTestId('employee-letter-download')).toHaveCount(0);

  await page.goto('/hr/balances');
  await expect(page.getByTestId('hr-balances-list')).toBeVisible();

  // The HR officer cannot see the employee's own pages.
  await page.goto('/requests');
  await expect(page.getByText('Your role may not view this page.')).toBeVisible();

  await signOut(page);
});
