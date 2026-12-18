import { expect, test, type Page } from '@playwright/test';

/**
 * The journeys a person actually takes: sign in, record an enquiry, find it,
 * move it along the pipeline, and check the numbers.
 *
 * Every lead is created with a phone number unique to the run, so the suite
 * can run against a database that already has data.
 */

const OWNER = {
  email: process.env.E2E_OWNER_EMAIL ?? 'owner@acmeblooms.com',
  password: process.env.E2E_OWNER_PASSWORD ?? 'owner-dev-password',
};
const SALESPERSON = {
  email: process.env.E2E_SUMI_EMAIL ?? 'sumi@acmeblooms.com',
  password: process.env.E2E_SUMI_PASSWORD ?? 'sumi-dev-password',
};

let sequence = 0;

/**
 * A Bangladeshi mobile number no other lead in this run uses.
 *
 * The operator prefix is fixed and the remaining eight digits come from the
 * clock plus a counter, so the number is unique across runs *and* within a run
 * — two leads created in the same millisecond still differ.
 */
function uniquePhone(): string {
  sequence += 1;
  const stamp = String(Date.now()).slice(-5);
  const tail = String(sequence % 1000).padStart(3, '0');
  return `017${stamp}${tail}`;
}

/** The navigation link, which is the only one named exactly "Leads". */
function leadsNav(page: Page) {
  return page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Leads', exact: true });
}

async function signIn(page: Page, account: { email: string; password: string }) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(account.email);
  await page.getByLabel('Password').fill(account.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL('/');
}

async function signOut(page: Page) {
  await page.getByRole('button', { name: /sign out/i }).click();
  await expect(page).toHaveURL(/\/login/);
}

