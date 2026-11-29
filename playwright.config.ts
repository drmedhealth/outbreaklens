import { defineConfig, devices } from "@playwright/test";

const PORT = 4173;

/**
 * Smoke tests run against the static export in `out/` (run `npm run build` first).
 * CDC requests are answered from recorded fixtures (e2e/fixtures/cdc.json), so the tests never
 * depend on data.cdc.gov being available.
 */
export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `node scripts/serve-static.mjs ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: !process.env.CI,
  },
});
