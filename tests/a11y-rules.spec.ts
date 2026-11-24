import { expect, test } from "@playwright/test";
import { auditPage } from "./helpers/accessibility";

test("audit catches required rules, including large-text contrast and duplicate IDs", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/");
  await page.setContent(`<!doctype html><html lang="en"><head><title>Audit fixture</title></head>
    <body style="background:white;color:black"><main>
      <h1>Accessibility fixture</h1><h3>Skipped heading</h3>
      <p id="duplicate">First</p><p id="duplicate">Second</p>
      <p style="font-size:32px;color:#888">Large text below 4.5 to 1</p>
      <img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg'/%3E">
      <button id="duplicate-button">One</button><button id="duplicate-button">Two</button>
      <button></button><a href="/projects"></a><div role="invalid-role">Invalid role</div>
    </main></body></html>`);
  const results = await auditPage(page);
  expect(results.violations.map(v => v.id)).toEqual(expect.arrayContaining([
    "heading-order", "duplicate-id", "duplicate-id-active", "color-contrast", "image-alt", "button-name", "link-name", "aria-roles",
  ]));
});
