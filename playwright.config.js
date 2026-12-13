import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'tests',
  retries: 0,
  failOnFlakyTests: true,
  workers: 3,
  reporter: [['list']],
  projects: [
    { name: 'chromium', use: { browserName: 'chromium' } },
    { name: 'firefox', use: { browserName: 'firefox' } },
  ],
  use: { baseURL: 'http://127.0.0.1:4173/small-apps/', trace: 'retain-on-failure' },
  // The tests run against the built site, the same files GitHub Pages serves.
  webServer: { command: 'npm run build && npx vite preview', url: 'http://127.0.0.1:4173/small-apps/', reuseExistingServer: false, timeout: 120000 },
});
