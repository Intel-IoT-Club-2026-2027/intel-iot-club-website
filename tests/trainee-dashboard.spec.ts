import { expect, test } from "@playwright/test";
import {
  calculateProgress,
  validateGitHubUrl,
  generateMarkdownRecord,
  parseStoredProgress,
  parseStoredSubmission,
  PROGRAMME_STAGES,
  TOTAL_PROGRAMME_MILESTONES,
} from "../src/data/programmeMilestones";

test.describe("Trainee Progress Calculations & Validation Utilities", () => {
  test("calculates initial progress accurately with zero completed milestones", () => {
    const result = calculateProgress({});
    expect(result.totalMilestones).toBe(TOTAL_PROGRAMME_MILESTONES);
    expect(result.completedMilestones).toBe(0);
    expect(result.percentage).toBe(0);
    expect(result.stages.length).toBe(4);

    for (const stage of result.stages) {
      expect(stage.completedMilestones).toBe(0);
      expect(stage.percentage).toBe(0);
      expect(stage.status).toBe("Pending");
    }
  });

  test("calculates per-stage and overall percentages with consistent rounding", () => {
    // Complete Stage 1 (4 milestones out of 16 total = 25%)
    const stage1Map: Record<string, boolean> = {
      "bare-metal-c": true,
      "freertos-tasks": true,
      "gpio-timer-interrupts": true,
      "logic-analyzer-trace": true,
    };

    const res1 = calculateProgress(stage1Map);
    expect(res1.completedMilestones).toBe(4);
    expect(res1.percentage).toBe(25);
    expect(res1.stages[0].status).toBe("Stage Verified");
    expect(res1.stages[0].percentage).toBe(100);
    expect(res1.stages[1].status).toBe("Pending");
    expect(res1.stages[2].status).toBe("Pending");
    expect(res1.stages[3].status).toBe("Pending");

    // Partial Stage 2 (1 milestone in Stage 2 -> 5 of 16 = 31%)
    const partialMap = {
      ...stage1Map,
      "sensor-dsp-filtering": true,
    };
    const res2 = calculateProgress(partialMap);
    expect(res2.completedMilestones).toBe(5);
    expect(res2.percentage).toBe(31);
    expect(res2.stages[1].status).toBe("In Progress");
    expect(res2.stages[1].completedMilestones).toBe(1);
    expect(res2.stages[1].percentage).toBe(25);
  });

  test("calculates full completion correctly across all 16 milestones", () => {
    const allCompleted: Record<string, boolean> = {};
    for (const stage of PROGRAMME_STAGES) {
      for (const m of stage.milestones) {
        allCompleted[m.id] = true;
      }
    }

    const res = calculateProgress(allCompleted);
    expect(res.completedMilestones).toBe(TOTAL_PROGRAMME_MILESTONES);
    expect(res.percentage).toBe(100);
    for (const stage of res.stages) {
      expect(stage.status).toBe("Stage Verified");
      expect(stage.percentage).toBe(100);
    }
  });

  test("validates GitHub repository URLs with strict regex", () => {
    // Valid URLs
    expect(
      validateGitHubUrl(
        "https://github.com/Intel-IoT-Club-2026-2027/intel-iot-club-website"
      )
    ).toBe(true);
    expect(validateGitHubUrl("https://github.com/torvalds/linux")).toBe(true);
    expect(validateGitHubUrl("https://github.com/user_123/project-name_repo")).toBe(
      true
    );

    // Invalid URLs
    expect(validateGitHubUrl("")).toBe(false);
    expect(validateGitHubUrl("https://gitlab.com/user/project")).toBe(false);
    expect(validateGitHubUrl("http://github.com/user/project")).toBe(false);
    expect(validateGitHubUrl("https://github.com/only-user")).toBe(false);
    expect(
      validateGitHubUrl("https://github.com/user/project/issues/100")
    ).toBe(false);
    expect(validateGitHubUrl("https://github.com/user/project with spaces")).toBe(
      false
    );
  });

  test("parses corrupted or malicious localStorage values safely", () => {
    expect(parseStoredProgress(null)).toEqual({});
    expect(parseStoredProgress("invalid json")).toEqual({});
    expect(parseStoredProgress("[]")).toEqual({});
    expect(parseStoredProgress('{"unrecognized-milestone": true}')).toEqual({});
    expect(
      parseStoredProgress('{"bare-metal-c": true, "malicious": true}')
    ).toEqual({
      "bare-metal-c": true,
    });

    expect(parseStoredSubmission(null)).toBeNull();
    expect(parseStoredSubmission("not a json string")).toBeNull();
    expect(parseStoredSubmission('{"incomplete": true}')).toBeNull();
  });

  test("generates markdown training record with accurate details", () => {
    const md = generateMarkdownRecord({
      completedMap: { "bare-metal-c": true },
      submission: {
        traineeName: "Test Trainee",
        rollNumber: "TEST.123",
        projectTitle: "Smart Sensor Mesh",
        wing: "Physical AI",
        githubUrl: "https://github.com/org/sensor-mesh",
        checklist: { schematics: true, firmware: true, powerBOM: true },
        submittedAt: "2026-10-21T12:00:00.000Z",
      },
    });

    expect(md).toContain("# Intel IoT Club — Trainee Milestone Progress Record");
    expect(md).toContain("Test Trainee (TEST.123)");
    expect(md).toContain("Smart Sensor Mesh");
    expect(md).toContain("https://github.com/org/sensor-mesh");
    expect(md).toContain("[x] **Bare-Metal C**");
  });
});

