"use client";

import React, { useState, useMemo, useId, useCallback } from "react";
import hardwareData from "@/content/edge-ai-hardware.json";
import { CopyButton } from "@/src/components/CopyButton";

/* -------------------------------------------------------------------------- */
/* Types & Interfaces                                                         */
/* -------------------------------------------------------------------------- */

export interface HardwareMCU {
  id: string;
  name: string;
  flashKb: number;
  sramKb: number;
  clockMhz: number;
  simdSupport: string;
}

export interface ModelPreset {
  id: string;
  name: string;
  baseParams: number;
  basePeakActivationBytes: number;
  description: string;
}

export type QuantizationPrecision = "fp32" | "fp16" | "int8" | "int4";

export interface PrecisionOption {
  id: QuantizationPrecision;
  label: string;
  shortLabel: string;
  weightMultiplierLabel: string;
  bytesPerWeight: number;
  bytesPerActivation: number;
  description: string;
}

export interface DimensionConfig {
  label: string;
  unit: string;
  baseVal: number;
  min: number;
  max: number;
  step: number;
  formatVal: (val: number) => string;
  scaleFn: (val: number) => number;
}

/* -------------------------------------------------------------------------- */
/* Precision Modes & Configurations                                           */
/* -------------------------------------------------------------------------- */

const PRECISION_MODES: PrecisionOption[] = [
  {
    id: "fp32",
    label: "FP32 (32-bit Float)",
    shortLabel: "FP32",
    weightMultiplierLabel: "4x weights",
    bytesPerWeight: 4,
    bytesPerActivation: 4,
    description: "Standard IEEE-754 single precision float. Maximum dynamic range, largest memory footprint.",
  },
  {
    id: "fp16",
    label: "FP16 (16-bit Float)",
    shortLabel: "FP16",
    weightMultiplierLabel: "2x weights",
    bytesPerWeight: 2,
    bytesPerActivation: 2,
    description: "Half-precision floating point. Halves Flash storage and activation buffer while retaining dynamic range.",
  },
  {
    id: "int8",
    label: "INT8 (8-bit Quantized)",
    shortLabel: "INT8",
    weightMultiplierLabel: "1x baseline",
    bytesPerWeight: 1,
    bytesPerActivation: 1,
    description: "Standard post-training quantization baseline. Hardware accelerated by ARM CMSIS-NN and ESP-NN vector extensions.",
  },
  {
    id: "int4",
    label: "INT4 (4-bit Ultra-low)",
    shortLabel: "INT4",
    weightMultiplierLabel: "0.5x weights",
    bytesPerWeight: 0.5,
    bytesPerActivation: 1, // Activations in TFLM remain INT8 during computation
    description: "Sub-byte packed weight quantization for extreme Flash-constrained edge devices.",
  },
];

const MODEL_DIMENSION_CONFIGS: Record<string, DimensionConfig> = {
  "kws-cnn": {
    label: "Audio Spectrogram Window",
    unit: "frames",
    baseVal: 40,
    min: 10,
    max: 100,
    step: 2,
    formatVal: (val) => `${val} frames (${(val * 25).toFixed(0)} ms)`,
    scaleFn: (val) => val / 40,
  },
  "anomaly-autoencoder": {
    label: "FFT Spectral Bins / Sample Size",
    unit: "bins",
    baseVal: 128,
    min: 32,
    max: 512,
    step: 16,
    formatVal: (val) => `${val} FFT bins`,
    scaleFn: (val) => val / 128,
  },
  "gesture-mlp": {
    label: "IMU Sample Window Duration",
    unit: "samples",
    baseVal: 50,
    min: 10,
    max: 150,
    step: 5,
    formatVal: (val) => `${val} IMU frames`,
    scaleFn: (val) => val / 50,
  },
  "vww-mobilenet": {
    label: "Image Sensor Resolution",
    unit: "px",
    baseVal: 96,
    min: 48,
    max: 160,
    step: 8,
    formatVal: (val) => `${val}×${val} grayscale px`,
    scaleFn: (val) => (val * val) / (96 * 96), // Activation buffer scales quadratically with 2D spatial area
  },
};

