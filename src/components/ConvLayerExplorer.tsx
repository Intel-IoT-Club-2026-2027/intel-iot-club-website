"use client";

import React, { useState, useMemo, useCallback, useEffect, useRef, useId } from "react";
import filterPresetsData from "@/content/conv-filters.json";
import { CopyButton } from "@/src/components/CopyButton";

/* -------------------------------------------------------------------------- */
/* Types & Interfaces                                                         */
/* -------------------------------------------------------------------------- */

export interface ConvFilterPreset {
  id: string;
  name: string;
  category: string;
  kernelSize: number;
  weights: number[][];
  bias: number;
  divisor: number;
  description: string;
}

export type ActivationType = "linear" | "relu";
export type MatrixDimension = 8 | 12;
export type PaddingType = "valid" | "same";
export type InputPattern =
  | "diagonal"
  | "circle"
  | "step"
  | "horizontal-edge"
  | "checkerboard"
  | "impulse"
  | "blank";

export interface CellPairProduct {
  u: number;
  v: number;
  inputR: number;
  inputC: number;
  inputVal: number;
  kernelVal: number;
  product: number;
}

export interface ConvCellResult {
  r: number;
  c: number;
  pairs: CellPairProduct[];
  dotProductSum: number;
  scaledSum: number;
  preActivation: number;
  postActivation: number;
  quantizedInt8: number;
  scaleFactor: number;
  zeroPoint: number;
  dequantizedVal: number;
  quantError: number;
}

/* -------------------------------------------------------------------------- */
/* Matrix Pattern Generation Helpers                                          */
/* -------------------------------------------------------------------------- */

function generateInputMatrix(dim: MatrixDimension, pattern: InputPattern): number[][] {
  const matrix: number[][] = Array.from({ length: dim }, () => Array(dim).fill(0));
  const mid = Math.floor(dim / 2);

  for (let r = 0; r < dim; r++) {
    for (let c = 0; c < dim; c++) {
      switch (pattern) {
        case "diagonal":
          if (Math.abs(r - c) <= 1) {
            matrix[r][c] = 255;
          } else if (Math.abs(r - c) === 2) {
            matrix[r][c] = 128;
          } else {
            matrix[r][c] = 0;
          }
          break;

        case "circle": {
          const cx = (dim - 1) / 2;
          const cy = (dim - 1) / 2;
          const dist = Math.hypot(r - cx, c - cy);
          const radius = dim * 0.32;
          if (Math.abs(dist - radius) <= 0.85) {
            matrix[r][c] = 255;
          } else if (dist < radius) {
            matrix[r][c] = 160;
          } else {
            matrix[r][c] = 0;
          }
          break;
        }

        case "step":
          matrix[r][c] = c >= mid ? 255 : 32;
          break;

        case "horizontal-edge":
          matrix[r][c] = r >= mid ? 255 : 32;
          break;

        case "checkerboard":
          matrix[r][c] = (r + c) % 2 === 0 ? 240 : 24;
          break;

        case "impulse":
          if ((r === mid || r === mid - 1) && (c === mid || c === mid - 1)) {
            matrix[r][c] = 255;
          } else {
            matrix[r][c] = 0;
          }
          break;

        case "blank":
        default:
          matrix[r][c] = 0;
          break;
      }
    }
  }

  return matrix;
}

const FILTER_PRESETS: ConvFilterPreset[] = filterPresetsData as ConvFilterPreset[];

/* -------------------------------------------------------------------------- */
/* Main Component                                                             */
/* -------------------------------------------------------------------------- */

