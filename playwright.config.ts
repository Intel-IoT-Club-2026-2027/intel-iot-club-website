import { defineConfig, devices } from "@playwright/test";

const auditOnly = process.argv.some(arg => arg.endsWith("a11y-audit.spec.ts"));

export default defineConfig({
  globalTimeout: auditOnly ? 120_000 : undefined,
  testDir: "./tests",
  outputDir: auditOnly ? "test-results/a11y" : "test-results/e2e",
  testMatch: "**/*.spec.ts",
  testIgnore: [
    "bundle-budget.spec.ts",
    "bus-timing-integration.spec.ts",
    "conv-layer-explorer.spec.ts",
    "mqtt-broker-simulator.spec.ts",
    "packet-inspector.spec.ts",
    "pcb-trace-calculator.spec.ts",
    "sensor-fft-studio.spec.ts",
  ],
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: auditOnly ? 0 : process.env.CI ? 2 : 0,
  workers: auditOnly || process.env.CI ? 2 : undefined,
  reporter: [["list"], ["html", { open: "never", outputFolder: auditOnly ? "playwright-report/a11y" : "playwright-report/e2e" }], ["./scripts/check-a11y-audit.mjs"]],
  use: {
    baseURL: process.env.A11Y_BASE_URL ?? "http://127.0.0.1:3000",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [
    { name: "accessibility-audit", testMatch: "a11y-audit.spec.ts", retries: 0, use: { ...devices["Desktop Chrome"], reducedMotion: "reduce" } },
    { name: "chromium-desktop", testIgnore: ["a11y-audit.spec.ts", "bundle-budget.spec.ts"], use: { ...devices["Desktop Chrome"] } },
    {
      name: "chromium-mobile",
      testIgnore: ["a11y-audit.spec.ts", "bundle-budget.spec.ts"],
      use: { ...devices["Pixel 5"], viewport: { width: 360, height: 800 } },
    },
  ],
  webServer: process.env.A11Y_BASE_URL ? undefined : {
    command: "pnpm start --hostname 127.0.0.1 --port 3000",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
