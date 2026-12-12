import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'tests',
  retries: 0,
  failOnFlakyTests: true,
  // Many parallel Firefox windows can crash on close (removeBrowserContext), so keep the count low.
  workers: 3,
  reporter: [['list']],
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
  ],
  // A failed test keeps a trace, so a one-off failure can still be read afterwards.
  use: { baseURL: 'http://127.0.0.1:4173', trace: 'retain-on-failure' },
  webServer: { command: 'node scripts/serve.mjs', url: 'http://127.0.0.1:4173', reuseExistingServer: true },
});
