import { expect, test } from "@playwright/test";

test.describe("Hackathon Team Formation Board & Skill Matchmaking Portal", () => {
  test.beforeEach(async ({ page }) => {
    // Clear localStorage before navigation so we start with clean preset data
    await page.addInitScript(() => {
      window.localStorage.removeItem("intel_iot_hackathon_teams");
      window.localStorage.removeItem("intel_iot_team_applications");
      window.localStorage.removeItem("intel_iot_hackathon_filter");
    });
    await page.goto("/events", { waitUntil: "domcontentloaded" });
    await expect(
      page.getByRole("heading", { name: "Hackathon team formation & skill matchmaking" })
    ).toBeVisible();
    // The board is server-rendered; wait for hydration before driving its controls.
    await expect(page.locator('[data-hydrated="true"]')).toBeVisible();
  });

  test("renders initial board with preset teams and recruitment statuses", async ({ page }) => {
    // Check section heading and description
    await expect(
      page.getByRole("heading", { name: "Hackathon team formation & skill matchmaking" })
    ).toBeVisible();

    // Verify preset teams are displayed
    await expect(page.getByRole("heading", { name: "Edge Sentinel" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "MeshHive" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "GridGuardian" })).toBeVisible();

    // Verify squad status indicators
    await expect(page.getByText(/Recruiting \(\d+ spots? left\)/).first()).toBeVisible();
    await expect(page.getByText("Team Full (4/4)")).toBeVisible();
  });

  test("filters teams using role & skill filter tabs", async ({ page }) => {
    const tablist = page.getByRole("tablist", { name: "Filter teams by needed role" });

    // Click "Need Hardware / Embedded"
    const hwTab = tablist.getByRole("tab", { name: "Need Hardware / Embedded" });
    await hwTab.click();
    await expect(hwTab).toHaveAttribute("aria-selected", "true");

    // Teams with hardware/firmware roles should be visible
    await expect(page.getByRole("heading", { name: "MeshHive" })).toBeVisible();
    // GridGuardian has no open roles and should be hidden under specific role filters
    await expect(page.getByRole("heading", { name: "GridGuardian" })).toBeHidden();

    // Click "Need Edge AI"
    const aiTab = tablist.getByRole("tab", { name: "Need Edge AI" });
    await aiTab.click();
    await expect(aiTab).toHaveAttribute("aria-selected", "true");
    await expect(page.getByRole("heading", { name: "NeuroGrip Robotics" })).toBeVisible();

    // Reset to "All Teams"
    const allTab = tablist.getByRole("tab", { name: "All Teams" });
    await allTab.click();
    await expect(page.getByRole("heading", { name: "GridGuardian" })).toBeVisible();
  });

  test("searches teams by keyword query", async ({ page }) => {
    const searchInput = page.getByRole("textbox", { name: "Search teams" });

    // Search for LoRa
    await searchInput.fill("LoRa");
    await expect(page.getByRole("heading", { name: "MeshHive" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Edge Sentinel" })).toBeHidden();

    // Search for non-existent keyword
    await searchInput.fill("xyznonexistent");
    await expect(page.getByRole("heading", { name: "No matching hackathon teams found" })).toBeVisible();

    // Reset via clear button
    await page.getByRole("button", { name: "Reset Filters" }).click();
    await expect(page.getByRole("heading", { name: "Edge Sentinel" })).toBeVisible();
  });

  test("submits a join request and updates status to Request Pending", async ({ page }) => {
    // Click Request to Join on the first available team
    const joinBtn = page.getByRole("button", { name: "Request to Join" }).first();
    await expect(joinBtn).toBeVisible();
    await joinBtn.click();

    // Modal opens
    const dialog = page.getByRole("dialog", { name: /Join Edge Sentinel/i });
    await expect(dialog).toBeVisible();

    // Test ESC closes modal
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    // Reopen modal and fill form
    await joinBtn.click();
    await expect(dialog).toBeVisible();

    await page.locator("#join-name").fill("Sujai Karthick");
    await page.locator("#join-roll").fill("26BCSE120");
    await page.locator("#join-wing").selectOption("AI & Software");
    await page.locator("#join-note").fill("Experienced with FastAPI, Docker, and IoT telemetry pipelines.");

    // Submit
    await page.getByRole("button", { name: "Send Join Request" }).click();

    // Dialog should be dismissed
    await expect(dialog).toBeHidden();

    // The team card should now show Request Pending
    await expect(page.getByText("Request Pending").first()).toBeVisible();
  });

  test("registers a new squad and immediately displays it on the board", async ({ page }) => {
    // Click Register New Squad
    await page.getByRole("button", { name: "Register New Squad" }).first().click();

    const dialog = page.getByRole("dialog", { name: /Register New Squad/i });
    await expect(dialog).toBeVisible();

    // Fill team registration form
    await page.locator("#reg-team-name").fill("AeroTelemetry Drone Squad");
    await page.locator("#reg-pitch").fill("Long-range UAV telemetry array featuring edge computer vision and dual LTE-LoRa fallbacks.");
    await page.locator("#reg-lead-name").fill("Kiruthika M");
    await page.locator("#reg-lead-roll").fill("26BCSE101");
    await page.locator("#reg-email").fill("kiruthika@amrita.edu");

    // Submit form
    await page.getByRole("button", { name: "Register Squad & Publish Pitch" }).click();

    // Dialog closes and new squad is displayed
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("heading", { name: "AeroTelemetry Drone Squad" })).toBeVisible();
    await expect(page.getByText("Long-range UAV telemetry array")).toBeVisible();
  });
});
