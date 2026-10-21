import { defineConfig } from "@playwright/test";

// These Node-only tests use temporary fixtures; no browser or build is required.
export default defineConfig({
  testDir: "./tests",
  testMatch: "bundle-budget.spec.ts",
  forbidOnly: !!process.env.CI,
  reporter: "list",
  outputDir: "test-results/budget",
});
