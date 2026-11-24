import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  await page.goto("/lab#bus-timing-studio");
  await page.locator("#bus-timing-studio").scrollIntoViewIfNeeded();
  await expect(page.getByRole("img", { name: /I2C timing waveform/ })).toBeVisible({ timeout: 15_000 });
});

test("lab retains existing instruments and mounts the labelled studio in the agreed order", async ({ page }) => {
  const studio = page.getByRole("region", { name: "I2C and SPI bus timing studio", exact: true });
  await expect(studio).toHaveAttribute("id", "bus-timing-studio");
  await expect(studio.getByRole("heading", { level: 2 })).toHaveAttribute("id", "bus-timing-studio-heading");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Hardware lab & workbenches");
  await expect(page.getByRole("region", { name: "Workbench signal oscilloscope & logic analyzer", exact: true })).toBeAttached();
  expect(await studio.evaluate(element => {
    const previous = element.previousElementSibling;
    const next = element.nextElementSibling;
    return previous?.querySelector("canvas") !== null && next?.textContent?.includes("Pinout");
  })).toBe(true);
  await expect(page.locator("#edge-ml-estimator")).toBeAttached();
  await expect(page.getByRole("banner")).toBeAttached();
  await expect(page.getByRole("contentinfo")).toBeAttached();
});

test("studio keyboard actions coexist with the oscilloscope Space shortcut", async ({ page }) => {
  const studio = page.locator("#bus-timing-studio");
  const cursor = studio.getByRole("slider", { name: "Timing cursor (sampling edge)", exact: true });
  const next = studio.getByRole("button", { name: "Next sample", exact: true });
  const sweep = page.getByRole("button", { name: /(?:Freeze|Resume) oscilloscope sweep/ });
  const sweepState = await sweep.getAttribute("aria-label");
  await next.focus();
  await page.keyboard.press("Space");
  await expect(cursor).toHaveValue("1");
  await expect(sweep).toHaveAttribute("aria-label", sweepState!);
  await page.keyboard.press("Shift+Tab");
  await expect(studio.getByRole("button", { name: "Previous sample", exact: true })).toBeFocused();
  await expect(studio.getByRole("button", { name: "Previous sample", exact: true })).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("Space");
  await expect(cursor).toHaveValue("0");
});

test("explicit keyboard loading works when viewport observation does not trigger", async ({ context }) => {
  const fallback = await context.newPage();
  await fallback.addInitScript(() => {
    const NativeObserver = window.IntersectionObserver;
    window.IntersectionObserver = class extends NativeObserver {
      constructor(callback: IntersectionObserverCallback, options?: IntersectionObserverInit) {
        // Leave other lab instruments' viewport observers intact.
        super(options?.rootMargin === "200px" ? () => {} : callback, options);
      }
    };
  });
  await fallback.goto("/lab#bus-timing-studio");
  const load = fallback.getByRole("button", { name: "Load bus timing studio", exact: true });
  await load.focus();
  await fallback.keyboard.press("Space");
  await expect(fallback.getByRole("radio", { name: "I2C", exact: true })).toBeFocused();
  await expect(fallback.getByRole("img", { name: /I2C timing waveform/ })).toBeVisible();
  await fallback.close();
});

test("integrated studio reflows at the real viewport width with accessible reactive controls", async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  const studio = page.locator("#bus-timing-studio");
  const scroller = studio.getByRole("region", { name: "Scrollable digital waveform", exact: true });
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => window.innerWidth)).toBe(page.viewportSize()!.width);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  expect(await scroller.evaluate(element => element.scrollWidth > element.clientWidth)).toBe(true);
  await scroller.focus();
  await expect(scroller).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => scroller.evaluate(element => element.scrollLeft)).toBeGreaterThan(0);
  await studio.getByLabel("I2C clock", { exact: true }).selectOption("400000");
  await studio.getByLabel("Write phase 1 bytes", { exact: true }).fill("A5");
  await expect(studio.getByRole("img", { name: /I2C timing waveform/ }).getByText("Write 0xA5", { exact: true })).toBeVisible();
  await studio.getByRole("radio", { name: "SPI", exact: true }).check();
  await studio.getByLabel("SPI mode", { exact: true }).selectOption("3");
  await studio.getByLabel("Diagnostic fault", { exact: true }).selectOption("spi-phase-mismatch");
  await studio.getByLabel("Firmware target", { exact: true }).selectOption("stm32-hal");
  await expect(studio.getByRole("region", { name: "Generated firmware initialization code", exact: true })).toContainText("SPI_PHASE_2EDGE");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
  const audit = await new AxeBuilder({ page }).include("#bus-timing-studio")
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"]).analyze();
  expect(audit.violations.filter(item => item.impact === "serious" || item.impact === "critical")).toEqual([]);
  expect(await studio.getByRole("img", { name: /SPI timing waveform/ }).evaluate(element => element.getAnimations({ subtree: true }).length)).toBe(0);
  await testInfo.attach("integrated-studio", { body: await studio.screenshot(), contentType: "image/png" });
});
