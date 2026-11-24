"use client";

import dynamic from "next/dynamic";
import type { TelemetrySignalPreset } from "./SensorTimeSeriesStudio";

const SensorTimeSeriesStudioInner = dynamic(
  () => import("./SensorTimeSeriesStudio").then((mod) => mod.SensorTimeSeriesStudio),
  {
    ssr: false,
    loading: () => (
      <div className="w-full p-8 rounded-[var(--radius-panel)] bg-surface border border-border flex items-center justify-center min-h-[360px]">
        <div className="flex flex-col items-center gap-2">
          <span className="font-mono text-xs text-accent">04 dsp spectral analysis</span>
          <span className="font-mono text-xs text-muted">
            Loading interactive sensor telemetry &amp; FFT analyzer...
          </span>
        </div>
      </div>
    ),
  }
);

export function SensorTimeSeriesStudio({ presets }: { presets: TelemetrySignalPreset[] }) {
  return <SensorTimeSeriesStudioInner presets={presets} />;
}
