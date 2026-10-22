"use client";

import React, {
  useState,
  useCallback,
  useMemo,
  useId,
} from "react";
import sensorPresets from "@/content/sensor-calibration.json";
import { CopyButton } from "@/src/components/CopyButton";

/* ── Types ─────────────────────────────────────────────────────────────────── */

type ModelType = "steinhart-hart" | "linear" | "polynomial";

interface CalibrationPoint {
  rawAdc: number;
  measured: number;
}

interface SensorPreset {
  id: string;
  name: string;
  category: string;
  adcResolutionBits: number;
  inputVoltage: number;
  referenceResistorOhms: number;
  unit: string;
  defaultPoints: CalibrationPoint[];
  modelType: ModelType;
  description: string;
}

interface LinearResult {
  slope: number;
  intercept: number;
  r2: number;
}

interface SteinhartResult {
  A: number;
  B: number;
  C: number;
}

interface PolynomialResult {
  A: number;
  B: number;
  C: number;
}

type RegressionResult =
  | { type: "linear"; data: LinearResult }
  | { type: "steinhart-hart"; data: SteinhartResult }
  | { type: "polynomial"; data: PolynomialResult };

/* ── Math helpers ───────────────────────────────────────────────────────────── */

function linReg(xs: number[], ys: number[]): LinearResult {
  const n = xs.length;
  if (n < 2) return { slope: 0, intercept: 0, r2: 0 };
  const sumX = xs.reduce((a, b) => a + b, 0);
  const sumY = ys.reduce((a, b) => a + b, 0);
  const sumXY = xs.reduce((a, x, i) => a + x * ys[i], 0);
  const sumXX = xs.reduce((a, x) => a + x * x, 0);
  const denom = n * sumXX - sumX * sumX;
  if (denom === 0) return { slope: 0, intercept: sumY / n, r2: 0 };
  const slope = (n * sumXY - sumX * sumY) / denom;
  const intercept = (sumY - slope * sumX) / n;
  const yMean = sumY / n;
  const ssTot = ys.reduce((a, y) => a + (y - yMean) ** 2, 0);
  const ssRes = ys.reduce((a, y, i) => a + (y - (slope * xs[i] + intercept)) ** 2, 0);
  const r2 = ssTot === 0 ? 1 : 1 - ssRes / ssTot;
  return { slope, intercept, r2 };
}

/** Solve 3x3 system via Cramer's rule for Steinhart-Hart / polynomial fits */
function solve3x3(A: number[][], b: number[]): [number, number, number] | null {
  const det = (m: number[][]): number =>
    m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
    m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
    m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const D = det(A);
  if (Math.abs(D) < 1e-30) return null;
  const sub = (col: number) =>
    A.map((row, ri) => row.map((v, ci) => (ci === col ? b[ri] : v)));
  return [det(sub(0)) / D, det(sub(1)) / D, det(sub(2)) / D];
}

function steinhartFit(preset: SensorPreset, points: CalibrationPoint[]): SteinhartResult {
  const valid = points.filter(
    (p) => p.rawAdc > 0 && p.rawAdc < (1 << preset.adcResolutionBits) - 1 && p.measured > -273.15
  );
  if (valid.length < 3) {
    return { A: 0.001129148, B: 0.000234125, C: 8.76741e-8 };
  }
  // Sample 3 evenly spaced
  const step = Math.floor(valid.length / 3);
  const trio = [valid[0], valid[step], valid[2 * step]];
  const maxAdc = (1 << preset.adcResolutionBits) - 1;
  const rows: number[][] = [];
  const b: number[] = [];
  for (const pt of trio) {
    const v = (pt.rawAdc / maxAdc) * preset.inputVoltage;
    const r = preset.referenceResistorOhms * (preset.inputVoltage / v - 1);
    if (r <= 0) continue;
    const lnR = Math.log(r);
    const T = pt.measured + 273.15;
    rows.push([1, lnR, lnR ** 3]);
    b.push(1 / T);
  }
  if (rows.length < 3) return { A: 0.001129148, B: 0.000234125, C: 8.76741e-8 };
  const result = solve3x3(rows, b);
  if (!result) return { A: 0.001129148, B: 0.000234125, C: 8.76741e-8 };
  return { A: result[0], B: result[1], C: result[2] };
}

