import { test, expect } from '@playwright/test';
import { signIn } from './helpers';

/**
 * QA-223 — E-06-S8 AC-4 — qa_e06_s8_empty_message_names_the_available_action.
 *
 * Given an empty list is shown, when its message is read, then it names the
 * action available to that user.
 *
 * Each list is driven to its empty state with a year filter that matches
 * nothing (1999), and the message must name an action the user can take.
 */
const ACTION_WORDS = /(clear the|new request|submit|seed)/i;

test.describe('qa_e06_s8_empty_message_names_the_available_action', () => {
  test('employee requests list, balances list', async ({ page }) => {
    await signIn(page, 'employee');

    await page.goto('/requests');
    await page.getByTestId('filter-year-input').fill('1999');
    const requestsEmpty = page.getByTestId('empty-state');
    await expect(requestsEmpty).toBeVisible();
    await expect(requestsEmpty).toContainText(ACTION_WORDS);

    await page.goto('/balances');
    await page.getByTestId('employee-balances-year-filter').fill('1999');
    const balancesEmpty = page.getByTestId('empty-state');
    await expect(balancesEmpty).toBeVisible();
    await expect(balancesEmpty).toContainText(ACTION_WORDS);

    await page.getByTestId('auth-signout-button').click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('manager team list', async ({ page }) => {
    await signIn(page, 'manager');
    await page.goto('/manager');
    await page.getByTestId('filter-year-input').fill('1999');
    const empty = page.getByTestId('empty-state');
    await expect(empty).toBeVisible();
    await expect(empty).toContainText(ACTION_WORDS);
    await page.getByTestId('auth-signout-button').click();
    await expect(page).toHaveURL(/\/login$/);
  });

  test('hr records list, hr balances list', async ({ page }) => {
    await signIn(page, 'hr');
    await page.goto('/hr');
    await page.getByTestId('hr-year-filter').fill('1999');
    const empty = page.getByTestId('empty-state');
    await expect(empty).toBeVisible();
    await expect(empty).toContainText(ACTION_WORDS);

    await page.goto('/hr/balances');
    await page.getByTestId('hr-balances-year-filter').fill('1999');
    const balancesEmpty = page.getByTestId('empty-state');
    await expect(balancesEmpty).toBeVisible();
    await expect(balancesEmpty).toContainText(ACTION_WORDS);

    await page.getByTestId('auth-signout-button').click();
    await expect(page).toHaveURL(/\/login$/);
  });
});
