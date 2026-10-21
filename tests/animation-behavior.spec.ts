import { expect, test } from "@playwright/test";

test("FAQ disclosures remain keyboard accessible and hide closed answers", async ({ page }) => {
  await page.goto("/join");
  const button = page.getByRole("button", { name: "Who is eligible to join?" });
  const panel = page.locator("#faq-panel-eligibility");
  await expect(panel).toBeHidden();
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(button).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("region", { name: "Who is eligible to join?" })).toBeVisible();
  await page.keyboard.press("Space");
  await expect(button).toHaveAttribute("aria-expanded", "false");
  await expect(panel).toBeHidden();
  await expect(button).toBeFocused();
});

test("the decorative signal draws once and stays complete", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const trace = page.locator(".signal-trace");
  await expect(trace).toHaveCSS("animation-iteration-count", "1");
  await trace.evaluate(async element => {
    await Promise.all(element.getAnimations().map(animation => animation.finished));
  });
  await expect(trace).toHaveCSS("stroke-dashoffset", "0px");
});

test("reduced motion disables trace and disclosure animation", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.locator(".signal-trace")).toHaveCSS("animation-name", "none");
  await expect(page.locator(".signal-trace")).toHaveCSS("stroke-dashoffset", "0px");
  const toggle = page.locator('button[aria-controls^="detail-"]').first();
  const panel = page.locator(`[id="${await toggle.getAttribute("aria-controls")}"]`);
  await toggle.click();
  await expect(panel).toBeVisible();
  await expect(panel).toHaveCSS("transition-property", "none");
  // Preference changes while the page is open must also take effect.
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(panel).not.toHaveCSS("transition-property", "none");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(panel).toHaveCSS("transition-property", "none");
});
