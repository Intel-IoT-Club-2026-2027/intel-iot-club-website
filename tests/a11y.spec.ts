import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { routes } from "./routes";

for (const route of routes) {
  test(`${route} has no serious or critical accessibility violations`, async ({ page, isMobile }, testInfo) => {
    // Axe scans of hydrated pages can
    // exceed the Playwright default on mobile emulation and loaded CI workers.
    test.setTimeout(120_000);
    await page.goto(route);
    await expect(page.getByRole("main")).toBeVisible();
    await page.evaluate(async () => {
      await document.fonts.ready;
      // Wait for timed entrances. Scroll-driven animations can stop at any position.
      await Promise.all(document.getAnimations()
        .filter(animation => animation.timeline === document.timeline &&
          animation.effect?.getComputedTiming().iterations !== Infinity)
        .map(animation => animation.finished.catch(() => {})));
    });

    for (const state of isMobile ? ["default", "menu-open"] : ["default"]) {
      if (state === "menu-open") {
        await page.getByRole("button", { name: "Open navigation menu" }).click();
        await expect(page.getByRole("navigation", { name: "Mobile navigation" })).toBeVisible();
      }
      // Best-practice rules include landmark checks beyond WCAG-tagged rules.
      const results = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"])
        .analyze();
      await testInfo.attach(`axe-${state}`, {
        body: JSON.stringify(results, null, 2),
        contentType: "application/json",
      });
      const blocking = results.violations.filter(({ impact }) =>
        impact === "critical" || impact === "serious",
      );
      expect(blocking.map(({ id, nodes }) => ({
        id,
        elements: nodes.map(({ target, failureSummary }) => ({ target, failureSummary })),
      })), `${route} (${state}) accessibility violations`).toEqual([]);
    }
  });
}
