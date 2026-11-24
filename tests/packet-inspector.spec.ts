import { expect, test } from "@playwright/test";

test.describe("PacketInspector Workbench on /lab", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/lab");
  });

  test("renders packet inspector workbench and protocol presets", async ({ page }) => {
    const workbench = page.locator('[data-testid="packet-inspector-workbench"]');
    await expect(workbench).toBeVisible();

    // Verify preset tabs exist
    const presetTabs = workbench.locator('[role="tab"]');
    await expect(presetTabs).toHaveCount(5);
    await expect(presetTabs.first()).toHaveAttribute("aria-selected", "true");
  });

  test("switches between protocol presets and updates decoded fields", async ({ page }) => {
    const workbench = page.locator('[data-testid="packet-inspector-workbench"]');

    // Switch to CoAP
    const coapTab = workbench.getByRole("tab", { name: /CoAP/i });
    await coapTab.click();
    await expect(coapTab).toHaveAttribute("aria-selected", "true");
    await expect(workbench.getByText("RFC 7252")).toBeVisible();
    await expect(workbench.getByText("Method Code")).toBeVisible();

    // Switch to Modbus
    const modbusTab = workbench.getByRole("tab", { name: /Modbus/i });
    await modbusTab.click();
    await expect(modbusTab).toHaveAttribute("aria-selected", "true");
    await expect(workbench.getByText("Function Code")).toBeVisible();
    await expect(workbench.getByText("CRC-16 Checksum")).toBeVisible();
  });

  test("hex sandbox supports custom editing and formatting", async ({ page }) => {
    const workbench = page.locator('[data-testid="packet-inspector-workbench"]');
    const textarea = workbench.locator("#custom-hex-sandbox");

    await textarea.fill("AABBCCDDEE");
    await expect(workbench.getByText("Custom Edit")).toBeVisible();

    const formatButton = workbench.getByRole("button", { name: "Format Hex" });
    await formatButton.click();
    await expect(textarea).toHaveValue("AA BB CC DD EE");

    const resetButton = workbench.getByRole("button", { name: "Reset Preset" });
    await resetButton.click();
    await expect(workbench.getByText("Custom Edit")).toBeHidden();
  });

  test("toggles between Hex Inspector, Bitmask, and Firmware Export modes", async ({ page }) => {
    const workbench = page.locator('[data-testid="packet-inspector-workbench"]');

    // Bitmask View
    await workbench.getByRole("button", { name: "Bitmask View" }).click();
    await expect(workbench.getByText("8-bit register analysis")).toBeVisible();
    await expect(workbench.getByText("Bit 7", { exact: true })).toBeVisible();
    await expect(workbench.getByText("Bit 0", { exact: true })).toBeVisible();

    // Firmware Export View
    await workbench.getByRole("button", { name: "Export Firmware" }).click();
    await expect(workbench.getByText("C / C++ (Arduino, ESP-IDF)")).toBeVisible();
    await expect(workbench.getByText("Python / MicroPython / Scapy")).toBeVisible();

    // Return to Inspector
    await workbench.getByRole("button", { name: "Hex Inspector" }).click();
    await expect(workbench.getByText("Hexadecimal Matrix")).toBeVisible();
  });
});
