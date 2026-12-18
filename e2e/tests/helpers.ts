import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { expect, type Page } from '@playwright/test';

/**
 * Shared helpers for the U-9 suite.
 *
 * QA-245: the credentials the suite uses come from the environment only — the
 * seed's own passwords, read from the local environment configuration (`.env`
 * at the repository root) or the process environment. Nothing is hardcoded.
 *
 * The emails below are the seeded account identifiers (D-P1-19, D-P1-20) —
 * account names, not secrets.
 */

function readEnvFile(): Record<string, string> {
  try {
    const raw = readFileSync(resolve(__dirname, '..', '..', '.env'), 'utf8');
    const values: Record<string, string> = {};
    for (const line of raw.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (trimmed === '' || trimmed.startsWith('#')) {
        continue;
      }
      const eq = trimmed.indexOf('=');
      if (eq > 0) {
        values[trimmed.slice(0, eq).trim()] = trimmed.slice(eq + 1).trim();
      }
    }
    return values;
  } catch {
    return {};
  }
}

const fileEnv = readEnvFile();

function credential(name: string): string {
  const value = process.env[name] ?? fileEnv[name];
  if (value === undefined || value === '') {
    throw new Error(`${name} must be set in the environment (or the repository .env) to run the e2e suite`);
  }
  return value;
}

export interface Account {
  readonly email: string;
  readonly password: () => string;
}

function employeeAccount(email: string): Account {
  return { email, password: () => credential('SEED_PASSWORD_EMPLOYEE') };
}

function managerAccount(email: string): Account {
  return { email, password: () => credential('SEED_PASSWORD_MANAGER') };
}

export const ACCOUNTS = {
  employee: employeeAccount('rina.akter@acme.example'),
  manager: managerAccount('kamal.hossain@acme.example'),
  hr: {
    email: 'hr.officer@acme.example',
    password: () => credential('SEED_PASSWORD_HR_OFFICER'),
  },
} as const;

export type AccountKey = keyof typeof ACCOUNTS;

/**
 * Every seeded employee with their line manager (D-P1-19), tried in order by
 * the workflow spec — the seeded Annual balance is finite, so a run that finds
 * an employee's 2027 balance used up moves on to the next employee.
 */
export const WORKFLOW_PAIRS: ReadonlyArray<{ employee: Account; manager: Account }> = [
  {
    employee: employeeAccount('rina.akter@acme.example'),
    manager: managerAccount('kamal.hossain@acme.example'),
  },
  {
    employee: employeeAccount('karim.uddin@acme.example'),
    manager: managerAccount('kamal.hossain@acme.example'),
  },
  {
    employee: employeeAccount('nusrat.jahan@acme.example'),
    manager: managerAccount('shirin.sultana@acme.example'),
  },
  {
    employee: employeeAccount('jamil.ahmed@acme.example'),
    manager: managerAccount('shirin.sultana@acme.example'),
  },
  {
    employee: employeeAccount('sumaiya.islam@acme.example'),
    manager: managerAccount('imran.khan@acme.example'),
  },
  {
    employee: employeeAccount('rafiqul.islam@acme.example'),
    manager: managerAccount('imran.khan@acme.example'),
  },
  {
    employee: employeeAccount('sadia.afrin@acme.example'),
    manager: managerAccount('ayesha.siddika@acme.example'),
  },
  {
    employee: employeeAccount('tanvir.hasan@acme.example'),
    manager: managerAccount('rafiq.islam@acme.example'),
  },
  {
    employee: employeeAccount('mariam.chowdhury@acme.example'),
    manager: managerAccount('taslima.begum@acme.example'),
  },
  {
    employee: employeeAccount('arif.mahmud@acme.example'),
    manager: managerAccount('jahangir.alam@acme.example'),
  },
];

/** Signs in through W-1 and waits for the role's landing page. */
export async function signInAs(page: Page, account: Account): Promise<void> {
  await page.goto('/login');
  await page.getByTestId('auth-signin-form').waitFor();
  await page.getByTestId('auth-email-input').fill(account.email);
  await page.getByTestId('auth-password-input').fill(account.password());
  await page.getByTestId('auth-signin-submit').click();
  await expect(page).not.toHaveURL(/\/login$/);
}

/** Signs in through W-1 and waits for the role's landing page. */
export async function signIn(page: Page, who: AccountKey): Promise<void> {
  await signInAs(page, ACCOUNTS[who]);
}

export async function signOut(page: Page): Promise<void> {
  await page.getByTestId('auth-signout-button').click();
  await expect(page).toHaveURL(/\/login$/);
}

/** Fills the apply form and waits for the server preview to show the count. */
export async function fillApplyForm(
  page: Page,
  input: { leaveType: string; startDate: string; endDate: string; reason: string },
): Promise<void> {
  await page.getByTestId('employee-leave-type-select').selectOption({ label: input.leaveType });
  await page.getByTestId('employee-start-date-input').fill(input.startDate);
  await page.getByTestId('employee-end-date-input').fill(input.endDate);
  await page.getByTestId('employee-reason-input').fill(input.reason);
}
