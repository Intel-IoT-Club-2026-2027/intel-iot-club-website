import { expect, test } from "@playwright/test";
import { routes } from "./routes";

test("project details expand and collapse from the keyboard", async ({ page }) => {
  await page.goto("/");
  const toggle = page.locator('button[aria-controls^="detail-"]').first();
  await expect(toggle).toBeVisible();
  const panelId = await toggle.getAttribute("aria-controls");
  const panel = page.locator(`[id="${panelId}"]`);
  await toggle.focus();
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(panel).toBeVisible();
  await page.keyboard.press("Space");
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await expect(panel).toBeHidden();
});

for (const route of routes) {
  test(`${route} loads with a main landmark`, async ({ page }) => {
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("main")).toHaveCount(1);
    await expect(page.getByRole("main")).toBeVisible();
    await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible();
    if (route !== "/") {
      const breadcrumbs = page.getByRole("navigation", { name: "Breadcrumbs" });
      // Breadcrumbs label the current (last) path segment, not the whole path.
      const currentSegment = route.split("/").filter(Boolean).pop() ?? "";
      await expect(breadcrumbs.locator('[aria-current="page"]')).toHaveText(
        currentSegment[0].toUpperCase() + currentSegment.slice(1),
      );
      await expect(breadcrumbs.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/");
    }
  });

  test(`${route} fits a 360px viewport`, async ({ page, isMobile }) => {
    test.skip(!isMobile, "The mobile project checks the required 360px width.");
    await page.goto(route);
    await page.evaluate(() => document.fonts.ready);
    const assertNoOverflow = async () => {
      await expect.poll(() => page.evaluate(() =>
        document.documentElement.scrollWidth <= window.innerWidth,
      )).toBe(true);
    };
    await assertNoOverflow();
    await page.getByRole("button", { name: "Open navigation menu" }).click();
    await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeVisible();
    await assertNoOverflow();
  });
}

for (const region of ["banner", "contentinfo"] as const) {
  test(`${region} internal links reach valid destinations`, async ({ page, request, isMobile, baseURL }) => {
    test.setTimeout(60_000);
    await page.goto("/");
    const openMenu = async () => {
      if (region === "banner" && isMobile &&
          !await page.getByRole("navigation", { name: "Mobile navigation" }).isVisible()) {
        await page.getByRole("button", { name: "Open navigation menu" }).click();
      }
    };
    await openMenu();
    const links = page.getByRole(region).locator('a[href^="/"]:visible');
    await expect(links.first()).toBeVisible();
    const destinations = await links.evaluateAll(elements =>
      [...new Set(elements.map(element => element.getAttribute("href")!))],
    );
    expect(destinations.length).toBeGreaterThan(0);
    const paths = new Set(destinations.map(href => {
      const url = new URL(href, baseURL);
      return url.pathname + url.search;
    }));
    // A client-side link can succeed even when a direct request returns a 404.
    await Promise.all([...paths].map(async path => {
      const response = await request.get(path);
      expect(response.status(), path).toBe(200);
    }));
    for (const href of destinations) {
      if (new URL(page.url()).pathname !== "/") await page.goto("/");
      await openMenu();
      await page.getByRole(region).locator(`a[href="${href}"]:visible`).first().click();
      await expect(page).toHaveURL(new URL(href, baseURL).href);
      await expect(page.getByRole("main")).toBeVisible();
    }
  });
}
