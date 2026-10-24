import { defineConfig, devices } from "@playwright/test";

// Isolated model/component tests: no production build, app server or route change.
export default defineConfig({
  testDir: "./tests",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  workers: 2,
  reporter: [["list"], ["html", { outputFolder: "playwright-report/bus-timing", open: "never" }]],
  outputDir: "test-results/bus-timing",
  use: { channel: process.env.PLAYWRIGHT_CHANNEL, screenshot: "only-on-failure" },
  projects: [
    { name: "model", testMatch: "bus-timing-model.spec.ts" },
    { name: "chromium-desktop", testMatch: "bus-timing.spec.ts", use: { ...devices["Desktop Chrome"] } },
    { name: "chromium-mobile", testMatch: "bus-timing.spec.ts", use: { ...devices["Pixel 5"], viewport: { width: 360, height: 800 } } },
  ],
});
