import {defineConfig, devices} from '@playwright/test';

// Visual suite: screenshots every component story at several widths in both
// themes, checks horizontal overflow, and runs axe in dark mode. Run with
// `pnpm run test:visual`; screenshots land in visual-results/<story-id>/.
const port = Number(process.env.STORYBOOK_PORT ?? 6006);

export default defineConfig({
  testDir: 'tests/visual',
  outputDir: 'test-results/visual-run',
  reporter: [['list'], ['./tests/slow-test-reporter.mjs', {threshold: 20_000}]],
  fullyParallel: true,
  // Slow-test report at 20 s: the built-in one lists slow files (only those that
  // ran in one worker); tests/slow-test-reporter.mjs lists every slow test.
  reportSlowTests: {max: 0, threshold: 20_000},
  use: {baseURL: `http://localhost:${port}`, timezoneId: 'UTC'},
  projects: [{name: 'chromium', use: {...devices['Desktop Chrome']}}],
  webServer: {
    command: `pnpm exec storybook dev -p ${port} --ci`,
    url: `http://localhost:${port}/index.json`,
    reuseExistingServer: process.env.PW_REUSE_STORYBOOK === '1',
    timeout: 180_000
  }
});
