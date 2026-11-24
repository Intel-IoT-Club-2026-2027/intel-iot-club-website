"use client";

import React, { useState, useMemo, useId, useCallback } from "react";
import pcbTracePresetsData from "@/content/pcb-trace-presets.json";
import { CopyButton } from "@/src/components/CopyButton";

export type PcbLayerType = "external" | "internal";

export interface PcbTracePreset {
  id: string;
  name: string;
  currentAmps: number;
  tempRiseC: number;
  copperWeightOz: number;
  traceLengthMm: number;
  layer: PcbLayerType;
  description: string;
}

export interface CopperWeightOption {
  oz: number;
  thicknessUm: number;
  thicknessMils: number;
  label: string;
  sublabel: string;
}

export const COPPER_WEIGHT_OPTIONS: CopperWeightOption[] = [
  { oz: 0.5, thicknessUm: 17.5, thicknessMils: 0.68898, label: "0.5 oz", sublabel: "17.5 µm" },
  { oz: 1.0, thicknessUm: 35.0, thicknessMils: 1.37795, label: "1.0 oz", sublabel: "35 µm • Std" },
  { oz: 2.0, thicknessUm: 70.0, thicknessMils: 2.75591, label: "2.0 oz", sublabel: "70 µm • Heavy" },
];

export const IPC_CONSTANTS = {
  external: {
    k: 0.048,
    b: 0.44,
    c: 0.725,
    label: "External Layer (Air cooled)",
    description: "Outer trace with convective cooling and radiation.",
  },
  internal: {
    k: 0.024,
    b: 0.44,
    c: 0.725,
    label: "Internal Layer (Substrate insulated)",
    description: "Inner trace insulated by FR-4 resin (~50% dissipation).",
  },
} as const;

const COPPER_RESISTIVITY_20C_OHM_MM = 1.724e-5;
const COPPER_TEMP_COEFF_PER_C = 0.00393;
const AMBIENT_TEMP_C = 25.0;
const MIN_STANDARD_FAB_WIDTH_MILS = 5.0;
const MAX_RECOMMENDED_TEMP_RISE_C = 30.0;

const presets: PcbTracePreset[] = pcbTracePresetsData as PcbTracePreset[];

