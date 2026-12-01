import { expect, test, type Page } from "@playwright/test";
import wings from "../content/wings.json";
import { homeNavigation } from "../src/lib/home-navigation";

test.use({ reducedMotion: "reduce" });

async function openNavigation(page: Page, isMobile: boolean) {
  if (isMobile) await page.getByRole("button", { name: "Open navigation menu" }).click();
  return page.getByRole("navigation", { name: isMobile ? "Mobile navigation" : "Primary navigation" });
}

async function expectSectionBelowHeader(page: Page, id: string) {
  await expect.poll(() => page.locator(`#${id}`).evaluate(element => {
    const header = document.querySelector("header.sticky")!;
    const top = element.getBoundingClientRect().top;
    return top >= header.getBoundingClientRect().bottom - 1 && top < window.innerHeight;
  })).toBe(true);
}

test("homepage navigation scrolls to each section and marks the current location", async ({ page, isMobile }) => {
  await page.goto("/");
  for (const { id, label } of homeNavigation) {
    const nav = await openNavigation(page, isMobile);
    const link = nav.getByRole("link", { name: label, exact: true });
    await link.click();
    await expect(page).toHaveURL(new RegExp(`/#${id}$`));
    await expectSectionBelowHeader(page, id);
    if (isMobile) await expect(nav).toBeHidden();
    else await expect(link).toHaveAttribute("aria-current", "location");
  }
  await page.locator("#wings").evaluate(element => element.scrollIntoView());
  const nav = await openNavigation(page, isMobile);
  await expect(nav.getByRole("link", { name: "Wings", exact: true })).toHaveAttribute("aria-current", "location");
  await expect(page).toHaveURL(/\/#contact$/);
});

test("homepage hashes preserve browser history and keyboard focus", async ({ page, isMobile }) => {
  await page.goto("/#events");
  await expectSectionBelowHeader(page, "events");
  const nav = await openNavigation(page, isMobile);
  const projects = nav.getByRole("link", { name: "Projects", exact: true });
  await projects.focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/#projects$/);
  await expect(page.locator("#projects")).toBeFocused();
  await page.goBack();
  await expect(page).toHaveURL(/\/#events$/);
  await expectSectionBelowHeader(page, "events");
  await page.goForward();
  await expect(page).toHaveURL(/\/#projects$/);
  await page.reload();
  await expectSectionBelowHeader(page, "projects");
  await page.getByRole("link", { name: "View all projects" }).click();
  await expect(page).toHaveURL(/\/projects$/);
  const dedicatedNav = await openNavigation(page, isMobile);
  await dedicatedNav.getByRole("link", { name: "Homepage projects section" }).click();
  await expect(page).toHaveURL(/\/#projects$/);
  await expectSectionBelowHeader(page, "projects");
});

for (const { id, title } of wings) {
  test(`the ${title} card banner opens its wing section`, async ({ page, isMobile }) => {
    await page.goto("/");
    const card = page.locator("#wings").getByRole("link", { name: title, exact: true });
    const position = { x: 20, y: 20 };
    if (isMobile) await card.tap({ position });
    else await card.click({ position });
    await expect(page).toHaveURL(`/wings#${id}`);
    await expectSectionBelowHeader(page, id);
    await expect(page.locator(`#${id}`).getByRole("heading", { level: 2 })).toBeInViewport();
  });
}

test("the lab preview loads telemetry on demand", async ({ page }) => {
  await page.goto("/#lab");
  const consoleTab = page.getByRole("tab", { name: "Telemetry Console" });
  await expect(consoleTab).toHaveCount(0);
  await page.getByText("Open telemetry demo", { exact: true }).click();
  await expect(consoleTab).toBeVisible();
  await expect(consoleTab).toHaveAttribute("aria-selected", "true");
  const scopeTab = page.getByRole("tab", { name: "Oscilloscope & Logic Analyzer" });
  await scopeTab.click();
  await expect(scopeTab).toHaveAttribute("aria-selected", "true");
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
