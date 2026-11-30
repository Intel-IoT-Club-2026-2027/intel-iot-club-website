import { expect, test } from "@playwright/test";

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
