import {defineConfig, devices} from '@playwright/test';

// Real-app smoke suite: drives the running app (`pnpm run dev`, port 8029), which
// serves the pages locally and passes platform calls through to the instance.
// Not part of `pnpm test`: it needs a running dev server and instance credentials.
//
//   APP_USER=<user> APP_PASSWORD=<password> pnpm run test:app
//
// APP_BASE_URL overrides the origin (default http://localhost:8029). Without
// credentials every test is skipped.
const baseURL = process.env.APP_BASE_URL ?? 'http://localhost:8029';

export default defineConfig({
  testDir: 'tests/app',
  outputDir: 'test-results/app-run',
  reporter: [['list'], ['./tests/slow-test-reporter.mjs', {threshold: 20_000}]],
  reportSlowTests: {max: 0, threshold: 20_000},
  globalSetup: './tests/app/login.setup.mjs',
  timeout: 60_000,
  use: {
    baseURL,
    storageState: 'test-results/app-auth.json',
    timezoneId: 'UTC'
  },
  projects: [{name: 'chromium', use: {...devices['Desktop Chrome'], viewport: {width: 1366, height: 900}}}]
});
