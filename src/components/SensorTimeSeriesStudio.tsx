"use client";

import React, { useState, useMemo, useCallback } from "react";
import { CopyButton } from "@/src/components/CopyButton";

/* ── Types & Interfaces ─────────────────────────────────────────────── */

export interface SignalHarmonic {
  freqHz: number;
  amplitude: number;
  label: string;
}

export interface TelemetrySignalPreset {
  id: string;
  name: string;
  samplingRateHz: number;
  fundamentalFreqHz: number;
  harmonics: SignalHarmonic[];
  noiseStdDev: number;
  description: string;
}

export type FilterType = "raw" | "lowpass" | "highpass" | "notch50";

export interface SensorTimeSeriesStudioProps {
  presets?: TelemetrySignalPreset[];
}

export interface SpectralPeak {
  freqHz: number;
  amplitude: number;
  magnitudeDb: number;
  matchedHarmonic?: SignalHarmonic;
}

/* ── Constants & Fallbacks ─────────────────────────────────────────── */

const FFT_SIZE = 1024;
const DISPLAY_TIME_MS = 500;

const DEFAULT_PRESET: TelemetrySignalPreset = {
  id: "bearing-vibration-fault",
  name: "Industrial Motor Bearing Outer Race Defect (BPFO)",
  samplingRateHz: 1000,
  fundamentalFreqHz: 25,
  harmonics: [{ freqHz: 25, amplitude: 1.0, label: "Motor Shaft 1X RPM" }],
  noiseStdDev: 0.25,
  description: "Simulates accelerometer signal from an industrial motor with bearing defect.",
};

const DEFAULT_PRESETS_LIST: TelemetrySignalPreset[] = [DEFAULT_PRESET];

/* ── DSP & Math Algorithms ─────────────────────────────────────────── */

/** Deterministic pseudo-random Gaussian noise generator */
function getDeterministicNoise(index: number, stdDev: number): number {
  if (stdDev <= 0) return 0;
  // Uniform pseudo-random using high-frequency sine
  const u1 = Math.abs(Math.sin(index * 12.9898 + 78.233)) % 1;
  const u2 = Math.abs(Math.sin(index * 93.9898 + 37.719)) % 1;
  // Box-Muller transform
  const safeU1 = Math.max(u1, 1e-7);
  const z = Math.sqrt(-2.0 * Math.log(safeU1)) * Math.cos(2.0 * Math.PI * u2);
  return z * stdDev;
}

/** Pure TypeScript Radix-2 Cooley-Tukey Fast Fourier Transform */
function computeRadix2Fft(inputReal: Float32Array): { magnitudes: Float32Array; freqs: Float32Array } {
  const n = inputReal.length;
  const real = new Float32Array(n);
  const imag = new Float32Array(n);

  // Apply Hann Window to minimize spectral leakage
  for (let i = 0; i < n; i++) {
    const w = 0.5 * (1.0 - Math.cos((2.0 * Math.PI * i) / (n - 1)));
    real[i] = inputReal[i] * w;
    imag[i] = 0;
  }

  // Bit-reversal permutation
  let j = 0;
  for (let i = 0; i < n - 1; i++) {
    if (i < j) {
      const tempR = real[i];
      real[i] = real[j];
      real[j] = tempR;
      const tempI = imag[i];
      imag[i] = imag[j];
      imag[j] = tempI;
    }
    let k = n >> 1;
    while (k <= j) {
      j -= k;
      k >>= 1;
    }
    j += k;
  }

  // Cooley-Tukey decimation-in-time
  for (let len = 2; len <= n; len <<= 1) {
    const halfLen = len >> 1;
    const angle = (-2.0 * Math.PI) / len;
    const wStepR = Math.cos(angle);
    const wStepI = Math.sin(angle);

    for (let i = 0; i < n; i += len) {
      let curWR = 1.0;
      let curWI = 0.0;
      for (let k = 0; k < halfLen; k++) {
        const evenIdx = i + k;
        const oddIdx = i + k + halfLen;

        const oddReal = real[oddIdx] * curWR - imag[oddIdx] * curWI;
        const oddImag = real[oddIdx] * curWI + imag[oddIdx] * curWR;

        real[oddIdx] = real[evenIdx] - oddReal;
        imag[oddIdx] = imag[evenIdx] - oddImag;
        real[evenIdx] += oddReal;
        imag[evenIdx] += oddImag;

        const nextWR = curWR * wStepR - curWI * wStepI;
        curWI = curWR * wStepI + curWI * wStepR;
        curWR = nextWR;
      }
    }
  }

  // Compute single-sided spectrum (0 to N/2)
  const halfN = n / 2;
  const magnitudes = new Float32Array(halfN);
  const freqs = new Float32Array(halfN);

  for (let k = 0; k < halfN; k++) {
    // Normalization factor: 2 / N accounts for Hann window loss (~ 2x scale)
    const mag = (Math.sqrt(real[k] * real[k] + imag[k] * imag[k]) * 4.0) / n;
    magnitudes[k] = mag;
    freqs[k] = k;
  }

  return { magnitudes, freqs };
}

