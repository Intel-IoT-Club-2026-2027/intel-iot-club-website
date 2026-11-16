import { defineConfig } from "@playwright/test";
import productionConfig from "./playwright.config";

// Explicit development-server validation. This does not verify a production build.
export default defineConfig({
  ...productionConfig,
  workers: 2,
  outputDir: "test-results/development",
  reporter: [["list"], ["html", { outputFolder: "playwright-report/development", open: "never" }]],
  use: {
    ...productionConfig.use,
    baseURL: "http://127.0.0.1:3100",
    channel: process.env.PLAYWRIGHT_CHANNEL,
  },
  webServer: {
    command: `${process.platform === "win32" ? "pnpm.cmd" : "pnpm"} dev --hostname 127.0.0.1 --port 3100`,
    url: "http://127.0.0.1:3100/lab",
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
