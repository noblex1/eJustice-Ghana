import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests for the critical public + filing/registrar journeys.
 * Run directly: npx playwright test   (the web server starts automatically)
 * First-time setup: npx playwright install
 *
 * The demo store (.data/) is wiped on server start so runs are repeatable,
 * and the server is forced into demo data mode so the seeded demo accounts
 * exist regardless of .env.local.
 */
export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  fullyParallel: false,
  reporter: "list",
  use: {
    // 3100 avoids clashing with other dev servers commonly left on 3000.
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3100",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command:
      'node -e "require(\'fs\').rmSync(\'.data\',{recursive:true,force:true})" && npm run start -- -p 3100',
    url: process.env.E2E_BASE_URL ?? "http://localhost:3100",
    reuseExistingServer: false,
    timeout: 90_000,
    env: { SUPABASE_DATA_MODE: "demo" },
  },
});
