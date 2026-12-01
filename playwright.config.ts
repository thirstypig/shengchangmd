import { defineConfig, devices } from '@playwright/test';

/*
  Browser tests against the BUILT site (`astro preview` over dist/), the same
  files GitHub Pages serves. Build first, the way CI does:

    ALLOW_INDEXING=true npm run build && npm run test:e2e

  A plain `npm run build` fails locally on purpose (see CLAUDE.md, Setup).

  Specs are tests/e2e/**\/*.spec.ts. Vitest only collects tests/**\/*.test.ts
  (vitest.config.ts), so neither runner picks up the other's files.
*/

// 3120 is `npm run dev`. The port is passed exactly once, here: the `preview`
// npm script passes none. On the sibling sites, whose preview script already
// carries --port, passing it a second time made Astro fall back to 4321 and
// the webServer wait timed out.
const PORT = 3121;

export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  // WebKit is Safari's engine; many of the practice's patients are on iPhones.
  projects: [
    { name: 'chromium', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit', use: { ...devices['Desktop Safari'] } },
  ],
  webServer: {
    command: `npx astro preview --port ${PORT}`,
    url: `http://localhost:${PORT}/`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
