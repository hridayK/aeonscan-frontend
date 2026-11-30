import { defineConfig } from "@playwright/test"

// End-to-end tests for the running UI and API.
// The evaluator starts both servers; do NOT add a webServer here.
export default defineConfig({
  testDir: "./tests",
  timeout: 30_000,
  expect: { timeout: 10_000 },
  fullyParallel: false,
  workers: 1,
  reporter: [
    ["list"],
    [
      "json",
      { outputFile: process.env.PLAYWRIGHT_JSON_OUTPUT_FILE ?? "playwright-results.json" },
    ],
  ],
  use: {
    baseURL:
      process.env.UI_BASE_URL ?? process.env.BASE_URL ?? "http://localhost:5173",
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { browserName: "chromium" } }],
})
