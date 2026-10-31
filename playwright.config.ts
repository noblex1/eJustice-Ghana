import { defineConfig, devices } from "@playwright/test";

/**
 * End-to-end tests for the critical public + filing/registrar journeys.
 * Run a local server first: npm run dev  (or next start for the build),
 * then: npx playwright test
 * First-time setup: npx playwright install
 */
export default defineConfig({
  testDir: "./e2e",
  timeout: 30_000,
  fullyParallel: false,
  reporter: "list",
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: "npm run start",
    url: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
