import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { mountBusTimingStudio } from "./helpers/bus-timing-fixture";

test.beforeEach(async ({ page }) => { await mountBusTimingStudio(page); });

test("viewport loading opens the studio without moving keyboard focus", async ({ page }) => {
  await mountBusTimingStudio(page, { deferred: true });
  await expect(page.getByRole("img", { name: /I2C timing waveform/ })).toBeVisible();
  await expect(page.getByRole("radio", { name: "I2C", exact: true })).not.toBeFocused();
});

test("manual loading supports Space, transfers focus and isolates neighboring Space shortcuts", async ({ page }) => {
  await page.evaluate(() => { Object.defineProperty(window, "IntersectionObserver", { configurable: true, value: undefined }); });
  await mountBusTimingStudio(page, { deferred: true });
  await page.evaluate(() => {
    window.addEventListener("keydown", event => {
      if (event.code === "Space") {
        event.preventDefault();
        document.documentElement.dataset.neighborSpace = "triggered";
      }
    });
  });
  const load = page.getByRole("button", { name: "Load bus timing studio", exact: true });
  await load.focus();
  await page.keyboard.press("Space");
  await expect(page.getByRole("radio", { name: "I2C", exact: true })).toBeFocused();
  const next = page.getByRole("button", { name: "Next sample", exact: true });
  await next.focus();
  await page.keyboard.press("Space");
  await expect(page.getByRole("slider", { name: "Timing cursor (sampling edge)", exact: true })).toHaveValue("1");
  expect(await page.evaluate(() => document.documentElement.dataset.neighborSpace)).toBeUndefined();
});

test("I2C trace reacts to address, byte, speed and preset edits", async ({ page }) => {
  const svg = page.getByRole("img", { name: /I2C timing waveform/ });
  await expect(svg.getByText("Repeated START", { exact: true })).toBeVisible();
  const before = await svg.locator('[data-signal="sda"]').getAttribute("d");
  await page.getByLabel("Seven-bit address", { exact: true }).fill("51");
  await expect(svg.getByText("Address 0x51 / W", { exact: true })).toBeVisible();
  await expect(svg.locator('[data-signal="sda"]')).not.toHaveAttribute("d", before!);
  await page.getByLabel("Write phase 1 bytes", { exact: true }).fill("A5");
  await page.getByLabel("Simulated read phase 2 bytes", { exact: true }).fill("FE DC");
  await expect(svg.getByText("Write 0xA5", { exact: true })).toBeVisible();
  await expect(svg.getByText("Read simulated 0xFE", { exact: true })).toBeVisible();
  await page.getByLabel("I2C clock", { exact: true }).selectOption("400000");
  await expect(page.getByRole("region", { name: "Timing inspection", exact: true })).toContainText("2.5 µs");
  await page.getByLabel("Preset template", { exact: true }).selectOption("i2c-400khz-burst-write");
  await expect(svg.getByText("Write 0xAA", { exact: true })).toBeVisible();
  await expect(svg.getByText("Repeated START", { exact: true })).toHaveCount(0);
  await expect(svg.getByText("NACK", { exact: true })).toHaveCount(0);
});

test("SPI modes change idle polarity, sampling phase and simulated duplex data", async ({ page }) => {
  await page.getByRole("radio", { name: "SPI", exact: true }).check();
  const svg = page.getByRole("img", { name: /SPI timing waveform/ });
  const inspector = page.getByRole("region", { name: "Timing inspection", exact: true });
  const clockPaths = new Map<number, string>();
  for (const mode of [0, 1, 2, 3]) {
    await page.getByLabel("SPI mode", { exact: true }).selectOption(String(mode));
    await expect(inspector).toContainText(`SCK ${mode === 0 || mode === 3 ? "rising" : "falling"}`);
    await expect(inspector).toContainText(mode % 2 === 0 ? "1.5 µs" : "2 µs");
    clockPaths.set(mode, (await svg.locator('[data-signal="sck"]').getAttribute("d"))!);
  }
  expect(clockPaths.get(0)).not.toBe(clockPaths.get(2));
  expect(clockPaths.get(1)).not.toBe(clockPaths.get(3));
  await page.getByLabel("MOSI transmit bytes", { exact: true }).fill("A5");
  await page.getByLabel("MISO simulated response bytes", { exact: true }).fill("96");
  await expect(svg.getByText("MOSI 0xA5", { exact: true })).toBeVisible();
  await expect(svg.getByText("MISO simulated 0x96", { exact: true })).toBeVisible();
  await expect(inspector).toContainText("Simulated MISO bit 7: 1");
  await page.getByLabel("Preset template", { exact: true }).selectOption("spi-mode-3-sensor-transfer");
  await expect(page.getByLabel("SPI mode", { exact: true })).toHaveValue("3");
  await expect(inspector).toContainText("500 ns");
});

