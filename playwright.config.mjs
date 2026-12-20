import {defineConfig, devices} from '@playwright/test';

// The port is configurable so several worktrees can run Storybook side by side.
const port = Number(process.env.STORYBOOK_PORT ?? 6006);

export default defineConfig({
  testDir: 'tests/storybook',
  // Run tests of the same file in parallel too. Without it all-stories.spec.mjs
  // (one test per story, ~480 tests) ran in a single worker.
  fullyParallel: true,
  reporter: [
    ['list'],
    ['html', {open: 'never'}],
    ['./tests/slow-test-reporter.mjs', {threshold: 20_000}]
  ],
  // Slow-test report at 20 s: the built-in one lists slow files (only those that
  // ran in one worker); tests/slow-test-reporter.mjs lists every slow test.
  reportSlowTests: {max: 0, threshold: 20_000},
  use: {baseURL: `http://localhost:${port}`, timezoneId: 'UTC'},
  projects: [
    {
      name: 'chromium',
      use: {...devices['Desktop Chrome']}
    }
  ],
  webServer: {
    command: `pnpm exec storybook dev -p ${port} --ci`,
    url: `http://localhost:${port}/index.json`,
    // Reuse only when asked: a running server may belong to another worktree.
    reuseExistingServer: process.env.PW_REUSE_STORYBOOK === '1',
    timeout: 180_000
  }
});