function polynomialFit(points: CalibrationPoint[]): PolynomialResult {
  if (points.length < 3) return { A: 0, B: 0, C: 0 };
  const xs = points.map((p) => p.rawAdc);
  const ys = points.map((p) => p.measured);
  const n = xs.length;
  const s = (fn: (x: number) => number) => xs.reduce((a, x) => a + fn(x), 0);
  const sy = (fn: (x: number, i: number) => number) => xs.reduce((a, x, i) => a + fn(x, i), 0);
  const mat = [
    [s((x) => x ** 4), s((x) => x ** 3), s((x) => x ** 2)],
    [s((x) => x ** 3), s((x) => x ** 2), s((x) => x)],
    [s((x) => x ** 2), s((x) => x), n],
  ];
  const rhs = [
    sy((x, i) => x ** 2 * ys[i]),
    sy((x, i) => x * ys[i]),
    sy((_, i) => ys[i]),
  ];
  const result = solve3x3(mat, rhs);
  if (!result) return { A: 0, B: 0, C: 0 };
  return { A: result[0], B: result[1], C: result[2] };
}

function computeRegression(
  preset: SensorPreset,
  points: CalibrationPoint[]
): RegressionResult {
  if (preset.modelType === "steinhart-hart") {
    return { type: "steinhart-hart", data: steinhartFit(preset, points) };
  }
  if (preset.modelType === "polynomial") {
    return { type: "polynomial", data: polynomialFit(points) };
  }
  const xs = points.map((p) => p.rawAdc);
  const ys = points.map((p) => p.measured);
  return { type: "linear", data: linReg(xs, ys) };
}

function evalFitted(
  rawAdc: number,
  preset: SensorPreset,
  reg: RegressionResult
): number {
  if (reg.type === "linear") {
    return reg.data.slope * rawAdc + reg.data.intercept;
  }
  if (reg.type === "steinhart-hart") {
    const maxAdc = (1 << preset.adcResolutionBits) - 1;
    const v = (rawAdc / maxAdc) * preset.inputVoltage;
    if (v <= 0 || v >= preset.inputVoltage) return NaN;
    const r = preset.referenceResistorOhms * (preset.inputVoltage / v - 1);
    if (r <= 0) return NaN;
    const lnR = Math.log(r);
    const { A, B, C } = reg.data;
    const invT = A + B * lnR + C * lnR ** 3;
    return 1 / invT - 273.15;
  }
  // polynomial
  const { A, B, C } = reg.data as PolynomialResult;
  return A * rawAdc ** 2 + B * rawAdc + C;
}

/* ── Firmware Code Generator ─────────────────────────────────────────────── */

