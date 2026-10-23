import { expect, test } from "@playwright/test";

test.describe("Bill of Materials (BOM) Cost & Procurement Explorer", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/projects");
    await expect(page.getByRole("region", { name: "Bill of materials table" })).toBeVisible();
  });

  test("renders initial BOM table for Smart Irrigation Node with default 1x prototype tier in INR", async ({ page }) => {
    // Check heading
    await expect(page.getByRole("heading", { name: "Bill of materials explorer" })).toBeVisible();

    // Verify selector shows Smart Irrigation Node by default
    const selector = page.locator("#project-bom-selector");
    await expect(selector).toHaveValue("smart-irrigation-node");

    // Table should contain designators
    const table = page.getByRole("region", { name: "Bill of materials table" });
    await expect(table.getByText("ESP32-WROOM-32E (4MB Flash)")).toBeVisible();
    await expect(table.getByText("SX1276 LoRa Transceiver 868/915MHz")).toBeVisible();
    await expect(table.getByText("U1")).toBeVisible();
    await expect(table.getByText("PCB1")).toBeVisible();

    // Verify INR default
    await expect(page.getByText("Total batch cost")).toBeVisible();
    await expect(page.getByText("Per-unit cost")).toBeVisible();
  });

  test("toggles production batch tiers and recalculates volume discounts", async ({ page }) => {
    // Click 10x Small Batch (12% volume discount)
    const tier10x = page.getByRole("button", { name: /10x Small Batch/i });
    await tier10x.click();
    await expect(tier10x).toHaveAttribute("aria-pressed", "true");

    // Check volume savings text
    await expect(page.getByText("12% (")).toBeVisible();

    // Click 100x Pilot Run (25% volume discount)
    const tier100x = page.getByRole("button", { name: /100x Pilot Run/i });
    await tier100x.click();
    await expect(tier100x).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("25% (")).toBeVisible();

    // Return to 1x Prototype
    const tier1x = page.getByRole("button", { name: /1x Prototype/i });
    await tier1x.click();
    await expect(tier1x).toHaveAttribute("aria-pressed", "true");
    await expect(page.getByText("Baseline (0%)")).toBeVisible();
  });

  test("switches currency between INR and USD", async ({ page }) => {
    const usdBtn = page.getByRole("button", { name: "USD ($)" });
    await usdBtn.click();
    await expect(usdBtn).toHaveAttribute("aria-pressed", "true");

    // Prices in the table and metrics should display $ symbol
    const table = page.getByRole("region", { name: "Bill of materials table" });
    await expect(table.locator("tbody").getByText(/\$\d+\.\d{2}/).first()).toBeVisible();

    // Switch back to INR
    const inrBtn = page.getByRole("button", { name: "INR (₹)" });
    await inrBtn.click();
    await expect(inrBtn).toHaveAttribute("aria-pressed", "true");
    await expect(table.locator("tbody").getByText(/₹\d+/).first()).toBeVisible();
  });

  test("filters components by category pills", async ({ page }) => {
    const table = page.getByRole("region", { name: "Bill of materials table" });
    const categoryGroup = page.getByRole("group", { name: "BOM category filters" });

    // Filter by Sensor
    const sensorPill = categoryGroup.getByRole("button", { name: "Sensor", exact: true });
    await sensorPill.click();
    await expect(sensorPill).toHaveAttribute("aria-pressed", "true");

    // Only sensor components should be displayed
    await expect(table.getByText("Capacitive Soil Moisture Sensor v1.2")).toBeVisible();
    await expect(table.getByText("ESP32-WROOM-32E (4MB Flash)")).toBeHidden();

    // Filter by Fabrication
    const fabPill = categoryGroup.getByRole("button", { name: "Fabrication", exact: true });
    await fabPill.click();
    await expect(fabPill).toHaveAttribute("aria-pressed", "true");
    await expect(table.getByText("2-Layer FR4 Custom Enclosure PCB (100x80mm)")).toBeVisible();
    await expect(table.getByText("Capacitive Soil Moisture Sensor v1.2")).toBeHidden();

    // Reset to All
    const allPill = categoryGroup.getByRole("button", { name: "All", exact: true });
    await allPill.click();
    await expect(table.getByText("ESP32-WROOM-32E (4MB Flash)")).toBeVisible();
    await expect(table.getByText("2-Layer FR4 Custom Enclosure PCB (100x80mm)")).toBeVisible();
  });

  test("switches between projects using the project selector", async ({ page }) => {
    const selector = page.locator("#project-bom-selector");
    await selector.selectOption("industrial-vibration-monitor");

    const table = page.getByRole("region", { name: "Bill of materials table" });
    await expect(table.getByText("Raspberry Pi Pico RP2040")).toBeVisible();
    await expect(table.getByText("ADXL345 3-Axis Digital Accelerometer")).toBeVisible();
    await expect(table.getByText("MLX90614 Contactless IR Temperature Sensor")).toBeVisible();
    await expect(table.getByText("ESP32-WROOM-32E (4MB Flash)")).toBeHidden();
  });

  test("triggers CSV export download", async ({ page }) => {
    const downloadPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Export BOM (.csv)" }).click();
    const download = await downloadPromise;

    expect(download.suggestedFilename()).toMatch(/smart-irrigation-node-bom-1x-inr\.csv$/);
  });
});
