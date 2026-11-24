import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const development = process.env.ERROR_BOUNDARY_DEV === "1";
const key = "intel_iot_crash_logs";

test("drawer opens from footer and shortcut, contains focus, and closes without navigating", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/events");
  const trigger = page.getByRole("button", { name: "Diagnostics", exact: true });
  await trigger.click();
  const drawer = page.getByRole("dialog", { name: "Application diagnostics" });
  await expect(drawer).toBeVisible();
  await expect(drawer.getByText("No errors recorded in this session.")).toBeVisible();
  await page.keyboard.press("g");
  await page.keyboard.press("h");
  await expect(page).toHaveURL(/\/events$/);
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press("Tab");
    expect(await drawer.evaluate(el => el.contains(document.activeElement))).toBe(true);
  }
  expect(await drawer.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  const audit = await new AxeBuilder({ page }).include("dialog").analyze();
  expect(audit.violations).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(drawer).not.toBeVisible();
  await expect(trigger).toBeFocused();
  await page.keyboard.press("Control+Shift+D");
  await expect(drawer).toBeVisible();
  await drawer.getByRole("button", { name: "Close diagnostics" }).click();
  await expect(trigger).toBeFocused();
});

test("storage inspector clears only the selected app item and exports JSON", async ({ page }) => {
  await page.goto("/events");
  await page.evaluate(() => {
    localStorage.setItem("intel_iot_event_rsvps", "{}");
    localStorage.setItem("intel_iot_trainee_progress", "{}");
    localStorage.setItem("unrelated-setting", "keep");
  });
  await page.getByRole("button", { name: "Diagnostics", exact: true }).click();
  const drawer = page.getByRole("dialog", { name: "Application diagnostics" });
  await drawer.getByRole("button", { name: "Clear intel_iot_event_rsvps", exact: true }).click();
  expect(await page.evaluate(() => localStorage.getItem("intel_iot_event_rsvps"))).toBeNull();
  expect(await page.evaluate(() => localStorage.getItem("unrelated-setting"))).toBe("keep");
  expect(await page.evaluate(() => localStorage.getItem("intel_iot_trainee_progress"))).toBe("{}");
  const pending = page.waitForEvent("download");
  await drawer.getByRole("button", { name: "Export diagnostics (.json)" }).click();
  const download = await pending;
  expect(download.suggestedFilename()).toBe("intel-iot-diagnostics.json");
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream!) chunks.push(Buffer.from(chunk));
  const data = JSON.parse(Buffer.concat(chunks).toString());
  expect(data.storage).toEqual({ intel_iot_trainee_progress: "{}" });
  expect(data.logs).toEqual([]);
});

test("production does not expose the synthetic crash button", async ({ page }) => {
  test.skip(development, "Production-only assertion");
  await page.goto("/events");
  await page.getByRole("button", { name: "Diagnostics", exact: true }).click();
  await expect(page.getByRole("button", { name: "Trigger synthetic error" })).toHaveCount(0);
});