export function PcbTraceCalculator() {
  const currentInputId = useId();
  const tempRiseInputId = useId();
  const traceLengthInputId = useId();
  const presetSelectId = useId();

  const [selectedPresetId, setSelectedPresetId] = useState<string>(presets[0]?.id || "custom");
  const [currentAmps, setCurrentAmps] = useState<number>(presets[0]?.currentAmps ?? 0.5);
  const [tempRiseC, setTempRiseC] = useState<number>(presets[0]?.tempRiseC ?? 10.0);
  const [copperWeightOz, setCopperWeightOz] = useState<number>(presets[0]?.copperWeightOz ?? 1.0);
  const [traceLengthMm, setTraceLengthMm] = useState<number>(presets[0]?.traceLengthMm ?? 45.0);
  const [layer, setLayer] = useState<PcbLayerType>(presets[0]?.layer ?? "external");
  const [showFormulaDetails, setShowFormulaDetails] = useState<boolean>(false);

  const handleSelectPreset = useCallback((presetId: string) => {
    setSelectedPresetId(presetId);
    const target = presets.find((p) => p.id === presetId);
    if (target) {
      setCurrentAmps(target.currentAmps);
      setTempRiseC(target.tempRiseC);
      setCopperWeightOz(target.copperWeightOz);
      setTraceLengthMm(target.traceLengthMm);
      setLayer(target.layer);
    }
  }, []);

  const handleCurrentChange = (val: number) => {
    setCurrentAmps(Math.max(0.01, Math.min(10.0, val)));
    setSelectedPresetId("custom");
  };

  const handleTempRiseChange = (val: number) => {
    setTempRiseC(Math.max(2.0, Math.min(50.0, val)));
    setSelectedPresetId("custom");
  };

  const handleCopperWeightChange = (oz: number) => {
    setCopperWeightOz(oz);
    setSelectedPresetId("custom");
  };

  const handleLayerChange = (newLayer: PcbLayerType) => {
    setLayer(newLayer);
    setSelectedPresetId("custom");
  };

  const handleTraceLengthChange = (val: number) => {
    setTraceLengthMm(Math.max(5.0, Math.min(300.0, val)));
    setSelectedPresetId("custom");
  };

  const calculations = useMemo(() => {
    const { k, b, c } = IPC_CONSTANTS[layer];
    const I = Math.max(0.001, currentAmps);
    const deltaT = Math.max(0.1, tempRiseC);

    const areaMils2 = Math.pow(I / (k * Math.pow(deltaT, b)), 1 / c);
    const areaMm2 = areaMils2 * 0.00064516;

    const copperOption =
      COPPER_WEIGHT_OPTIONS.find((cOpt) => Math.abs(cOpt.oz - copperWeightOz) < 0.01) ||
      COPPER_WEIGHT_OPTIONS[1];
    const { thicknessMils, thicknessUm } = copperOption;

    const traceWidthMils = areaMils2 / thicknessMils;
    const traceWidthMm = traceWidthMils * 0.0254;

    const operatingTempC = AMBIENT_TEMP_C + deltaT;
    const rhoCopper = COPPER_RESISTIVITY_20C_OHM_MM * (1 + COPPER_TEMP_COEFF_PER_C * (operatingTempC - 20.0));

    const traceResistanceOhm = (rhoCopper * traceLengthMm) / areaMm2;
    const traceResistanceMilliohm = traceResistanceOhm * 1000;

    const voltageDropV = I * traceResistanceOhm;
    const voltageDropMv = voltageDropV * 1000;

    const powerLossW = I * I * traceResistanceOhm;
    const powerLossMw = powerLossW * 1000;
    const currentDensityAperMm2 = I / areaMm2;

    const isDrcWarning = traceWidthMils < MIN_STANDARD_FAB_WIDTH_MILS;
    const isThermalWarning = deltaT > MAX_RECOMMENDED_TEMP_RISE_C;

    let recommendedFabWidthMils = Math.max(MIN_STANDARD_FAB_WIDTH_MILS, traceWidthMils);
    const fabSteps = [6, 8, 10, 12, 15, 20, 25, 30, 40, 50];
    const stepMatch = fabSteps.find((s) => s >= recommendedFabWidthMils);
    recommendedFabWidthMils = stepMatch ?? Math.ceil(recommendedFabWidthMils / 10) * 10;
    const recommendedFabWidthMm = recommendedFabWidthMils * 0.0254;

    return {
      areaMils2,
      areaMm2,
      thicknessUm,
      traceWidthMils,
      traceWidthMm,
      traceResistanceOhm,
      traceResistanceMilliohm,
      voltageDropV,
      voltageDropMv,
      powerLossW,
      powerLossMw,
      currentDensityAperMm2,
      isDrcWarning,
      isThermalWarning,
      recommendedFabWidthMils,
      recommendedFabWidthMm,
    };
  }, [currentAmps, tempRiseC, copperWeightOz, layer, traceLengthMm]);

  const reportText = useMemo(() => {
    const p = presets.find((x) => x.id === selectedPresetId);
    return [
      `IPC-2152 PCB Trace Report: ${p ? p.name : "Custom"} (${layer})`,
      `Current: ${currentAmps.toFixed(2)}A | ΔT: ${tempRiseC.toFixed(1)}°C | Cu: ${copperWeightOz}oz | Length: ${traceLengthMm.toFixed(1)}mm`,
      `Width: ${calculations.traceWidthMils.toFixed(2)}mil (${calculations.traceWidthMm.toFixed(3)}mm) | Fab: ${calculations.recommendedFabWidthMils.toFixed(1)}mil`,
      `Area: ${calculations.areaMils2.toFixed(1)}mil² | R: ${calculations.traceResistanceMilliohm.toFixed(2)}mΩ`,
      `Vdrop: ${calculations.voltageDropMv.toFixed(2)}mV | Ploss: ${calculations.powerLossMw.toFixed(2)}mW`,
      `DRC: ${calculations.isDrcWarning ? "WARN" : "OK"} | Thermal: ${calculations.isThermalWarning ? "WARN" : "OK"}`,
    ].join("\n");
  }, [selectedPresetId, layer, currentAmps, tempRiseC, copperWeightOz, traceLengthMm, calculations]);

  const activePreset = presets.find((p) => p.id === selectedPresetId);

  const svgTraceWidth = useMemo(() => {
    const mils = calculations.traceWidthMils;
    if (mils <= 1.0) return 20;
    if (mils <= 5.0) return 24 + (mils / 5.0) * 16;
    if (mils <= 20.0) return 40 + ((mils - 5.0) / 15.0) * 80;
    if (mils <= 50.0) return 120 + ((mils - 20.0) / 30.0) * 120;
    if (mils <= 100.0) return 240 + ((mils - 50.0) / 50.0) * 80;
    return Math.min(380, 320 + ((mils - 100.0) / 100.0) * 60);
  }, [calculations.traceWidthMils]);

  const svgTraceHeight = copperWeightOz <= 0.5 ? 12 : copperWeightOz <= 1.0 ? 22 : 36;
  const isExternal = layer === "external";
  const traceX = 300 - svgTraceWidth / 2;
  const traceY = isExternal ? 78 - svgTraceHeight : 90 - svgTraceHeight / 2;
  const widthDimY = isExternal ? 40 : 16;
  const thickX = Math.min(570, 300 + svgTraceWidth / 2 + 20);
  const thickY1 = isExternal ? 78 - svgTraceHeight : 90 - svgTraceHeight / 2;
  const thickY2 = isExternal ? 78 : 90 + svgTraceHeight / 2;

  const kpis = [
    {
      title: "Min required width",
      val: calculations.traceWidthMils.toFixed(2),
      unit: "mil",
      sub: `${calculations.traceWidthMm.toFixed(3)} mm`,
      highlight: true,
    },
    {
      title: "Recommended fab",
      val: calculations.recommendedFabWidthMils.toFixed(1),
      unit: "mil",
      sub: `${calculations.recommendedFabWidthMm.toFixed(3)} mm`,
    },
    {
      title: "Cross-section area",
      val: calculations.areaMils2.toFixed(1),
      unit: "mil²",
      sub: `${calculations.areaMm2.toFixed(4)} mm²`,
    },
    {
      title: "Trace resistance",
      val: calculations.traceResistanceMilliohm.toFixed(2),
      unit: "mΩ",
      sub: `${(calculations.traceResistanceOhm / (traceLengthMm / 1000)).toFixed(3)} Ω/m`,
    },
    {
      title: "Voltage drop (IR)",
      val: calculations.voltageDropMv.toFixed(2),
      unit: "mV",
      sub: `${calculations.voltageDropV.toFixed(4)} V`,
    },
    {
      title: "Power loss (I²R)",
      val: calculations.powerLossMw.toFixed(2),
      unit: "mW",
      sub: `${calculations.currentDensityAperMm2.toFixed(1)} A/mm²`,
    },
  ];

  return (
    <div className="w-full bg-surface border border-border rounded-[var(--radius-panel)] p-6 sm:p-8">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="font-mono text-xs text-accent">03 pcb engineering</span>
            <span className="font-mono text-xs text-muted">/ ipc-2152 trace sizing engine</span>
          </div>
          <h2 className="font-display text-ink text-2xl sm:text-3xl font-normal">
            PCB trace width &amp; current carrying capacity
          </h2>
          <p className="text-muted text-sm max-w-[var(--measure)] mt-1">
            Standard IPC-2152 thermal &amp; current sizing calculator. Evaluates trace width, thermal rise (ΔT), and DRC fab limits.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <CopyButton textToCopy={reportText} label="Copy Report" />
        </div>
      </div>

      {/* Preset selector */}
      <div className="pt-6 pb-6 border-b border-border">
        <label htmlFor={presetSelectId} className="block text-xs font-mono uppercase tracking-wider text-muted mb-2.5">
          Engineering application presets
        </label>
        <div className="flex flex-wrap gap-2 items-center" id={presetSelectId}>
          {presets.map((p) => {
            const isSelected = selectedPresetId === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => handleSelectPreset(p.id)}
                aria-pressed={isSelected}
                className={`px-3 py-1.5 text-xs font-sans rounded-[var(--radius-control)] border transition-colors duration-[var(--dur-fast)] text-left ${
                  isSelected
                    ? "bg-accent-dim border-accent text-ink font-medium shadow-sm"
                    : "bg-bg border-border text-muted hover:text-ink hover:border-border"
                } focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent`}
              >
                {p.name}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setSelectedPresetId("custom")}
            aria-pressed={selectedPresetId === "custom"}
            className={`px-3 py-1.5 text-xs font-sans rounded-[var(--radius-control)] border transition-colors duration-[var(--dur-fast)] ${
              selectedPresetId === "custom"
                ? "bg-accent-dim border-accent text-ink font-medium"
                : "bg-bg border-border text-muted hover:text-ink hover:border-border"
            } focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent`}
          >
            Custom Parameters
          </button>
        </div>

        {activePreset && (
          <p className="text-xs text-muted mt-2.5 font-sans leading-relaxed">
            <span className="text-ink font-medium">Scenario:</span> {activePreset.description}
          </p>
        )}
      </div>

      {/* Main interactive grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 pt-6">
        {/* Left Column: Parameters */}
        <div className="lg:col-span-5 space-y-6">
          <h3 className="text-sm font-mono uppercase tracking-wider text-ink border-b border-border pb-2">
            Trace parameters
          </h3>

          {/* Current */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor={currentInputId} className="text-xs font-mono text-muted">
                Operating current (<span className="text-ink font-medium">I</span>)
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  id={currentInputId}
                  type="number"
                  min="0.01"
                  max="10.0"
                  step="0.05"
                  value={currentAmps}
                  onChange={(e) => handleCurrentChange(parseFloat(e.target.value) || 0.01)}
                  className="w-20 px-2 py-1 text-right text-xs font-mono bg-bg border border-border rounded-[var(--radius-control)] text-ink focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent"
                />
                <span className="text-xs font-mono text-muted">A</span>
              </div>
            </div>
            <input
              type="range"
              min="0.01"
              max="10.0"
              step="0.05"
              value={currentAmps}
              aria-label="Operating current in Amperes"
              onChange={(e) => handleCurrentChange(parseFloat(e.target.value))}
              className="w-full h-1.5 bg-border rounded-lg appearance-none cursor-pointer accent-accent"
            />
            <div className="flex justify-between items-center text-[11px] font-mono text-muted">
              <span>0.01 A</span>
              <div className="flex gap-2">
                {[0.5, 1, 2, 5].map((v) => (
                  <button key={v} type="button" onClick={() => handleCurrentChange(v)} className="hover:text-accent underline text-[11px]">
                    {v}A
                  </button>
                ))}
              </div>
              <span>10.0 A</span>
            </div>
          </div>

          {/* Permissible Temp Rise */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor={tempRiseInputId} className="text-xs font-mono text-muted">
                Permissible temperature rise (<span className="text-ink font-medium">ΔT</span>)
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  id={tempRiseInputId}
                  type="number"
                  min="2"
                  max="50"
                  step="1"
                  value={tempRiseC}
                  onChange={(e) => handleTempRiseChange(parseFloat(e.target.value) || 2)}
                  className="w-20 px-2 py-1 text-right text-xs font-mono bg-bg border border-border rounded-[var(--radius-control)] text-ink focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent"
                />
                <span className="text-xs font-mono text-muted">°C</span>
              </div>
            </div>
            <input
              type="range"
              min="2"
              max="50"
              step="1"
              value={tempRiseC}
              aria-label="Permissible temperature rise in degrees Celsius"
              onChange={(e) => handleTempRiseChange(parseFloat(e.target.value))}
              className="w-full h-1.5 bg-border rounded-lg appearance-none cursor-pointer accent-accent"
            />
            <div className="flex justify-between items-center text-[11px] font-mono text-muted">
              <span>2°C</span>
              <span className="text-accent">10°C standard</span>
              <span>50°C</span>
            </div>
          </div>

          {/* Copper Thickness */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs font-mono text-muted">
                Copper thickness (<span className="text-ink font-medium">T</span>)
              </span>
              <span className="text-xs font-mono text-accent">
                {calculations.thicknessUm} µm ({calculations.traceWidthMils.toFixed(2)} mil)
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Copper weight selection">
              {COPPER_WEIGHT_OPTIONS.map((cOpt) => {
                const isSelected = Math.abs(cOpt.oz - copperWeightOz) < 0.01;
                return (
                  <button
                    key={cOpt.oz}
                    type="button"
                    role="radio"
                    aria-checked={isSelected}
                    onClick={() => handleCopperWeightChange(cOpt.oz)}
                    className={`py-2 px-2 text-center rounded-[var(--radius-control)] border transition-colors duration-[var(--dur-fast)] ${
                      isSelected
                        ? "bg-accent-dim border-accent text-ink"
                        : "bg-bg border-border text-muted hover:text-ink hover:border-border"
                    } focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent`}
                  >
                    <div className="text-xs font-mono font-medium">{cOpt.label}</div>
                    <div className={`text-[10px] truncate ${isSelected ? "text-ink/80" : "text-muted"}`}>{cOpt.sublabel}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Layer Type */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <span className="text-xs font-mono text-muted">Layer placement</span>
              <span className="text-xs font-mono text-accent">k = {IPC_CONSTANTS[layer].k}</span>
            </div>
            <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Layer placement selection">
              <button
                type="button"
                role="radio"
                aria-checked={layer === "external"}
                onClick={() => handleLayerChange("external")}
                className={`p-2.5 text-left rounded-[var(--radius-control)] border transition-colors duration-[var(--dur-fast)] ${
                  layer === "external"
                    ? "bg-accent-dim border-accent text-ink"
                    : "bg-bg border-border text-muted hover:text-ink hover:border-border"
                } focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent`}
              >
                <div className="text-xs font-medium font-sans text-ink">External Layer</div>
                <div className={`text-[11px] mt-0.5 ${layer === "external" ? "text-ink/80" : "text-muted"}`}>
                  Outer surface • Air cooled
                </div>
              </button>

              <button
                type="button"
                role="radio"
                aria-checked={layer === "internal"}
                onClick={() => handleLayerChange("internal")}
                className={`p-2.5 text-left rounded-[var(--radius-control)] border transition-colors duration-[var(--dur-fast)] ${
                  layer === "internal"
                    ? "bg-accent-dim border-accent text-ink"
                    : "bg-bg border-border text-muted hover:text-ink hover:border-border"
                } focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent`}
              >
                <div className="text-xs font-medium font-sans text-ink">Internal Layer</div>
                <div className={`text-[11px] mt-0.5 ${layer === "internal" ? "text-ink/80" : "text-muted"}`}>
                  Inner plane • FR-4 insulated
                </div>
              </button>
            </div>
            <p className="text-[11px] text-muted font-sans leading-normal">
              {IPC_CONSTANTS[layer].description}
            </p>
          </div>

          {/* Trace Length */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor={traceLengthInputId} className="text-xs font-mono text-muted">
                Trace length (<span className="text-ink font-medium">L</span>)
              </label>
              <div className="flex items-center gap-1.5">
                <input
                  id={traceLengthInputId}
                  type="number"
                  min="5"
                  max="300"
                  step="5"
                  value={traceLengthMm}
                  onChange={(e) => handleTraceLengthChange(parseFloat(e.target.value) || 5)}
                  className="w-20 px-2 py-1 text-right text-xs font-mono bg-bg border border-border rounded-[var(--radius-control)] text-ink focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent"
                />
                <span className="text-xs font-mono text-muted">mm</span>
              </div>
            </div>
            <input
              type="range"
              min="5"
              max="300"
              step="5"
              value={traceLengthMm}
              aria-label="Trace length in millimeters"
              onChange={(e) => handleTraceLengthChange(parseFloat(e.target.value))}
              className="w-full h-1.5 bg-border rounded-lg appearance-none cursor-pointer accent-accent"
            />
            <div className="flex justify-between items-center text-[11px] font-mono text-muted">
              <span>5 mm</span>
              <span>{(traceLengthMm / 25.4).toFixed(2)} in</span>
              <span>300 mm</span>
            </div>
          </div>
        </div>

        {/* Right Column: Visualizer & Results */}
        <div className="lg:col-span-7 space-y-6">
          {/* Vector SVG Cross-Sectional Visualizer */}
          <div className="border border-border rounded-[var(--radius-panel)] bg-bg p-4 sm:p-5">
            <div className="flex items-center justify-between pb-3 border-b border-border text-xs font-mono">
              <span className="text-muted">PCB cross-section (scale visualization)</span>
              <span className="text-accent">
                {isExternal ? "Top Layer Track" : "Embedded Internal Track"}
              </span>
            </div>

            <div className="mt-4 flex flex-col items-center justify-center overflow-x-auto">
              <svg
                viewBox="0 0 600 220"
                className="w-full h-auto max-w-[560px]"
                role="img"
                aria-label={`PCB copper trace cross section with width ${calculations.traceWidthMils.toFixed(1)} mils and thickness ${calculations.thicknessUm} micrometers`}
              >
                <defs>
                  <marker id="ar-l" viewBox="0 0 10 10" refX="2" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                    <path d="M 10 0 L 0 5 L 10 10 z" fill="var(--accent)" />
                  </marker>
                  <marker id="ar-r" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                    <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--accent)" />
                  </marker>
                </defs>

                {isExternal ? (
                  <>
                    <text x="300" y="18" textAnchor="middle" fill="var(--muted)" fontSize="10" fontFamily="monospace">
                      ▲ AMBIENT AIR ENVIRONMENT (CONVECTIVE COOLING) ▲
                    </text>
                    <rect x="40" y="66" width="520" height="12" fill="var(--surface)" stroke="var(--border)" strokeWidth="1" rx="1" />
                    <text x="48" y="75" fill="var(--muted)" fontSize="9" fontFamily="monospace">Solder Mask</text>
                    <rect x="40" y="78" width="520" height="100" fill="var(--surface)" stroke="var(--border)" strokeWidth="1" />
                    <text x="300" y="135" textAnchor="middle" fill="var(--muted)" fontSize="11" fontFamily="monospace">
                      FR-4 Dielectric Core (εr ≈ 4.4, Tg ≈ 130°C)
                    </text>
                  </>
                ) : (
                  <>
                    <rect x="40" y="25" width="520" height="65" fill="var(--bg)" stroke="var(--border)" strokeWidth="1" />
                    <text x="300" y="55" textAnchor="middle" fill="var(--muted)" fontSize="10" fontFamily="monospace">
                      Upper Prepreg Insulation (FR-4 Resin Dielectric)
                    </text>
                    <rect x="40" y={90 + svgTraceHeight / 2} width="520" height="85" fill="var(--surface)" stroke="var(--border)" strokeWidth="1" />
                    <text x="300" y="145" textAnchor="middle" fill="var(--muted)" fontSize="10" fontFamily="monospace">
                      Lower FR-4 Core Substrate (Solid Conduction Only)
                    </text>
                  </>
                )}

                <rect x="40" y="180" width="520" height="6" fill="var(--border)" stroke="var(--border)" strokeWidth="1" />
                <text x="300" y="202" textAnchor="middle" fill="var(--muted)" fontSize="9" fontFamily="monospace">
                  {isExternal ? "Bottom Reference Ground Plane (1.6 mm Board Thickness)" : "Inner Ground / Power Plane Shield"}
                </text>

                <rect x={traceX} y={traceY} width={svgTraceWidth} height={svgTraceHeight} fill="var(--accent)" stroke="var(--ink)" strokeWidth="1" rx="1" />

                <line x1={traceX} y1={widthDimY} x2={traceX + svgTraceWidth} y2={widthDimY} stroke="var(--accent)" strokeWidth="1.25" markerStart="url(#ar-l)" markerEnd="url(#ar-r)" />
                <text x="300" y={widthDimY - 5} textAnchor="middle" fill="var(--ink)" fontSize="11" fontFamily="monospace" fontWeight="bold">
                  W = {calculations.traceWidthMils.toFixed(1)} mil ({calculations.traceWidthMm.toFixed(3)} mm)
                </text>

                <line x1={thickX} y1={thickY1} x2={thickX} y2={thickY2} stroke="var(--accent)" strokeWidth="1.25" markerStart="url(#ar-l)" markerEnd="url(#ar-r)" />
                <text x={thickX + 8} y={(thickY1 + thickY2) / 2 + 4} fill="var(--ink)" fontSize="10" fontFamily="monospace">
                  T={copperWeightOz}oz ({calculations.thicknessUm}µm)
                </text>
              </svg>
            </div>
          </div>

          {/* Fab DRC Clearance & Thermal Alert */}
          <div
            className={`p-4 border rounded-[var(--radius-panel)] transition-colors duration-[var(--dur-base)] ${
              calculations.isThermalWarning
                ? "bg-bg border-status-danger/60 text-ink"
                : calculations.isDrcWarning
                ? "bg-bg border-status-warning/60 text-ink"
                : "bg-bg border-status-safe/60 text-ink"
            }`}
            role="status"
            aria-live="polite"
          >
            <div className="flex items-start gap-3">
              {calculations.isThermalWarning ? (
                <svg aria-hidden="true" className="w-5 h-5 text-status-danger shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" />
                </svg>
              ) : calculations.isDrcWarning ? (
                <svg aria-hidden="true" className="w-5 h-5 text-status-warning shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" /><line x1="12" y1="9" x2="12" y2="13" /><line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              ) : (
                <svg aria-hidden="true" className="w-5 h-5 text-status-safe shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" />
                </svg>
              )}

              <div className="space-y-1">
                <div className="text-xs font-mono font-medium uppercase tracking-wider">
                  {calculations.isThermalWarning
                    ? "High Thermal Stress Alert"
                    : calculations.isDrcWarning
                    ? "DRC Fab House Clearance Warning"
                    : "DRC Clearance & Thermal Profile Verified"}
                </div>
                <p className="text-xs text-muted leading-relaxed font-sans">
                  {calculations.isThermalWarning
                    ? `Permissible temperature rise (ΔT = ${tempRiseC.toFixed(1)}°C) exceeds IPC recommended ceiling (30°C) for standard FR-4 dielectric (Tg ≈ 130°C). High local heating risks thermal delamination.${
                        calculations.isDrcWarning ? ` Trace width (${calculations.traceWidthMils.toFixed(2)} mil) is also below standard 5.0 mil limit.` : ""
                      }`
                    : calculations.isDrcWarning
                    ? `Calculated trace width (${calculations.traceWidthMils.toFixed(2)} mil) is below standard fab limits (< 5.0 mil). Recommended width ≥ ${calculations.recommendedFabWidthMils.toFixed(1)} mil.`
                    : `Trace width (${calculations.traceWidthMils.toFixed(2)} mil) complies with standard fab capability (≥ 5.0 mil), and thermal rise (ΔT = ${tempRiseC.toFixed(1)}°C) remains safe.`}
                </p>
              </div>
            </div>
          </div>

          {/* Results KPI Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {kpis.map((kpi, idx) => (
              <div
                key={kpi.title}
                className={`p-3.5 bg-bg border border-border rounded-[var(--radius-panel)] ${
                  idx === 0 ? "col-span-2 sm:col-span-1" : ""
                }`}
              >
                <div className="text-[11px] font-mono text-muted uppercase">{kpi.title}</div>
                <div className={`text-xl font-mono font-semibold mt-1 ${kpi.highlight ? "text-accent" : "text-ink"}`}>
                  {kpi.val} <span className="text-xs text-muted font-normal">{kpi.unit}</span>
                </div>
                <div className="text-[11px] font-mono text-muted mt-0.5">{kpi.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Expandable Technical Reference */}
      <div className="mt-8 pt-6 border-t border-border">
        <button
          type="button"
          onClick={() => setShowFormulaDetails(!showFormulaDetails)}
          aria-expanded={showFormulaDetails}
          className="flex items-center justify-between w-full text-left py-2 text-xs font-mono text-muted hover:text-ink focus-visible:outline focus-visible:outline-1 focus-visible:outline-accent"
        >
          <span className="flex items-center gap-2">
            <span className="text-accent">§</span>
            <span>IPC-2152 standard engineering reference &amp; formulation details</span>
          </span>
          <span>{showFormulaDetails ? "Collapse ▲" : "Expand ▼"}</span>
        </button>

        {showFormulaDetails && (
          <div className="mt-4 p-5 bg-bg border border-border rounded-[var(--radius-panel)] space-y-4 text-xs font-sans text-muted leading-relaxed">
            <div>
              <h4 className="font-mono text-ink font-medium text-xs uppercase mb-1">
                1. IPC-2152 Empirical Sizing Equation
              </h4>
              <p>Cross-sectional copper area calculated from current I and temperature rise ΔT:</p>
              <div className="my-2 p-3 bg-surface border border-border rounded-[var(--radius-control)] font-mono text-ink">
                A = ( I / ( k · ΔT^b ) )^( 1 / c )
              </div>
              <p>
                Where A is in mils². External traces: k = 0.048, b = 0.44, c = 0.725. Internal traces: k = 0.024, b = 0.44, c = 0.725.
              </p>
            </div>

            <div>
              <h4 className="font-mono text-ink font-medium text-xs uppercase mb-1">
                2. Why Internal Layers Require 2x Cross-Sectional Area
              </h4>
              <p>
                External tracks benefit from convection and radiative cooling. Internal traces are encased in FR-4 resin (K ≈ 0.25 W/m·K) and must dissipate heat via conduction into planes. Hence k_internal = 0.024 is half of k_external = 0.048.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