test.describe("Trainee Progress Dashboard Browser Integration", () => {
  test("renders the progress dashboard on /programme directly below diagnostics", async ({
    page,
  }) => {
    await page.goto("/programme");

    const section = page.locator("#trainee-progress-tracker");
    await expect(section).toBeVisible();

    const heading = section.getByRole("heading", {
      name: /Trainee milestone tracker & capstone dashboard/i,
    });
    await expect(heading).toBeVisible();

    // Verify progress bar landmark exists
    const progressbar = section.getByRole("progressbar");
    await expect(progressbar).toBeVisible();
    await expect(progressbar).toHaveAttribute("aria-valuenow", "0");

    // Verify stage navigation tabs exist
    const tabList = section.getByRole("tablist", { name: "Programme stages navigation" });
    await expect(tabList).toBeVisible();

    const stage1Tab = section.getByRole("tab", { name: /Stage 01/i });
    await expect(stage1Tab).toBeVisible();
    await expect(stage1Tab).toHaveAttribute("aria-selected", "true");

    // Verify milestone checkbox interactivity
    const firstCheckbox = section.locator('input[type="checkbox"]').first();
    await expect(firstCheckbox).not.toBeChecked();

    await firstCheckbox.click();
    await expect(firstCheckbox).toBeChecked();
    await expect(progressbar).toHaveAttribute("aria-valuenow", "1");

    // Toggle off again
    await firstCheckbox.click();
    await expect(firstCheckbox).not.toBeChecked();
    await expect(progressbar).toHaveAttribute("aria-valuenow", "0");
  });

  test("switches tabs, exposes stage 4 capstone submission form, and validates input", async ({
    page,
  }) => {
    await page.goto("/programme");

    const section = page.locator("#trainee-progress-tracker");

    // Click Stage 4 tab
    const stage4Tab = section.getByRole("tab", { name: /Stage 04/i });
    await stage4Tab.click();
    await expect(stage4Tab).toHaveAttribute("aria-selected", "true");

    // Verify Capstone panel is shown
    const capstoneHeading = section.getByRole("heading", {
      name: /Capstone project submission form/i,
    });
    await expect(capstoneHeading).toBeVisible();

    // Fill text inputs so HTML5 required check passes
    const nameInput = section.locator('input[placeholder*="Ragini"]');
    await nameInput.fill("Test Trainee");

    const rollInput = section.locator('input[placeholder*="CB.EN"]');
    await rollInput.fill("CB.EN.U4CCE25133");

    const titleInput = section.locator('input[placeholder*="Edge ML"]');
    await titleInput.fill("Autonomous Drone Flight Controller");

    const repoInput = section.locator('input[type="url"]');
    await repoInput.fill("https://invalid-host.com/user/repo");

    const submitBtn = section.getByRole("button", {
      name: /Submit Capstone for Mentor Evaluation/i,
    });
    await submitBtn.click();

    const errorMsg = section.getByText(
      /Must be a valid GitHub repo URL/i
    );
    await expect(errorMsg).toBeVisible();
  });
});
