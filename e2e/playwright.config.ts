import { defineConfig, devices } from '@playwright/test';

/**
 * The Playwright configuration — U-9.
 *
 * NFR-15 / mentor Test rule 4 / SRS §7.2: the UI tests carry config that starts
 * the app they test. `webServer` runs `docker compose up -d --wait` from the
 * repository root so the three-container stack (web, api, PostgreSQL) is up
 * before the suite runs; `reuseExistingServer` keeps an already-running stack
 * untouched.
 *
 * The suite reaches the stack only through the browser, against the published
 * `web` port (http://localhost:3000). It never imports `api/` internals and
 * never opens a database connection.
 *
 * Credentials are read from the environment — the seed's own passwords from
 * the local environment configuration (QA-245). Nothing is hardcoded here.
 */
const WEB_ORIGIN = process.env.E2E_WEB_ORIGIN ?? 'http://localhost:3000';

export default defineConfig({
  testDir: './tests',
  // One worker: the tests share one seeded database and sequence their own
  // requests, so they must not race each other.
  workers: 1,
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: [['list'], ['html', { open: 'never' }]],
  timeout: 120_000,
  expect: { timeout: 15_000 },
  use: {
    baseURL: WEB_ORIGIN,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
  ],
  webServer: {
    command: 'docker compose up -d --wait',
    cwd: '..',
    url: WEB_ORIGIN,
    reuseExistingServer: true,
    timeout: 180_000,
  },
});