test("invalid inputs remove stale traces and recover when corrected", async ({ page }) => {
  const input = page.getByLabel("Write phase 1 bytes", { exact: true });
  await input.fill("GG");
  await expect(input).toHaveAttribute("aria-invalid", "true");
  await expect(page.getByRole("img", { name: /timing waveform/ })).toHaveCount(0);
  await expect(page.getByRole("status")).toContainText("Correct the highlighted inputs");
  await input.fill("01");
  await expect(input).toHaveAttribute("aria-invalid", "false");
  await expect(page.getByRole("img", { name: /I2C timing waveform/ })).toBeVisible();
  await page.getByRole("radio", { name: "SPI", exact: true }).check();
  await page.getByLabel("MISO simulated response bytes", { exact: true }).fill("00");
  await expect(page.getByText("Provide one simulated MISO byte for every MOSI byte, including command and dummy bytes.")).toBeVisible();
  await expect(page.getByRole("img", { name: /timing waveform/ })).toHaveCount(0);
});

test("keyboard cursor exposes bits, edge and setup/hold and reveals offscreen samples", async ({ page }) => {
  const cursor = page.getByRole("slider", { name: "Timing cursor (sampling edge)", exact: true });
  const inspector = page.getByRole("region", { name: "Timing inspection", exact: true });
  await cursor.focus();
  await expect(cursor).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("ArrowRight");
  await expect(cursor).toHaveValue("1");
  await expect(inspector).toContainText("Address bit A5");
  await expect(inspector).toContainText("SCL rising");
  await expect(inspector).toContainText("5.7 µs");
  await expect(inspector).toContainText("300 ns");
  await page.keyboard.press("End");
  await expect(cursor).toHaveValue("44");
  await expect(inspector).toContainText("Controller NACK (read complete)");
  await expect(page.getByRole("button", { name: "Next sample", exact: true })).toBeDisabled();
  await expect.poll(() => page.getByRole("region", { name: "Scrollable digital waveform", exact: true }).evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
  await page.keyboard.press("Home");
  await expect(cursor).toHaveValue("0");
  await expect(page.getByRole("button", { name: "Previous sample", exact: true })).toBeDisabled();
});

test("pointer cursor snaps to a sampling edge", async ({ page }) => {
  const scroller = page.getByRole("region", { name: "Scrollable digital waveform", exact: true });
  await scroller.scrollIntoViewIfNeeded();
  const box = await scroller.boundingBox();
  if (!box) throw new Error("Missing waveform viewport");
  await page.mouse.click(box.x + Math.min(box.width - 10, 310), box.y + 112);
  await expect(page.getByRole("slider", { name: "Timing cursor (sampling edge)", exact: true })).not.toHaveValue("0");
});

test("waveform scroll stays inside the page at mobile and desktop widths", async ({ page }, testInfo) => {
  const scroller = page.getByRole("region", { name: "Scrollable digital waveform", exact: true });
  const dimensions = await scroller.evaluate((element) => ({ width: element.clientWidth, scroll: element.scrollWidth }));
  expect(dimensions.scroll).toBeGreaterThan(dimensions.width);
  expect(await page.evaluate(() => window.innerWidth)).toBe(page.viewportSize()!.width);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(await page.evaluate(() => window.innerWidth));
  await scroller.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => scroller.evaluate((element) => element.scrollLeft)).toBeGreaterThan(0);
  await scroller.evaluate((element) => { element.scrollLeft = 0; });
  await testInfo.attach("waveform-viewport", { body: await scroller.screenshot(), contentType: "image/png" });
});

test("I2C and SPI controls and waveform inspection have no serious accessibility violations", async ({ page }) => {
  test.setTimeout(120_000);
  for (const protocol of ["I2C", "SPI"]) {
    await page.getByRole("radio", { name: protocol, exact: true }).check();
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"]).analyze();
    expect(results.violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical")).toEqual([]);
  }
});

test("reduced motion keeps timing inspection functional without animations", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Next sample", exact: true }).click();
  await expect(page.getByRole("slider", { name: "Timing cursor (sampling edge)", exact: true })).toHaveValue("1");
  expect(await page.getByRole("img", { name: /I2C timing waveform/ }).evaluate((element) => element.getAnimations({ subtree: true }).length)).toBe(0);
});

