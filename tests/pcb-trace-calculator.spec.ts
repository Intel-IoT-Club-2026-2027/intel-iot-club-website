import { expect, test } from "@playwright/test";

test.describe("PCB Trace Width & Current Carrying Capacity IPC-2152 Calculator", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/lab");
    const section = page.locator("#pcb-trace-calculator");
    await expect(section).toBeVisible();
  });

  test("renders initial calculator with default ESP32-S3 3.3V RF Power Rail preset", async ({
    page,
  }) => {
    const section = page.locator("#pcb-trace-calculator");

    // Header title
    await expect(
      section.getByRole("heading", { name: "PCB trace width & current carrying capacity" }),
    ).toBeVisible();

    // Default preset button should be selected
    const defaultPresetBtn = section.getByRole("button", {
      name: /ESP32-S3 3.3V RF Power Rail/i,
    });
    await expect(defaultPresetBtn).toHaveAttribute("aria-pressed", "true");

    // SVG cross-section diagram should be rendered
    const svg = section.locator("svg[role='img']");
    await expect(svg).toBeVisible();

    // Trace parameter inputs
    const currentInput = section.locator("input[type='number']").first();
    await expect(currentInput).toHaveValue("0.5");

    // Results KPI cards
    await expect(section.getByText("Min required width")).toBeVisible();
    await expect(section.getByText("Trace resistance")).toBeVisible();
    await expect(section.getByText("Voltage drop (IR)")).toBeVisible();
    await expect(section.getByText("Power loss (I²R)")).toBeVisible();

    // DRC clearance warning should trigger since ESP32 trace width is ~4.55 mil (< 5.0 mil limit)
    await expect(section.getByText(/DRC Fab House Clearance Warning/i)).toBeVisible();
  });

  test("switches to Stepper Motor preset and verifies 2 oz external layer calculation", async ({
    page,
  }) => {
    const section = page.locator("#pcb-trace-calculator");

    // Click Stepper Motor Phase preset
    const stepperBtn = section.getByRole("button", {
      name: /NEMA 17 Stepper Motor Phase Drive Line/i,
    });
    await stepperBtn.click();
    await expect(stepperBtn).toHaveAttribute("aria-pressed", "true");

    // Current should update to 2A
    const currentInput = section.locator("input[type='number']").first();
    await expect(currentInput).toHaveValue("2");

    // Copper thickness should be 2.0 oz
    const copper2ozRadio = section.getByRole("radio", { name: /2.0 oz/i });
    await expect(copper2ozRadio).toHaveAttribute("aria-checked", "true");

    // Stepper trace width is > 5 mils, so DRC and thermal should be verified
    await expect(
      section.getByText(/DRC Clearance & Thermal Profile Verified/i),
    ).toBeVisible();
  });

  test("switches to USB-C VBUS preset and verifies internal layer insulation mode", async ({
    page,
  }) => {
    const section = page.locator("#pcb-trace-calculator");

    // Click USB-C VBUS preset
    const usbcBtn = section.getByRole("button", {
      name: /USB-C VBUS 5V Power Delivery Track/i,
    });
    await usbcBtn.click();
    await expect(usbcBtn).toHaveAttribute("aria-pressed", "true");

    // Layer should be Internal Layer
    const internalRadio = section.getByRole("radio", { name: /Internal Layer/i });
    await expect(internalRadio).toHaveAttribute("aria-checked", "true");

    // SVG visualizer should indicate embedded internal track
    await expect(section.getByText(/Embedded Internal Track/i)).toBeVisible();
  });

  test("triggers thermal alert when permissible temperature rise ΔT > 30°C", async ({
    page,
  }) => {
    const section = page.locator("#pcb-trace-calculator");

    // Change temp rise slider or input to 35°C
    const tempInput = section.locator("input[type='number']").nth(1);
    await tempInput.fill("35");

    // Alert should switch to High Thermal Stress Alert
    await expect(section.getByText(/High Thermal Stress Alert/i)).toBeVisible();
    await expect(section.getByText(/exceeds IPC recommended ceiling/i)).toBeVisible();
  });

  test("expands and collapses IPC-2152 technical formulation reference", async ({
    page,
  }) => {
    const section = page.locator("#pcb-trace-calculator");

    // Disclosure button
    const toggleBtn = section.getByRole("button", {
      name: /IPC-2152 standard engineering reference/i,
    });
    await expect(toggleBtn).toBeVisible();
    await expect(toggleBtn).toHaveAttribute("aria-expanded", "false");

    // Click to expand
    await toggleBtn.click();
    await expect(toggleBtn).toHaveAttribute("aria-expanded", "true");
    await expect(section.getByText(/IPC-2152 Empirical Sizing Equation/i)).toBeVisible();
    await expect(
      section.getByText(/Why Internal Layers Require 2x Cross-Sectional Area/i),
    ).toBeVisible();

    // Click to collapse
    await toggleBtn.click();
    await expect(toggleBtn).toHaveAttribute("aria-expanded", "false");
    await expect(section.getByText(/IPC-2152 Empirical Sizing Equation/i)).toBeHidden();
  });

  test("copies engineering report to clipboard", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const section = page.locator("#pcb-trace-calculator");

    const copyBtn = section.getByRole("button", { name: /Copy Report/i });
    await expect(copyBtn).toBeVisible();

    // Start observing before the click so a brief transient acknowledgement
    // cannot be missed while the browser is busy with parallel workers.
    const acknowledgement = page.waitForFunction(() =>
      document.querySelector("#pcb-trace-calculator")?.textContent?.includes("Copied!") ?? false,
    null, { timeout: 10_000 });
    await copyBtn.click();
    await acknowledgement;

    await expect.poll(() => page.evaluate(() => navigator.clipboard.readText()))
      .toContain("IPC-2152 PCB Trace Report");
  });
});
