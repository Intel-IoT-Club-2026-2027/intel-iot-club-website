"use client";

import React, { useState } from "react";
import { PowerBudgetCalculator } from "@/src/components/PowerBudgetCalculator";
import {
  LabInventoryGrid,
  type HardwareItem,
  type ProjectReference,
} from "@/src/components/LabInventoryGrid";

export type LabTabId =
  | "power-budget"
  | "inventory"
  | "pinout-visualizer"
  | "hardware-kits"
  | "waveform-inspector";

interface LabTab {
  id: LabTabId;
  label: string;
  badge?: string;
  description: string;
}

const LAB_TABS: LabTab[] = [
  {
    id: "power-budget",
    label: "Power Budget & Battery Life",
    badge: "Interactive",
    description: "Multi-state power profiling engine and battery longevity workbench for edge IoT nodes.",
  },
  {
    id: "inventory",
    label: "Equipment & Hardware Inventory",
    badge: "Catalog",
    description: "Physical microcontrollers, compute modules, sensor packages, and test instruments.",
  },
  {
    id: "pinout-visualizer",
    label: "MCU Pinout & GPIO",
    badge: "Planned",
    description: "Interactive microcontroller pinout diagram and alternate function multiplexing explorer.",
  },
  {
    id: "hardware-kits",
    label: "Equipment Loan & Kits",
    badge: "Planned",
    description: "Hardware inventory tracking, lab bench checkout workflow, and starter component kit configurator.",
  },
  {
    id: "waveform-inspector",
    label: "Oscilloscope & Waveforms",
    badge: "Planned",
    description: "Digital logic capture, simulated multi-channel oscilloscope canvas, and SPI/I2C/UART packet parser.",
  },
];

interface LabWorkbenchViewProps {
  inventory: HardwareItem[];
  projectsList: ProjectReference[];
  initialTab?: LabTabId;
}

