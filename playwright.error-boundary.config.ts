import { defineConfig, devices } from "@playwright/test";

// The deliberate crash control is excluded from production bundles.
process.env.ERROR_BOUNDARY_DEV = "1";
export default defineConfig({
  testDir: "./tests",
  testMatch: "error-boundary.spec.ts",
  workers: 1,
  use: { baseURL: "http://127.0.0.1:3100", trace: "retain-on-failure", screenshot: "only-on-failure" },
  projects: [
    { name: "recovery-desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "recovery-mobile", use: { ...devices["Pixel 5"], viewport: { width: 360, height: 800 } } },
  ],
  webServer: {
    command: "pnpm dev --webpack --hostname 127.0.0.1 --port 3100",
    url: "http://127.0.0.1:3100", reuseExistingServer: false, timeout: 120_000,
  },
});