/** 2nd-order Biquad Digital Filter implementation */
function applyDigitalFilter(
  samples: Float32Array,
  filterType: FilterType,
  sampleRate: number
): Float32Array {
  if (filterType === "raw") {
    return samples;
  }

  const output = new Float32Array(samples.length);
  let b0 = 1, b1 = 0, b2 = 0, a1 = 0, a2 = 0;

  if (filterType === "notch50") {
    // 50 Hz Notch filter with Q = 8.0
    const f0 = 50.0;
    const q = 8.0;
    const w0 = (2.0 * Math.PI * f0) / sampleRate;
    const alpha = Math.sin(w0) / (2.0 * q);
    const cosw0 = Math.cos(w0);

    const a0 = 1.0 + alpha;
    b0 = 1.0 / a0;
    b1 = (-2.0 * cosw0) / a0;
    b2 = 1.0 / a0;
    a1 = (-2.0 * cosw0) / a0;
    a2 = (1.0 - alpha) / a0;
  } else if (filterType === "lowpass") {
    // Low-pass filter (Cutoff: 40 Hz, Q = 0.707 Butterworth)
    const fc = 40.0;
    const q = 0.707;
    const w0 = (2.0 * Math.PI * fc) / sampleRate;
    const alpha = Math.sin(w0) / (2.0 * q);
    const cosw0 = Math.cos(w0);

    const a0 = 1.0 + alpha;
    b0 = ((1.0 - cosw0) / 2.0) / a0;
    b1 = (1.0 - cosw0) / a0;
    b2 = ((1.0 - cosw0) / 2.0) / a0;
    a1 = (-2.0 * cosw0) / a0;
    a2 = (1.0 - alpha) / a0;
  } else if (filterType === "highpass") {
    // High-pass filter (Cutoff: 60 Hz, Q = 0.707 Butterworth)
    const fc = 60.0;
    const q = 0.707;
    const w0 = (2.0 * Math.PI * fc) / sampleRate;
    const alpha = Math.sin(w0) / (2.0 * q);
    const cosw0 = Math.cos(w0);

    const a0 = 1.0 + alpha;
    b0 = ((1.0 + cosw0) / 2.0) / a0;
    b1 = (-(1.0 + cosw0)) / a0;
    b2 = ((1.0 + cosw0) / 2.0) / a0;
    a1 = (-2.0 * cosw0) / a0;
    a2 = (1.0 - alpha) / a0;
  }

  // Direct Form I difference equation
  let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
  for (let i = 0; i < samples.length; i++) {
    const x0 = samples[i];
    const y0 = b0 * x0 + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
    output[i] = y0;
    x2 = x1;
    x1 = x0;
    y2 = y1;
    y1 = y0;
  }

  return output;
}

/** Generate CMSIS-DSP C source code for export */
function generateCmsisDspCode(preset: TelemetrySignalPreset, filterType: FilterType): string {
  return `/* CMSIS-DSP In-Flight Spectral Frequency Analyzer
 * Presets: ${preset.name} | Sampling: ${preset.samplingRateHz} Hz | Filter: ${filterType} */

#include "arm_math.h"
#define FFT_POINTS ${FFT_SIZE}
#define SAMPLE_RATE ${preset.samplingRateHz}.0f

static float32_t s_windowed[FFT_POINTS];
static float32_t s_fftOut[FFT_POINTS];
static float32_t s_mag[FFT_POINTS / 2];
static arm_rfft_fast_instance_f32 s_rfft;

void SensorStudio_InitDSP(void) {
    arm_rfft_fast_init_f32(&s_rfft, FFT_POINTS);
}

void SensorStudio_ProcessTelemetry(const float32_t *pSig, float32_t *pPeakHz, float32_t *pMaxMag) {
    for (uint32_t i = 0; i < FFT_POINTS; i++) {
        float32_t w = 0.5f * (1.0f - arm_cos_f32((2.0f * PI * (float32_t)i) / (float32_t)(FFT_POINTS - 1)));
        s_windowed[i] = pSig[i] * w;
    }
    arm_rfft_fast_f32(&s_rfft, s_windowed, s_fftOut, 0);
    arm_cmplx_mag_f32(s_fftOut, s_mag, FFT_POINTS / 2);

    uint32_t idx = 0;
    float32_t maxVal = 0.0f;
    arm_max_f32(&s_mag[1], (FFT_POINTS / 2) - 1, &maxVal, &idx);
    idx += 1;

    *pPeakHz = (float32_t)idx * (SAMPLE_RATE / (float32_t)FFT_POINTS);
    *pMaxMag = maxVal * (4.0f / (float32_t)FFT_POINTS);
}`;
}

/* ── Main Component ────────────────────────────────────────────────── */

