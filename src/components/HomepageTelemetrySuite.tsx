"use client";

import { ErrorBoundary } from "@/src/components/ErrorBoundary";

import React, { useState } from "react";
import { LiveTelemetryStream } from "./LiveTelemetryStream";
import { TelemetryWaveformInspector } from "./TelemetryWaveformInspector";

export function HomepageTelemetrySuite() {
  const [activeView, setActiveView] = useState<"stream" | "oscilloscope">("stream");

  return (
    <div className="w-full">
      {/* Mode Switcher Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 mb-2 gap-3">
        <div className="flex items-center gap-2">
          <span className="font-mono text-xs font-semibold text-ink uppercase tracking-wider">
            Telemetry &amp; Hardware Instrumentation
          </span>
          <span className="font-mono text-[10px] text-muted border border-border px-1.5 py-0.5 rounded-[var(--radius-control)] bg-surface">
            Active Mesh
          </span>
        </div>

        {/* View Mode Segmented Controls */}
        <div
          role="tablist"
          aria-label="Telemetry presentation mode"
          className="flex items-center gap-1.5 font-mono text-xs bg-bg p-1 border border-border rounded-[var(--radius-control)] self-start sm:self-auto"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeView === "stream"}
            onClick={() => setActiveView("stream")}
            className={`px-3 py-1 rounded-[var(--radius-control)] transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              activeView === "stream"
                ? "bg-accent-dim text-ink font-semibold border border-accent/40"
                : "text-muted hover:text-ink hover:bg-surface"
            }`}
          >
            Telemetry Console
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeView === "oscilloscope"}
            onClick={() => setActiveView("oscilloscope")}
            className={`px-3 py-1 rounded-[var(--radius-control)] transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              activeView === "oscilloscope"
                ? "bg-accent-dim text-ink font-semibold border border-accent/40"
                : "text-muted hover:text-ink hover:bg-surface"
            }`}
          >
            Oscilloscope &amp; Logic Analyzer
          </button>
        </div>
      </div>

      {/* Render Active View */}
      {activeView === "stream" ? (
        <ErrorBoundary key="stream" workbenchName="Live Telemetry Stream"><LiveTelemetryStream /></ErrorBoundary>
      ) : (
        <ErrorBoundary key="oscilloscope" workbenchName="Telemetry Waveform Inspector"><TelemetryWaveformInspector /></ErrorBoundary>
      )}
    </div>
  );
}

export default HomepageTelemetrySuite;
