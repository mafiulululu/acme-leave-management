import { test, expect } from '@playwright/test';
import { signIn } from './helpers';

/**
 * QA-226 — E-06-S9 AC-3 — qa_e06_s9_every_input_has_a_real_label.
 *
 * Given any page of the system, when it is read, then every input has a real
 * label and no placeholder is doing the label's job.
 *
 * Every input, select and textarea on every page must be wrapped in or
 * referenced by a label whose text is non-empty — and that label text must not
 * be the placeholder alone.
 */
async function assertEveryInputLabelled(page: import('@playwright/test').Page, label: string): Promise<void> {
  await page.waitForLoadState('networkidle');
  const unlabelled = await page.evaluate(() => {
    const controls = Array.from(
      document.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>(
        'input:not([type="hidden"]):not([type="submit"]):not([type="button"]), select, textarea',
      ),
    );
    const bad: string[] = [];
    for (const control of controls) {
      const wrapped = control.closest('label');
      const wrappedText = (wrapped?.querySelector('.field-label')?.textContent ?? wrapped?.textContent ?? '').trim();
      const id = control.getAttribute('id');
      const aria = control.getAttribute('aria-label') ?? '';
      let byFor = '';
      if (id !== null) {
        const forLabel = document.querySelector(`label[for="${id}"]`);
        byFor = (forLabel?.textContent ?? '').trim();
      }
      const labelText = wrappedText || byFor || aria;
      const placeholder = control.getAttribute('placeholder') ?? '';
      if (labelText === '' || labelText === placeholder) {
        bad.push(
          `${control.tagName.toLowerCase()}${control.getAttribute('data-testid') ? `[${control.getAttribute('data-testid')}]` : ''} name=${control.getAttribute('name') ?? ''} label="${labelText}" placeholder="${placeholder}"`,
        );
      }
    }
    return bad;
  });
  expect(unlabelled, `${label}: unlabelled inputs — ${unlabelled.join('; ')}`).toEqual([]);
}

test('qa_e06_s9_every_input_has_a_real_label', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByTestId('auth-signin-form')).toBeVisible();
  await assertEveryInputLabelled(page, 'login');

  await signIn(page, 'employee');
  for (const path of ['/requests', '/requests/new', '/balances']) {
    await page.goto(path);
    await page.waitForSelector('main');
    await assertEveryInputLabelled(page, `employee ${path}`);
  }
  await page.getByTestId('auth-signout-button').click();
  await expect(page).toHaveURL(/\/login$/);

  await signIn(page, 'manager');
  for (const path of ['/manager']) {
    await page.goto(path);
    await page.waitForSelector('main');
    await assertEveryInputLabelled(page, `manager ${path}`);
  }
  const review = page.getByTestId('manager-review-link').first();
  if ((await review.count()) > 0) {
    await review.click();
    await expect(page.getByTestId('manager-decision-view')).toBeVisible();
    await assertEveryInputLabelled(page, 'manager decision view');
  }
  await page.getByTestId('auth-signout-button').click();
  await expect(page).toHaveURL(/\/login$/);

  await signIn(page, 'hr');
  for (const path of ['/hr', '/hr/balances']) {
    await page.goto(path);
    await page.waitForSelector('main');
    await assertEveryInputLabelled(page, `hr ${path}`);
  }
  await page.getByTestId('auth-signout-button').click();
  await expect(page).toHaveURL(/\/login$/);
});