export function LabWorkbenchView({
  inventory,
  projectsList,
  initialTab = "power-budget",
}: LabWorkbenchViewProps) {
  const [activeTab, setActiveTab] = useState<LabTabId>(initialTab);

  const totalUnits = inventory.length;
  const inDeploymentCount = inventory.filter(
    (item) => item.availability === "In Deployment"
  ).length;
  const availableCount = totalUnits - inDeploymentCount;

  return (
    <div className="space-y-8">
      {/* Navigation Tabs */}
      <nav aria-label="Lab Workbenches" className="border-b border-border">
        <div
          role="tablist"
          className="flex items-center gap-x-2 overflow-x-auto pb-px scrollbar-none"
        >
          {LAB_TABS.map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                id={`tab-${tab.id}`}
                aria-selected={isSelected}
                aria-controls={`panel-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={[
                  "shrink-0 px-4 py-3 text-sm font-medium transition-all duration-[var(--dur-fast)]",
                  "border-b-2 flex items-center gap-2 cursor-pointer",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-t-[var(--radius-control)]",
                  isSelected
                    ? "border-accent text-ink bg-surface/50"
                    : "border-transparent text-muted hover:text-ink hover:border-border",
                ].join(" ")}
              >
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    className={[
                      "text-[10px] uppercase font-mono px-1.5 py-0.5 rounded-[var(--radius-control)] border",
                      isSelected
                        ? "border-accent/40 text-accent bg-accent-dim/30"
                        : "border-border text-muted bg-surface",
                    ].join(" ")}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Tab Panels */}
      <div>
        {/* Tab 1: IoT Power Budget Workbench */}
        {activeTab === "power-budget" && (
          <section
            id="panel-power-budget"
            role="tabpanel"
            aria-labelledby="tab-power-budget"
            className="transition-opacity duration-[var(--dur-base)] ease-[var(--ease-out)] focus-visible:outline-none"
          >
            <div className="mb-8">
              <h2 className="text-xl font-display text-ink tracking-tight mb-2">
                IoT Power Budget &amp; Battery Lifetime Workbench
              </h2>
              <p className="text-sm text-muted max-w-[var(--measure)] leading-relaxed">
                Profile active, sensing, transmission, and quiescent sleep cycles to predict realistic battery longevity, identify power bottlenecks, and export hardware reports.
              </p>
            </div>

            <PowerBudgetCalculator />
          </section>
        )}

        {/* Tab 2: Hardware Inventory Catalog */}
        {activeTab === "inventory" && (
          <section
            id="panel-inventory"
            role="tabpanel"
            aria-labelledby="tab-inventory"
            className="transition-opacity duration-[var(--dur-base)] ease-[var(--ease-out)] focus-visible:outline-none space-y-8"
          >
            {/* Workbench Status Telemetry Strip */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-surface border border-border rounded-[var(--radius-panel)] max-w-3xl">
              <div>
                <span className="block font-mono text-[11px] text-muted uppercase">
                  Cataloged Units
                </span>
                <span className="font-mono text-lg font-medium text-ink">
                  {totalUnits}
                </span>
              </div>
              <div>
                <span className="block font-mono text-[11px] text-muted uppercase">
                  Available for Builds
                </span>
                <span className="font-mono text-lg font-medium text-accent">
                  {availableCount}
                </span>
              </div>
              <div>
                <span className="block font-mono text-[11px] text-muted uppercase">
                  Active in Field
                </span>
                <span className="font-mono text-lg font-medium text-ink">
                  {inDeploymentCount}
                </span>
              </div>
              <div>
                <span className="block font-mono text-[11px] text-muted uppercase">
                  Categories
                </span>
                <span className="font-mono text-lg font-medium text-ink">
                  04
                </span>
              </div>
            </div>

            <LabInventoryGrid items={inventory} projects={projectsList} />
          </section>
        )}

        {/* Tab 3: Pinout Visualizer */}
        {activeTab === "pinout-visualizer" && (
          <section
            id="panel-pinout-visualizer"
            role="tabpanel"
            aria-labelledby="tab-pinout-visualizer"
            className="transition-opacity duration-[var(--dur-base)] ease-[var(--ease-out)] p-8 rounded-[var(--radius-panel)] border border-border bg-surface focus-visible:outline-none"
          >
            <div className="max-w-[var(--measure)]">
              <span className="text-xs font-mono uppercase text-accent tracking-wider">
                Module in development
              </span>
              <h2 className="text-xl font-display text-ink mt-2 mb-3">
                Microcontroller Pinout &amp; GPIO Multiplexing Visualizer
              </h2>
              <p className="text-sm text-muted leading-relaxed mb-6">
                Visual pinout diagram for ESP32-S3, RP2040, and STM32 embedded boards. Enables pin function allocation, bus conflict resolution, and peripheral mapping (I2C, SPI, UART, PWM, ADC).
              </p>
              <div className="p-4 rounded-[var(--radius-control)] border border-border bg-bg text-xs font-mono text-muted">
                Status: Scheduled for integration in Lab Module Phase II (#77).
              </div>
            </div>
          </section>
        )}

        {/* Tab 4: Hardware Loan & Kits */}
        {activeTab === "hardware-kits" && (
          <section
            id="panel-hardware-kits"
            role="tabpanel"
            aria-labelledby="tab-hardware-kits"
            className="transition-opacity duration-[var(--dur-base)] ease-[var(--ease-out)] p-8 rounded-[var(--radius-panel)] border border-border bg-surface focus-visible:outline-none"
          >
            <div className="max-w-[var(--measure)]">
              <span className="text-xs font-mono uppercase text-accent tracking-wider">
                Module in development
              </span>
              <h2 className="text-xl font-display text-ink mt-2 mb-3">
                Equipment Loan Management &amp; Starter Hardware Kits
              </h2>
              <p className="text-sm text-muted leading-relaxed mb-6">
                Club inventory management system for borrowing oscilloscopes, logic analyzers, soldering stations, and standard IoT breadboard sensor development bundles.
              </p>
              <div className="p-4 rounded-[var(--radius-control)] border border-border bg-bg text-xs font-mono text-muted">
                Status: Scheduled for integration in Lab Module Phase II (#79).
              </div>
            </div>
          </section>
        )}

        {/* Tab 5: Waveform & Packet Inspector */}
        {activeTab === "waveform-inspector" && (
          <section
            id="panel-waveform-inspector"
            role="tabpanel"
            aria-labelledby="tab-waveform-inspector"
            className="transition-opacity duration-[var(--dur-base)] ease-[var(--ease-out)] p-8 rounded-[var(--radius-panel)] border border-border bg-surface focus-visible:outline-none"
          >
            <div className="max-w-[var(--measure)]">
              <span className="text-xs font-mono uppercase text-accent tracking-wider">
                Module in development
              </span>
              <h2 className="text-xl font-display text-ink mt-2 mb-3">
                Digital Oscilloscope Waveform &amp; Hex Packet Inspector
              </h2>
              <p className="text-sm text-muted leading-relaxed mb-6">
                Browser-based logic trace visualizer and protocol packet decoder for UART frame inspection, I2C ACK/NACK verification, and SPI transaction analysis.
              </p>
              <div className="p-4 rounded-[var(--radius-control)] border border-border bg-bg text-xs font-mono text-muted">
                Status: Scheduled for integration in Lab Module Phase II (#82).
              </div>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
