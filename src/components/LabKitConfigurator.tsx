"use client";

import { useState, useMemo } from "react";
import type { HardwareItem } from "./LabInventoryGrid";

export interface KitTrack {
  id: string;
  name: string;
  tagline: string;
  focus: string;
  requiredComponents: string[];
  recommendedItemIds: string[];
  benchNotes?: string;
}

const STARTER_TRACKS: KitTrack[] = [
  {
    id: "track-1",
    name: "Embedded C & Firmware Foundations",
    tagline: "Low-level bare-metal registers, CMSIS HAL, and precision analog measurement.",
    focus: "Master Cortex-M and RISC-V hardware peripherals, timers, interrupt vectors, and signal routing.",
    requiredComponents: [
      "Dev Board",
      "Breadboard",
      "Jumper Wires",
      "Multimeter",
    ],
    recommendedItemIds: [
      "stm32-nucleo-f446re",
      "breadboard-jumper-loom-pack",
      "digital-multimeter-autoranging",
      "raspberry-pi-pico-w",
    ],
    benchNotes: "All items in this starter kit are eligible for take-home checkout during the firmware training stage.",
  },
  {
    id: "track-2",
    name: "Sub-GHz & LPWAN Networks",
    tagline: "Long-range sensor telemetry, LoRaWAN packet analysis, and RF antenna tuning.",
    focus: "Configure SX1262 transceivers, synthesize LoRaWAN Class A/C payloads, and inspect SPI bus signals.",
    requiredComponents: [
      "LoRaWAN Gateway/Node",
      "SMA Antenna",
      "Spectrum/Logic Analyzer",
    ],
    recommendedItemIds: [
      "heltec-lorawan-node-sx1262",
      "subghz-868mhz-sma-antenna",
      "logic-analyzer-24mhz",
    ],
    benchNotes: "Requires regional IN865/EU868 frequency mask configuration prior to RF transmission tests.",
  },
  {
    id: "track-3",
    name: "Edge AI & Computer Vision",
    tagline: "On-device convolutional neural nets, TinyML quantization, and thermal sensing.",
    focus: "Execute edge inference with vector acceleration, capture camera DMA buffers, and analyze IR matrices.",
    requiredComponents: [
      "ESP32-S3 Eye / OpenMV",
      "Camera Module",
      "USB-C Isolator",
    ],
    recommendedItemIds: [
      "esp32-s3-eye-vision",
      "mlx90640-thermal-camera",
      "usbc-hardware-isolator",
      "intel-neural-compute-stick-2",
    ],
    benchNotes: "USB-C isolator must be kept in-line when flashing untrusted edge firmware to protect host USB ports.",
  },
  {
    id: "track-4",
    name: "Robotics & Power Electronics",
    tagline: "Field-Oriented Control (FOC), high-voltage switching, CAN bus telemetry & bench rework.",
    focus: "Drive 3-phase BLDC actuators, decode differential CAN packets, and solder power stage harnesses.",
    requiredComponents: [
      "BLDC Motors",
      "CAN Transceiver",
      "Digital Oscilloscope",
      "Soldering Station",
    ],
    recommendedItemIds: [
      "bldc-motor-driver-pack",
      "isolated-can-transceiver-module",
      "digital-oscilloscope-100mhz",
      "soldering-station-temperature-controlled",
      "benchtop-dc-power-supply",
    ],
    benchNotes: "High-power bench instruments (Oscilloscope, Soldering Station, DC Supply) are reserved for in-lab workbench sessions.",
  },
];

interface LabKitConfiguratorProps {
  inventory: HardwareItem[];
  onRequestKitLoan: (items: HardwareItem[], trackTitle: string) => void;
  onRequestSingleLoan: (item: HardwareItem) => void;
}