test.describe('Acme Blooms CRM', () => {
  test('rejects a wrong password and admits the right one', async ({ page }) => {
    await page.goto('/login');
    await page.getByLabel('Email').fill(OWNER.email);
    await page.getByLabel('Password').fill('definitely-wrong');
    await page.getByRole('button', { name: 'Sign in' }).click();

    // The form's own alert, not Next's route announcer, which also carries
    // `role="alert"` and is always in the document.
    const alert = page.locator('form [role="alert"]');
    await expect(alert).toContainText('email or password is not correct');
    await expect(page).toHaveURL(/\/login/);

    await page.getByLabel('Password').fill(OWNER.password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await expect(page).toHaveURL('/');
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
  });

  test('records a lead, finds it by phone, and moves it through the pipeline', async ({ page }) => {
    await signIn(page, OWNER);

    const phone = uniquePhone();
    const customer = `E2E Customer ${phone}`;

    // --- FR-01: record ---
    await page.getByRole('link', { name: 'New lead' }).first().click();
    await page.getByLabel('Customer name').fill(customer);
    await page.getByLabel('Phone number').fill(phone);
    await page.getByLabel('Where it came from').selectOption('FACEBOOK');
    await page.getByLabel('Expected amount (BDT)').fill('45000');
    await page.getByLabel('Note').fill('Wedding on 20 February');
    await page.getByRole('button', { name: 'Save lead' }).click();

    await expect(page.getByRole('heading', { name: customer })).toBeVisible();
    await expect(page.getByText('New', { exact: true }).first()).toBeVisible();
    await expect(page.getByText('৳45,000')).toBeVisible();

    // --- FR-08: the creation is the first history entry ---
    await expect(page.getByText(/recorded this lead/)).toBeVisible();

    // --- FR-04: search by phone ---
    await leadsNav(page).click();
    await page.getByLabel('Search leads by name or phone').fill(phone);
    await expect(page.getByRole('link', { name: customer })).toBeVisible();

    // --- FR-03: New → Proposal sent ---
    await page.getByRole('link', { name: customer }).click();
    await page.getByRole('button', { name: 'Send proposal' }).click();
    await expect(page.getByText('Proposal sent').first()).toBeVisible();
    await expect(page.getByText(/moved .* to\s*Proposal sent/)).toBeVisible();

    // --- FR-03: Lost needs a reason ---
    await page.getByRole('button', { name: 'Mark Lost' }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('button', { name: 'Mark Lost' }).click();
    await expect(dialog.getByText('A reason is required')).toBeVisible();

    await dialog.getByLabel('Reason').fill('Too expensive');
    await dialog.getByRole('button', { name: 'Mark Lost' }).click();

    await expect(page.getByText('Why this was lost')).toBeVisible();
    await expect(page.getByText('Too expensive').first()).toBeVisible();

    // --- FR-03: a closed lead cannot be reopened ---
    await expect(page.getByText('This lead is closed')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Send proposal' })).toHaveCount(0);
  });

  test('refuses the same phone number however it is typed', async ({ page }) => {
    await signIn(page, OWNER);

    const phone = uniquePhone();
    await page.getByRole('link', { name: 'New lead' }).first().click();
    await page.getByLabel('Customer name').fill('First Customer');
    await page.getByLabel('Phone number').fill(phone);
    await page.getByLabel('Expected amount (BDT)').fill('10000');
    await page.getByRole('button', { name: 'Save lead' }).click();
    await expect(page.getByRole('heading', { name: 'First Customer' })).toBeVisible();

    // The same number, formatted differently — FR-02.
    const formatted = `${phone.slice(0, 5)}-${phone.slice(5)}`;
    await page.getByRole('link', { name: 'New lead' }).first().click();
    await page.getByLabel('Customer name').fill('Second Customer');
    await page.getByLabel('Phone number').fill(formatted);
    await page.getByLabel('Expected amount (BDT)').fill('10000');
    await page.getByRole('button', { name: 'Save lead' }).click();

    await expect(page.getByText(/already exists/)).toBeVisible();
  });

  test('shows the owner every lead and a salesperson only their own', async ({ page }) => {
    await signIn(page, OWNER);

    // A lead the owner hands to Karim. The suite creates it rather than leaning
    // on a seeded one, so the assertion does not depend on which page of the
    // list that lead happens to fall on after earlier runs have added their own.
    const karimPhone = uniquePhone();
    const karimCustomer = `Karim Only ${karimPhone}`;
    await page.getByRole('link', { name: 'New lead' }).first().click();
    await page.getByLabel('Customer name').fill(karimCustomer);
    await page.getByLabel('Phone number').fill(karimPhone);
    await page.getByLabel('Expected amount (BDT)').fill('12000');
    await page.getByLabel('Assigned salesperson').selectOption({ label: 'Karim Rahman' });
    await page.getByRole('button', { name: 'Save lead' }).click();
    await expect(page.getByRole('heading', { name: karimCustomer })).toBeVisible();

    // FR-05: the owner sees it, even though it is not theirs.
    await leadsNav(page).click();
    await page.getByLabel('Search leads by name or phone').fill(karimPhone);
    await expect(page.getByRole('link', { name: karimCustomer })).toBeVisible();
    await signOut(page);

    // A salesperson sees their own lead…
    await signIn(page, SALESPERSON);
    const sumiPhone = uniquePhone();
    const sumiCustomer = `Sumi Only ${sumiPhone}`;
    await page.getByRole('link', { name: 'New lead' }).first().click();
    await page.getByLabel('Customer name').fill(sumiCustomer);
    await page.getByLabel('Phone number').fill(sumiPhone);
    await page.getByLabel('Expected amount (BDT)').fill('9000');
    await page.getByRole('button', { name: 'Save lead' }).click();
    await expect(page.getByRole('heading', { name: sumiCustomer })).toBeVisible();

    await leadsNav(page).click();
    await page.getByLabel('Search leads by name or phone').fill(sumiPhone);
    await expect(page.getByRole('link', { name: sumiCustomer })).toBeVisible();

    // …and never another salesperson's. The restriction is the API's, not the
    // interface's: the search is scoped in the query, so it returns nothing.
    await page.getByLabel('Search leads by name or phone').fill(karimPhone);
    await expect(page.getByText('Nothing matches those filters')).toBeVisible();
    await expect(page.getByRole('link', { name: karimCustomer })).toHaveCount(0);
  });

  test('shows stage counts and totals on the dashboard', async ({ page }) => {
    await signIn(page, OWNER);
    await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible();

    // Four stage cards, each with a count and a total — FR-07.
    for (const stage of ['New', 'Proposal sent', 'Won', 'Lost']) {
      await expect(page.getByText(stage, { exact: true }).first()).toBeVisible();
    }
    await expect(page.getByText('Still in play')).toBeVisible();
    await expect(page.getByText('Whole book')).toBeVisible();
  });
});