function generateFirmwareCode(preset: SensorPreset, reg: RegressionResult): string {
  const maxAdc = (1 << preset.adcResolutionBits) - 1;
  const fnName = `adc_to_${preset.unit.replace(/[^a-zA-Z0-9]/g, "_").replace(/__+/g, "_").toLowerCase()}`;

  if (reg.type === "linear") {
    const { slope, intercept, r2 } = reg.data;
    return `// ${preset.name} — Linear Calibration
// Sensor: ${preset.description}
// R² = ${r2.toFixed(5)}
//
// Usage: float result = ${fnName}(raw_adc);

float ${fnName}(uint${preset.adcResolutionBits <= 16 ? "16" : "32"}_t raw_adc) {
    // Linear transfer function: y = mx + c
    const float SLOPE     = ${slope.toExponential(6)}f;
    const float INTERCEPT = ${intercept.toExponential(6)}f;
    return SLOPE * (float)raw_adc + INTERCEPT;
}`;
  }

  if (reg.type === "steinhart-hart") {
    const { A, B, C } = reg.data;
    return `// ${preset.name} — Steinhart-Hart Thermistor
// Sensor: ${preset.description}
// Vcc = ${preset.inputVoltage}V, R_ref = ${preset.referenceResistorOhms}Ω, ADC bits = ${preset.adcResolutionBits}
//
// Usage: float temp_c = ${fnName}(raw_adc);

float ${fnName}(uint16_t raw_adc) {
    // Steinhart-Hart equation: 1/T = A + B*ln(R) + C*(ln(R))^3
    const float VCC       = ${preset.inputVoltage.toFixed(2)}f;
    const float R_REF     = ${preset.referenceResistorOhms.toFixed(1)}f;
    const float ADC_MAX   = ${maxAdc}.0f;
    const float SH_A      = ${A.toExponential(8)}f;
    const float SH_B      = ${B.toExponential(8)}f;
    const float SH_C      = ${C.toExponential(8)}f;

    float voltage = ((float)raw_adc / ADC_MAX) * VCC;
    if (voltage <= 0.0f || voltage >= VCC) return -999.0f; // out of range

    float resistance = R_REF * (VCC / voltage - 1.0f);
    if (resistance <= 0.0f) return -999.0f;

    float ln_r    = logf(resistance);
    float inv_T   = SH_A + SH_B * ln_r + SH_C * (ln_r * ln_r * ln_r);
    float temp_K  = 1.0f / inv_T;
    return temp_K - 273.15f; // Convert Kelvin to Celsius
}`;
  }

  // polynomial
  const { A, B, C } = reg.data as PolynomialResult;
  return `// ${preset.name} — Polynomial Calibration
// Sensor: ${preset.description}
// ADC bits = ${preset.adcResolutionBits}
//
// Usage: float result = ${fnName}(raw_adc);

float ${fnName}(uint16_t raw_adc) {
    // Quadratic polynomial: y = A*x² + B*x + C
    const float COEFF_A = ${A.toExponential(6)}f;
    const float COEFF_B = ${B.toExponential(6)}f;
    const float COEFF_C = ${C.toExponential(6)}f;

    float x = (float)raw_adc;
    return COEFF_A * x * x + COEFF_B * x + COEFF_C;
}`;
}

/* ── SVG Curve Plotter ───────────────────────────────────────────────────── */

interface CurvePlotProps {
  points: CalibrationPoint[];
  preset: SensorPreset;
  regression: RegressionResult;
}

