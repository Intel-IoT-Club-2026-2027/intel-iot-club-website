"use client";

import React, { lazy, Suspense, useSyncExternalStore } from "react";

export type NodeRole = "coordinator" | "router" | "end_device";

export interface MeshNode {
  id: string;
  label: string;
  role: NodeRole;
  x: number;
  y: number;
  batteryPct: number;
}

export interface MeshTopologyPreset {
  id: string;
  name: string;
  frequencyMhz: number;
  txPowerDbm: number;
  rxSensitivityDbm: number;
  nodes: MeshNode[];
  description: string;
}

export interface NodePositionState {
  x: number;
  y: number;
  failed?: boolean;
}

export interface LinkCalculation {
  fromId: string;
  toId: string;
  fromLabel: string;
  toLabel: string;
  distanceMeters: number;
  fsplDbm: number;
  rssiDbm: number;
  quality: "strong" | "moderate" | "weak" | "out_of_range";
  isValidLink: boolean;
}

export interface HopLogEntry {
  id: string;
  timestamp: string;
  sourceLabel: string;
  pathLabels: string[];
  hopCount: number;
  minRssiDbm: number;
  status: "delivered" | "dropped";
  notes: string;
}

export function calculateFSPL(distanceMeters: number, frequencyMhz: number): number {
  const d = Math.max(1, distanceMeters);
  return Number((20 * Math.log10(d) + 20 * Math.log10(frequencyMhz * 1e6) - 147.55).toFixed(2));
}

export function calculateRSSI(txPowerDbm: number, fsplDbm: number): number {
  return Number((txPowerDbm - fsplDbm).toFixed(2));
}

export function evaluateLinkQuality(
  rssiDbm: number,
  rxSensitivityDbm: number,
): "strong" | "moderate" | "weak" | "out_of_range" {
  if (rssiDbm > -75) return "strong";
  if (rssiDbm > -95) return "moderate";
  return rssiDbm > rxSensitivityDbm ? "weak" : "out_of_range";
}

const emptySubscribe = () => () => {};

function useIsMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
}

const VisualizerCanvas = lazy(() => import("./MeshTopologyVisualizerCanvas"));

export function MeshTopologyVisualizer() {
  const isMounted = useIsMounted();

  if (!isMounted) {
    return (
      <div
        role="region"
        aria-label="RF mesh network topology simulator"
        className="w-full bg-surface border border-border rounded-[var(--radius-panel)] p-6 min-h-[460px] flex flex-col items-center justify-center font-mono text-xs text-muted"
      >
        <span className="inline-block w-3 h-3 rounded-full border-2 border-accent border-t-transparent animate-spin mb-3" />
        <span>Initializing RF mesh topology simulator &bull; Link budget solver...</span>
      </div>
    );
  }

  return (
    <Suspense
      fallback={
        <div
          role="region"
          aria-label="RF mesh network topology simulator"
          className="w-full bg-surface border border-border rounded-[var(--radius-panel)] p-6 min-h-[460px] flex flex-col items-center justify-center font-mono text-xs text-muted"
        >
          <span className="inline-block w-3 h-3 rounded-full border-2 border-accent border-t-transparent animate-spin mb-3" />
          <span>Loading RF mesh topology simulator...</span>
        </div>
      }
    >
      <VisualizerCanvas />
    </Suspense>
  );
}

export default MeshTopologyVisualizer;