test("I2C pull-up faults alter voltage/logic and distinguish RC from a floating bus", async ({ page }, testInfo) => {
  const fault = page.getByLabel("Diagnostic fault", { exact: true });
  const svg = page.getByRole("img", { name: /I2C timing waveform/ });
  const baseline = await svg.locator('[data-signal="scl"]').getAttribute("d");
  await page.getByLabel("I2C clock", { exact: true }).selectOption("400000");
  await fault.selectOption("i2c-weak-pullups");
  await expect(svg.locator("[data-analog-signal]")).toHaveCount(2);
  await expect(svg.locator('[data-signal="scl"]')).not.toHaveAttribute("d", baseline!);
  await expect(page.getByText(/τ = 2 µs/)).toBeVisible();
  await page.getByRole("button", { name: "Inspect first fault", exact: true }).click();
  const inspection = page.getByRole("region", { name: "Timing inspection", exact: true });
  await expect(inspection).toContainText("intended rising (not observed)");
  await expect(inspection).toContainText("Unavailable under this fault");
  const scroller = page.getByRole("region", { name: "Scrollable digital waveform", exact: true });
  await scroller.evaluate((element) => { element.scrollLeft = 0; });
  await testInfo.attach("weak-pull-up-curve", { body: await scroller.screenshot(), contentType: "image/png" });
  await fault.selectOption("i2c-missing-pullups");
  await expect(svg.locator("[data-analog-signal]")).toHaveCount(0);
  await expect(page.getByText(/a released SDA or SCL is unknown/)).toBeVisible();
  await expect(inspection).toContainText("SCL: unknown");
  await expect(inspection).toContainText("SDA: unknown");
  await expect(page.getByRole("region", { name: "Bus diagnostic results", exact: true })).toContainText("Oscilloscope investigation");
  await testInfo.attach("floating-pull-up-release", { body: await scroller.screenshot(), contentType: "image/png" });
});

