import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";

const requireFromAxe = createRequire(require.resolve("@axe-core/playwright"));
// The task requires 4.5:1 even for large text (stricter than WCAG AA).
// Explicitly include duplicate-id, which axe no longer enables by default.
const axeSource = readFileSync(requireFromAxe.resolve("axe-core/axe.min.js"), "utf8") + `
axe.configure({
  checks: [{ id: 'color-contrast', options: {
    contrastRatio: { normal: { expected: 4.5 }, large: { expected: 4.5 } }
  }}],
  rules: ['duplicate-id', 'duplicate-id-active', 'duplicate-id-aria'].map(id => ({
    id, enabled: true, tags: ['wcag21aa']
  }))
});`;


export function auditPage(page: Page) {
  return new AxeBuilder({ page, axeSource })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "best-practice"])
    .analyze();
}
