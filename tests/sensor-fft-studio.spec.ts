import { expect, test } from "@playwright/test";

test.describe("SensorTimeSeriesStudio on /lab", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/lab");
  });

  test("renders sensor telemetry studio workbench and default BPFO preset", async ({ page }) => {
    const studio = page.locator('[data-testid="sensor-time-series-studio"]');
    await expect(studio).toBeVisible();

    // Verify title and default preset
    await expect(studio.getByText("Sensor telemetry time-series & FFT frequency analyzer")).toBeVisible();
    await expect(studio.getByText("Industrial Motor Bearing Outer Race Defect (BPFO)")).toBeVisible();

    // Verify Time Domain and FFT canvases exist
    await expect(studio.locator('svg[aria-label="Time domain signal amplitude graph"]')).toBeVisible();
    await expect(studio.locator('svg[aria-label="Frequency domain FFT spectral magnitude plot"]')).toBeVisible();
  });

  test("switches between physical telemetry presets", async ({ page }) => {
    const studio = page.locator('[data-testid="sensor-time-series-studio"]');

    // Switch to 50 Hz Mains Hum Interference
    const mainsHumBtn = studio.getByRole("button", { name: /50 Hz Mains Hum Interference/i });
    await mainsHumBtn.click();
    await expect(studio.getByText("Fundamental: 5 Hz")).toBeVisible();
    await expect(studio.getByText("Sampling: 1000 Hz")).toBeVisible();

    // Switch to Acoustic 440 Hz Tuning Fork
    const acousticBtn = studio.getByRole("button", { name: /Acoustic 440 Hz Tuning Fork/i });
    await acousticBtn.click();
    await expect(studio.getByText("Fundamental: 440 Hz")).toBeVisible();
    await expect(studio.getByText("Sampling: 2000 Hz")).toBeVisible();
  });

  test("toggles real-time DSP filters", async ({ page }) => {
    const studio = page.locator('[data-testid="sensor-time-series-studio"]');

    // Test Notch Filter
    const notchBtn = studio.getByRole("button", { name: "50 Hz Notch Filter" });
    await notchBtn.click();
    await expect(notchBtn).toHaveClass(/border-accent/);
    await expect(studio.getByText("Filter: notch50")).toBeVisible();

    // Test Low-Pass Filter
    const lowPassBtn = studio.getByRole("button", { name: "Low-Pass (Cutoff: 40 Hz)" });
    await lowPassBtn.click();
    await expect(lowPassBtn).toHaveClass(/border-accent/);
    await expect(studio.getByText("Filter: lowpass")).toBeVisible();

    // Test Raw Unfiltered
    const rawBtn = studio.getByRole("button", { name: "Raw Unfiltered" });
    await rawBtn.click();
    await expect(rawBtn).toHaveClass(/border-accent/);
    await expect(studio.getByText("Filter: raw")).toBeVisible();
  });

  test("toggles between Visualizer, CMSIS-DSP C Code, and Harmonics diagnostics tabs", async ({ page }) => {
    const studio = page.locator('[data-testid="sensor-time-series-studio"]');

    // Switch to CMSIS-DSP Code tab
    const cCodeTab = studio.getByRole("tab", { name: "CMSIS-DSP Code" });
    await cCodeTab.click();
    await expect(cCodeTab).toHaveAttribute("aria-selected", "true");
    await expect(studio.getByText("CMSIS-DSP Embedded C Implementation")).toBeVisible();
    await expect(studio.getByText("arm_rfft_fast_f32")).toBeVisible();
    await expect(studio.getByRole("button", { name: /Copy CMSIS-DSP C Code/i })).toBeVisible();

    // Switch to Harmonics Diagnostics tab
    const diagnosticsTab = studio.getByRole("tab", { name: "Harmonics" });
    await diagnosticsTab.click();
    await expect(diagnosticsTab).toHaveAttribute("aria-selected", "true");
    await expect(studio.getByText("Harmonic Structure & Physical Fault Signatures")).toBeVisible();
    await expect(studio.getByRole("table")).toBeVisible();

    // Switch back to Visualizer
    const visualizerTab = studio.getByRole("tab", { name: "Visualizer" });
    await visualizerTab.click();
    await expect(visualizerTab).toHaveAttribute("aria-selected", "true");
    await expect(studio.locator('svg[aria-label="Time domain signal amplitude graph"]')).toBeVisible();
  });
});
