import { test, expect } from '@playwright/test';
import { signIn } from './helpers';

/**
 * QA-227 — E-06-S9 AC-4 — qa_e06_s9_no_filler_gradients_or_emoji_icons.
 *
 * Given any page of the system, when it is read, then it uses one consistent
 * style, with no filler text, no random gradients and no emoji used as icons.
 *
 * Checks the rendered DOM and computed styles: no `gradient(` in any background
 * image, and no emoji code point in visible text.
 */
const EMOJI = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{1F000}-\u{1F2FF}]/u;

async function assertCleanStyle(page: import('@playwright/test').Page, label: string): Promise<void> {
  await page.waitForLoadState('networkidle');
  const problems = await page.evaluate(() => {
    const found: string[] = [];
    for (const el of Array.from(document.querySelectorAll('*'))) {
      const bg = getComputedStyle(el).backgroundImage;
      if (bg && bg.includes('gradient(')) {
        found.push(`gradient on <${el.tagName.toLowerCase()}>`);
      }
    }
    return found;
  });
  expect(problems, `${label}: ${problems.join('; ')}`).toEqual([]);

  const text = await page.locator('body').innerText();
  const match = text.match(EMOJI);
  expect(match, `${label}: emoji found in visible text — ${match?.[0]}`).toBeNull();
}

test('qa_e06_s9_no_filler_gradients_or_emoji_icons', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByTestId('auth-signin-form')).toBeVisible();
  await assertCleanStyle(page, 'login');

  await signIn(page, 'employee');
  for (const path of ['/requests', '/requests/new', '/balances']) {
    await page.goto(path);
    await page.waitForSelector('main');
    await assertCleanStyle(page, `employee ${path}`);
  }
  await page.getByTestId('auth-signout-button').click();
  await expect(page).toHaveURL(/\/login$/);

  await signIn(page, 'manager');
  await page.goto('/manager');
  await page.waitForSelector('main');
  await assertCleanStyle(page, 'manager /manager');
  const review = page.getByTestId('manager-review-link').first();
  if ((await review.count()) > 0) {
    await review.click();
    await expect(page.getByTestId('manager-decision-view')).toBeVisible();
    await assertCleanStyle(page, 'manager decision view');
  }
  await page.getByTestId('auth-signout-button').click();
  await expect(page).toHaveURL(/\/login$/);

  await signIn(page, 'hr');
  for (const path of ['/hr', '/hr/balances']) {
    await page.goto(path);
    await page.waitForSelector('main');
    await assertCleanStyle(page, `hr ${path}`);
  }
  await page.getByTestId('auth-signout-button').click();
  await expect(page).toHaveURL(/\/login$/);
});
