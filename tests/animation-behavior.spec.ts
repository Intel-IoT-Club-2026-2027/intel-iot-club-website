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

test("the hero settles with the full heading, readable copy and exploded processor", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const response = await page.goto("/");
  const lines = page.locator("#home-heading > span");
  await expect(lines).toHaveText(["Building", "intelligent", "systems,", "from silicon to software."]);
  const hero = page.locator(".home-hero__inner");
  if ((await response!.text()).includes('data-startup="ready"')) {
    await expect(hero).toHaveAttribute("data-startup", "bursting");
    await expect(page.locator(".home-hero__decode")).toHaveAttribute("aria-hidden", "true");
    await expect(lines.last()).toHaveCSS("animation-delay", "0.5s");
    await expect(page.locator(".silicon-processor")).toHaveAttribute("aria-pressed", "true");
  }
  await expect(hero).toHaveAttribute("data-startup", "done");
  await expect(page.locator(".home-hero__decode")).toBeHidden();
  await expect(page.locator(".home-hero__copy")).toHaveCSS("opacity", "1");
  for (const line of await lines.all()) {
    await expect(line).toHaveCSS("opacity", "1");
    await expect.poll(() => line.evaluate(element => {
      const { transform } = getComputedStyle(element);
      return transform === "none" || new DOMMatrixReadOnly(transform).isIdentity;
    })).toBe(true);
  }
});

test("reduced motion disables hero and disclosure animations", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const lines = page.locator("#home-heading > span");
  await expect(lines).toHaveCount(4);
  for (const line of await lines.all()) {
    await expect(line).toHaveCSS("animation-name", "none");
    await expect(line).toHaveCSS("opacity", "1");
  }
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