export function SensorTimeSeriesStudio({
  presets = DEFAULT_PRESETS_LIST,
}: SensorTimeSeriesStudioProps = {}) {
  const signalPresets = useMemo(() => {
    return presets && presets.length > 0 ? presets : DEFAULT_PRESETS_LIST;
  }, [presets]);

  const [selectedPresetId, setSelectedPresetId] = useState<string>(signalPresets[0]?.id || "bearing-vibration-fault");
  const [activeFilter, setActiveFilter] = useState<FilterType>("raw");
  const [activeViewTab, setActiveViewTab] = useState<"visualizer" | "c-code" | "diagnostics">("visualizer");
  const [hoveredTimeSample, setHoveredTimeSample] = useState<{ timeMs: number; amplitude: number } | null>(null);
  const [hoveredPeak, setHoveredPeak] = useState<SpectralPeak | null>(null);

  const activePreset = useMemo(() => {
    return signalPresets.find((p) => p.id === selectedPresetId) || signalPresets[0];
  }, [signalPresets, selectedPresetId]);

  // 1. Synthesize Raw Signal Waveform
  const rawSignal = useMemo(() => {
    const arr = new Float32Array(FFT_SIZE);
    const fs = activePreset.samplingRateHz;

    for (let i = 0; i < FFT_SIZE; i++) {
      const t = i / fs;
      let val = 0;
      // Add all defined harmonics
      for (const h of activePreset.harmonics) {
        val += h.amplitude * Math.sin(2.0 * Math.PI * h.freqHz * t);
      }
      // Add deterministic Gaussian noise
      val += getDeterministicNoise(i, activePreset.noiseStdDev);
      arr[i] = val;
    }
    return arr;
  }, [activePreset]);

  // 2. Apply Selected Digital Filter (Real-Time DSP)
  const filteredSignal = useMemo(() => {
    return applyDigitalFilter(rawSignal, activeFilter, activePreset.samplingRateHz);
  }, [rawSignal, activeFilter, activePreset.samplingRateHz]);

  // 3. Compute Radix-2 FFT Spectrum
  const fftResult = useMemo(() => {
    return computeRadix2Fft(filteredSignal);
  }, [filteredSignal]);

  // 4. Frequency resolution and Nyquist limit
  const deltaF = activePreset.samplingRateHz / FFT_SIZE;
  const nyquistFreqHz = activePreset.samplingRateHz / 2;

  // 5. Detect Spectral Peaks
  const detectedPeaks = useMemo<SpectralPeak[]>(() => {
    const peaks: SpectralPeak[] = [];
    const mags = fftResult.magnitudes;
    const halfN = mags.length;

    // Threshold: detect peaks that exceed 0.15 V
    for (let k = 1; k < halfN - 1; k++) {
      if (mags[k] > mags[k - 1] && mags[k] > mags[k + 1] && mags[k] > 0.12) {
        const freqHz = Math.round(k * deltaF * 10) / 10;
        const amp = mags[k];
        const db = 20 * Math.log10(Math.max(amp, 1e-4));

        // Find nearest matching harmonic annotation from preset
        let matched: SignalHarmonic | undefined;
        for (const h of activePreset.harmonics) {
          if (Math.abs(h.freqHz - freqHz) <= Math.max(deltaF * 2, 4.0)) {
            matched = h;
            break;
          }
        }

        peaks.push({
          freqHz,
          amplitude: amp,
          magnitudeDb: Math.round(db * 10) / 10,
          matchedHarmonic: matched,
        });
      }
    }

    // Sort descending by amplitude and take top 5
    return peaks.sort((a, b) => b.amplitude - a.amplitude).slice(0, 5);
  }, [fftResult.magnitudes, deltaF, activePreset.harmonics]);

  // 6. SVG Dimensions & Coordinates
  const timeSvgWidth = 800;
  const timeSvgHeight = 220;
  const timePadding = { top: 24, right: 30, bottom: 36, left: 54 };

  const freqSvgWidth = 800;
  const freqSvgHeight = 220;
  const freqPadding = { top: 24, right: 30, bottom: 36, left: 54 };

  // Calculate Time Domain points (displaying up to 500 ms)
  const maxDisplayIndex = Math.min(
    Math.floor((DISPLAY_TIME_MS / 1000) * activePreset.samplingRateHz),
    FFT_SIZE
  );

  const { timePathData, minTimeY, maxTimeY } = useMemo(() => {
    let min = -2.5;
    let max = 2.5;
    for (let i = 0; i < maxDisplayIndex; i++) {
      if (filteredSignal[i] < min) min = filteredSignal[i];
      if (filteredSignal[i] > max) max = filteredSignal[i];
    }
    const margin = (max - min) * 0.15 || 0.5;
    const yMin = min - margin;
    const yMax = max + margin;

    const plotW = timeSvgWidth - timePadding.left - timePadding.right;
    const plotH = timeSvgHeight - timePadding.top - timePadding.bottom;

    const coords: string[] = [];
    for (let i = 0; i < maxDisplayIndex; i++) {
      const x = timePadding.left + (i / (maxDisplayIndex - 1)) * plotW;
      const normalizedY = (filteredSignal[i] - yMin) / (yMax - yMin);
      const y = timePadding.top + plotH - normalizedY * plotH;
      coords.push(`${i === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`);
    }

    return {
      timePathData: coords.join(" "),
      minTimeY: yMin,
      maxTimeY: yMax,
    };
  }, [filteredSignal, maxDisplayIndex, timeSvgWidth, timeSvgHeight, timePadding.left, timePadding.right, timePadding.top, timePadding.bottom]);

  // Calculate Frequency Domain Spectrum Path
  const { freqPathData, freqBars, maxFreqMag } = useMemo(() => {
    const mags = fftResult.magnitudes;
    let maxMag = 1.0;
    for (let i = 1; i < mags.length; i++) {
      if (mags[i] > maxMag) maxMag = mags[i];
    }
    maxMag *= 1.15; // 15% headroom

    const plotW = freqSvgWidth - freqPadding.left - freqPadding.right;
    const plotH = freqSvgHeight - freqPadding.top - freqPadding.bottom;
    const halfN = mags.length;

    const pathCoords: string[] = [];
    const bars: Array<{
      x: number;
      y: number;
      width: number;
      height: number;
      freqHz: number;
      amp: number;
    }> = [];

    // Bin 0 (DC offset) to Nyquist
    for (let k = 0; k < halfN; k++) {
      const freqHz = k * deltaF;
      const x = freqPadding.left + (freqHz / nyquistFreqHz) * plotW;
      const normalizedAmp = Math.min(mags[k] / maxMag, 1.0);
      const barH = normalizedAmp * plotH;
      const y = freqPadding.top + plotH - barH;

      pathCoords.push(`${k === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`);

      // Store bars for key frequencies
      if (k > 0 && k % 2 === 0) {
        bars.push({
          x,
          y,
          width: Math.max((plotW / halfN) * 2, 1.2),
          height: barH,
          freqHz,
          amp: mags[k],
        });
      }
    }

    return {
      freqPathData: pathCoords.join(" "),
      freqBars: bars,
      maxFreqMag: maxMag,
    };
  }, [fftResult.magnitudes, deltaF, nyquistFreqHz, freqSvgWidth, freqSvgHeight, freqPadding.left, freqPadding.right, freqPadding.top, freqPadding.bottom]);

  // Handle preset change
  const handleSelectPreset = useCallback((presetId: string) => {
    setSelectedPresetId(presetId);
    setHoveredPeak(null);
    setHoveredTimeSample(null);
  }, []);

  // Time plot mouse move
  const handleTimeSvgMouseMove = useCallback(
    (e: React.MouseEvent<SVGSVGElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const mouseX = e.clientX - rect.left;
      const scaleX = timeSvgWidth / rect.width;
      const svgX = mouseX * scaleX;

      const plotW = timeSvgWidth - timePadding.left - timePadding.right;
      if (svgX >= timePadding.left && svgX <= timePadding.left + plotW) {
        const ratio = (svgX - timePadding.left) / plotW;
        const index = Math.round(ratio * (maxDisplayIndex - 1));
        if (index >= 0 && index < maxDisplayIndex) {
          const tMs = (index / activePreset.samplingRateHz) * 1000;
          setHoveredTimeSample({
            timeMs: Math.round(tMs * 10) / 10,
            amplitude: Math.round(filteredSignal[index] * 100) / 100,
          });
        }
      } else {
        setHoveredTimeSample(null);
      }
    },
    [timeSvgWidth, timePadding.left, timePadding.right, maxDisplayIndex, activePreset.samplingRateHz, filteredSignal]
  );

  return (
    <div
      data-testid="sensor-time-series-studio"
      className="w-full rounded-[var(--radius-panel)] border border-border bg-surface p-4 sm:p-6 lg:p-8 space-y-8"
    >
      {/* ── Studio Header & Overview ──────────────────────────────────── */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-border pb-6">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="font-mono text-xs text-accent">05 spectral dsp</span>
            <span className="font-mono text-xs text-muted">/ in-browser fast fourier transform</span>
          </div>
          <h2 className="font-display text-ink text-2xl sm:text-3xl font-normal">
            Sensor telemetry time-series &amp; FFT frequency analyzer
          </h2>
          <p className="text-muted text-sm max-w-[var(--measure)] mt-2 leading-relaxed">
            Synthesize continuous physical telemetry, detect vibration defects and mains hum via Cooley-Tukey Radix-2 spectral decomposition, and apply real-time IIR digital notch filters.
          </p>
        </div>

        {/* Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Studio display modes"
          className="flex items-center gap-1.5 p-1 bg-bg border border-border rounded-[var(--radius-control)] shrink-0"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeViewTab === "visualizer"}
            onClick={() => setActiveViewTab("visualizer")}
            className={`px-3 py-1.5 text-xs font-mono rounded-[var(--radius-control)] transition-colors cursor-pointer focus-visible:outline-accent ${
              activeViewTab === "visualizer"
                ? "bg-surface border border-accent text-ink font-medium shadow-sm"
                : "text-muted hover:text-ink hover:bg-surface/50"
            }`}
          >
            Visualizer
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeViewTab === "c-code"}
            onClick={() => setActiveViewTab("c-code")}
            className={`px-3 py-1.5 text-xs font-mono rounded-[var(--radius-control)] transition-colors cursor-pointer focus-visible:outline-accent ${
              activeViewTab === "c-code"
                ? "bg-surface border border-accent text-ink font-medium shadow-sm"
                : "text-muted hover:text-ink hover:bg-surface/50"
            }`}
          >
            CMSIS-DSP Code
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeViewTab === "diagnostics"}
            onClick={() => setActiveViewTab("diagnostics")}
            className={`px-3 py-1.5 text-xs font-mono rounded-[var(--radius-control)] transition-colors cursor-pointer focus-visible:outline-accent ${
              activeViewTab === "diagnostics"
                ? "bg-surface border border-accent text-ink font-medium shadow-sm"
                : "text-muted hover:text-ink hover:bg-surface/50"
            }`}
          >
            Harmonics
          </button>
        </div>
      </div>

      {/* ── 1. Signal Preset Selector Bar ─────────────────────────────── */}
      <section aria-labelledby="signal-presets-heading" className="space-y-3">
        <div className="flex items-center justify-between">
          <label id="signal-presets-heading" className="font-mono text-xs text-muted block">
            Select physical telemetry preset:
          </label>
          <span className="font-mono text-xs text-muted">
            Sampling: <strong className="text-ink">{activePreset.samplingRateHz} Hz</strong> | Nyquist: <strong className="text-accent">{nyquistFreqHz} Hz</strong>
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {signalPresets.map((preset) => {
            const isSelected = preset.id === selectedPresetId;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleSelectPreset(preset.id)}
                aria-pressed={isSelected}
                className={`text-left p-3.5 rounded-[var(--radius-panel)] border transition-all duration-[var(--dur-fast)] cursor-pointer flex flex-col justify-between focus-visible:outline-accent ${
                  isSelected
                    ? "bg-surface border-accent shadow-sm"
                    : "bg-surface/60 border-border hover:border-accent/60 hover:bg-surface"
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1 mb-1">
                    <span className="font-mono text-[10px] text-accent uppercase font-medium">
                      Fundamental: {preset.fundamentalFreqHz} Hz
                    </span>
                    {isSelected && (
                      <span className="w-1.5 h-1.5 rounded-full bg-accent" />
                    )}
                  </div>
                  <h3 className="text-xs font-medium text-ink leading-snug">
                    {preset.name}
                  </h3>
                  <p className="text-[11px] text-muted mt-1.5 line-clamp-2 leading-relaxed">
                    {preset.description}
                  </p>
                </div>

                <div className="mt-3 pt-2 border-t border-border flex items-center justify-between text-[11px] font-mono text-muted">
                  <span>{preset.harmonics.length} components</span>
                  <span>±{(preset.noiseStdDev).toFixed(2)}σ noise</span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* ── 2. Digital Filter Sandbox Controls ────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-[var(--radius-panel)] border border-border bg-bg">
        <div className="flex items-center gap-2">
          <svg
            aria-hidden="true"
            className="w-4 h-4 text-accent shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.75"
          >
            <path d="M4 4h16v3.5L14 13v6l-4 2v-8L4 7.5V4z" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span className="font-mono text-xs text-ink font-medium">Real-Time DSP Filter:</span>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setActiveFilter("raw")}
            className={`px-3 py-1.5 text-xs font-mono rounded-[var(--radius-control)] border transition-all cursor-pointer focus-visible:outline-accent ${
              activeFilter === "raw"
                ? "border-accent bg-accent-dim text-ink font-semibold"
                : "border-border bg-surface text-muted hover:text-ink hover:border-accent/50"
            }`}
          >
            Raw Unfiltered
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter("lowpass")}
            className={`px-3 py-1.5 text-xs font-mono rounded-[var(--radius-control)] border transition-all cursor-pointer focus-visible:outline-accent ${
              activeFilter === "lowpass"
                ? "border-accent bg-accent-dim text-ink font-semibold"
                : "border-border bg-surface text-muted hover:text-ink hover:border-accent/50"
            }`}
          >
            Low-Pass (Cutoff: 40 Hz)
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter("highpass")}
            className={`px-3 py-1.5 text-xs font-mono rounded-[var(--radius-control)] border transition-all cursor-pointer focus-visible:outline-accent ${
              activeFilter === "highpass"
                ? "border-accent bg-accent-dim text-ink font-semibold"
                : "border-border bg-surface text-muted hover:text-ink hover:border-accent/50"
            }`}
          >
            High-Pass (Cutoff: 60 Hz)
          </button>
          <button
            type="button"
            onClick={() => setActiveFilter("notch50")}
            className={`px-3 py-1.5 text-xs font-mono rounded-[var(--radius-control)] border transition-all cursor-pointer focus-visible:outline-accent ${
              activeFilter === "notch50"
                ? "border-accent bg-accent-dim text-ink font-semibold ring-1 ring-accent"
                : "border-border bg-surface text-muted hover:text-ink hover:border-accent/50"
            }`}
          >
            50 Hz Notch Filter
          </button>
        </div>
      </div>

      {/* ── 3. Dual-View Visualizer ───────────────────────────────────── */}
      {activeViewTab === "visualizer" && (
        <div className="space-y-6">
          {/* Top Canvas: Time-Domain Waveform */}
          <div className="border border-border bg-bg rounded-[var(--radius-panel)] p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-accent font-semibold">Waveform View [Time Domain]</span>
                <span className="font-mono text-[11px] text-muted">
                  y(t) vs time (0 to {DISPLAY_TIME_MS} ms)
                </span>
              </div>
              <div className="flex items-center gap-3 font-mono text-xs">
                {hoveredTimeSample ? (
                  <span className="text-accent bg-accent-dim/60 px-2 py-0.5 rounded-[var(--radius-control)] border border-accent/40">
                    t: {hoveredTimeSample.timeMs} ms | y: {hoveredTimeSample.amplitude} V
                  </span>
                ) : (
                  <span className="text-muted text-[11px]">Hover waveform to scrub</span>
                )}
                <span className="text-muted text-[11px]">Filter: <strong className="text-ink">{activeFilter}</strong></span>
              </div>
            </div>

            {/* Time Domain SVG Canvas */}
            <div
              tabIndex={0}
              role="region"
              aria-label="Time domain signal amplitude graph"
              className="w-full overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <svg
                viewBox={`0 0 ${timeSvgWidth} ${timeSvgHeight}`}
                className="w-full h-auto min-w-[600px] select-none block"
                onMouseMove={handleTimeSvgMouseMove}
                onMouseLeave={() => setHoveredTimeSample(null)}
                aria-label="Time domain signal amplitude graph"
              >
                {/* Background & Grid Lines */}
                <rect x="0" y="0" width={timeSvgWidth} height={timeSvgHeight} fill="var(--bg)" />

                {/* Horizontal Grid lines */}
                {[-2, -1, 0, 1, 2].map((gVal) => {
                  const plotH = timeSvgHeight - timePadding.top - timePadding.bottom;
                  const normalizedY = (gVal - minTimeY) / (maxTimeY - minTimeY);
                  const y = timePadding.top + plotH - normalizedY * plotH;
                  if (y < timePadding.top || y > timePadding.top + plotH) return null;
                  return (
                    <g key={gVal}>
                      <line
                        x1={timePadding.left}
                        y1={y}
                        x2={timeSvgWidth - timePadding.right}
                        y2={y}
                        stroke="var(--border)"
                        strokeDasharray={gVal === 0 ? "none" : "3,3"}
                        strokeWidth={gVal === 0 ? "1.5" : "1"}
                      />
                      <text
                        x={timePadding.left - 8}
                        y={y + 3}
                        fill="var(--muted)"
                        fontSize="10"
                        fontFamily="monospace"
                        textAnchor="end"
                      >
                        {gVal > 0 ? `+${gVal}` : gVal}V
                      </text>
                    </g>
                  );
                })}

                {/* Vertical Time Grid lines (0 to 500 ms) */}
                {[0, 100, 200, 300, 400, 500].map((tMs) => {
                  const plotW = timeSvgWidth - timePadding.left - timePadding.right;
                  const x = timePadding.left + (tMs / DISPLAY_TIME_MS) * plotW;
                  return (
                    <g key={tMs}>
                      <line
                        x1={x}
                        y1={timePadding.top}
                        x2={x}
                        y2={timeSvgHeight - timePadding.bottom}
                        stroke="var(--border)"
                        strokeDasharray="3,3"
                        strokeWidth="1"
                      />
                      <text
                        x={x}
                        y={timeSvgHeight - 12}
                        fill="var(--muted)"
                        fontSize="10"
                        fontFamily="monospace"
                        textAnchor="middle"
                      >
                        {tMs}ms
                      </text>
                    </g>
                  );
                })}

                {/* Waveform Continuous Trace */}
                <path
                  d={timePathData}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Hover Indicator Crosshair */}
                {hoveredTimeSample && (
                  <g>
                    {(() => {
                      const plotW = timeSvgWidth - timePadding.left - timePadding.right;
                      const plotH = timeSvgHeight - timePadding.top - timePadding.bottom;
                      const x = timePadding.left + (hoveredTimeSample.timeMs / DISPLAY_TIME_MS) * plotW;
                      const normalizedY = (hoveredTimeSample.amplitude - minTimeY) / (maxTimeY - minTimeY);
                      const y = timePadding.top + plotH - normalizedY * plotH;
                      return (
                        <>
                          <line
                            x1={x}
                            y1={timePadding.top}
                            x2={x}
                            y2={timeSvgHeight - timePadding.bottom}
                            stroke="var(--accent)"
                            strokeWidth="1"
                            strokeDasharray="2,2"
                          />
                          <circle cx={x} cy={y} r="4" fill="var(--accent)" stroke="var(--ink)" strokeWidth="1.5" />
                        </>
                      );
                    })()}
                  </g>
                )}
              </svg>
            </div>
          </div>

          {/* Bottom Canvas: Frequency-Domain FFT Spectrum */}
          <div className="border border-border bg-bg rounded-[var(--radius-panel)] p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-border/60 pb-2">
              <div className="flex items-center gap-2">
                <span className="font-mono text-xs text-accent font-semibold">Spectral Frequency Decomposition [FFT Domain]</span>
                <span className="font-mono text-[11px] text-muted">
                  Power Spectral Density: 0 Hz to {nyquistFreqHz} Hz (Nyquist limit)
                </span>
              </div>
              <div className="flex items-center gap-2 font-mono text-xs">
                {hoveredPeak ? (
                  <span className="text-accent bg-accent-dim/60 px-2 py-0.5 rounded-[var(--radius-control)] border border-accent/40 font-semibold">
                    {hoveredPeak.matchedHarmonic?.label || "Spectral Peak"}: {hoveredPeak.freqHz} Hz | {hoveredPeak.amplitude.toFixed(2)} V ({hoveredPeak.magnitudeDb} dBV)
                  </span>
                ) : (
                  <span className="text-muted text-[11px]">Hover peaks for harmonic physical analysis</span>
                )}
              </div>
            </div>

            {/* Frequency Domain SVG Spectrum */}
            <div
              tabIndex={0}
              role="region"
              aria-label="Frequency domain FFT spectral magnitude plot"
              className="w-full overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <svg
                viewBox={`0 0 ${freqSvgWidth} ${freqSvgHeight}`}
                className="w-full h-auto min-w-[600px] select-none block"
                aria-label="Frequency domain FFT spectral magnitude plot"
              >
                {/* Background */}
                <rect x="0" y="0" width={freqSvgWidth} height={freqSvgHeight} fill="var(--bg)" />

                {/* Horizontal Magnitude Grid Lines */}
                {[0.5, 1.0, 1.5, 2.0].map((magVal) => {
                  const plotH = freqSvgHeight - freqPadding.top - freqPadding.bottom;
                  const y = freqPadding.top + plotH - (magVal / maxFreqMag) * plotH;
                  if (y < freqPadding.top || y > freqPadding.top + plotH) return null;
                  return (
                    <g key={magVal}>
                      <line
                        x1={freqPadding.left}
                        y1={y}
                        x2={freqSvgWidth - freqPadding.right}
                        y2={y}
                        stroke="var(--border)"
                        strokeDasharray="3,3"
                        strokeWidth="1"
                      />
                      <text
                        x={freqPadding.left - 8}
                        y={y + 3}
                        fill="var(--muted)"
                        fontSize="10"
                        fontFamily="monospace"
                        textAnchor="end"
                      >
                        {magVal.toFixed(1)}V
                      </text>
                    </g>
                  );
                })}

                {/* Vertical Frequency Grid Lines */}
                {[0, 50, 100, 150, 200, 250, 300, 350, 400, 450, 500].filter((f) => f <= nyquistFreqHz).map((fHz) => {
                  const plotW = freqSvgWidth - freqPadding.left - freqPadding.right;
                  const x = freqPadding.left + (fHz / nyquistFreqHz) * plotW;
                  return (
                    <g key={fHz}>
                      <line
                        x1={x}
                        y1={freqPadding.top}
                        x2={x}
                        y2={freqSvgHeight - freqPadding.bottom}
                        stroke="var(--border)"
                        strokeDasharray="3,3"
                        strokeWidth="1"
                      />
                      <text
                        x={x}
                        y={freqSvgHeight - 12}
                        fill="var(--muted)"
                        fontSize="10"
                        fontFamily="monospace"
                        textAnchor="middle"
                      >
                        {fHz}Hz
                      </text>
                    </g>
                  );
                })}

                {/* Spectrum Bars */}
                {freqBars.map((b, idx) => (
                  <rect
                    key={idx}
                    x={b.x}
                    y={b.y}
                    width={b.width}
                    height={b.height}
                    fill="var(--accent)"
                    opacity="0.35"
                  />
                ))}

                {/* Continuous Envelope Contour */}
                <path
                  d={freqPathData}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* Identified Dominant Peaks Marker Overlays */}
                {detectedPeaks.map((peak, idx) => {
                  const plotW = freqSvgWidth - freqPadding.left - freqPadding.right;
                  const plotH = freqSvgHeight - freqPadding.top - freqPadding.bottom;
                  const x = freqPadding.left + (peak.freqHz / nyquistFreqHz) * plotW;
                  const y = freqPadding.top + plotH - (peak.amplitude / maxFreqMag) * plotH;

                  return (
                    <g
                      key={idx}
                      className="cursor-pointer group"
                      onMouseEnter={() => setHoveredPeak(peak)}
                      onMouseLeave={() => setHoveredPeak(null)}
                      tabIndex={0}
                      role="button"
                      aria-label={`Peak at ${peak.freqHz} Hz with amplitude ${peak.amplitude.toFixed(2)} V`}
                    >
                      <circle cx={x} cy={y} r="5" fill="var(--accent)" stroke="var(--ink)" strokeWidth="1.5" />
                      <line
                        x1={x}
                        y1={y}
                        x2={x}
                        y2={freqSvgHeight - freqPadding.bottom}
                        stroke="var(--accent)"
                        strokeWidth="1"
                        strokeDasharray="2,2"
                      />
                      <rect
                        x={x - 28}
                        y={y - 20}
                        width="56"
                        height="16"
                        rx="3"
                        fill="var(--surface)"
                        stroke="var(--border)"
                      />
                      <text
                        x={x}
                        y={y - 8}
                        fill="var(--ink)"
                        fontSize="9"
                        fontFamily="monospace"
                        textAnchor="middle"
                        fontWeight="600"
                      >
                        {peak.freqHz} Hz
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>
        </div>
      )}

      {/* ── 4. CMSIS-DSP C Code Tab ───────────────────────────────────── */}
      {activeViewTab === "c-code" && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-border pb-3">
            <div>
              <h3 className="text-base font-medium text-ink">
                CMSIS-DSP Embedded C Implementation
              </h3>
              <p className="text-xs text-muted mt-0.5">
                Hardware-accelerated Radix-4 / Fast RFFT routines for ARM Cortex-M FPU architectures.
              </p>
            </div>
            <CopyButton
              textToCopy={generateCmsisDspCode(activePreset, activeFilter)}
              label="Copy CMSIS-DSP C Code"
            />
          </div>

          <pre
            tabIndex={0}
            role="region"
            aria-label="CMSIS-DSP implementation code"
            className="p-4 rounded-[var(--radius-panel)] border border-border bg-bg text-ink font-mono text-xs overflow-x-auto leading-relaxed max-h-[460px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <code>{generateCmsisDspCode(activePreset, activeFilter)}</code>
          </pre>
        </div>
      )}

      {/* ── 5. Harmonics Breakdown Diagnostics Tab ────────────────────── */}
      {activeViewTab === "diagnostics" && (
        <div className="space-y-4">
          <div className="border-b border-border pb-3">
            <h3 className="text-base font-medium text-ink">
              Harmonic Structure &amp; Physical Fault Signatures
            </h3>
            <p className="text-xs text-muted mt-0.5">
              Correlating frequency domain peak harmonics to real-world mechanical defects and electromagnetic interference.
            </p>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-label="Harmonic Structure and Fault Signatures table"
            className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <table className="w-full text-left font-mono text-xs border border-border rounded-[var(--radius-panel)]">
              <thead className="bg-bg border-b border-border text-muted">
                <tr>
                  <th className="p-3">Harmonic Component</th>
                  <th className="p-3">Target Frequency</th>
                  <th className="p-3">Simulated Amplitude</th>
                  <th className="p-3">Detected Status</th>
                  <th className="p-3">Physical Engineering Meaning</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {activePreset.harmonics.map((h, i) => {
                  const detected = detectedPeaks.find((p) => Math.abs(p.freqHz - h.freqHz) <= 3.0);
                  return (
                    <tr key={i} className="hover:bg-bg/40">
                      <td className="p-3 text-ink font-semibold">{h.label}</td>
                      <td className="p-3 text-accent">{h.freqHz} Hz</td>
                      <td className="p-3 text-muted">{h.amplitude.toFixed(2)} V</td>
                      <td className="p-3">
                        {detected ? (
                          <span className="px-2 py-0.5 rounded-[var(--radius-control)] bg-accent-dim text-accent border border-accent/40 font-semibold">
                            Peak Detected ({detected.freqHz} Hz)
                          </span>
                        ) : (
                          <span className="px-2 py-0.5 rounded-[var(--radius-control)] bg-surface text-muted border border-border">
                            {activeFilter !== "raw" ? "Filtered Out" : "Below Threshold"}
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-muted text-[11px] font-sans">
                        {h.freqHz === 50
                          ? "Mains power-line magnetic inductive coupling (50Hz ground loop)."
                          : h.freqHz === 88
                          ? "Ball Pass Frequency Outer race bearing defect (micro-flaking on bearing raceway)."
                          : h.freqHz === 176
                          ? "Second harmonic of bearing defect caused by double-impact raceway rotation."
                          : "Primary motor shaft rotation speed (1X RPM)."}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
