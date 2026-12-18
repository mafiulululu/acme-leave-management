import { test, expect } from '@playwright/test';
import { signIn } from './helpers';

/**
 * QA-116 — E-04-S4 AC-2 — qa_e04_s4_comment_box_on_the_decision_step.
 *
 * Given the decision screen is shown, then the comment box is visible on the
 * decision step itself, with no second page and no modal in between.
 *
 * A pending team request is submitted first (through the employee's own UI),
 * then the manager opens its decision view and the comment box is there, on
 * the same page as the approve and reject controls.
 */
test('qa_e04_s4_comment_box_on_the_decision_step', async ({ page }) => {
  // Employee submits a pending request through the UI.
  await signIn(page, 'employee');
  await page.goto('/requests/new');
  await page.getByTestId('employee-leave-type-select').selectOption({ index: 1 });
  await page.getByTestId('employee-start-date-input').fill('2027-03-01');
  await page.getByTestId('employee-end-date-input').fill('2027-03-01');
  await page.getByTestId('employee-reason-input').fill('QA-116 decision-step comment box.');
  await page.getByTestId('employee-submit-button').click();
  await expect(page).toHaveURL(/\/requests\/[0-9a-f-]+$/);
  const requestId = page.url().split('/').pop() as string;
  await page.getByTestId('auth-signout-button').click();
  await expect(page).toHaveURL(/\/login$/);

  // Manager opens the pending request's decision view.
  await signIn(page, 'manager');
  await page.goto(`/manager/${requestId}`);

  const decisionView = page.getByTestId('manager-decision-view');
  await expect(decisionView).toBeVisible();
  const comment = decisionView.getByTestId('manager-comment-input');
  await expect(comment).toBeVisible();
  await expect(decisionView.getByTestId('manager-approve-button')).toBeVisible();
  await expect(decisionView.getByTestId('manager-reject-button')).toBeVisible();

  // The comment box has a real label.
  const labelled = await comment.evaluate((el) => {
    const field = el.closest('label');
    return field !== null && (field.textContent ?? '').trim().length > 0;
  });
  expect(labelled).toBe(true);

  // No modal: the comment box is not inside a dialog.
  const inDialog = await comment.evaluate((el) => el.closest('[role="dialog"], dialog') !== null);
  expect(inDialog).toBe(false);

  // Clean up: reject the request so the seeded team list is left decided and
  // the QA-116 request does not linger as pending for other checks.
  await comment.fill('Not approved at this time.');
  await decisionView.getByTestId('manager-reject-button').click();
  await expect(page.getByText('The request was rejected.')).toBeVisible();
});
