import { test, expect, type Page } from '@playwright/test';
import { signIn } from './helpers';

/**
 * QA-224 — E-06-S9 AC-1 — qa_e06_s9_page_readable_on_a_phone.
 *
 * Given any page of the system, when it is viewed on a phone-sized screen,
 * then its content is readable without horizontal scrolling.
 *
 * Runs at 360×740 (a small phone). Every page a role can reach must satisfy
 * `document.documentElement.scrollWidth <= window.innerWidth` — no horizontal
 * scroll of the page itself.
 */
const PHONE = { width: 360, height: 740 };

async function expectNoHorizontalScroll(page: Page, label: string): Promise<void> {
  await page.waitForLoadState('networkidle');
  const { scrollWidth, innerWidth } = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth,
  }));
  expect(scrollWidth, `${label} overflows horizontally (scrollWidth ${scrollWidth} > ${innerWidth})`).toBeLessThanOrEqual(innerWidth + 1);
}

test.use({ viewport: PHONE });

test('qa_e06_s9_page_readable_on_a_phone', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByTestId('auth-signin-form')).toBeVisible();
  await expectNoHorizontalScroll(page, 'login');

  // Employee surfaces.
  await signIn(page, 'employee');
  for (const path of ['/requests', '/requests/new', '/balances']) {
    await page.goto(path);
    await page.waitForSelector('main');
    await expectNoHorizontalScroll(page, `employee ${path}`);
  }
  // A request detail page, if one exists for the employee.
  await page.goto('/requests');
  const open = page.getByTestId('employee-request-open-link').first();
  if ((await open.count()) > 0) {
    await open.click();
    await expect(page.getByRole('heading', { name: 'Leave request' })).toBeVisible();
    await expectNoHorizontalScroll(page, 'employee request detail');
  }
  await page.getByTestId('auth-signout-button').click();
  await expect(page).toHaveURL(/\/login$/);

  // Manager surfaces.
  await signIn(page, 'manager');
  for (const path of ['/manager']) {
    await page.goto(path);
    await page.waitForSelector('main');
    await expectNoHorizontalScroll(page, `manager ${path}`);
  }
  const review = page.getByTestId('manager-review-link').first();
  if ((await review.count()) > 0) {
    await review.click();
    await expect(page.getByTestId('manager-decision-view')).toBeVisible();
    await expectNoHorizontalScroll(page, 'manager decision view');
  }
  await page.getByTestId('auth-signout-button').click();
  await expect(page).toHaveURL(/\/login$/);

  // HR surfaces.
  await signIn(page, 'hr');
  for (const path of ['/hr', '/hr/balances']) {
    await page.goto(path);
    await page.waitForSelector('main');
    await expectNoHorizontalScroll(page, `hr ${path}`);
  }
  const hrOpen = page.getByTestId('hr-request-open-link').first();
  await page.goto('/hr');
  if ((await hrOpen.count()) > 0) {
    await hrOpen.click();
    await expect(page.getByRole('heading', { name: 'Leave request record' })).toBeVisible();
    await expectNoHorizontalScroll(page, 'hr request record');
  }
  await page.getByTestId('auth-signout-button').click();
  await expect(page).toHaveURL(/\/login$/);
});
