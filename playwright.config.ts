import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: 'tests/e2e', fullyParallel: true, workers: process.env['CI'] ? 3 : 6, timeout: 30000, reporter: 'list',
  use: { baseURL: 'http://localhost:4391/metarecipes/', channel: 'chrome', headless: true },
  webServer: { command: 'npx vite preview --port 4391 --strictPort', url: 'http://localhost:4391/metarecipes/', reuseExistingServer: false },
});
