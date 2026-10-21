import { expect, test } from "@playwright/test";
import { routes } from "./routes";

for (const route of routes) {
  test(`${route} has no broken internal links or anchors`, async ({ page, context, baseURL, isMobile }) => {
    test.setTimeout(60_000);
    const response = await page.goto(route);
    expect(response?.status()).toBe(200);
    await expect(page.getByRole("main")).toBeVisible();
    const links = new Set<string>();
    const collect = async () => {
      for (const href of await page.locator("a[href]").evaluateAll(elements =>
        elements.map(element => (element as HTMLAnchorElement).href))) links.add(href);
    };
    await collect();
    if (isMobile) {
      await page.getByRole("button", { name: "Open navigation menu" }).click();
      await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeVisible();
      await collect();
    }
    // Include links inside project details that are mounted only when expanded.
    for (const button of await page.locator('button[aria-controls^="detail-"]').all()) {
      await button.click();
      await expect(button).toHaveAttribute("aria-expanded", "true");
      await collect();
    }
    const origin = new URL(baseURL!).origin;
    const destinations = new Map<string, Set<string>>();
    for (const href of links) {
      const url = new URL(href);
      if (url.origin !== origin) continue;
      const destination = `${url.pathname}${url.search}`;
      const hashes = destinations.get(destination) ?? new Set<string>();
      if (url.hash) hashes.add(decodeURIComponent(url.hash.slice(1)));
      destinations.set(destination, hashes);
    }
    expect(destinations.size).toBeGreaterThan(0);
    const target = await context.newPage();
    try {
      for (const [destination, hashes] of destinations) {
        const result = await target.goto(destination);
        expect.soft(result?.status(), `${route} → ${destination}`).toBe(200);
        if (result?.status() !== 200) continue;
        for (const hash of hashes) {
          await expect.soft.poll(() => target.evaluate(id =>
            document.getElementById(id) !== null, hash),
          { message: `${route} → ${destination}#${hash}: missing element id` }).toBe(true);
        }
      }
    } finally {
      await target.close();
    }
  });
}