const FIXED_FIRMWARE_OVERHEAD_KB = 48; // Base TinyML runtime + RTOS HAL overhead in Flash
const SCRATCH_BUFFER_BYTES = 6144; // 6 kB TFLM scratch buffer + memory planner alignment overhead

/* -------------------------------------------------------------------------- */
/* Component                                                                  */
/* -------------------------------------------------------------------------- */

export function EdgeModelEstimator() {
  const formId = useId();

  const hardwareList = useMemo(() => hardwareData.hardware as HardwareMCU[], []);
  const modelPresets = useMemo(() => hardwareData.modelPresets as ModelPreset[], []);

  // Selected state
  const [selectedMcuId, setSelectedMcuId] = useState<string>("esp32-s3");
  const [selectedModelId, setSelectedModelId] = useState<string>("kws-cnn");
  const [precisionId, setPrecisionId] = useState<QuantizationPrecision>("int8");

  // Customization sliders state
  const [customParams, setCustomParams] = useState<number>(38400);
  const [customDimension, setCustomDimension] = useState<number>(40);

  // Active MCU and Model objects
  const activeHardware = useMemo(() => {
    return hardwareList.find((h) => h.id === selectedMcuId) || hardwareList[0];
  }, [hardwareList, selectedMcuId]);

  const activeModel = useMemo(() => {
    return modelPresets.find((m) => m.id === selectedModelId) || modelPresets[0];
  }, [modelPresets, selectedModelId]);

  const activePrecision = useMemo(() => {
    return PRECISION_MODES.find((p) => p.id === precisionId) || PRECISION_MODES[2];
  }, [precisionId]);

  const dimensionConfig = useMemo(() => {
    return (
      MODEL_DIMENSION_CONFIGS[activeModel.id] || {
        label: "Input Tensor Dimension",
        unit: "units",
        baseVal: 100,
        min: 20,
        max: 200,
        step: 5,
        formatVal: (v: number) => `${v}`,
        scaleFn: (v: number) => v / 100,
      }
    );
  }, [activeModel.id]);

  // When model changes, synchronize defaults
  const handleModelChange = useCallback((newModelId: string) => {
    setSelectedModelId(newModelId);
    const targetModel = modelPresets.find((m) => m.id === newModelId);
    if (targetModel) {
      setCustomParams(targetModel.baseParams);
      const conf = MODEL_DIMENSION_CONFIGS[newModelId];
      if (conf) {
        setCustomDimension(conf.baseVal);
      }
    }
  }, [modelPresets]);

  // Reset current model customizations back to factory preset
  const handleResetDefaults = useCallback(() => {
    setCustomParams(activeModel.baseParams);
    setCustomDimension(dimensionConfig.baseVal);
  }, [activeModel.baseParams, dimensionConfig.baseVal]);

  /* ------------------------------------------------------------------------ */
  /* Memory Footprint Computations                                             */
  /* ------------------------------------------------------------------------ */

  const metrics = useMemo(() => {
    // 1. Flash Calculations
    const modelWeightsBytes = customParams * activePrecision.bytesPerWeight;
    const modelWeightsKb = modelWeightsBytes / 1024;
    const totalFlashUsedKb = modelWeightsKb + FIXED_FIRMWARE_OVERHEAD_KB;
    const flashPercent = (totalFlashUsedKb / activeHardware.flashKb) * 100;
    const flashHeadroomKb = activeHardware.flashKb - totalFlashUsedKb;

    // 2. SRAM & Tensor Arena Calculations
    const dimensionScale = dimensionConfig.scaleFn(customDimension);
    const peakActivationBytes = Math.round(
      activeModel.basePeakActivationBytes * dimensionScale * activePrecision.bytesPerActivation
    );
    const peakActivationKb = peakActivationBytes / 1024;
    const scratchBufferKb = SCRATCH_BUFFER_BYTES / 1024;

    const totalArenaBytes = peakActivationBytes + SCRATCH_BUFFER_BYTES;
    const totalArenaKb = totalArenaBytes / 1024;

    // kTensorArenaSize rounded up to 1 kB boundary
    const kTensorArenaKb = Math.ceil(totalArenaBytes / 1024);
    const sramPercent = (totalArenaKb / activeHardware.sramKb) * 100;
    const sramHeadroomKb = activeHardware.sramKb - totalArenaKb;

    // 3. Status Evaluation
    const flashExceeded = totalFlashUsedKb > activeHardware.flashKb;
    const sramExceeded = totalArenaKb > activeHardware.sramKb;
    const isOom = flashExceeded || sramExceeded;

    const maxPercent = Math.max(flashPercent, sramPercent);

    let statusType: "safe" | "tight" | "oom" = "safe";
    let statusTitle = "";
    let statusDescription = "";

    if (isOom) {
      statusType = "oom";
      const oomDetails: string[] = [];
      if (flashExceeded) {
        const diff = totalFlashUsedKb - activeHardware.flashKb;
        oomDetails.push(`Flash by ${diff.toFixed(1)} kB`);
      }
      if (sramExceeded) {
        const diff = totalArenaKb - activeHardware.sramKb;
        oomDetails.push(`SRAM by ${diff.toFixed(1)} kB`);
      }
      statusTitle = `OUT OF MEMORY: Exceeds target MCU capacity by ${oomDetails.join(" and ")}! Quantization required.`;
      statusDescription =
        "TensorFlow Lite Micro will fail during interpreter.AllocateTensors() or crash during flash flashing. Switch to INT8/INT4 precision or reduce input dimensions.";
    } else if (maxPercent >= 70) {
      statusType = "tight";
      statusTitle = `TIGHT: Tight fit (${maxPercent.toFixed(1)}% memory used)`;
      statusDescription =
        "Memory fits on silicon, but leaves narrow margin (<30%) for concurrent FreeRTOS stacks, DMA buffers, or radio protocol buffers.";
    } else {
      statusType = "safe";
      statusTitle = `SAFE: Fits comfortably (<70% memory used — ${maxPercent.toFixed(1)}%)`;
      statusDescription =
        "Ample memory headroom available for stack, dynamic heap, driver ring buffers, and background communications.";
    }

    return {
      modelWeightsKb,
      totalFlashUsedKb,
      flashPercent,
      flashHeadroomKb,
      peakActivationBytes,
      peakActivationKb,
      scratchBufferKb,
      totalArenaBytes,
      totalArenaKb,
      kTensorArenaKb,
      sramPercent,
      sramHeadroomKb,
      flashExceeded,
      sramExceeded,
      isOom,
      maxPercent,
      statusType,
      statusTitle,
      statusDescription,
      dimensionScale,
    };
  }, [
    customParams,
    customDimension,
    activePrecision,
    activeHardware,
    activeModel,
    dimensionConfig,
  ]);

  /* ------------------------------------------------------------------------ */
  /* C++ Code Generation                                                      */
  /* ------------------------------------------------------------------------ */

  const cppCode = useMemo(() => {
    return `// Recommended TFLM Arena Allocation for ${activeHardware.name}
// Model: ${activeModel.name} [${activePrecision.label}]
// Flash: ${metrics.totalFlashUsedKb.toFixed(1)} kB / ${activeHardware.flashKb} kB (${metrics.flashPercent.toFixed(1)}%)
// SRAM Arena: ${metrics.totalArenaKb.toFixed(1)} kB / ${activeHardware.sramKb} kB (${metrics.sramPercent.toFixed(1)}%)
constexpr int kTensorArenaSize = ${metrics.kTensorArenaKb} * 1024; // ${metrics.kTensorArenaKb} kB allocated
alignas(16) static uint8_t tensor_arena[kTensorArenaSize];`;
  }, [activeHardware, activeModel, activePrecision, metrics]);

  const fullCppSnippet = useMemo(() => {
    return `// TFLM Initialization Scaffold for ${activeHardware.name}
#include "tensorflow/lite/micro/micro_interpreter.h"
#include "tensorflow/lite/micro/micro_mutable_op_resolver.h"
#include "tensorflow/lite/schema/schema_generated.h"

// 1. Recommended Arena Allocation (${metrics.kTensorArenaKb} kB)
constexpr int kTensorArenaSize = ${metrics.kTensorArenaKb} * 1024;
alignas(16) static uint8_t tensor_arena[kTensorArenaSize];

// 2. Hardware initialization & Tensor Arena bind
void setup_tinyml() {
    const tflite::Model* model = tflite::GetModel(g_model_data);
    static tflite::MicroMutableOpResolver<8> resolver;
    // Register required ops for ${activeModel.name}...
    
    static tflite::MicroInterpreter static_interpreter(
        model, resolver, tensor_arena, kTensorArenaSize);

    TfLiteStatus allocate_status = static_interpreter.AllocateTensors();
    if (allocate_status != kTfLiteOk) {
        // Handle OOM allocation failure
        return;
    }
}`;
  }, [activeHardware, activeModel, metrics.kTensorArenaKb]);

  const [showFullSnippet, setShowFullSnippet] = useState(false);

  return (
    <div className="w-full space-y-8">
      {/* ── Section Header ───────────────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="font-mono text-xs text-accent">03 edge tinyml</span>
            <span className="font-mono text-xs text-muted">/ memory footprint &amp; arena estimator</span>
          </div>
          <h2 className="font-display text-ink text-2xl sm:text-3xl font-normal">
            Edge TinyML deployment &amp; memory estimator
          </h2>
          <p className="text-muted text-sm max-w-[var(--measure)] mt-2 leading-relaxed">
            Estimate Flash weight overhead and SRAM tensor arena requirements across embedded microcontrollers. Prevent runtime OutOfMemory (OOM) aborts before deploying TensorFlow Lite for Microcontrollers (TFLM).
          </p>
        </div>

        {/* Global Reset */}
        <div className="shrink-0 flex items-center gap-2">
          <button
            type="button"
            onClick={handleResetDefaults}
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
              <path d="M2.5 8a5.5 5.5 0 1 0 1.6-3.9L2 6M2 2v4h4" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            Reset to preset
          </button>
        </div>
      </div>

      {/* ── Step 1: Target Microcontroller Hardware Selector ──────────── */}
      <section aria-labelledby={`${formId}-mcu-heading`} className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h3 id={`${formId}-mcu-heading`} className="text-base font-medium text-ink flex items-center gap-2">
              <span className="font-mono text-xs text-accent">1.</span>
              Target microcontroller hardware
            </h3>
            <p className="text-xs text-muted">
              Select your edge target to compare Flash storage and SRAM limits.
            </p>
          </div>
          <span className="text-xs font-mono text-muted">
            Active: <strong className="text-ink">{activeHardware.name}</strong>
          </span>
        </div>

        {/* MCU Hardware Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {hardwareList.map((mcu) => {
            const isSelected = mcu.id === selectedMcuId;
            return (
              <button
                key={mcu.id}
                type="button"
                onClick={() => setSelectedMcuId(mcu.id)}
                aria-pressed={isSelected}
                className={[
                  "text-left p-4 rounded-[var(--radius-panel)] border transition-all duration-[var(--dur-fast)] cursor-pointer flex flex-col justify-between",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                  isSelected
                    ? "bg-surface border-accent shadow-sm"
                    : "bg-surface/60 border-border hover:border-accent/60 hover:bg-surface",
                ].join(" ")}
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-1.5">
                    <span className="font-mono text-[11px] text-accent font-medium">
                      {mcu.clockMhz} MHz
                    </span>
                    {isSelected && (
                      <span className="font-mono text-[10px] uppercase px-1.5 py-0.5 rounded-[var(--radius-control)] bg-accent-dim text-ink border border-accent/40">
                        Selected
                      </span>
                    )}
                  </div>
                  <h4 className="text-sm font-medium text-ink leading-snug">
                    {mcu.name}
                  </h4>
                  <p className="text-[11px] text-muted font-mono mt-1">
                    {mcu.simdSupport}
                  </p>
                </div>

                <div className="mt-4 pt-3 border-t border-border grid grid-cols-2 gap-2 text-xs font-mono">
                  <div>
                    <span className="text-muted block text-[10px] uppercase">Flash</span>
                    <span className="text-ink font-semibold">{mcu.flashKb >= 1024 ? `${mcu.flashKb / 1024} MB` : `${mcu.flashKb} kB`}</span>
                  </div>
                  <div>
                    <span className="text-muted block text-[10px] uppercase">SRAM</span>
                    <span className="text-ink font-semibold">{mcu.sramKb} kB</span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ── Step 2: Model Architecture & Customization ───────────────── */}
      <section aria-labelledby={`${formId}-model-heading`} className="space-y-4">
        <div>
          <h3 id={`${formId}-model-heading`} className="text-base font-medium text-ink flex items-center gap-2">
            <span className="font-mono text-xs text-accent">2.</span>
            Model architecture &amp; tensor dimensions
          </h3>
          <p className="text-xs text-muted">
            Choose a benchmark TinyML architecture and fine-tune parameter counts and input dimensions.
          </p>
        </div>

        {/* Model Presets Selector */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {modelPresets.map((preset) => {
            const isSelected = preset.id === selectedModelId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleModelChange(preset.id)}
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
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-[10px] text-accent uppercase">
                      Preset
                    </span>
                    {isSelected && (
                      <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                    )}
                  </div>
                  <h4 className="text-xs font-medium text-ink line-clamp-1">
                    {preset.name}
                  </h4>
                  <p className="text-[11px] text-muted mt-1 line-clamp-2 leading-relaxed">
                    {preset.description}
                  </p>
                </div>

                <div className="mt-3 pt-2 border-t border-border flex items-center justify-between text-[11px] font-mono text-muted">
                  <span>{(preset.baseParams / 1000).toFixed(1)}k params</span>
                  <span>{(preset.basePeakActivationBytes / 1024).toFixed(1)} kB act</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Fine-Tuning Sliders for Model */}
        <div className="p-4 sm:p-5 rounded-[var(--radius-panel)] border border-border bg-surface grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Parameter Count Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor={`${formId}-params-slider`} className="text-ink font-medium">
                Parameter Count (Weights)
              </label>
              <span className="font-mono text-accent font-semibold">
                {customParams.toLocaleString()} params
              </span>
            </div>
            <input
              id={`${formId}-params-slider`}
              type="range"
              min={1000}
              max={500000}
              step={1000}
              value={customParams}
              onChange={(e) => setCustomParams(Number(e.target.value))}
              className="w-full accent-[var(--accent)] cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-mono text-muted">
              <span>1k (Ultra-compact)</span>
              <span>Baseline: {activeModel.baseParams.toLocaleString()}</span>
              <span>500k (Heavy MobileNet)</span>
            </div>
          </div>

          {/* Contextual Input Tensor Dimension Slider */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <label htmlFor={`${formId}-dim-slider`} className="text-ink font-medium">
                {dimensionConfig.label}
              </label>
              <span className="font-mono text-accent font-semibold">
                {dimensionConfig.formatVal(customDimension)}
              </span>
            </div>
            <input
              id={`${formId}-dim-slider`}
              type="range"
              min={dimensionConfig.min}
              max={dimensionConfig.max}
              step={dimensionConfig.step}
              value={customDimension}
              onChange={(e) => setCustomDimension(Number(e.target.value))}
              className="w-full accent-[var(--accent)] cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-mono text-muted">
              <span>Min ({dimensionConfig.min})</span>
              <span>Scale: {metrics.dimensionScale.toFixed(2)}× baseline activation</span>
              <span>Max ({dimensionConfig.max})</span>
            </div>
          </div>
        </div>
      </section>

      {/* ── Step 3: Quantization Precision Mode Toggle ───────────────── */}
      <section aria-labelledby={`${formId}-precision-heading`} className="space-y-4">
        <div>
          <h3 id={`${formId}-precision-heading`} className="text-base font-medium text-ink flex items-center gap-2">
            <span className="font-mono text-xs text-accent">3.</span>
            Quantization precision mode
          </h3>
          <p className="text-xs text-muted">
            Toggle arithmetic precision to evaluate the tradeoff between weight density and MCU Flash consumption.
          </p>
        </div>

        <div
          role="radiogroup"
          aria-label="Quantization precision selection"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        >
          {PRECISION_MODES.map((mode) => {
            const isSelected = mode.id === precisionId;
            return (
              <button
                key={mode.id}
                type="button"
                role="radio"
                aria-checked={isSelected}
                onClick={() => setPrecisionId(mode.id)}
                className={[
                  "text-left p-3.5 rounded-[var(--radius-panel)] border transition-all duration-[var(--dur-fast)] cursor-pointer flex flex-col justify-between",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                  isSelected
                    ? "bg-accent-dim/40 border-accent text-ink shadow-sm"
                    : "bg-surface border-border hover:border-accent/50 text-muted hover:text-ink",
                ].join(" ")}
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-xs font-semibold text-accent">
                      {mode.shortLabel}
                    </span>
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-border bg-bg text-muted">
                      {mode.weightMultiplierLabel}
                    </span>
                  </div>
                  <p className="text-xs font-medium text-ink mt-0.5">
                    {mode.label}
                  </p>
                  <p className="text-[11px] text-muted mt-1.5 leading-relaxed">
                    {mode.description}
                  </p>
                </div>

                <div className="mt-3 pt-2 border-t border-border/80 flex items-center justify-between text-[11px] font-mono text-muted">
                  <span>Weights: {mode.bytesPerWeight} B/param</span>
                  <span>Acts: {mode.bytesPerActivation} B/val</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ── Step 4: Visual Memory Allocation Progress Bars & Status ──── */}
      <section aria-labelledby={`${formId}-metrics-heading`} className="space-y-6">
        <div>
          <h3 id={`${formId}-metrics-heading`} className="text-base font-medium text-ink flex items-center gap-2">
            <span className="font-mono text-xs text-accent">4.</span>
            Memory allocation inspection &amp; fit status
          </h3>
          <p className="text-xs text-muted">
            Detailed breakdown of on-chip Flash and SRAM tensor arena allocations against hardware limits.
          </p>
        </div>

        {/* Dynamic Status Indicator Card */}
        <div
          role="status"
          aria-live="polite"
          className={[
            "p-4 sm:p-5 rounded-[var(--radius-panel)] border transition-colors flex flex-col sm:flex-row items-start sm:items-center gap-4",
            metrics.statusType === "oom"
              ? "bg-surface border-[var(--status-danger)] text-ink"
              : metrics.statusType === "tight"
              ? "bg-surface border-[var(--status-warning)] text-ink"
              : "bg-surface border-[var(--status-safe)] text-ink",
          ].join(" ")}
        >
          {/* Status Icon */}
          <div
            className={[
              "shrink-0 p-2.5 rounded-[var(--radius-control)] border",
              metrics.statusType === "oom"
                ? "bg-bg text-[var(--status-danger)] border-[var(--status-danger)]/50"
                : metrics.statusType === "tight"
                ? "bg-bg text-[var(--status-warning)] border-[var(--status-warning)]/50"
                : "bg-bg text-[var(--status-safe)] border-[var(--status-safe)]/50",
            ].join(" ")}
          >
            {metrics.statusType === "oom" ? (
              <svg
                aria-hidden="true"
                className="w-5 h-5"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="10" cy="10" r="8" strokeLinecap="round" />
                <path d="M7 7l6 6M13 7l-6 6" strokeLinecap="round" />
              </svg>
            ) : metrics.statusType === "tight" ? (
              <svg
                aria-hidden="true"
                className="w-5 h-5"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path d="M10 2L2 17h16L10 2z" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M10 8v4M10 14h.01" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            ) : (
              <svg
                aria-hidden="true"
                className="w-5 h-5"
                viewBox="0 0 20 20"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <circle cx="10" cy="10" r="8" strokeLinecap="round" />
                <path d="M6 10l3 3 5-5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            )}
          </div>

          {/* Status Text & Meta */}
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span
                className={[
                  "text-xs font-mono font-semibold uppercase px-2 py-0.5 rounded-[var(--radius-control)] border",
                  metrics.statusType === "oom"
                    ? "bg-[var(--status-danger)]/15 text-[var(--status-danger)] border-[var(--status-danger)]/30"
                    : metrics.statusType === "tight"
                    ? "bg-[var(--status-warning)]/15 text-[var(--status-warning)] border-[var(--status-warning)]/30"
                    : "bg-[var(--status-safe)]/15 text-[var(--status-safe)] border-[var(--status-safe)]/30",
                ].join(" ")}
              >
                {metrics.statusType === "oom"
                  ? "Out of Memory"
                  : metrics.statusType === "tight"
                  ? "Tight Fit"
                  : "Safe Margin"}
              </span>
              <span className="text-sm font-medium text-ink">
                {metrics.statusTitle}
              </span>
            </div>
            <p className="text-xs text-muted mt-1 leading-relaxed">
              {metrics.statusDescription}
            </p>
          </div>
        </div>

        {/* Progress Bars Container */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-5 rounded-[var(--radius-panel)] border border-border bg-surface">
          {/* 1. Flash Memory Usage Bar */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-ink">Flash Memory Allocation</span>
                <span className="text-[10px] font-mono text-muted">
                  (ROM)
                </span>
              </div>
              <span className="font-mono text-xs">
                <strong className={metrics.flashExceeded ? "text-[var(--status-danger)]" : "text-ink"}>
                  {metrics.totalFlashUsedKb.toFixed(1)} kB
                </strong>{" "}
                <span className="text-muted">/ {activeHardware.flashKb} kB ({metrics.flashPercent.toFixed(1)}%)</span>
              </span>
            </div>

            {/* Visual Bar */}
            <div
              role="progressbar"
              aria-label="Flash memory allocation progress"
              aria-valuenow={Math.min(100, Math.round(metrics.flashPercent))}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuetext={`${metrics.totalFlashUsedKb.toFixed(1)} kB of ${activeHardware.flashKb} kB Flash used (${metrics.flashPercent.toFixed(1)}%)`}
              className="w-full bg-bg h-3 rounded-[var(--radius-control)] overflow-hidden border border-border"
            >
              <div
                className={[
                  "h-full transition-all duration-[var(--dur-base)]",
                  metrics.flashExceeded
                    ? "bg-[var(--status-danger)]"
                    : metrics.flashPercent >= 70
                    ? "bg-[var(--status-warning)]"
                    : "bg-accent",
                ].join(" ")}
                style={{ width: `${Math.min(100, metrics.flashPercent)}%` }}
              />
            </div>

            {/* Flash Sub-Allocations Breakdown */}
            <div className="pt-2 border-t border-border/60 text-[11px] font-mono space-y-1 text-muted">
              <div className="flex justify-between">
                <span>Model Flatbuffer Weights:</span>
                <span className="text-ink">{metrics.modelWeightsKb.toFixed(1)} kB ({activePrecision.shortLabel})</span>
              </div>
              <div className="flex justify-between">
                <span>TFLM Core &amp; HAL Overhead:</span>
                <span className="text-ink">{FIXED_FIRMWARE_OVERHEAD_KB} kB</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-border/40 font-semibold">
                <span>Remaining Flash Headroom:</span>
                <span className={metrics.flashHeadroomKb < 0 ? "text-[var(--status-danger)]" : "text-accent"}>
                  {metrics.flashHeadroomKb < 0
                    ? `-${Math.abs(metrics.flashHeadroomKb).toFixed(1)} kB (Exceeded)`
                    : `${metrics.flashHeadroomKb.toFixed(1)} kB free`}
                </span>
              </div>
            </div>
          </div>

          {/* 2. SRAM Tensor Arena Usage Bar */}
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-ink">SRAM Tensor Arena Allocation</span>
                <span className="text-[10px] font-mono text-muted">
                  (RAM)
                </span>
              </div>
              <span className="font-mono text-xs">
                <strong className={metrics.sramExceeded ? "text-[var(--status-danger)]" : "text-ink"}>
                  {metrics.totalArenaKb.toFixed(1)} kB
                </strong>{" "}
                <span className="text-muted">/ {activeHardware.sramKb} kB ({metrics.sramPercent.toFixed(1)}%)</span>
              </span>
            </div>

            {/* Visual Bar */}
            <div
              role="progressbar"
              aria-label="SRAM tensor arena allocation progress"
              aria-valuenow={Math.min(100, Math.round(metrics.sramPercent))}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuetext={`${metrics.totalArenaKb.toFixed(1)} kB of ${activeHardware.sramKb} kB SRAM used (${metrics.sramPercent.toFixed(1)}%)`}
              className="w-full bg-bg h-3 rounded-[var(--radius-control)] overflow-hidden border border-border"
            >
              <div
                className={[
                  "h-full transition-all duration-[var(--dur-base)]",
                  metrics.sramExceeded
                    ? "bg-[var(--status-danger)]"
                    : metrics.sramPercent >= 70
                    ? "bg-[var(--status-warning)]"
                    : "bg-accent",
                ].join(" ")}
                style={{ width: `${Math.min(100, metrics.sramPercent)}%` }}
              />
            </div>

            {/* SRAM Sub-Allocations Breakdown */}
            <div className="pt-2 border-t border-border/60 text-[11px] font-mono space-y-1 text-muted">
              <div className="flex justify-between">
                <span>Peak Activation Buffers:</span>
                <span className="text-ink">{metrics.peakActivationKb.toFixed(1)} kB</span>
              </div>
              <div className="flex justify-between">
                <span>Scratch &amp; Planner Alignment:</span>
                <span className="text-ink">{metrics.scratchBufferKb.toFixed(1)} kB</span>
              </div>
              <div className="flex justify-between pt-1 border-t border-border/40 font-semibold">
                <span>Remaining SRAM Headroom:</span>
                <span className={metrics.sramHeadroomKb < 0 ? "text-[var(--status-danger)]" : "text-accent"}>
                  {metrics.sramHeadroomKb < 0
                    ? `-${Math.abs(metrics.sramHeadroomKb).toFixed(1)} kB (Exceeded)`
                    : `${metrics.sramHeadroomKb.toFixed(1)} kB free`}
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── Step 5: C++ TFLM Tensor Arena Code Exporter ──────────────── */}
      <section aria-labelledby={`${formId}-codegen-heading`} className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 id={`${formId}-codegen-heading`} className="text-base font-medium text-ink flex items-center gap-2">
              <span className="font-mono text-xs text-accent">5.</span>
              C++ TFLM tensor arena initialization exporter
            </h3>
            <p className="text-xs text-muted">
              Copy the recommended <code className="text-accent font-mono">kTensorArenaSize</code> and 16-byte aligned tensor arena buffer directly into your firmware.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowFullSnippet(!showFullSnippet)}
              className="text-xs font-mono text-muted hover:text-ink px-2.5 py-1 rounded-[var(--radius-control)] border border-border bg-surface hover:border-accent transition-colors cursor-pointer"
            >
              {showFullSnippet ? "Show arena only" : "Show full setup scaffold"}
            </button>
            <CopyButton
              textToCopy={showFullSnippet ? fullCppSnippet : cppCode}
              label={showFullSnippet ? "Copy Full Scaffold" : "Copy Arena Code"}
            />
          </div>
        </div>

        {/* Code Snippet Box */}
        <div className="relative rounded-[var(--radius-panel)] border border-border bg-bg overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2 border-b border-border bg-surface text-xs font-mono text-muted">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-border" />
              <span>tinyml_tensor_arena.cpp</span>
            </div>
            <span className="text-[11px] text-accent">
              Recommended: {metrics.kTensorArenaKb} kB ({metrics.kTensorArenaKb * 1024} bytes)
            </span>
          </div>

          <pre
            tabIndex={0}
            role="region"
            aria-label="Generated C++ tensor arena code snippet"
            className="p-4 text-xs font-mono text-ink overflow-x-auto terminal-scroll leading-relaxed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <code>{showFullSnippet ? fullCppSnippet : cppCode}</code>
          </pre>
        </div>
      </section>
    </div>
  );
}
