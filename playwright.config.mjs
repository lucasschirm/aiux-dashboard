import {defineConfig, devices} from '@playwright/test';

// The port is configurable so several worktrees can run Storybook side by side.
const port = Number(process.env.STORYBOOK_PORT ?? 6006);

export default defineConfig({
  testDir: 'tests/storybook',
  reporter: [['list'], ['html', {open: 'never'}]],
  use: {baseURL: `http://localhost:${port}`},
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