test("address NACK aborts payload and is distinct from the normal final controller NACK", async ({ page }) => {
  await page.getByLabel("Diagnostic fault", { exact: true }).selectOption("i2c-nack");
  const svg = page.getByRole("img", { name: /I2C timing waveform/ });
  await expect(svg.getByText("Target NACK", { exact: true })).toBeVisible();
  await expect(svg.getByText("Write 0x10", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Inspect first fault", exact: true }).click();
  await expect(page.getByRole("slider", { name: "Timing cursor (sampling edge)", exact: true })).toHaveValue("8");
  const inspector = page.getByRole("region", { name: "Timing inspection", exact: true });
  await expect(inspector).toContainText("Target NACK (unresponsive): 1");
  await expect(inspector).toContainText("SDA: 1");
  await page.getByLabel("Diagnostic fault", { exact: true }).selectOption("none");
  await page.getByRole("slider", { name: "Timing cursor (sampling edge)", exact: true }).focus();
  await page.keyboard.press("End");
  await expect(inspector).toContainText("Controller NACK (read complete)");
  await expect(page.getByRole("button", { name: "Inspect first fault", exact: true })).toHaveCount(0);
});

test("SPI CPHA mismatch shifts capture edges and clears when switching protocol", async ({ page }, testInfo) => {
  await page.getByRole("radio", { name: "SPI", exact: true }).check();
  const fault = page.getByLabel("Diagnostic fault", { exact: true });
  await expect(fault.locator("option")).toHaveCount(2);
  await page.getByLabel("MOSI transmit bytes", { exact: true }).fill("A5");
  await page.getByLabel("MISO simulated response bytes", { exact: true }).fill("96");
  const svg = page.getByRole("img", { name: /SPI timing waveform/ });
  const wire = await svg.locator('[data-signal="mosi"]').getAttribute("d");
  await fault.selectOption("spi-phase-mismatch");
  await expect(svg.locator('[data-signal="mosi"]')).toHaveAttribute("d", wire!);
  await expect(svg.locator("[data-fault-sample]")).not.toHaveCount(0);
  await expect(page.getByText("Transmitter mode 0; receiver mode 1 (opposite CPHA, same CPOL).")).toBeVisible();
  const inspector = page.getByRole("region", { name: "Timing inspection", exact: true });
  await expect(inspector).toContainText("SCK falling");
  await expect(inspector).toContainText("MOSI bit 7: unknown");
  await expect(inspector).toContainText("Expected bit without fault");
  await testInfo.attach("phase-mismatch-capture", { body: await page.getByRole("region", { name: "Scrollable digital waveform", exact: true }).screenshot(), contentType: "image/png" });
  await page.getByRole("radio", { name: "I2C", exact: true }).check();
  await expect(fault).toHaveValue("none");
  await expect(fault.locator("option")).toHaveCount(4);
  await expect(fault.locator('option[value="spi-phase-mismatch"]')).toHaveCount(0);
});

test("firmware target and bus settings update examples while diagnostic faults leave code compatible", async ({ page }) => {
  const code = page.getByRole("region", { name: "Generated firmware initialization code", exact: true });
  await expect(code).toContainText(".scl_speed_hz = 100000");
  await page.getByLabel("I2C clock", { exact: true }).selectOption("400000");
  await page.getByLabel("Seven-bit address", { exact: true }).fill("51");
  await expect(code).toContainText(".scl_speed_hz = 400000");
  await expect(code).toContainText(".device_address = 0x51");
  await page.getByLabel("Firmware target", { exact: true }).selectOption("stm32-hal");
  await expect(code).toContainText(".Init.ClockSpeed = 400000U");
  await expect(code).toContainText("LAB_TARGET_ADDRESS_7BIT 0x51U");
  await page.getByRole("radio", { name: "SPI", exact: true }).check();
  await page.getByLabel("SPI mode", { exact: true }).selectOption("3");
  await expect(code).toContainText("SPI_POLARITY_HIGH");
  await expect(code).toContainText("SPI_PHASE_2EDGE");
  await expect(code).toContainText("HAL_RCC_GetPCLK2Freq()");
  const beforeFault = await code.textContent();
  await page.getByLabel("Diagnostic fault", { exact: true }).selectOption("spi-phase-mismatch");
  await expect(code).toHaveText(beforeFault!);
  await page.getByLabel("Firmware target", { exact: true }).selectOption("esp-idf");
  await expect(code).toContainText(".mode = 3");
  await expect(page.getByRole("list", { name: "Firmware hardware assumptions", exact: true })).toContainText("not been compiled against a local SDK or tested on hardware");
});

test("firmware target survives empty and invalid hex inputs for I2C and SPI", async ({ page }) => {
  const target = page.getByLabel("Firmware target", { exact: true });
  const code = page.getByRole("region", { name: "Generated firmware initialization code", exact: true });
  for (const protocol of ["I2C", "SPI"]) {
    await page.getByRole("radio", { name: protocol, exact: true }).check();
    await target.selectOption("stm32-hal");
    const input = page.getByLabel(protocol === "I2C" ? "Seven-bit address" : "MOSI transmit bytes", { exact: true });
    const valid = protocol === "I2C" ? "51" : await input.inputValue();
    for (const invalid of ["", "GG"]) {
      await input.fill(invalid);
      await expect(input).toHaveAttribute("aria-invalid", "true");
      await expect(target).toHaveCount(0);
      await expect(code).toHaveCount(0);
      await input.fill(valid);
      await expect(input).toHaveAttribute("aria-invalid", "false");
      await expect(target).toHaveValue("stm32-hal");
      await expect(code).toContainText(protocol === "I2C" ? "LAB_TARGET_ADDRESS_7BIT 0x51U" : "lab_spi.Instance = SPI1");
    }
  }
});

test("copy uses the complete current firmware example without touching the system clipboard", async ({ page }) => {
  await page.evaluate(() => {
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: {
      writeText: async (text: string) => { document.documentElement.dataset.copiedFirmware = text; },
    } });
  });
  await page.getByRole("button", { name: "Copy firmware", exact: true }).click();
  await expect(page.getByRole("button", { name: "Copied to clipboard", exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.dataset.copiedFirmware)).toBe(await page.getByRole("region", { name: "Generated firmware initialization code", exact: true }).textContent());
  await page.getByLabel("I2C clock", { exact: true }).selectOption("400000");
  await expect(page.getByRole("button", { name: "Copy firmware", exact: true })).toBeVisible();
});

test("fault and firmware states stay accessible, motion-free and within the viewport", async ({ page }) => {
  test.setTimeout(120_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const fault of ["i2c-weak-pullups", "i2c-missing-pullups", "i2c-nack", "spi-phase-mismatch"]) {
    if (fault === "spi-phase-mismatch") await page.getByRole("radio", { name: "SPI", exact: true }).check();
    await page.getByLabel("Diagnostic fault", { exact: true }).selectOption(fault);
    await page.getByLabel("Firmware target", { exact: true }).selectOption("stm32-hal");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize()!.width);
    const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"]).analyze();
    expect(results.violations.filter((violation) => violation.impact === "serious" || violation.impact === "critical")).toEqual([]);
  }
  const code = page.getByRole("region", { name: "Generated firmware initialization code", exact: true });
  await page.getByRole("button", { name: "Copy firmware", exact: true }).focus();
  await page.keyboard.press("Tab");
  await expect(code).toBeFocused();
  await expect(code).toHaveCSS("outline-style", "solid");
  await page.keyboard.press("ArrowDown");
  await expect.poll(() => code.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
  expect(await page.getByRole("img", { name: /SPI timing waveform/ }).evaluate((element) => element.getAnimations({ subtree: true }).length)).toBe(0);
});
