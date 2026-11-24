import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test.describe("2D Convolution Layer Kernel Activation & Feature Map Visualizer", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/lab");
    await expect(
      page.getByRole("region", {
        name: "Interactive 2D convolution layer kernel activation and feature map visualizer",
      })
    ).toBeVisible();
  });

  test("renders 2D convolution section with heading and filter presets", async ({ page }) => {
    const section = page.getByRole("region", {
      name: "Interactive 2D convolution layer kernel activation and feature map visualizer",
    });

    // Check heading
    await expect(
      section.getByRole("heading", {
        name: "2D Convolution layer kernel activation & feature map visualizer",
      })
    ).toBeVisible();

    // Check preset buttons
    await expect(
      section.getByRole("button", { name: /Horizontal Edge Detection \(Sobel-X\)/i })
    ).toBeVisible();
    await expect(
      section.getByRole("button", { name: /Vertical Edge Detection \(Sobel-Y\)/i })
    ).toBeVisible();
    await expect(
      section.getByRole("button", { name: /Gaussian Spatial Smoothing/i })
    ).toBeVisible();
    await expect(
      section.getByRole("button", { name: /Laplacian Ridge & High-Pass/i })
    ).toBeVisible();
    await expect(
      section.getByRole("button", { name: /Editable Custom 3×3 Matrix/i })
    ).toBeVisible();
  });

  test("switches between filter presets and updates kernel weights", async ({ page }) => {
    const section = page.getByRole("region", {
      name: "Interactive 2D convolution layer kernel activation and feature map visualizer",
    });

    // Default should be Sobel-X
    const sobelXBtn = section.getByRole("button", {
      name: /Horizontal Edge Detection \(Sobel-X\)/i,
    });
    await expect(sobelXBtn).toHaveAttribute("aria-pressed", "true");

    // Click Gaussian Blur preset
    const gaussianBtn = section.getByRole("button", {
      name: /Gaussian Spatial Smoothing/i,
    });
    await gaussianBtn.click();
    await expect(gaussianBtn).toHaveAttribute("aria-pressed", "true");
    await expect(sobelXBtn).toHaveAttribute("aria-pressed", "false");

    // Divisor should be 16 for Gaussian blur
    const divisorInput = section.locator('input[id*="divisor"]');
    await expect(divisorInput).toHaveValue("16");

    // Click Laplacian Ridge preset
    const laplacianBtn = section.getByRole("button", {
      name: /Laplacian Ridge & High-Pass/i,
    });
    await laplacianBtn.click();
    await expect(laplacianBtn).toHaveAttribute("aria-pressed", "true");
    await expect(divisorInput).toHaveValue("1");
  });

  test("edits a custom weight in the 3x3 kernel and activates custom mode", async ({ page }) => {
    const section = page.getByRole("region", {
      name: "Interactive 2D convolution layer kernel activation and feature map visualizer",
    });

    // Weight input at [1, 1]
    const centerWeightInput = section.locator('input[id*="w-1-1"]');
    await centerWeightInput.fill("10");

    // Custom 3x3 Matrix should now be active
    const customBtn = section.getByRole("button", {
      name: /Editable Custom 3×3 Matrix/i,
    });
    await expect(customBtn).toHaveAttribute("aria-pressed", "true");

    // Reset kernel to preset
    const resetKernelBtn = section.getByRole("button", { name: "Reset", exact: true }).first();
    await resetKernelBtn.click();
    await expect(centerWeightInput).toHaveValue("0"); // Sobel-X center weight is 0
  });

  test("steps forward and backward through convolution receptive fields", async ({ page }) => {
    const section = page.getByRole("region", {
      name: "Interactive 2D convolution layer kernel activation and feature map visualizer",
    });

    // Check initial step
    await expect(section.getByText("Step 1 of 36")).toBeVisible();
    await expect(section.getByText("Output(0, 0)").first()).toBeVisible();

    // Click step forward
    const stepForwardBtn = section.getByRole("button", { name: "Step forward" });
    await stepForwardBtn.click();
    await expect(section.getByText("Step 2 of 36")).toBeVisible();
    await expect(section.getByText("Output(0, 1)").first()).toBeVisible();

    // Click step backward
    const stepBackwardBtn = section.getByRole("button", { name: "Step backward" });
    await stepBackwardBtn.click();
    await expect(section.getByText("Step 1 of 36")).toBeVisible();
    await expect(section.getByText("Output(0, 0)").first()).toBeVisible();
  });

  test("clicking an output feature map cell highlights it and updates arithmetic", async ({ page }) => {
    const section = page.getByRole("region", {
      name: "Interactive 2D convolution layer kernel activation and feature map visualizer",
    });

    // Click cell (2, 3) in the output grid
    const targetCell = section.getByRole("button", {
      name: /Output cell at row 2, column 3/,
    });
    await targetCell.click();

    await expect(targetCell).toHaveAttribute("aria-pressed", "true");
    await expect(section.getByText("Output(2, 3)").first()).toBeVisible();
    await expect(section.getByText("Arithmetic calculation at Output(2, 3)")).toBeVisible();
  });

  test("toggles activation function (ReLU vs Linear)", async ({ page }) => {
    const section = page.getByRole("region", {
      name: "Interactive 2D convolution layer kernel activation and feature map visualizer",
    });

    const linearBtn = section.getByRole("button", { name: "Linear (Raw)" });
    await linearBtn.click();
    await expect(linearBtn).toHaveAttribute("aria-pressed", "true");

    const reluBtn = section.getByRole("button", { name: /ReLU \[max\(0, x\)\]/i });
    await reluBtn.click();
    await expect(reluBtn).toHaveAttribute("aria-pressed", "true");
  });

  test("toggles INT8 quantization simulator and displays byte scaling", async ({ page }) => {
    const section = page.getByRole("region", {
      name: "Interactive 2D convolution layer kernel activation and feature map visualizer",
    });

    const int8Btn = section.getByRole("button", {
      name: /INT8 Quantized|FP32 Float Mode/i,
    });
    await int8Btn.click();
    await expect(int8Btn).toHaveAttribute("aria-pressed", "true");
    await expect(section.getByText("INT8 Quantized [−128, 127]").first()).toBeVisible();
  });

  test("switches input matrix dimensions and preset patterns", async ({ page }) => {
    const section = page.getByRole("region", {
      name: "Interactive 2D convolution layer kernel activation and feature map visualizer",
    });

    // Switch to 12x12
    const dim12Btn = section.getByRole("button", { name: "12×12" });
    await dim12Btn.click();
    await expect(dim12Btn).toHaveAttribute("aria-pressed", "true");

    // Output should now be 10x10 with 100 steps
    await expect(section.getByText("Step 1 of 100")).toBeVisible();

    // Switch pattern to Circle
    const circleBtn = section.getByRole("button", { name: "Circle" });
    await circleBtn.click();
    await expect(circleBtn).toHaveAttribute("aria-pressed", "true");

    // Switch back to 8x8
    const dim8Btn = section.getByRole("button", { name: "8×8" });
    await dim8Btn.click();
    await expect(dim8Btn).toHaveAttribute("aria-pressed", "true");
    await expect(section.getByText("Step 1 of 36")).toBeVisible();
  });

  test("renders ARM CMSIS-NN C code and toggles full module view", async ({ page }) => {
    const section = page.getByRole("region", {
      name: "Interactive 2D convolution layer kernel activation and feature map visualizer",
    });

    // Check code contains arm_convolve_s8
    await expect(section.getByText("arm_convolve_s8").first()).toBeVisible();

    // Toggle full C module
    const toggleCodeBtn = section.getByRole("button", { name: /Show Full C Module/i });
    await toggleCodeBtn.click();
    await expect(section.getByText("run_cnn_feature_extraction")).toBeVisible();

    // Copy button exists
    await expect(section.getByRole("button", { name: /Copy C Code/i })).toBeVisible();
  });

  test("passes accessibility checks", async ({ page }) => {
    test.setTimeout(120_000);
    const section = page.getByRole("region", {
      name: "Interactive 2D convolution layer kernel activation and feature map visualizer",
    });
    await expect(section).toBeVisible();

    const accessibilityScanResults = await new AxeBuilder({ page })
      .include("#conv-layer-explorer")
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });
});