export function LabKitConfigurator({
  inventory,
  onRequestKitLoan,
  onRequestSingleLoan,
}: LabKitConfiguratorProps) {
  const [activeTrackId, setActiveTrackId] = useState<string>("track-1");

  const inventoryMap = useMemo(() => {
    const map = new Map<string, HardwareItem>();
    for (const item of inventory) {
      map.set(item.id, item);
    }
    return map;
  }, [inventory]);

  const activeTrack = useMemo(() => {
    return STARTER_TRACKS.find((t) => t.id === activeTrackId) || STARTER_TRACKS[0];
  }, [activeTrackId]);

  const recommendedItems = useMemo(() => {
    return activeTrack.recommendedItemIds
      .map((id) => inventoryMap.get(id))
      .filter((item): item is HardwareItem => Boolean(item));
  }, [activeTrack, inventoryMap]);

  const handleAddEntireKit = () => {
    if (recommendedItems.length > 0) {
      onRequestKitLoan(recommendedItems, activeTrack.name);
    }
  };

  return (
    <section
      aria-label="Guided hardware starter kit configurator"
      className="p-6 sm:p-8 bg-surface border border-border rounded-[var(--radius-panel)] mb-12"
    >
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-border">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="font-mono text-xs text-accent">04.2 tracks</span>
            <span className="font-mono text-xs text-muted">/ guided hardware starter kits</span>
          </div>
          <h2 className="font-display text-2xl text-ink">
            Hardware starter kit configurator
          </h2>
          <p className="text-xs font-mono text-muted max-w-2xl mt-1 leading-relaxed">
            Select your technical discipline to auto-assemble a calibrated workbench toolchain. Pre-fill equipment loans with certified hardware modules and testing gear.
          </p>
        </div>

        <button
          type="button"
          onClick={handleAddEntireKit}
          disabled={recommendedItems.length === 0}
          className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-mono text-bg bg-accent hover:bg-accent/90 rounded-[var(--radius-control)] transition-colors duration-[var(--dur-fast)] shrink-0 font-medium focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent cursor-pointer"
        >
          <svg
            className="w-3.5 h-3.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <line x1="19" y1="8" x2="19" y2="14" />
            <line x1="22" y1="11" x2="16" y2="11" />
          </svg>
          <span>Add Entire Kit to Loan Request</span>
        </button>
      </div>

      {/* Track Selection Tabs */}
      <div className="mt-6">
        <div
          role="tablist"
          aria-label="Starter kit specializations"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5"
        >
          {STARTER_TRACKS.map((track, idx) => {
            const isSelected = track.id === activeTrackId;
            return (
              <button
                key={track.id}
                role="tab"
                id={`tab-${track.id}`}
                aria-selected={isSelected}
                aria-controls={`panel-${track.id}`}
                onClick={() => setActiveTrackId(track.id)}
                className={[
                  "text-left p-3.5 rounded-[var(--radius-control)] border transition-all duration-[var(--dur-fast)] flex flex-col justify-between cursor-pointer",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
                  isSelected
                    ? "bg-surface border-accent text-ink"
                    : "bg-surface/50 border-border text-muted hover:border-muted hover:text-ink",
                ].join(" ")}
              >
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-xs text-accent">
                      Track 0{idx + 1}
                    </span>
                    {isSelected && (
                      <span className="w-1.5 h-1.5 rounded-full bg-accent" aria-hidden="true" />
                    )}
                  </div>
                  <h3 className="text-xs font-mono font-medium text-ink leading-snug">
                    {track.name}
                  </h3>
                </div>
                <span className="text-xs font-mono text-muted mt-2 block truncate">
                  {track.requiredComponents.length} tooling requirements
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Track Workbench Details Panel */}
      <div
        role="tabpanel"
        id={`panel-${activeTrack.id}`}
        aria-labelledby={`tab-${activeTrack.id}`}
        className="mt-8 pt-6 border-t border-border"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left Column: Track Syllabus & Required Tooling Specifications */}
          <div className="lg:col-span-5 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="font-mono text-xs text-accent">Curriculum scope</span>
                <span className="font-mono text-xs text-muted">/ hardware requirements</span>
              </div>
              <h4 className="font-display text-xl text-ink mb-2">
                {activeTrack.name}
              </h4>
              <p className="text-xs font-mono text-muted leading-relaxed mb-4">
                {activeTrack.tagline}
              </p>

              <div className="p-3.5 bg-bg border border-border rounded-[var(--radius-control)] mb-4">
                <span className="block font-mono text-xs text-ink mb-1.5">
                  Technical focus area:
                </span>
                <p className="text-xs font-mono text-muted leading-relaxed">
                  {activeTrack.focus}
                </p>
              </div>

              {/* Required Components Checklist */}
              <div>
                <span className="block font-mono text-xs text-ink mb-2">
                  Required tooling checklist
                </span>
                <ul className="space-y-1.5">
                  {activeTrack.requiredComponents.map((req, i) => (
                    <li
                      key={i}
                      className="flex items-start gap-2 text-xs font-mono text-muted"
                    >
                      <svg
                        className="w-3.5 h-3.5 text-accent mt-0.5 shrink-0"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                      <span>{req}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Bench Rules Note */}
            {activeTrack.benchNotes && (
              <div className="mt-6 p-3 bg-bg border border-border rounded-[var(--radius-control)]">
                <span className="block font-mono text-xs text-accent mb-1">
                  Workbench protocol
                </span>
                <p className="text-xs font-mono text-muted leading-relaxed">
                  {activeTrack.benchNotes}
                </p>
              </div>
            )}
          </div>

          {/* Right Column: Dynamically Filtered Recommended Hardware Items */}
          <div className="lg:col-span-7">
            <div className="flex items-center justify-between mb-4">
              <span className="font-mono text-xs text-ink">
                Configured kit hardware units ({recommendedItems.length})
              </span>
              <span className="font-mono text-xs text-muted">
                Synced from lab inventory
              </span>
            </div>

            <div className="space-y-3">
              {recommendedItems.map((item) => {
                const isAvailable = item.availability === "Available in Lab";
                const isHighDemand = item.availability === "In High Demand";
                const isLabOnly = item.availability === "Lab Use Only";

                return (
                  <article
                    key={item.id}
                    className="p-4 bg-bg border border-border rounded-[var(--radius-control)] hover:border-accent/40 transition-colors duration-[var(--dur-fast)] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-mono text-muted">
                          {item.category}
                        </span>

                        {/* Status Badges */}
                        <div
                          className={[
                            "inline-flex items-center gap-1 text-xs font-mono px-2 py-0.5 rounded-[var(--radius-control)] border",
                            isAvailable
                              ? "text-accent bg-surface border-accent"
                              : isHighDemand
                              ? "text-ink bg-surface border-border"
                              : isLabOnly
                              ? "text-muted bg-surface border-border"
                              : "text-muted bg-surface border-border",
                          ].join(" ")}
                        >
                          <span
                            className={[
                              "w-1.5 h-1.5 rounded-full",
                              isAvailable
                                ? "bg-accent"
                                : isHighDemand
                                ? "bg-ink"
                                : "bg-muted",
                            ].join(" ")}
                            aria-hidden="true"
                          />
                          <span>{item.availability}</span>
                        </div>
                      </div>

                      <h5 className="font-display text-base text-ink font-medium">
                        {item.name}
                      </h5>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {item.protocols.slice(0, 4).map((proto) => (
                          <span
                            key={proto}
                            className="text-[11px] font-mono px-1.5 py-0.5 bg-surface border border-border text-muted rounded-[var(--radius-control)]"
                          >
                            {proto}
                          </span>
                        ))}
                        {item.protocols.length > 4 && (
                          <span className="text-[11px] font-mono text-muted self-center">
                            +{item.protocols.length - 4} more
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onRequestSingleLoan(item)}
                        className="w-full sm:w-auto px-3 py-1.5 text-xs font-mono text-ink bg-surface border border-border hover:border-accent rounded-[var(--radius-control)] transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent cursor-pointer"
                      >
                        {isLabOnly ? "Reserve Slot" : "Request Loan"}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
