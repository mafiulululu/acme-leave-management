import { test, expect } from '@playwright/test';
import { ACCOUNTS } from './helpers';

/**
 * QA-225 — E-06-S9 AC-2 — qa_e06_s9_page_operable_with_keyboard_alone.
 *
 * Given any page of the system, when it is operated with the keyboard alone,
 * then every control is reachable and operable without a mouse.
 *
 * Signs in using only Tab and typing, then checks that Tab reaches each
 * control on the request list and the apply form (every control is a native
 * button, input, select, textarea or anchor — natively focusable), and that
 * Enter submits a form.
 */
async function tabTo(page: import('@playwright/test').Page, testId: string, maxTabs = 60): Promise<void> {
  for (let i = 0; i < maxTabs; i++) {
    const active = await page.evaluate(() => document.activeElement?.getAttribute('data-testid') ?? '');
    if (active === testId) {
      return;
    }
    await page.keyboard.press('Tab');
  }
  throw new Error(`Keyboard Tab never reached [data-testid="${testId}"] within ${maxTabs} presses`);
}

test('qa_e06_s9_page_operable_with_keyboard_alone', async ({ page }) => {
  await page.goto('/login');

  // Sign in with the keyboard alone.
  await tabTo(page, 'auth-email-input');
  await page.keyboard.type(ACCOUNTS.employee.email);
  await page.keyboard.press('Tab');
  await page.keyboard.type(ACCOUNTS.employee.password());
  await tabTo(page, 'auth-signin-submit');
  await page.keyboard.press('Enter');
  await expect(page).not.toHaveURL(/\/login$/);
  await expect(page.getByTestId('employee-requests-list').or(page.getByTestId('empty-state'))).toBeVisible();

  // The sign-out control is keyboard reachable.
  await tabTo(page, 'auth-signout-button');

  // Every control on the apply form is reachable by Tab.
  await page.goto('/requests/new');
  await page.getByTestId('employee-apply-form').waitFor();
  for (const id of [
    'employee-leave-type-select',
    'employee-start-date-input',
    'employee-end-date-input',
    'employee-reason-input',
    'employee-submit-button',
    'employee-cancel-button',
  ]) {
    await page.getByTestId('employee-leave-type-select').focus();
    await tabTo(page, id);
  }

  // Keyboard operation of a select: focus it and press ArrowDown to change the value.
  const select = page.getByTestId('employee-leave-type-select');
  await select.focus();
  const before = await select.inputValue();
  await page.keyboard.press('ArrowDown');
  const after = await select.inputValue();
  expect(after).not.toBe(before);
});
