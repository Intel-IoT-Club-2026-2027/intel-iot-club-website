import { expect, test } from "@playwright/test";
import { routes } from "./routes";
import { auditPage } from "./helpers/accessibility";

for (const route of routes) {
  test(route, async ({ page }, testInfo) => {
    // The lab mounts every interactive workbench, so axe needs more time there.
    if (route === "/lab") test.setTimeout(90_000);
    const response = await page.goto(route);
    expect(response?.status(), `${route} must load successfully`).toBe(200);
    await expect(page.getByRole("main")).toBeVisible();
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all(document.getAnimations()
        .filter(animation => animation.effect?.getComputedTiming().iterations !== Infinity)
        .map(animation => animation.finished.catch(() => {})));
    });
    const results = await auditPage(page);
    await testInfo.attach("a11y-audit", {
      body: JSON.stringify({ route, violations: results.violations }),
      contentType: "application/json",
    });
    // Preserve incomplete checks for human review; automation cannot certify WCAG.
    await testInfo.attach("axe-results", {
      body: JSON.stringify(results, null, 2),
      contentType: "application/json",
    });
    expect(results.violations.map(({ id, impact, nodes }) => ({
      id, impact, targets: nodes.map(node => node.target),
    })), `${route} accessibility violations (see axe-results attachment for details)`).toEqual([]);
  });
}
