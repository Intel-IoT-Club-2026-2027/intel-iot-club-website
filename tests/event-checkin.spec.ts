import { expect, test } from "@playwright/test";

const pendingId = "TOT-2026-HACK-1042";

test.describe("Event check-in verification portal", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/events/verify");
    await expect(page.locator("#event-checkin-scanner")).toBeVisible();
  });

  test("verifies a pass from the URL parameter", async ({ page }) => {
    await page.goto(`/events/verify?id=${pendingId}`);
    const status = page.getByRole("status");
    await expect(status).toContainText("VERIFIED: Ready for Check-in");
    await expect(status).toContainText("Kiruthika M");
    await expect(status).toContainText("26BCSE101");
    await expect(status).toContainText("Physical AI");
    expect(await page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(page.viewportSize()!.width);
  });

  test("rejects an unknown pass ID", async ({ page }) => {
    await page.getByLabel("Attendee pass ID").fill("TOT-2026-HACK-0000");
    await page.getByRole("button", { name: "Verify Pass" }).click();
    await expect(page.getByRole("status"))
      .toContainText("INVALID: Attendee ID Not Found in Event Manifest");
  });

  test("checks in an attendee and persists the status", async ({ page }) => {
    await page.goto(`/events/verify?id=${pendingId}`);
    const status = page.getByRole("status");
    await expect(status).toContainText("VERIFIED: Ready for Check-in");

    const checkedBefore = Number(await page.getByTestId("stat-checked-in").textContent());
    const pendingBefore = Number(await page.getByTestId("stat-pending").textContent());
    await page.getByRole("button", { name: /Confirm Check-In & Issue Badge/i }).click();

    await expect(status)
      .toContainText(/ALREADY CHECKED IN \(Timestamp: \d{4}-\d{2}-\d{2} \d{2}:\d{2}\)/);
    expect(Number(await page.getByTestId("stat-checked-in").textContent())).toBe(checkedBefore + 1);
    expect(Number(await page.getByTestId("stat-pending").textContent())).toBe(pendingBefore - 1);

    await page.reload();
    await expect(status).toContainText(/ALREADY CHECKED IN \(Timestamp:/);
    const stored = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("intel_iot_checkin_db") ?? "{}") as Record<string, string>);
    expect(stored[pendingId]).toBeTruthy();
  });

  test("decodes a pass QR code from an uploaded image", async ({ page }) => {
    await page.addInitScript(() => {
      class TestBarcodeDetector {
        async detect() {
          return [{ rawValue: `https://intel-iot-club.vercel.app/events/verify?id=${"TOT-2026-HACK-1042"}` }];
        }
      }
      (window as unknown as { BarcodeDetector: unknown }).BarcodeDetector = TestBarcodeDetector;
    });
    await page.goto("/events/verify");
    await page.locator("#pass-image").setInputFiles({
      name: "pass.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
        "base64",
      ),
    });
    await expect(page.getByRole("status")).toContainText("Kiruthika M");
  });
});