test("a deliberate render crash is isolated, logged, deduplicated and resettable", async ({ page }) => {
  test.skip(!development, "Run with playwright.error-boundary.config.ts for the development-only trigger");
  await page.goto("/lab");
  await page.getByRole("button", { name: "Diagnostics", exact: true }).click();
  const drawer = page.getByRole("dialog", { name: "Application diagnostics" });
  await drawer.getByRole("button", { name: "Trigger synthetic error" }).click();
  await expect(drawer.getByRole("alert")).toContainText("Diagnostics test encountered an unexpected runtime state.");
  await expect(page.getByRole("banner")).toBeAttached();
  await expect(page.getByRole("main")).toBeAttached();
  await page.evaluate(() => Object.defineProperty(navigator, "clipboard", {
    configurable: true, value: { writeText: async (value: string) => {
      sessionStorage.setItem("copied-diagnostics", value);
    } },
  }));
  await drawer.getByRole("button", { name: "Copy error diagnostics" }).click();
  await expect(drawer.getByRole("status").filter({ hasText: "Diagnostics copied." })).toBeVisible();
  expect(await page.evaluate(() => JSON.parse(sessionStorage.getItem("copied-diagnostics")!).workbench)).toBe("Diagnostics test");
  let logs = await page.evaluate(key => JSON.parse(sessionStorage.getItem(key)!), key);
  expect(logs).toHaveLength(1);
  expect(logs[0]).toMatchObject({ workbench: "Diagnostics test", route: "/lab", viewport: page.viewportSize() });
  await drawer.getByRole("button", { name: "Reset component state" }).click();
  await expect(drawer.getByRole("button", { name: "Trigger synthetic error" })).toBeFocused();
  await drawer.getByRole("button", { name: "Trigger synthetic error" }).click();
  logs = await page.evaluate(key => JSON.parse(sessionStorage.getItem(key)!), key);
  expect(logs).toHaveLength(1);
  await drawer.getByRole("button", { name: "Reset component state" }).click();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("main")).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Diagnostics", exact: true }).click();
  await expect(drawer.getByRole("cell", { name: /Synthetic workbench error/ })).toBeVisible();
});

test("logger bounds history and ignores malformed entries", async ({ page }) => {
  test.skip(!development, "Development-only crash probe");
  await page.goto("/events");
  await page.evaluate(key => sessionStorage.setItem(key, JSON.stringify([
    null, { bad: true }, ...Array.from({ length: 25 }, (_, i) => ({
      id: String(i), timestamp: new Date().toISOString(), workbench: `Tool ${i}`,
      errorMessage: `Failure ${i}`, stackTrace: "trace", userAgent: "test",
      viewport: { width: 360, height: 800 }, route: "/events",
    })),
  ])), key);
  await page.getByRole("button", { name: "Diagnostics", exact: true }).click();
  await page.getByRole("button", { name: "Trigger synthetic error" }).click();
  const logs = await page.evaluate(key => JSON.parse(sessionStorage.getItem(key)!), key);
  expect(logs).toHaveLength(20);
  expect(logs[0].id).toBe("6");
  expect(logs[19].workbench).toBe("Diagnostics test");
});

test("denied storage cannot crash the recovery UI", async ({ page }) => {
  test.skip(!development, "Development-only crash probe");
  await page.goto("/events");
  await page.evaluate(() => {
    Object.defineProperty(window, "sessionStorage", { get() { throw new Error("Storage denied"); } });
    Object.defineProperty(window, "localStorage", { get() { throw new Error("Storage denied"); } });
  });
  await page.getByRole("button", { name: "Diagnostics", exact: true }).click();
  await expect(page.getByRole("status").filter({ hasText: "Browser storage is unavailable." })).toBeVisible();
  await page.getByRole("button", { name: "Trigger synthetic error" }).click();
  await expect(page.getByRole("dialog", { name: "Application diagnostics" }).getByRole("alert")).toContainText("unexpected runtime state");
  await expect(page.getByRole("cell", { name: /Synthetic workbench error/ })).toBeVisible();
  await page.getByRole("button", { name: "Reset component state" }).click();
  await expect(page.getByRole("button", { name: "Trigger synthetic error" })).toBeVisible();
});


test("corrupted logs and a full storage quota retain live diagnostics in memory", async ({ page }) => {
  test.skip(!development, "Development-only crash probe");
  await page.goto("/events");
  await page.evaluate(key => {
    sessionStorage.setItem(key, "not valid JSON");
    Storage.prototype.setItem = () => { throw new DOMException("Full", "QuotaExceededError"); };
  }, key);
  await page.getByRole("button", { name: "Diagnostics", exact: true }).click();
  await page.getByRole("button", { name: "Trigger synthetic error" }).click();
  await page.getByRole("button", { name: "Refresh diagnostics" }).click();
  await expect(page.getByRole("cell", { name: /Synthetic workbench error/ })).toBeVisible();
  await page.getByRole("button", { name: "Reset component state" }).click();
  await expect(page.getByRole("button", { name: "Trigger synthetic error" })).toBeVisible();
});
