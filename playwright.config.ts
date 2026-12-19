import { existsSync } from 'node:fs';
import { chromium, defineConfig } from '@playwright/test';
const baseURL = 'http://localhost:4311';
export default defineConfig({
  testDir: './tests/e2e',
  outputDir: 'test-results',
  workers: 1,
  timeout: 45000,
  use: {
    baseURL,
    actionTimeout: 8000,
    channel:
      process.env.PLAYWRIGHT_CHANNEL ??
      (existsSync(chromium.executablePath()) ? undefined : 'chrome'),
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1280, height: 900 } } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, hasTouch: true } },
  ],
  webServer: {
    command: 'pnpm --filter cogsbox exec vite dev --port 4311 --strictPort --bypass-lock',
    url: baseURL,
    timeout: 120000,
  },
});