export function ConvLayerExplorer() {
  const formId = useId();

  // State: Preset & Kernel Configuration
  const [selectedFilterId, setSelectedFilterId] = useState<string>("sobel-horizontal");
  const [isCustomKernel, setIsCustomKernel] = useState<boolean>(false);
  const [customWeights, setCustomWeights] = useState<number[][]>(() => [
    [-1, 0, 1],
    [-2, 0, 2],
    [-1, 0, 1],
  ]);
  const [bias, setBias] = useState<number>(0);
  const [divisor, setDivisor] = useState<number>(1);

  // State: Input Matrix Configuration
  const [matrixDim, setMatrixDim] = useState<MatrixDimension>(8);
  const [activePattern, setActivePattern] = useState<InputPattern>("diagonal");
  const [inputMatrix, setInputMatrix] = useState<number[][]>(() =>
    generateInputMatrix(8, "diagonal")
  );

  // State: Convolution Configuration
  const [padding, setPadding] = useState<PaddingType>("valid");
  const [activation, setActivation] = useState<ActivationType>("relu");
  const [isQuantized, setIsQuantized] = useState<boolean>(false);

  // State: Stepping & Animation
  const [currentStep, setCurrentStep] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [showFullCCode, setShowFullCCode] = useState<boolean>(false);

  // Auto-play timer ref
  const playIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Active filter reference
  const activePreset = useMemo(() => {
    return (
      FILTER_PRESETS.find((f) => f.id === selectedFilterId) || FILTER_PRESETS[0]
    );
  }, [selectedFilterId]);

  // Handle Preset Selection
  const handleSelectFilter = useCallback((presetId: string) => {
    if (presetId === "custom") {
      setIsCustomKernel(true);
      return;
    }
    const found = FILTER_PRESETS.find((p) => p.id === presetId);
    if (found) {
      setSelectedFilterId(found.id);
      setIsCustomKernel(false);
      setCustomWeights(found.weights.map((row) => [...row]));
      setBias(found.bias);
      setDivisor(found.divisor > 0 ? found.divisor : 1);
      setCurrentStep(0);
    }
  }, []);

  // Reset Kernel back to preset default
  const handleResetKernel = useCallback(() => {
    if (activePreset) {
      setCustomWeights(activePreset.weights.map((row) => [...row]));
      setBias(activePreset.bias);
      setDivisor(activePreset.divisor > 0 ? activePreset.divisor : 1);
      setIsCustomKernel(false);
      setCurrentStep(0);
    }
  }, [activePreset]);

  // Update a single weight cell
  const handleWeightChange = useCallback(
    (row: number, col: number, value: number) => {
      setCustomWeights((prev) => {
        const next = prev.map((r) => [...r]);
        next[row][col] = isNaN(value) ? 0 : value;
        return next;
      });
      setIsCustomKernel(true);
    },
    []
  );

  // Handle Matrix Dimension change
  const handleDimensionChange = useCallback(
    (dim: MatrixDimension) => {
      setMatrixDim(dim);
      setInputMatrix(generateInputMatrix(dim, activePattern));
      setCurrentStep(0);
      setIsPlaying(false);
    },
    [activePattern]
  );

  // Handle Input Pattern selection
  const handleSelectPattern = useCallback(
    (pattern: InputPattern) => {
      setActivePattern(pattern);
      setInputMatrix(generateInputMatrix(matrixDim, pattern));
      setCurrentStep(0);
    },
    [matrixDim]
  );

  // Cycle pixel value on input click: 0 -> 64 -> 128 -> 192 -> 255 -> 0
  const handleCellClick = useCallback(
    (row: number, col: number) => {
      setInputMatrix((prev) => {
        const next = prev.map((r) => [...r]);
        const current = next[row][col];
        if (current === 0) next[row][col] = 128;
        else if (current <= 128) next[row][col] = 255;
        else next[row][col] = 0;
        return next;
      });
    },
    []
  );

  // Invert Input Matrix
  const handleInvertMatrix = useCallback(() => {
    setInputMatrix((prev) =>
      prev.map((row) => row.map((val) => 255 - val))
    );
  }, []);

  // Reset Everything to Initial Defaults
  const handleResetAll = useCallback(() => {
    setSelectedFilterId("sobel-horizontal");
    const defaultPreset = FILTER_PRESETS[0];
    setCustomWeights(defaultPreset.weights.map((row) => [...row]));
    setBias(defaultPreset.bias);
    setDivisor(defaultPreset.divisor > 0 ? defaultPreset.divisor : 1);
    setIsCustomKernel(false);
    setMatrixDim(8);
    setActivePattern("diagonal");
    setInputMatrix(generateInputMatrix(8, "diagonal"));
    setPadding("valid");
    setActivation("relu");
    setIsQuantized(false);
    setCurrentStep(0);
    setIsPlaying(false);
  }, []);

  /* ------------------------------------------------------------------------ */
  /* Output Matrix Dimensions & Arithmetic Computation                         */
  /* ------------------------------------------------------------------------ */

  const outputRows = useMemo(() => {
    return padding === "valid" ? matrixDim - 2 : matrixDim;
  }, [matrixDim, padding]);

  const outputCols = useMemo(() => {
    return padding === "valid" ? matrixDim - 2 : matrixDim;
  }, [matrixDim, padding]);

  const totalSteps = useMemo(() => {
    return outputRows * outputCols;
  }, [outputRows, outputCols]);

  // Compute live convolution for every output cell
  const convResults = useMemo(() => {
    const results: ConvCellResult[][] = [];
    const validDivisor = divisor === 0 ? 1 : divisor;

    // First pass: compute post-activation floating point values to find max dynamic range
    let maxAbsValue = 1;
    const rawCells: Array<{
      r: number;
      c: number;
      pairs: CellPairProduct[];
      dotProductSum: number;
      scaledSum: number;
      preActivation: number;
      postActivation: number;
    }> = [];

    for (let r = 0; r < outputRows; r++) {
      for (let c = 0; c < outputCols; c++) {
        const pairs: CellPairProduct[] = [];
        let dotProductSum = 0;

        for (let u = 0; u < 3; u++) {
          for (let v = 0; v < 3; v++) {
            let inputR: number;
            let inputC: number;

            if (padding === "valid") {
              inputR = r + u;
              inputC = c + v;
            } else {
              // Same padding with kernel centered at (r, c)
              inputR = r + u - 1;
              inputC = c + v - 1;
            }

            let inputVal = 0;
            if (
              inputR >= 0 &&
              inputR < matrixDim &&
              inputC >= 0 &&
              inputC < matrixDim
            ) {
              inputVal = inputMatrix[inputR][inputC];
            }

            const kernelVal = customWeights[u]?.[v] ?? 0;
            const product = inputVal * kernelVal;
            dotProductSum += product;

            pairs.push({
              u,
              v,
              inputR,
              inputC,
              inputVal,
              kernelVal,
              product,
            });
          }
        }

        const scaledSum = dotProductSum / validDivisor;
        const preActivation = scaledSum + bias;
        const postActivation =
          activation === "relu" ? Math.max(0, preActivation) : preActivation;

        if (Math.abs(postActivation) > maxAbsValue) {
          maxAbsValue = Math.abs(postActivation);
        }

        rawCells.push({
          r,
          c,
          pairs,
          dotProductSum,
          scaledSum,
          preActivation,
          postActivation,
        });
      }
    }

    // Dynamic INT8 symmetric scale factor: maps [-maxAbsValue, maxAbsValue] to [-128, 127]
    const scaleFactor = Math.max(maxAbsValue / 127, 0.0001);
    const zeroPoint = 0;

    // Second pass: compute INT8 quantization
    let idx = 0;
    for (let r = 0; r < outputRows; r++) {
      const rowArr: ConvCellResult[] = [];
      for (let c = 0; c < outputCols; c++) {
        const item = rawCells[idx++];
        const roundedInt = Math.round(item.postActivation / scaleFactor) + zeroPoint;
        const clampedInt8 = Math.max(-128, Math.min(127, roundedInt));
        const dequantizedVal = (clampedInt8 - zeroPoint) * scaleFactor;
        const quantError = Math.abs(item.postActivation - dequantizedVal);

        rowArr.push({
          ...item,
          quantizedInt8: clampedInt8,
          scaleFactor,
          zeroPoint,
          dequantizedVal,
          quantError,
        });
      }
      results.push(rowArr);
    }

    return results;
  }, [
    outputRows,
    outputCols,
    padding,
    matrixDim,
    inputMatrix,
    customWeights,
    divisor,
    bias,
    activation,
  ]);

  // Current active step coordinates
  const currentCoord = useMemo(() => {
    const safeStep = Math.min(Math.max(0, currentStep), totalSteps - 1);
    const r = Math.floor(safeStep / outputCols);
    const c = safeStep % outputCols;
    return { r, c };
  }, [currentStep, outputCols, totalSteps]);

  // Current active cell result
  const currentCellResult = useMemo(() => {
    const { r, c } = currentCoord;
    return convResults[r]?.[c] || convResults[0]?.[0];
  }, [convResults, currentCoord]);

  // Auto-play interval handling
  useEffect(() => {
    if (isPlaying) {
      playIntervalRef.current = setInterval(() => {
        setCurrentStep((prev) => (prev + 1) % totalSteps);
      }, 550);
    } else {
      if (playIntervalRef.current) {
        clearInterval(playIntervalRef.current);
        playIntervalRef.current = null;
      }
    }

    return () => {
      if (playIntervalRef.current) {
        clearInterval(playIntervalRef.current);
      }
    };
  }, [isPlaying, totalSteps]);

  // Step button handlers
  const handleStepForward = useCallback(() => {
    setIsPlaying(false);
    setCurrentStep((prev) => (prev + 1) % totalSteps);
  }, [totalSteps]);

  const handleStepBackward = useCallback(() => {
    setIsPlaying(false);
    setCurrentStep((prev) => (prev - 1 + totalSteps) % totalSteps);
  }, [totalSteps]);

  const handleTogglePlay = useCallback(() => {
    setIsPlaying((prev) => !prev);
  }, []);

  const handleResetStep = useCallback(() => {
    setIsPlaying(false);
    setCurrentStep(0);
  }, []);

  /* ------------------------------------------------------------------------ */
  /* CMSIS-NN ARM C Code Generator                                             */
  /* ------------------------------------------------------------------------ */

  const formattedWeightsC = useMemo(() => {
    const flat = customWeights.flat();
    return flat.map((w) => String(w).padStart(3, " ")).join(", ");
  }, [customWeights]);

  const cmsisNnCompactCode = useMemo(() => {
    const actMin = activation === "relu" ? 0 : -128;
    const padVal = padding === "same" ? 1 : 0;
    const outDimR = outputRows;
    const outDimC = outputCols;

    return `// ARM CMSIS-NN arm_convolve_s8() Call
// Target: ARM Cortex-M4/M7/M55/M85 | Filter: ${activePreset?.name || "Custom 3x3"}
const q7_t conv_weights[9] = { ${formattedWeightsC} };
const int32_t conv_bias[1] = { ${bias} };

const cmsis_nn_conv_params conv_params = {
    .input_offset = 0,
    .output_offset = 0,
    .stride = {1, 1},
    .padding = {${padVal}, ${padVal}}, // ${padding.toUpperCase()} padding
    .dilation = {1, 1},
    .activation = {
        .min = ${actMin},  // ${activation === "relu" ? "ReLU clamp lower bound" : "Linear lower bound"}
        .max = 127  // INT8 clamp upper bound
    }
};

const cmsis_nn_per_channel_quant_params quant_params = {
    .multiplier = (int32_t*)&conv_multiplier,
    .shift = (int32_t*)&conv_shift
};

const cmsis_nn_dims input_dims  = {1, ${matrixDim}, ${matrixDim}, 1};
const cmsis_nn_dims filter_dims = {1, 3, 3, 1};
const cmsis_nn_dims bias_dims   = {1, 1, 1, 1};
const cmsis_nn_dims output_dims = {1, ${outDimR}, ${outDimC}, 1};

arm_cmsis_nn_status status = arm_convolve_s8(
    &ctx,
    &conv_params,
    &quant_params,
    &input_dims,
    input_tensor,
    &filter_dims,
    conv_weights,
    &bias_dims,
    conv_bias,
    &output_dims,
    output_tensor
);`;
  }, [
    activation,
    padding,
    outputRows,
    outputCols,
    activePreset,
    formattedWeightsC,
    bias,
    matrixDim,
  ]);

  const cmsisNnFullCode = useMemo(() => {
    const actMin = activation === "relu" ? 0 : -128;
    const padVal = padding === "same" ? 1 : 0;
    const outDimR = outputRows;
    const outDimC = outputCols;

    return `// ============================================================================
// Production ARM CMSIS-NN Conv2D Execution Module for Cortex-M Firmware
// Filter: ${activePreset?.name || "Custom 3x3"} | Divisor: ${divisor} | Bias: ${bias}
// Input: ${matrixDim}x${matrixDim}x1 | Output: ${outDimR}x${outDimC}x1 | Mode: ${activation.toUpperCase()}
// ============================================================================

#include "arm_nnfunctions.h"
#include "arm_nnsupportfunctions.h"

#define CONV_IN_DIM     ${matrixDim}
#define CONV_KERNEL_DIM 3
#define CONV_OUT_DIM_R  ${outDimR}
#define CONV_OUT_DIM_C  ${outDimC}

// Quantized 3x3 Filter Weights (Row-major)
static const q7_t g_filter_weights[9] = {
    ${formattedWeightsC}
};

// 32-bit Quantized Channel Bias
static const int32_t g_conv_bias[1] = { ${bias} };

// Channel quantization scale parameters
static int32_t g_quant_multiplier[1] = { 1073741824 }; // Fixed-point scale factor
static int32_t g_quant_shift[1]      = { -1 };

/**
 * Execute 2D Convolution on INT8 sensor tensor
 * @param[in]  p_ctx         CMSIS-NN scratch memory buffer context
 * @param[in]  p_input       Pointer to [${matrixDim} x ${matrixDim}] INT8 image matrix
 * @param[out] p_output      Pointer to [${outDimR} x ${outDimC}] INT8 activation map
 * @return     ARM_CMSIS_NN_SUCCESS on valid inference execution
 */
arm_cmsis_nn_status run_cnn_feature_extraction(
    cmsis_nn_context *p_ctx,
    const q7_t *p_input,
    q7_t *p_output
) {
    // 1. Configure Convolutional Kernel Hyperparameters
    const cmsis_nn_conv_params conv_params = {
        .input_offset = 0,
        .output_offset = 0,
        .stride = {1, 1},
        .padding = {${padVal}, ${padVal}},
        .dilation = {1, 1},
        .activation = {
            .min = ${actMin},
            .max = 127
        }
    };

    // 2. Configure Per-Channel Quantization Multipliers
    const cmsis_nn_per_channel_quant_params quant_params = {
        .multiplier = g_quant_multiplier,
        .shift = g_quant_shift
    };

    // 3. Define Tensor Dimension Geometries (Batch, Height, Width, Channels)
    const cmsis_nn_dims input_dims  = {1, CONV_IN_DIM, CONV_IN_DIM, 1};
    const cmsis_nn_dims filter_dims = {1, CONV_KERNEL_DIM, CONV_KERNEL_DIM, 1};
    const cmsis_nn_dims bias_dims   = {1, 1, 1, 1};
    const cmsis_nn_dims output_dims = {1, CONV_OUT_DIM_R, CONV_OUT_DIM_C, 1};

    // 4. Invoke Optimized CMSIS-NN SIMD Kernel
    return arm_convolve_s8(
        p_ctx,
        &conv_params,
        &quant_params,
        &input_dims,
        p_input,
        &filter_dims,
        g_filter_weights,
        &bias_dims,
        g_conv_bias,
        &output_dims,
        p_output
    );
}`;
  }, [
    activePreset,
    divisor,
    bias,
    matrixDim,
    outputRows,
    outputCols,
    activation,
    formattedWeightsC,
    padding,
  ]);

  /* ------------------------------------------------------------------------ */
  /* Receptive Field Calculation Helpers                                       */
  /* ------------------------------------------------------------------------ */

  const isCellInReceptiveField = useCallback(
    (r: number, c: number) => {
      const activeR = currentCoord.r;
      const activeC = currentCoord.c;

      if (padding === "valid") {
        return (
          r >= activeR &&
          r <= activeR + 2 &&
          c >= activeC &&
          c <= activeC + 2
        );
      } else {
        // Same padding: kernel center is at (activeR, activeC)
        return (
          r >= activeR - 1 &&
          r <= activeR + 1 &&
          c >= activeC - 1 &&
          c <= activeC + 1
        );
      }
    },
    [currentCoord, padding]
  );

  return (
    <div className="w-full space-y-8">
      {/* ── Section Header ───────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="font-mono text-xs text-accent">04 cnn convolution</span>
            <span className="font-mono text-xs text-muted">
              / 2d kernel activation &amp; feature map visualizer
            </span>
          </div>
          <h2 className="font-display text-ink text-2xl sm:text-3xl font-normal">
            2D Convolution layer kernel activation &amp; feature map visualizer
          </h2>
          <p className="text-muted text-sm max-w-[var(--measure)] mt-2 leading-relaxed">
            Step through the mathematical mechanics of 2D convolutional neural network (CNN)
            feature extraction on resource-constrained microcontrollers. Slide a 3×3 filter kernel
            across an input pixel matrix, compute element-wise dot products, evaluate ReLU activations,
            simulate INT8 integer scaling, and inspect generated ARM CMSIS-NN C firmware calls.
          </p>
        </div>

        {/* Global Reset */}
        <div className="shrink-0 flex items-center gap-2">
          <button
            type="button"
            onClick={handleResetAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono text-muted hover:text-ink bg-surface border border-border hover:border-accent rounded-[var(--radius-control)] transition-all cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <svg
              aria-hidden="true"
              className="w-3.5 h-3.5"
              viewBox="0 0 16 16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path
                d="M2.5 8a5.5 5.5 0 1 0 1.6-3.9L2 6M2 2v4h4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Reset workbench
          </button>
        </div>
      </div>

      {/* ── Step 1: Preset Kernel Selector & Configuration Toolbar ────── */}
      <section aria-labelledby={`${formId}-controls-heading`} className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3
              id={`${formId}-controls-heading`}
              className="text-base font-medium text-ink flex items-center gap-2"
            >
              <span className="font-mono text-xs text-accent">1.</span>
              Preset kernel &amp; convolution configuration
            </h3>
            <p className="text-xs text-muted">
              Select standard computer vision feature detectors or customize your own 3×3 matrix.
            </p>
          </div>
          <span className="text-xs font-mono text-muted">
            Kernel:{" "}
            <strong className="text-ink">
              {isCustomKernel ? "Custom 3×3 Matrix" : activePreset.name}
            </strong>
          </span>
        </div>

        {/* Kernel Preset Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {FILTER_PRESETS.map((preset) => {
            const isSelected = !isCustomKernel && selectedFilterId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectFilter(preset.id)}
                aria-pressed={isSelected}
                className={[
                  "text-left p-3.5 rounded-[var(--radius-panel)] border transition-all duration-[var(--dur-fast)] cursor-pointer flex flex-col justify-between",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                  isSelected
                    ? "bg-surface border-accent shadow-sm"
                    : "bg-surface/60 border-border hover:border-accent/60 hover:bg-surface",
                ].join(" ")}
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="font-mono text-[10px] text-accent font-medium uppercase tracking-wider">
                      {preset.category}
                    </span>
                    {isSelected && (
                      <span className="font-mono text-[9px] uppercase px-1.5 py-0.2 rounded-[var(--radius-control)] bg-accent-dim text-ink border border-accent/40">
                        Active
                      </span>
                    )}
                  </div>
                  <h4 className="text-sm font-medium text-ink leading-snug">
                    {preset.name}
                  </h4>
                  <p className="text-xs text-muted mt-1 line-clamp-2 leading-relaxed">
                    {preset.description}
                  </p>
                </div>
              </button>
            );
          })}

          {/* Custom Kernel Card */}
          <button
            type="button"
            onClick={() => handleSelectFilter("custom")}
            aria-pressed={isCustomKernel}
            className={[
              "text-left p-3.5 rounded-[var(--radius-panel)] border transition-all duration-[var(--dur-fast)] cursor-pointer flex flex-col justify-between",
              "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
              isCustomKernel
                ? "bg-surface border-accent shadow-sm"
                : "bg-surface/60 border-border hover:border-accent/60 hover:bg-surface",
            ].join(" ")}
          >
            <div>
              <div className="flex items-center justify-between gap-1 mb-1">
                <span className="font-mono text-[10px] text-accent font-medium uppercase tracking-wider">
                  User Defined
                </span>
                {isCustomKernel && (
                  <span className="font-mono text-[9px] uppercase px-1.5 py-0.2 rounded-[var(--radius-control)] bg-accent-dim text-ink border border-accent/40">
                    Active
                  </span>
                )}
              </div>
              <h4 className="text-sm font-medium text-ink leading-snug">
                Editable Custom 3×3 Matrix
              </h4>
              <p className="text-xs text-muted mt-1 line-clamp-2 leading-relaxed">
                Tweak weights, bias offset, and divisor directly in the center panel grid.
              </p>
            </div>
          </button>
        </div>

        {/* Global Hyperparameter Options Bar */}
        <div className="p-4 rounded-[var(--radius-panel)] bg-surface border border-border flex flex-wrap items-center justify-between gap-4">
          {/* Dimension Selector */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-muted">Input size:</span>
            <div className="inline-flex rounded-[var(--radius-control)] border border-border bg-bg p-0.5">
              <button
                type="button"
                onClick={() => handleDimensionChange(8)}
                aria-pressed={matrixDim === 8}
                className={[
                  "px-2.5 py-1 text-xs font-mono rounded-[var(--radius-control)] transition-all cursor-pointer",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
                  matrixDim === 8
                    ? "bg-accent-dim text-ink font-semibold border border-accent/50"
                    : "text-muted hover:text-ink",
                ].join(" ")}
              >
                8×8
              </button>
              <button
                type="button"
                onClick={() => handleDimensionChange(12)}
                aria-pressed={matrixDim === 12}
                className={[
                  "px-2.5 py-1 text-xs font-mono rounded-[var(--radius-control)] transition-all cursor-pointer",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
                  matrixDim === 12
                    ? "bg-accent-dim text-ink font-semibold border border-accent/50"
                    : "text-muted hover:text-ink",
                ].join(" ")}
              >
                12×12
              </button>
            </div>
          </div>

          {/* Padding Mode */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-muted">Padding:</span>
            <div className="inline-flex rounded-[var(--radius-control)] border border-border bg-bg p-0.5">
              <button
                type="button"
                onClick={() => {
                  setPadding("valid");
                  setCurrentStep(0);
                }}
                aria-pressed={padding === "valid"}
                className={[
                  "px-2.5 py-1 text-xs font-mono rounded-[var(--radius-control)] transition-all cursor-pointer",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
                  padding === "valid"
                    ? "bg-accent-dim text-ink font-semibold border border-accent/50"
                    : "text-muted hover:text-ink",
                ].join(" ")}
              >
                Valid (No pad)
              </button>
              <button
                type="button"
                onClick={() => {
                  setPadding("same");
                  setCurrentStep(0);
                }}
                aria-pressed={padding === "same"}
                className={[
                  "px-2.5 py-1 text-xs font-mono rounded-[var(--radius-control)] transition-all cursor-pointer",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
                  padding === "same"
                    ? "bg-accent-dim text-ink font-semibold border border-accent/50"
                    : "text-muted hover:text-ink",
                ].join(" ")}
              >
                Same (Padded)
              </button>
            </div>
          </div>

          {/* Activation Function Toggle */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-muted">Activation:</span>
            <div className="inline-flex rounded-[var(--radius-control)] border border-border bg-bg p-0.5">
              <button
                type="button"
                onClick={() => setActivation("relu")}
                aria-pressed={activation === "relu"}
                className={[
                  "px-2.5 py-1 text-xs font-mono rounded-[var(--radius-control)] transition-all cursor-pointer",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
                  activation === "relu"
                    ? "bg-accent-dim text-ink font-semibold border border-accent/50"
                    : "text-muted hover:text-ink",
                ].join(" ")}
              >
                ReLU [max(0, x)]
              </button>
              <button
                type="button"
                onClick={() => setActivation("linear")}
                aria-pressed={activation === "linear"}
                className={[
                  "px-2.5 py-1 text-xs font-mono rounded-[var(--radius-control)] transition-all cursor-pointer",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
                  activation === "linear"
                    ? "bg-accent-dim text-ink font-semibold border border-accent/50"
                    : "text-muted hover:text-ink",
                ].join(" ")}
              >
                Linear (Raw)
              </button>
            </div>
          </div>

          {/* INT8 Quantization Simulator Toggle */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-muted">Precision:</span>
            <button
              type="button"
              onClick={() => setIsQuantized((prev) => !prev)}
              aria-pressed={isQuantized}
              className={[
                "inline-flex items-center gap-1.5 px-3 py-1 text-xs font-mono rounded-[var(--radius-control)] border transition-all cursor-pointer",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
                isQuantized
                  ? "bg-accent-dim text-ink font-semibold border-accent"
                  : "bg-bg text-muted border-border hover:text-ink",
              ].join(" ")}
            >
              <span
                className={[
                  "w-2 h-2 rounded-full",
                  isQuantized ? "bg-accent" : "bg-muted/40",
                ].join(" ")}
              />
              {isQuantized ? "INT8 Quantized [−128, 127]" : "FP32 Float Mode"}
            </button>
          </div>
        </div>
      </section>

      {/* ── Step 2: Interactive 2D Matrix Grid (Input vs Kernel vs Output) ── */}
      <section aria-labelledby={`${formId}-grid-heading`} className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3
              id={`${formId}-grid-heading`}
              className="text-base font-medium text-ink flex items-center gap-2"
            >
              <span className="font-mono text-xs text-accent">2.</span>
              Interactive 2D matrix workbench
            </h3>
            <p className="text-xs text-muted">
              Left: Input image frame. Center: 3×3 sliding kernel filter. Right: Output feature activation map.
            </p>
          </div>

          {/* Stepping coordinate tracker */}
          <div className="font-mono text-xs text-muted flex items-center gap-3">
            <span>
              Receptive field:{" "}
              <strong className="text-ink">
                [{currentCoord.r}..{currentCoord.r + 2}, {currentCoord.c}..{currentCoord.c + 2}]
              </strong>
            </span>
            <span className="text-border">|</span>
            <span>
              Active output cell:{" "}
              <strong className="text-accent">
                Output({currentCoord.r}, {currentCoord.c})
              </strong>
            </span>
          </div>
        </div>

        {/* 3-Column Visual Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* ───────────────────────────────────────────────────────────── */}
          {/* Left Panel: Input Matrix Frame                                */}
          {/* ───────────────────────────────────────────────────────────── */}
          <div className="lg:col-span-5 p-4 rounded-[var(--radius-panel)] bg-surface border border-border flex flex-col justify-between h-full space-y-4">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-medium text-ink">Input Frame</h4>
                  <span className="font-mono text-xs text-accent">
                    {matrixDim}×{matrixDim}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleInvertMatrix}
                  className="px-2 py-0.5 text-[11px] font-mono text-muted hover:text-ink border border-border hover:border-accent rounded-[var(--radius-control)] bg-bg cursor-pointer transition-colors"
                >
                  Invert
                </button>
              </div>

              {/* Preset Pattern Selector Pills */}
              <div className="flex flex-wrap gap-1.5 mb-4">
                {(
                  [
                    { id: "diagonal", label: "Diagonal" },
                    { id: "circle", label: "Circle" },
                    { id: "step", label: "Step Function" },
                    { id: "horizontal-edge", label: "Horiz. Edge" },
                    { id: "checkerboard", label: "Checker" },
                    { id: "impulse", label: "Impulse" },
                    { id: "blank", label: "Blank" },
                  ] as const
                ).map((pat) => (
                  <button
                    key={pat.id}
                    type="button"
                    onClick={() => handleSelectPattern(pat.id)}
                    aria-pressed={activePattern === pat.id}
                    className={[
                      "px-2 py-0.5 text-[11px] font-mono rounded-[var(--radius-control)] border transition-all cursor-pointer",
                      "focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
                      activePattern === pat.id
                        ? "bg-accent-dim text-ink border-accent/60"
                        : "bg-bg text-muted border-border hover:text-ink",
                    ].join(" ")}
                  >
                    {pat.label}
                  </button>
                ))}
              </div>

              {/* The Input 2D Matrix Grid */}
              <div className="w-full flex justify-center">
                <div
                  className="grid gap-1 p-2 bg-bg rounded-[var(--radius-panel)] border border-border select-none max-w-full overflow-x-auto"
                  style={{
                    gridTemplateColumns: `repeat(${matrixDim}, minmax(0, 1fr))`,
                    width: matrixDim === 8 ? "320px" : "380px",
                  }}
                  role="group"
                  aria-label={`Input matrix of size ${matrixDim} by ${matrixDim}`}
                >
                  {inputMatrix.map((row, r) =>
                    row.map((val, c) => {
                      const inReceptiveField = isCellInReceptiveField(r, c);
                      return (
                        <button
                          key={`in-${r}-${c}`}
                          type="button"
                          onClick={() => handleCellClick(r, c)}
                          aria-label={`Input cell at row ${r}, column ${c}, value ${val}. ${
                            inReceptiveField ? "In active receptive field." : ""
                          } Click to cycle value.`}
                          className={[
                            "relative aspect-square flex items-center justify-center rounded-[var(--radius-control)] border transition-all cursor-pointer",
                            "focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
                            inReceptiveField
                              ? "bg-accent-dim border-accent ring-1 ring-accent z-10"
                              : "border-border/80 bg-surface/80 hover:border-accent/50",
                          ].join(" ")}
                        >
                          {/* Visual Brightness Fill */}
                          <div
                            className="absolute inset-0 rounded-[var(--radius-control)] pointer-events-none transition-opacity"
                            style={{
                              backgroundColor: inReceptiveField ? "var(--accent)" : "var(--ink)",
                              opacity: (val / 255) * (inReceptiveField ? 0.35 : 0.22),
                            }}
                          />
                          <span
                            className={[
                              "relative font-mono font-medium z-10 leading-none",
                              matrixDim === 8 ? "text-[10px] sm:text-xs" : "text-[8px] sm:text-[9px]",
                              inReceptiveField ? "text-ink font-bold" : "text-ink/80",
                            ].join(" ")}
                          >
                            {val}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            <div className="text-[11px] font-mono text-muted flex items-center justify-between border-t border-border pt-3">
              <span>Tip: Click any cell to cycle value (0 → 128 → 255)</span>
              <span className="text-accent flex items-center gap-1">
                <span className="inline-block w-2.5 h-2.5 rounded-[1px] bg-accent-dim border border-accent" />
                Receptive Field
              </span>
            </div>
          </div>

          {/* ───────────────────────────────────────────────────────────── */}
          {/* Center Panel: 3×3 Kernel Matrix                               */}
          {/* ───────────────────────────────────────────────────────────── */}
          <div className="lg:col-span-3 p-4 rounded-[var(--radius-panel)] bg-surface border border-border flex flex-col justify-between h-full space-y-4">
            <div>
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-medium text-ink">3×3 Filter Kernel</h4>
                  <span className="font-mono text-xs text-accent">K(u, v)</span>
                </div>
                <button
                  type="button"
                  onClick={handleResetKernel}
                  className="px-2 py-0.5 text-[11px] font-mono text-muted hover:text-ink border border-border hover:border-accent rounded-[var(--radius-control)] bg-bg cursor-pointer transition-colors"
                >
                  Reset
                </button>
              </div>

              <p className="text-xs text-muted mb-4 leading-relaxed">
                {isCustomKernel ? "Custom user weights" : activePreset.description}
              </p>

              {/* 3x3 Configurable Weight Inputs */}
              <div className="w-full flex justify-center mb-4">
                <div
                  className="grid grid-cols-3 gap-1.5 p-2 bg-bg rounded-[var(--radius-panel)] border border-border"
                  style={{ width: "200px" }}
                  role="group"
                  aria-label="3x3 kernel weight configuration"
                >
                  {customWeights.map((row, u) =>
                    row.map((wVal, v) => (
                      <div
                        key={`w-${u}-${v}`}
                        className="flex flex-col items-center justify-center p-1 bg-surface rounded-[var(--radius-control)] border border-border focus-within:border-accent"
                      >
                        <label
                          htmlFor={`${formId}-w-${u}-${v}`}
                          className="font-mono text-[9px] text-muted leading-none mb-0.5"
                        >
                          [{u},{v}]
                        </label>
                        <input
                          id={`${formId}-w-${u}-${v}`}
                          type="number"
                          step="1"
                          value={wVal}
                          onChange={(e) =>
                            handleWeightChange(u, v, parseFloat(e.target.value))
                          }
                          aria-label={`Kernel weight at row ${u}, column ${v}`}
                          className="w-full text-center font-mono text-xs font-semibold text-ink bg-transparent border-0 focus:outline-none focus:ring-0 p-0"
                        />
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Bias and Divisor Controls */}
              <div className="space-y-3 bg-bg p-3 rounded-[var(--radius-panel)] border border-border">
                <div className="flex items-center justify-between gap-3">
                  <label htmlFor={`${formId}-bias`} className="text-xs font-mono text-muted">
                    Bias offset (b):
                  </label>
                  <input
                    id={`${formId}-bias`}
                    type="number"
                    step="1"
                    value={bias}
                    onChange={(e) => {
                      setBias(parseFloat(e.target.value) || 0);
                      setIsCustomKernel(true);
                    }}
                    className="w-16 px-2 py-1 text-right font-mono text-xs text-ink bg-surface border border-border rounded-[var(--radius-control)] focus:border-accent focus:outline-none"
                  />
                </div>

                <div className="flex items-center justify-between gap-3">
                  <label htmlFor={`${formId}-divisor`} className="text-xs font-mono text-muted">
                    Divisor scale (d):
                  </label>
                  <input
                    id={`${formId}-divisor`}
                    type="number"
                    min="1"
                    step="1"
                    value={divisor}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setDivisor(isNaN(val) || val <= 0 ? 1 : val);
                      setIsCustomKernel(true);
                    }}
                    className="w-16 px-2 py-1 text-right font-mono text-xs text-ink bg-surface border border-border rounded-[var(--radius-control)] focus:border-accent focus:outline-none"
                  />
                </div>
              </div>
            </div>

            <div className="text-[11px] font-mono text-muted border-t border-border pt-3">
              Equation:{" "}
              <span className="text-ink">
                (∑ I·K)/{divisor} + {bias}
              </span>
            </div>
          </div>

          {/* ───────────────────────────────────────────────────────────── */}
          {/* Right Panel: Output Feature Map                               */}
          {/* ───────────────────────────────────────────────────────────── */}
          <div className="lg:col-span-4 p-4 rounded-[var(--radius-panel)] bg-surface border border-border flex flex-col justify-between h-full space-y-4">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <h4 className="text-sm font-medium text-ink">Output Feature Map</h4>
                  <span className="font-mono text-xs text-accent">
                    {outputRows}×{outputCols}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-muted">
                  {isQuantized ? "INT8 [−128..127]" : "Float Activation"}
                </span>
              </div>

              <p className="text-xs text-muted mb-4 leading-relaxed">
                Click any cell to jump the receptive field and inspect its exact arithmetic pipeline.
              </p>

              {/* The Output 2D Matrix Grid */}
              <div className="w-full flex justify-center">
                <div
                  className="grid gap-1 p-2 bg-bg rounded-[var(--radius-panel)] border border-border select-none max-w-full overflow-x-auto"
                  style={{
                    gridTemplateColumns: `repeat(${outputCols}, minmax(0, 1fr))`,
                    width: outputCols === 6 ? "270px" : "340px",
                  }}
                  role="group"
                  aria-label={`Output feature map of size ${outputRows} by ${outputCols}`}
                >
                  {convResults.map((row, r) =>
                    row.map((cellRes, c) => {
                      const isCurrent =
                        r === currentCoord.r && c === currentCoord.c;
                      const displayVal = isQuantized
                        ? cellRes.quantizedInt8
                        : Math.round(cellRes.postActivation);

                      // Visual intensity calculation
                      const normVal = Math.min(
                        1,
                        Math.max(0, cellRes.postActivation / 255)
                      );

                      return (
                        <button
                          key={`out-${r}-${c}`}
                          type="button"
                          onClick={() => {
                            setIsPlaying(false);
                            setCurrentStep(r * outputCols + c);
                          }}
                          aria-label={`Output cell at row ${r}, column ${c}, value ${displayVal}. ${
                            isCurrent ? "Currently active cell." : ""
                          }`}
                          aria-pressed={isCurrent}
                          className={[
                            "relative aspect-square flex items-center justify-center rounded-[var(--radius-control)] border transition-all cursor-pointer",
                            "focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
                            isCurrent
                              ? "bg-accent-dim border-accent ring-2 ring-accent z-20 font-bold"
                              : "border-border/80 bg-surface/80 hover:border-accent/60",
                          ].join(" ")}
                        >
                          {/* Visual Activation Heat Overlay */}
                          <div
                            className="absolute inset-0 rounded-[var(--radius-control)] pointer-events-none transition-opacity"
                            style={{
                              backgroundColor: isCurrent ? "var(--accent)" : "var(--ink)",
                              opacity: normVal * (isCurrent ? 0.35 : 0.2),
                            }}
                          />
                          <span
                            className={[
                              "relative font-mono z-10 leading-none",
                              outputCols === 6 ? "text-[10px] sm:text-xs" : "text-[8px] sm:text-[9px]",
                              isCurrent ? "text-ink font-bold" : "text-ink/80",
                            ].join(" ")}
                          >
                            {displayVal}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>
            </div>

            <div className="text-[11px] font-mono text-muted flex items-center justify-between border-t border-border pt-3">
              <span>
                Selected:{" "}
                <strong className="text-accent">
                  ({currentCoord.r}, {currentCoord.c})
                </strong>
              </span>
              <span>
                Val:{" "}
                <strong className="text-ink">
                  {isQuantized
                    ? currentCellResult?.quantizedInt8
                    : currentCellResult?.postActivation.toFixed(1)}
                </strong>
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Step 3: Step-by-Step Convolution Slider & Auto-Play Bar ────── */}
      <section aria-labelledby={`${formId}-slider-heading`} className="space-y-4">
        <div className="p-4 rounded-[var(--radius-panel)] bg-surface border border-border space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3
                id={`${formId}-slider-heading`}
                className="text-sm font-medium text-ink flex items-center gap-2"
              >
                <span className="font-mono text-xs text-accent">3.</span>
                Convolution step slider &amp; auto-play controller
              </h3>
              <p className="text-xs text-muted">
                Step through each receptive field location across the 2D matrix.
              </p>
            </div>

            {/* Stepper Control Buttons */}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleResetStep}
                aria-label="Reset to step 1"
                className="p-1.5 text-muted hover:text-ink bg-bg border border-border hover:border-accent rounded-[var(--radius-control)] transition-all cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              >
                <svg
                  aria-hidden="true"
                  className="w-4 h-4"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <path d="M3 3v10M13 3L6 8l7 5V3z" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>

              <button
                type="button"
                onClick={handleStepBackward}
                aria-label="Step backward"
                className="p-1.5 text-muted hover:text-ink bg-bg border border-border hover:border-accent rounded-[var(--radius-control)] transition-all cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              >
                <svg
                  aria-hidden="true"
                  className="w-4 h-4"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <path d="M10 12L5 8l5-4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>

              <button
                type="button"
                onClick={handleTogglePlay}
                aria-label={isPlaying ? "Pause auto-play" : "Start auto-play"}
                className={[
                  "inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-mono rounded-[var(--radius-control)] border transition-all cursor-pointer",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
                  isPlaying
                    ? "bg-accent text-bg font-bold border-accent"
                    : "bg-bg text-ink border-border hover:border-accent",
                ].join(" ")}
              >
                {isPlaying ? (
                  <>
                    <svg
                      aria-hidden="true"
                      className="w-3.5 h-3.5"
                      viewBox="0 0 16 16"
                      fill="currentColor"
                    >
                      <rect x="4" y="3" width="3" height="10" rx="1" />
                      <rect x="9" y="3" width="3" height="10" rx="1" />
                    </svg>
                    Pause
                  </>
                ) : (
                  <>
                    <svg
                      aria-hidden="true"
                      className="w-3.5 h-3.5"
                      viewBox="0 0 16 16"
                      fill="currentColor"
                    >
                      <path d="M4.5 3.5v9l8-4.5-8-4.5z" />
                    </svg>
                    Auto-Play
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={handleStepForward}
                aria-label="Step forward"
                className="p-1.5 text-muted hover:text-ink bg-bg border border-border hover:border-accent rounded-[var(--radius-control)] transition-all cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              >
                <svg
                  aria-hidden="true"
                  className="w-4 h-4"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                >
                  <path d="M6 4l5 4-5 4" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>
          </div>

          {/* Range Slider */}
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs font-mono text-muted">
              <span>Step 1 (0, 0)</span>
              <span className="text-accent font-semibold">
                Step {currentStep + 1} of {totalSteps}
              </span>
              <span>
                Step {totalSteps} ({outputRows - 1}, {outputCols - 1})
              </span>
            </div>
            <input
              type="range"
              min="0"
              max={totalSteps - 1}
              value={currentStep}
              onChange={(e) => {
                setIsPlaying(false);
                setCurrentStep(parseInt(e.target.value, 10));
              }}
              aria-label="Convolution step slider"
              className="w-full accent-accent bg-border h-1.5 rounded-lg appearance-none cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            />
          </div>
        </div>
      </section>

      {/* ── Step 4: Step-by-Step Arithmetic Equation & Computation Pipeline ── */}
      <section aria-labelledby={`${formId}-arithmetic-heading`} className="space-y-4">
        <div className="p-5 rounded-[var(--radius-panel)] bg-surface border border-border space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border pb-4">
            <div>
              <h3
                id={`${formId}-arithmetic-heading`}
                className="text-base font-medium text-ink flex items-center gap-2"
              >
                <span className="font-mono text-xs text-accent">4.</span>
                Arithmetic calculation at Output({currentCoord.r}, {currentCoord.c})
              </h3>
              <p className="text-xs text-muted">
                Mathematical evaluation of the 3×3 element-wise dot product, bias addition, activation, and quantization.
              </p>
            </div>

            <div className="font-mono text-xs text-muted">
              Step <strong className="text-ink">{currentStep + 1}</strong> / {totalSteps}
            </div>
          </div>

          {/* Mathematical Formula Banner */}
          <div
            tabIndex={0}
            role="region"
            aria-label="Convolution mathematical formula"
            className="p-3.5 rounded-[var(--radius-control)] bg-bg border border-border overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <div className="font-mono text-xs sm:text-sm text-ink leading-relaxed">
              <span className="text-muted">Equation: </span>
              <span className="text-accent font-bold">
                Output({currentCoord.r}, {currentCoord.c})
              </span>{" "}
              ={" "}
              <span className="text-status-warning">
                {activation === "relu" ? "ReLU" : "Linear"}
              </span>
              ( (
              <span className="text-ink font-semibold">
                ∑<sub>u=0..2, v=0..2</sub> I({currentCoord.r}+u, {currentCoord.c}+v) · K(u, v)
              </span>
              ) / {divisor} + {bias} )
            </div>
          </div>

          {/* 3x3 Element-wise Dot Product Multiplication Breakdown Grid */}
          <div className="space-y-2">
            <h4 className="text-xs font-mono text-muted uppercase tracking-wider">
              Element-wise multiplication breakdown (9 Receptive Field Pairs)
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {currentCellResult?.pairs.map((pair) => (
                <div
                  key={`pair-${pair.u}-${pair.v}`}
                  className="p-2.5 rounded-[var(--radius-control)] bg-bg border border-border flex items-center justify-between gap-2 text-xs font-mono"
                >
                  <div className="flex items-center gap-1.5 text-muted">
                    <span className="text-accent font-semibold">
                      [{pair.u},{pair.v}]
                    </span>
                    <span>
                      I({pair.inputR},{pair.inputC})·K
                    </span>
                  </div>
                  <div className="text-ink font-medium">
                    <span>{pair.inputVal}</span>
                    <span className="text-muted mx-1">×</span>
                    <span className={pair.kernelVal < 0 ? "text-status-danger" : "text-ink"}>
                      {pair.kernelVal}
                    </span>
                    <span className="text-muted mx-1">=</span>
                    <strong
                      className={
                        pair.product < 0
                          ? "text-status-danger"
                          : pair.product > 0
                          ? "text-accent"
                          : "text-muted"
                      }
                    >
                      {pair.product}
                    </strong>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Step-by-Step Arithmetic Calculation Pipeline */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
            {/* Stage 1: Sum */}
            <div className="p-3 bg-bg rounded-[var(--radius-control)] border border-border space-y-1">
              <span className="text-[10px] font-mono text-muted uppercase tracking-wider block">
                1. Dot Product Sum (∑ I·K)
              </span>
              <div className="font-mono text-base font-bold text-ink">
                {currentCellResult?.dotProductSum}
              </div>
              <p className="text-[11px] text-muted">
                Sum of 9 multiplied cell pairs
              </p>
            </div>

            {/* Stage 2: Scaled with Divisor */}
            <div className="p-3 bg-bg rounded-[var(--radius-control)] border border-border space-y-1">
              <span className="text-[10px] font-mono text-muted uppercase tracking-wider block">
                2. Divisor Scaled (/{divisor})
              </span>
              <div className="font-mono text-base font-bold text-ink">
                {currentCellResult?.scaledSum.toFixed(2)}
              </div>
              <p className="text-[11px] text-muted">
                Normalization factor applied
              </p>
            </div>

            {/* Stage 3: Bias & Activation */}
            <div className="p-3 bg-bg rounded-[var(--radius-control)] border border-border space-y-1">
              <span className="text-[10px] font-mono text-muted uppercase tracking-wider block">
                3. + Bias ({bias}) &amp; {activation.toUpperCase()}
              </span>
              <div className="font-mono text-base font-bold text-accent">
                {currentCellResult?.postActivation.toFixed(2)}
              </div>
              <p className="text-[11px] text-muted">
                {activation === "relu"
                  ? `max(0, ${currentCellResult?.preActivation.toFixed(1)})`
                  : "Raw linear pass-through"}
              </p>
            </div>

            {/* Stage 4: INT8 Quantization (or Float result) */}
            <div className="p-3 bg-bg rounded-[var(--radius-control)] border border-border space-y-1">
              <span className="text-[10px] font-mono text-muted uppercase tracking-wider block">
                4. {isQuantized ? "INT8 Quantized [−128, 127]" : "Final Activation"}
              </span>
              <div className="font-mono text-base font-bold text-status-safe">
                {isQuantized
                  ? `${currentCellResult?.quantizedInt8} (byte)`
                  : currentCellResult?.postActivation.toFixed(1)}
              </div>
              <p className="text-[11px] text-muted">
                {isQuantized
                  ? `Scale: ${currentCellResult?.scaleFactor.toFixed(3)}, Err: ${currentCellResult?.quantError.toFixed(2)}`
                  : "Ready for subsequent pooling/dense"}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ── Step 5: C CMSIS-NN Code Generator for Cortex-M Firmware ─────── */}
      <section aria-labelledby={`${formId}-cmsis-heading`} className="space-y-4">
        <div className="p-5 rounded-[var(--radius-panel)] bg-surface border border-border space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-4">
            <div>
              <h3
                id={`${formId}-cmsis-heading`}
                className="text-base font-medium text-ink flex items-center gap-2"
              >
                <span className="font-mono text-xs text-accent">5.</span>
                ARM CMSIS-NN C code generator
              </h3>
              <p className="text-xs text-muted">
                Deployable C firmware snippet for ARM Cortex-M4/M7/M55/M85 microcontrollers with SIMD acceleration.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowFullCCode((prev) => !prev)}
                className="px-2.5 py-1 text-xs font-mono text-muted hover:text-ink bg-bg border border-border hover:border-accent rounded-[var(--radius-control)] transition-all cursor-pointer"
              >
                {showFullCCode ? "Show Compact Call" : "Show Full C Module"}
              </button>
              <CopyButton
                textToCopy={showFullCCode ? cmsisNnFullCode : cmsisNnCompactCode}
                label="Copy C Code"
              />
            </div>
          </div>

          {/* C Code Box */}
          <div
            tabIndex={0}
            role="region"
            aria-label="ARM CMSIS-NN C code snippet"
            className="relative rounded-[var(--radius-control)] bg-bg border border-border p-4 overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <pre className="font-mono text-xs text-ink/90 leading-relaxed whitespace-pre">
              <code>{showFullCCode ? cmsisNnFullCode : cmsisNnCompactCode}</code>
            </pre>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-muted font-mono">
            <span>
              API: <code className="text-accent">arm_convolve_s8(...)</code> (CMSIS-NN v4+)
            </span>
            <span>
              Target MCU: STM32H7, STM32F4, NUCLEO-F446RE, RP2040, nRF52840
            </span>
          </div>
        </div>
      </section>
    </div>
  );
}
