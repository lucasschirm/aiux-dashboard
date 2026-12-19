import {defineConfig, devices} from '@playwright/test';

export default defineConfig({
  testDir: 'tests/storybook',
  reporter: [['list'], ['html', {open: 'never'}]],
  use: {baseURL: 'http://localhost:6006'},
  projects: [
    {
      name: 'chromium',
      use: {...devices['Desktop Chrome']}
    }
  ],
  webServer: {
    command: 'pnpm run storybook --ci --no-open',
    url: 'http://localhost:6006/index.json',
    reuseExistingServer: !process.env.CI,
    timeout: 180_000
  }
});
