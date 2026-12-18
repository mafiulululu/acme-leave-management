import { defineConfig, devices } from '@playwright/test';

/**
 * The end-to-end suite.
 *
 * The tests drive the real stack through the browser, exactly as a person
 * would. Credentials are read from the environment — the seed's own passwords —
 * so nothing is hardcoded here.
 */
const WEB_ORIGIN = process.env.E2E_WEB_ORIGIN ?? 'http://localhost:3000';

export default defineConfig({
  testDir: './tests',
  // One worker: the tests share one seeded database and sequence their own
  // leads, so they must not race each other.
  workers: 1,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  timeout: 60_000,
  expect: { timeout: 10_000 },
  use: {
    baseURL: WEB_ORIGIN,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    // An already-running stack is left alone; otherwise the suite brings the
    // whole thing up itself.
    command: 'docker compose up -d --wait',
    cwd: '..',
    url: WEB_ORIGIN,
    reuseExistingServer: true,
    timeout: 240_000,
  },
});