function CurvePlot({ points, preset, regression }: CurvePlotProps) {
  const [tooltip, setTooltip] = useState<{
    x: number;
    y: number;
    raw: number;
    val: number;
  } | null>(null);

  const W = 560;
  const H = 320;
  const PAD = { top: 20, right: 20, bottom: 52, left: 58 };
  const plotW = W - PAD.left - PAD.right;
  const plotH = H - PAD.top - PAD.bottom;

  const allRaw = points.map((p) => p.rawAdc);
  const allMeasured = points.map((p) => p.measured);

  const rawMin = Math.min(...allRaw);
  const rawMax = Math.max(...allRaw);
  const measMin = Math.min(...allMeasured);
  const measMax = Math.max(...allMeasured);

  const rawRange = rawMax - rawMin || 1;
  const measRange = measMax - measMin || 1;

  const toSvgX = (raw: number) =>
    PAD.left + ((raw - rawMin) / rawRange) * plotW;
  const toSvgY = (val: number) =>
    PAD.top + plotH - ((val - measMin) / measRange) * plotH;

  // Generate smooth trendline by sampling 80 points
  const trendPoints = useMemo(() => {
    const samples = 80;
    const pts: string[] = [];
    for (let i = 0; i <= samples; i++) {
      const raw = rawMin + (i / samples) * rawRange;
      const val = evalFitted(raw, preset, regression);
      if (!isNaN(val) && isFinite(val)) {
        const clampedVal = Math.max(measMin - measRange * 0.1, Math.min(measMax + measRange * 0.1, val));
        pts.push(`${toSvgX(raw).toFixed(1)},${toSvgY(clampedVal).toFixed(1)}`);
      }
    }
    return pts.join(" ");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [points, preset, regression]);

  // Grid lines
  const xTicks = 5;
  const yTicks = 5;

  return (
    <figure
      aria-label={`Calibration curve for ${preset.name}`}
      className="relative w-full overflow-x-auto"
    >
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto"
        role="img"
        aria-label={`SVG calibration curve: ${preset.name}`}
      >
        {/* Grid background */}
        <rect
          x={PAD.left}
          y={PAD.top}
          width={plotW}
          height={plotH}
          fill="var(--surface)"
          stroke="var(--border)"
          strokeWidth="1"
        />

        {/* Grid lines */}
        {Array.from({ length: xTicks + 1 }, (_, i) => {
          const x = PAD.left + (i / xTicks) * plotW;
          const raw = rawMin + (i / xTicks) * rawRange;
          return (
            <g key={`xg-${i}`}>
              <line
                x1={x}
                y1={PAD.top}
                x2={x}
                y2={PAD.top + plotH}
                stroke="var(--border)"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <text
                x={x}
                y={PAD.top + plotH + 16}
                textAnchor="middle"
                fontSize="10"
                fill="var(--muted)"
                fontFamily="var(--font-mono, monospace)"
              >
                {Math.round(raw)}
              </text>
            </g>
          );
        })}
        {Array.from({ length: yTicks + 1 }, (_, i) => {
          const y = PAD.top + plotH - (i / yTicks) * plotH;
          const val = measMin + (i / yTicks) * measRange;
          return (
            <g key={`yg-${i}`}>
              <line
                x1={PAD.left}
                y1={y}
                x2={PAD.left + plotW}
                y2={y}
                stroke="var(--border)"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <text
                x={PAD.left - 6}
                y={y + 4}
                textAnchor="end"
                fontSize="10"
                fill="var(--muted)"
                fontFamily="var(--font-mono, monospace)"
              >
                {val.toFixed(val % 1 === 0 ? 0 : 1)}
              </text>
            </g>
          );
        })}

        {/* Axis labels */}
        <text
          x={PAD.left + plotW / 2}
          y={H - 6}
          textAnchor="middle"
          fontSize="11"
          fill="var(--muted)"
          fontFamily="var(--font-mono, monospace)"
        >
          Raw ADC
        </text>
        <text
          x={14}
          y={PAD.top + plotH / 2}
          textAnchor="middle"
          fontSize="11"
          fill="var(--muted)"
          fontFamily="var(--font-mono, monospace)"
          transform={`rotate(-90, 14, ${PAD.top + plotH / 2})`}
        >
          {preset.unit}
        </text>

        {/* Trendline */}
        {trendPoints && (
          <polyline
            points={trendPoints}
            fill="none"
            stroke="var(--accent)"
            strokeWidth="1.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            opacity="0.8"
          />
        )}

        {/* Data points */}
        {points.map((pt, idx) => {
          const cx = toSvgX(pt.rawAdc);
          const cy = toSvgY(pt.measured);
          return (
            <g key={idx}>
              <circle
                cx={cx}
                cy={cy}
                r={6}
                fill="var(--bg)"
                stroke="var(--accent)"
                strokeWidth="2"
                style={{ cursor: "crosshair" }}
                onMouseEnter={() =>
                  setTooltip({ x: cx, y: cy, raw: pt.rawAdc, val: pt.measured })
                }
                onMouseLeave={() => setTooltip(null)}
                role="img"
                aria-label={`Data point: ADC ${pt.rawAdc}, ${pt.measured} ${preset.unit}`}
              />
              <circle cx={cx} cy={cy} r={2.5} fill="var(--accent)" />
            </g>
          );
        })}

        {/* Tooltip */}
        {tooltip && (
          <g>
            <rect
              x={Math.min(tooltip.x + 8, W - 110)}
              y={Math.max(tooltip.y - 30, PAD.top)}
              width={102}
              height={38}
              rx="2"
              fill="var(--surface)"
              stroke="var(--border)"
              strokeWidth="1"
            />
            <text
              x={Math.min(tooltip.x + 14, W - 104)}
              y={Math.max(tooltip.y - 16, PAD.top + 14)}
              fontSize="10"
              fill="var(--ink)"
              fontFamily="var(--font-mono, monospace)"
            >
              ADC: {tooltip.raw}
            </text>
            <text
              x={Math.min(tooltip.x + 14, W - 104)}
              y={Math.max(tooltip.y - 2, PAD.top + 28)}
              fontSize="10"
              fill="var(--accent)"
              fontFamily="var(--font-mono, monospace)"
            >
              {tooltip.val.toFixed(2)} {preset.unit}
            </text>
          </g>
        )}
      </svg>
      <figcaption className="text-[11px] font-mono text-muted text-center mt-1">
        {preset.name} — {preset.modelType} fit
      </figcaption>
    </figure>
  );
}

/* ── Coefficient Display ─────────────────────────────────────────────────── */

function CoeffPanel({ regression }: { regression: RegressionResult }) {
  if (regression.type === "linear") {
    const { slope, intercept, r2 } = regression.data;
    return (
      <dl className="grid grid-cols-3 gap-3">
        <CoeffItem label="Slope (m)" value={slope.toExponential(4)} />
        <CoeffItem label="Intercept (c)" value={intercept.toExponential(4)} />
        <CoeffItem label="R²" value={r2.toFixed(5)} highlight={r2 > 0.99} />
      </dl>
    );
  }
  if (regression.type === "steinhart-hart") {
    const { A, B, C } = regression.data;
    return (
      <dl className="grid grid-cols-3 gap-3">
        <CoeffItem label="A" value={A.toExponential(5)} />
        <CoeffItem label="B" value={B.toExponential(5)} />
        <CoeffItem label="C" value={C.toExponential(5)} />
      </dl>
    );
  }
  const { A, B, C } = regression.data as PolynomialResult;
  return (
    <dl className="grid grid-cols-3 gap-3">
      <CoeffItem label="A (x²)" value={A.toExponential(4)} />
      <CoeffItem label="B (x)" value={B.toExponential(4)} />
      <CoeffItem label="C (const)" value={C.toExponential(4)} />
    </dl>
  );
}

function CoeffItem({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string;
  highlight?: boolean;
}) {
  return (
    <div className="bg-bg border border-border rounded-[var(--radius-panel)] px-3 py-2.5">
      <dt className="text-[10px] font-mono text-muted mb-1">{label}</dt>
      <dd
        className={[
          "font-mono text-xs break-all",
          highlight ? "text-accent font-medium" : "text-ink",
        ].join(" ")}
      >
        {value}
      </dd>
    </div>
  );
}

/* ── Main Component ─────────────────────────────────────────────────────── */

const presets = sensorPresets as SensorPreset[];

export function SensorCalibrationStudio() {
  const [selectedId, setSelectedId] = useState<string>(presets[0].id);
  const [pointsMap, setPointsMap] = useState<Record<string, CalibrationPoint[]>>(
    () =>
      Object.fromEntries(
        presets.map((p) => [p.id, p.defaultPoints.map((pt) => ({ ...pt }))])
      )
  );
  const selectorId = useId();

  const preset = useMemo(
    () => presets.find((p) => p.id === selectedId) ?? presets[0],
    [selectedId]
  );
  const points = pointsMap[selectedId] ?? preset.defaultPoints.map((pt) => ({ ...pt }));

  const regression = useMemo(
    () => computeRegression(preset, points),
    [preset, points]
  );

  const firmwareCode = useMemo(
    () => generateFirmwareCode(preset, regression),
    [preset, regression]
  );

  // Point editing
  const updatePoint = useCallback(
    (idx: number, field: keyof CalibrationPoint, raw: string) => {
      const num = parseFloat(raw);
      if (isNaN(num)) return;
      setPointsMap((prev) => {
        const arr = [...(prev[selectedId] ?? [])];
        arr[idx] = { ...arr[idx], [field]: num };
        return { ...prev, [selectedId]: arr };
      });
    },
    [selectedId]
  );

  const addPoint = useCallback(() => {
    setPointsMap((prev) => {
      const arr = prev[selectedId] ?? [];
      const lastRaw = arr.length ? arr[arr.length - 1].rawAdc : 0;
      const lastVal = arr.length ? arr[arr.length - 1].measured : 0;
      return {
        ...prev,
        [selectedId]: [...arr, { rawAdc: Math.round(lastRaw * 0.8), measured: lastVal + 25 }],
      };
    });
  }, [selectedId]);

  const removePoint = useCallback(
    (idx: number) => {
      setPointsMap((prev) => {
        const arr = [...(prev[selectedId] ?? [])];
        if (arr.length <= 2) return prev; // keep minimum 2 points
        arr.splice(idx, 1);
        return { ...prev, [selectedId]: arr };
      });
    },
    [selectedId]
  );

  const resetPoints = useCallback(() => {
    setPointsMap((prev) => ({
      ...prev,
      [selectedId]: preset.defaultPoints.map((pt) => ({ ...pt })),
    }));
  }, [selectedId, preset]);

  const categoryColor: Record<string, string> = {
    Temperature: "text-ink border-border",
    "Force / Weight": "text-ink border-border",
    Illuminance: "text-ink border-border",
  };

  return (
    <section
      aria-label="Sensor calibration studio"
      className="space-y-8"
    >
      {/* Header */}
      <div>
        <div className="flex items-center gap-2 mb-2">
          <span className="font-mono text-xs text-accent">04.4 calibration</span>
          <span className="font-mono text-xs text-muted">/ transfer function playground</span>
        </div>
        <h2 className="font-display text-2xl text-ink mb-2">
          Sensor calibration studio
        </h2>
        <p className="text-muted text-sm max-w-[var(--measure)]">
          Choose a sensor preset, tune calibration points, inspect live regression
          coefficients, and export production-ready Arduino / ESP32 firmware code.
        </p>
      </div>

      {/* Sensor Selector */}
      <fieldset
        className="border border-border rounded-[var(--radius-panel)] p-4 space-y-3"
      >
        <legend className="font-mono text-xs text-muted px-1">
          Sensor preset
        </legend>
        <div className="flex flex-wrap gap-3">
          {presets.map((p) => {
            const isSelected = p.id === selectedId;
            const inputId = `${selectorId}-${p.id}`;
            return (
              <label
                key={p.id}
                htmlFor={inputId}
                className={[
                  "flex items-start gap-3 px-4 py-3 border rounded-[var(--radius-panel)] cursor-pointer",
                  "transition-colors duration-[var(--dur-fast)]",
                  isSelected
                    ? "border-accent bg-accent-dim"
                    : "border-border bg-surface hover:border-accent/50 hover:bg-accent-dim/40",
                ].join(" ")}
              >
                <input
                  id={inputId}
                  type="radio"
                  name={`${selectorId}-sensor`}
                  value={p.id}
                  checked={isSelected}
                  onChange={() => setSelectedId(p.id)}
                  className="mt-0.5 accent-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                />
                <div className="min-w-0">
                  <span className="block text-sm font-sans text-ink leading-tight">
                    {p.name}
                  </span>
                  <span
                    className={[
                      "inline-block mt-1 text-[10px] font-mono px-1.5 py-0.5 border rounded-[var(--radius-control)]",
                      categoryColor[p.category] ?? "text-muted border-border",
                    ].join(" ")}
                  >
                    {p.category}
                  </span>
                  <span className="block mt-1.5 text-[11px] text-muted font-sans leading-snug max-w-[18ch]">
                    {p.description}
                  </span>
                </div>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Two-column layout: table left, curve right */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_1.4fr] gap-6 items-start">
        {/* Calibration Data Table */}
        <div className="border border-border rounded-[var(--radius-panel)] overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-surface">
            <span className="font-mono text-xs text-muted">
              Calibration data table
            </span>
            <button
              type="button"
              onClick={resetPoints}
              className={[
                "inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-sans",
                "border border-border rounded-[var(--radius-control)]",
                "text-muted hover:text-accent hover:border-accent hover:bg-accent-dim",
                "transition-colors duration-[var(--dur-fast)] active:translate-y-[1px]",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent",
              ].join(" ")}
              aria-label="Reset calibration points to defaults"
            >
              <svg
                aria-hidden="true"
                className="w-3.5 h-3.5"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M2 8a6 6 0 1 0 1.5-3.9" />
                <polyline points="2 3 2 8 7 8" />
              </svg>
              Reset to defaults
            </button>
          </div>
          <div className="overflow-x-auto terminal-scroll">
            <table className="w-full text-sm border-collapse" role="grid">
              <thead>
                <tr className="bg-bg">
                  <th className="text-left px-3 py-2 font-mono text-[11px] text-muted border-b border-border">
                    Raw ADC
                  </th>
                  <th className="text-left px-3 py-2 font-mono text-[11px] text-muted border-b border-border">
                    {preset.unit}
                  </th>
                  <th className="px-2 py-2 border-b border-border w-8" aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {points.map((pt, idx) => (
                  <tr
                    key={idx}
                    className="border-b border-border last:border-0 hover:bg-surface/60 transition-colors duration-[var(--dur-fast)]"
                  >
                    <td className="px-2 py-1.5">
                      <input
                        type="number"
                        value={pt.rawAdc}
                        onChange={(e) => updatePoint(idx, "rawAdc", e.target.value)}
                        aria-label={`Row ${idx + 1} raw ADC value`}
                        className={[
                          "w-full bg-transparent font-mono text-xs text-ink",
                          "border border-transparent rounded-[var(--radius-control)]",
                          "px-2 py-1",
                          "hover:border-border focus:border-accent",
                          "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent",
                          "transition-colors duration-[var(--dur-fast)]",
                          "[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none",
                        ].join(" ")}
                      />
                    </td>
                    <td className="px-2 py-1.5">
                      <input
                        type="number"
                        step="any"
                        value={pt.measured}
                        onChange={(e) => updatePoint(idx, "measured", e.target.value)}
                        aria-label={`Row ${idx + 1} measured ${preset.unit} value`}
                        className={[
                          "w-full bg-transparent font-mono text-xs text-ink",
                          "border border-transparent rounded-[var(--radius-control)]",
                          "px-2 py-1",
                          "hover:border-border focus:border-accent",
                          "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-0 focus-visible:outline-accent",
                          "transition-colors duration-[var(--dur-fast)]",
                          "[appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none",
                        ].join(" ")}
                      />
                    </td>
                    <td className="px-2 py-1.5 text-center">
                      <button
                        type="button"
                        onClick={() => removePoint(idx)}
                        disabled={points.length <= 2}
                        aria-label={`Remove row ${idx + 1}`}
                        className={[
                          "p-1 rounded-[var(--radius-control)]",
                          "text-muted hover:text-ink hover:bg-surface",
                          "disabled:opacity-30 disabled:cursor-not-allowed",
                          "focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
                          "transition-colors duration-[var(--dur-fast)]",
                        ].join(" ")}
                      >
                        <svg
                          aria-hidden="true"
                          className="w-3.5 h-3.5"
                          viewBox="0 0 16 16"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                        >
                          <line x1="3" y1="8" x2="13" y2="8" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="px-4 py-3 border-t border-border bg-surface">
            <button
              type="button"
              onClick={addPoint}
              aria-label="Add calibration point"
              className={[
                "inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-sans",
                "border border-border rounded-[var(--radius-control)]",
                "text-muted hover:text-accent hover:border-accent hover:bg-accent-dim",
                "transition-colors duration-[var(--dur-fast)] active:translate-y-[1px]",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent",
              ].join(" ")}
            >
              <svg
                aria-hidden="true"
                className="w-3.5 h-3.5"
                viewBox="0 0 16 16"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              >
                <line x1="8" y1="3" x2="8" y2="13" />
                <line x1="3" y1="8" x2="13" y2="8" />
              </svg>
              Add point
            </button>
          </div>
        </div>

        {/* SVG Curve Plot */}
        <div className="border border-border rounded-[var(--radius-panel)] overflow-hidden bg-surface p-4">
          <CurvePlot points={points} preset={preset} regression={regression} />
        </div>
      </div>

      {/* Regression Coefficients */}
      <div className="border border-border rounded-[var(--radius-panel)] overflow-hidden">
        <div className="px-4 py-3 border-b border-border bg-surface">
          <span className="font-mono text-xs text-muted">
            Fitted coefficients —{" "}
            <span className="text-accent">{preset.modelType}</span> model
          </span>
        </div>
        <div className="p-4">
          <CoeffPanel regression={regression} />
        </div>
      </div>

      {/* Firmware Code Generator */}
      <div className="border border-border rounded-[var(--radius-panel)] overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 border-b border-border bg-surface">
          <span className="font-mono text-xs text-muted">
            Firmware code — C / Arduino
          </span>
          <CopyButton
            textToCopy={firmwareCode}
            label="Copy C snippet"
          />
        </div>
        <div className="relative">
          <pre
            aria-label="Generated firmware C code"
            className={[
              "overflow-x-auto terminal-scroll",
              "p-4 text-[12px] font-mono text-ink leading-relaxed",
              "bg-bg",
            ].join(" ")}
          >
            <code>{firmwareCode}</code>
          </pre>
        </div>
      </div>
    </section>
  );
}
