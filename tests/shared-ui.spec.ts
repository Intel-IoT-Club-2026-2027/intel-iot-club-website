import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("mobile menu closes on Escape and on a link to the current page", async ({ page, isMobile }) => {
  test.skip(!isMobile, "The drawer is only visible on mobile.");
  await page.goto("/projects");
  const toggle = page.getByRole("button", { name: "Open navigation menu" });
  const menu = page.getByRole("navigation", { name: "Mobile navigation" });
  await toggle.click();
  await expect(menu).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(menu).toBeHidden();
  await expect(toggle).toBeFocused();
  await toggle.click();
  await menu.getByRole("link", { name: "Projects", exact: true }).click();
  await expect(menu).toBeHidden();
  await expect(page).toHaveURL(/\/projects$/);
});

test("shared button still submits the client form and exposes validation", async ({ page }) => {
  await page.goto("/contact");
  await page.getByRole("button", { name: "Send message", exact: true }).click();
  const name = page.getByRole("textbox", { name: "Full Name" });
  await expect(name).toHaveAttribute("aria-invalid", "true");
  await expect(name).toBeFocused();
  await expect(page.getByText("Full name is required.", { exact: true })).toBeVisible();
});

test("logo retains optimized sources and loads successfully", async ({ page }) => {
  await page.goto("/");
  const logo = page.getByRole("img", { name: "Intel IoT Club Logo" });
  await expect(logo).toHaveAttribute("srcset", /\/_next\/image/);
  await expect(logo).toHaveAttribute("loading", "eager");
  await expect(logo).toHaveAttribute("fetchpriority", "high");
  await expect.poll(() => logo.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0);
});

test("deferred keyboard help loads, traps focus, closes, and preserves shortcuts", async ({ page, isMobile }) => {
  test.setTimeout(120_000);
  await page.goto("/");
  // Exercise a hydrated control before sending the global keyboard shortcut.
  if (isMobile) {
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    await page.getByRole("button", { name: "Close navigation menu" }).click();
  } else {
    await page.getByRole("banner").getByRole("link", { name: "Projects", exact: true }).click();
    await expect(page).toHaveURL(/\/projects$/);
  }
  const origin = page.getByRole("banner").getByRole("link", { name: "Intel IoT Club Logo" });
  await origin.focus();
  await page.keyboard.press("?");
  const dialog = page.getByRole("dialog", { name: "Keyboard Shortcuts" });
  await expect(dialog).toBeVisible();
  const close = page.getByRole("button", { name: "Close shortcuts modal" });
  await expect(close).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(close).toBeFocused();
  await page.keyboard.press("Shift+Tab");
  await expect(close).toBeFocused();
  const audit = await new AxeBuilder({ page }).include('[role="dialog"]').analyze();
  expect(audit.violations.filter(v => ["serious", "critical"].includes(v.impact ?? ""))).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(origin).toBeFocused();
  await page.keyboard.press("?");
  await expect(dialog).toBeVisible();
  await close.click();
  await expect(dialog).toBeHidden();
  await page.keyboard.press("g");
  await page.keyboard.press("c");
  await expect(page).toHaveURL(/\/contact$/);
});
