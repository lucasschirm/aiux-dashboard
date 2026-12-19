import {defineConfig, devices} from '@playwright/test';

// Visual suite: screenshots every component story at several widths in both
// themes, checks horizontal overflow, and runs axe in dark mode. Run with
// `pnpm run test:visual`; screenshots land in visual-results/<story-id>/.
const port = Number(process.env.STORYBOOK_PORT ?? 6006);

export default defineConfig({
  testDir: 'tests/visual',
  outputDir: 'test-results/visual-run',
  reporter: [['list']],
  fullyParallel: true,
  use: {baseURL: `http://localhost:${port}`},
  projects: [{name: 'chromium', use: {...devices['Desktop Chrome']}}],
  webServer: {
    command: `pnpm exec storybook dev -p ${port} --ci`,
    url: `http://localhost:${port}/index.json`,
    reuseExistingServer: process.env.PW_REUSE_STORYBOOK === '1',
    timeout: 180_000
  }
});
