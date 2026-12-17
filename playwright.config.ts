import { defineConfig, devices } from '@playwright/test';
import { SITE_BASE } from './plugins/site.ts';

const PORT = 4173;
const ORIGIN = `http://localhost:${PORT}${SITE_BASE}`;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: ORIGIN,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    { name: 'mobile', use: { ...devices['Pixel 7'], viewport: { width: 390, height: 844 } } },
  ],
  // Locally this builds, then serves. The deploy workflow has already built and started
  // a preview server (for the visual check too), so there it reuses that one.
  webServer: {
    command: `npm run build && npx vite preview --port ${PORT} --strictPort`,
    url: ORIGIN,
    reuseExistingServer: true,
    timeout: 120_000,
  },
});
