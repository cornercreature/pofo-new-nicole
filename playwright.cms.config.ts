import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests',
  testMatch: ['cms.spec.ts', 'gallery.spec.ts'],
  workers: 1,
  use: { baseURL: 'http://127.0.0.1:5175', browserName: 'chromium', viewport: { width: 1600, height: 1000 } },
  webServer: { command: 'node tests/cms-fixture.mjs', url: 'http://127.0.0.1:5175/api/content', reuseExistingServer: false },
});
