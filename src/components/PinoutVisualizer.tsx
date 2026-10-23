"use client";

import React, { useState, useMemo, useRef, useCallback } from "react";
import pinoutsData from "@/content/pinouts.json";
import { CopyButton } from "@/src/components/CopyButton";

/* ── Types ─────────────────────────────────────────────────────────── */

export interface BoardPin {
  pin: number;
  side: "left" | "right";
  gridRow: number;
  label: string;
  voltage: string;
  pull: string;
  adcChannel: string | null;
  subsystems: string[];
  functions: string[];
  notes?: string;
}

export interface BoardData {
  id: string;
  name: string;
  chip: string;
  package: string;
  operatingVoltage: string;
  description: string;
  pins: BoardPin[];
}

export interface PeripheralSignal {
  name: string;
  subsystem: string;
  label: string;
  defaultPins: Record<string, string>;
}

export interface PeripheralItem {
  id: string;
  name: string;
  category: string;
  busType: string;
  description: string;
  signals: PeripheralSignal[];
}

interface PeripheralPinAssignment {
  peripheralId: string;
  peripheralName: string;
  signalName: string;
  subsystem: string;
  pinLabel: string;
}

interface ConflictReport {
  pinLabel: string;
  claimants: Array<{
    peripheralName: string;
    signalName: string;
  }>;
  suggestedAlternates: string[];
}

type SubsystemFilter = "All" | "I2C" | "SPI" | "UART" | "ADC/DAC" | "PWM" | "Power" | "Touch" | "JTAG";
type CodeLanguage = "c" | "micropython" | "rust";

/* ── Main Component ─────────────────────────────────────────────────── */

export function PinoutVisualizer() {
  const data = pinoutsData as unknown as {
    boards: BoardData[];
    peripheralsCatalog: PeripheralItem[];
  };

  const boards = data.boards;
  const catalog = data.peripheralsCatalog;

  const [selectedBoardId, setSelectedBoardId] = useState<string>(boards[0]?.id || "esp32-s3-devkitc-1");
  const [activeSubsystem, setActiveSubsystem] = useState<SubsystemFilter>("All");
  const [selectedPinNumber, setSelectedPinNumber] = useState<number | null>(4); // Default to GPIO4 / GP2
  const [hoveredPinNumber, setHoveredPinNumber] = useState<number | null>(null);

  // Active peripherals state (array of peripheral IDs)
  const [activePeripheralIds, setActivePeripheralIds] = useState<string[]>([
    "oled-ssd1306",
    "microsd-spi",
  ]);

  // Custom user pin overrides: { [peripheralId_signalName]: pinLabel }
  const [customPinOverrides, setCustomPinOverrides] = useState<Record<string, string>>({});

  // Active code generation tab
  const [activeCodeLang, setActiveCodeLang] = useState<CodeLanguage>("c");

  // Visualizer view mode: "visualizer" | "conflicts" | "codegen"
  const [activeWorkbenchTab, setActiveWorkbenchTab] = useState<"visualizer" | "conflicts" | "codegen">("visualizer");

  const boardRef = useRef<HTMLDivElement>(null);

  const currentBoard = useMemo(() => {
    return boards.find((b) => b.id === selectedBoardId) || boards[0];
  }, [boards, selectedBoardId]);

  // Separate pins into left and right banks
  const leftPins = useMemo(() => {
    return currentBoard.pins
      .filter((p) => p.side === "left")
      .sort((a, b) => a.gridRow - b.gridRow);
  }, [currentBoard]);

  const rightPins = useMemo(() => {
    return currentBoard.pins
      .filter((p) => p.side === "right")
      .sort((a, b) => a.gridRow - b.gridRow);
  }, [currentBoard]);

  // Focused / active pin for the inspector
  const activePin = useMemo(() => {
    const target = hoveredPinNumber ?? selectedPinNumber;
    if (target === null) return currentBoard.pins[0];
    return currentBoard.pins.find((p) => p.pin === target) || currentBoard.pins[0];
  }, [currentBoard, hoveredPinNumber, selectedPinNumber]);

  // Compute active assignments based on enabled peripherals and custom overrides
  const pinAssignments = useMemo<PeripheralPinAssignment[]>(() => {
    const list: PeripheralPinAssignment[] = [];

    for (const periphId of activePeripheralIds) {
      const periph = catalog.find((p) => p.id === periphId);
      if (!periph) continue;

      for (const sig of periph.signals) {
        const overrideKey = `${periphId}_${sig.name}`;
        const overridden = customPinOverrides[overrideKey];
        const defaultPin = sig.defaultPins[currentBoard.id] || "";
        const pinLabel = overridden || defaultPin;

        list.push({
          peripheralId: periph.id,
          peripheralName: periph.name,
          signalName: sig.name,
          subsystem: sig.subsystem,
          pinLabel,
        });
      }
    }

    return list;
  }, [activePeripheralIds, catalog, currentBoard.id, customPinOverrides]);

  // Create a map from pinLabel to array of assignments
  const pinToAssignmentsMap = useMemo(() => {
    const map = new Map<string, PeripheralPinAssignment[]>();
    for (const a of pinAssignments) {
      if (!a.pinLabel) continue;
      const existing = map.get(a.pinLabel) || [];
      existing.push(a);
      map.set(a.pinLabel, existing);
    }
    return map;
  }, [pinAssignments]);

  // Compute conflict reports
  const conflicts = useMemo<ConflictReport[]>(() => {
    const reports: ConflictReport[] = [];

    pinToAssignmentsMap.forEach((assignments, pinLabel) => {
      if (assignments.length > 1) {
        // Collect alternative available pins for the same subsystems
        const contestedSubsystems = new Set(assignments.map((a) => a.subsystem));
        const usedPinLabels = new Set(Array.from(pinToAssignmentsMap.keys()));

        const alternates = currentBoard.pins
          .filter((p) => {
            if (usedPinLabels.has(p.label)) return false;
            if (p.voltage === "0V" || p.subsystems.includes("Power")) return false;
            return p.subsystems.some((sub) => contestedSubsystems.has(sub));
          })
          .map((p) => p.label)
          .slice(0, 3);

        reports.push({
          pinLabel,
          claimants: assignments.map((a) => ({
            peripheralName: a.peripheralName,
            signalName: a.signalName,
          })),
          suggestedAlternates: alternates,
        });
      }
    });

    return reports;
  }, [currentBoard, pinToAssignmentsMap]);

  // Helper to determine if a pin matches the active subsystem filter
  const matchesSubsystem = useCallback(
    (pin: BoardPin) => {
      if (activeSubsystem === "All") return true;
      if (activeSubsystem === "ADC/DAC") {
        return pin.subsystems.includes("ADC") || pin.subsystems.includes("DAC");
      }
      return pin.subsystems.includes(activeSubsystem);
    },
    [activeSubsystem]
  );

  // Subsystem counts for the active board
  const subsystemCounts = useMemo(() => {
    const counts: Record<string, number> = {
      All: currentBoard.pins.length,
      I2C: 0,
      SPI: 0,
      UART: 0,
      "ADC/DAC": 0,
      PWM: 0,
      Power: 0,
      Touch: 0,
      JTAG: 0,
    };

    for (const p of currentBoard.pins) {
      if (p.subsystems.includes("I2C")) counts["I2C"]++;
      if (p.subsystems.includes("SPI")) counts["SPI"]++;
      if (p.subsystems.includes("UART")) counts["UART"]++;
      if (p.subsystems.includes("ADC") || p.subsystems.includes("DAC")) counts["ADC/DAC"]++;
      if (p.subsystems.includes("PWM")) counts["PWM"]++;
      if (p.subsystems.includes("Power")) counts["Power"]++;
      if (p.subsystems.includes("Touch")) counts["Touch"]++;
      if (p.subsystems.includes("JTAG")) counts["JTAG"]++;
    }

    return counts;
  }, [currentBoard]);

  // Handle switching boards cleanly without setState in effect
  const handleBoardChange = (newBoardId: string) => {
    setSelectedBoardId(newBoardId);
    setCustomPinOverrides({});
    const targetBoard = boards.find((b) => b.id === newBoardId);
    if (targetBoard && targetBoard.pins.length > 3) {
      setSelectedPinNumber(targetBoard.pins[3].pin);
    }
  };

  // Toggle peripheral enabled/disabled
  const togglePeripheral = (id: string) => {
    setActivePeripheralIds((prev) =>
      prev.includes(id) ? prev.filter((p) => p !== id) : [...prev, id]
    );
  };

  // Keyboard navigation across pins in the board
  const handlePinKeyDown = (
    e: React.KeyboardEvent,
    pin: BoardPin
  ) => {
    const isLeft = pin.side === "left";
    const currentBank = isLeft ? leftPins : rightPins;
    const otherBank = isLeft ? rightPins : leftPins;
    const currentIndex = currentBank.findIndex((p) => p.pin === pin.pin);

    let nextPin: BoardPin | undefined;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      nextPin = currentBank[(currentIndex + 1) % currentBank.length];
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      nextPin = currentBank[(currentIndex - 1 + currentBank.length) % currentBank.length];
    } else if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const clampedIndex = Math.min(currentIndex, otherBank.length - 1);
      nextPin = otherBank[clampedIndex];
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setSelectedPinNumber(pin.pin);
    }

    if (nextPin) {
      setSelectedPinNumber(nextPin.pin);
      const btn = document.getElementById(`pin-btn-${nextPin.pin}`);
      btn?.focus();
    }
  };

  /* ── Code Generation Builder ───────────────────────────────────────── */
  const generatedCode = useMemo(() => {
    const activePeriphs = catalog.filter((p) => activePeripheralIds.includes(p.id));

    if (activePeriphs.length === 0) {
      return "// No peripherals enabled in workbench.\n// Select planned peripherals above to synthesize pin definition code.";
    }

    if (activeCodeLang === "c") {
      let code = `/**\n * Intel IoT Club - Hardware Pinout Definitions\n * Target Board: ${currentBoard.name}\n * Chip Architecture: ${currentBoard.chip}\n * Logic Level: ${currentBoard.operatingVoltage}\n */\n\n#pragma once\n#include <stdint.h>\n\n`;

      for (const p of activePeriphs) {
        const macroPrefix = p.name.split(" ")[0].toUpperCase().replace(/[^A-Z0-9]/g, "_");
        code += `/* --- ${p.name} (${p.busType}) --- */\n`;
        for (const sig of p.signals) {
          const overrideKey = `${p.id}_${sig.name}`;
          const pinVal = customPinOverrides[overrideKey] || sig.defaultPins[currentBoard.id] || "UNASSIGNED";
          const numericGpio = pinVal.replace(/[^0-9]/g, "");
          code += `#define PIN_${macroPrefix}_${sig.name.toUpperCase().padEnd(6, " ")} ${numericGpio || pinVal}  /* ${pinVal} (${sig.label}) */\n`;
        }
        code += `\n`;
      }

      code += `// Helper initialization signature\nvoid bsp_init_peripherals(void);\n`;
      return code;
    }

    if (activeCodeLang === "micropython") {
      let code = `# Intel IoT Club - MicroPython Pinout Config\n# Board: ${currentBoard.name}\nfrom machine import Pin`;
      const neededModules = new Set<string>();

      for (const p of activePeriphs) {
        if (p.busType === "I2C") neededModules.add("I2C");
        if (p.busType === "SPI") neededModules.add("SPI");
        if (p.busType === "PWM") neededModules.add("PWM");
        if (p.busType === "ADC") neededModules.add("ADC");
      }

      if (neededModules.size > 0) {
        code += `, ${Array.from(neededModules).join(", ")}\n\n`;
      } else {
        code += `\n\n`;
      }

      for (const p of activePeriphs) {
        const varPrefix = p.name.split(" ")[0].toLowerCase().replace(/[^a-z0-9]/g, "_");
        code += `# --- ${p.name} ---\n`;
        for (const sig of p.signals) {
          const overrideKey = `${p.id}_${sig.name}`;
          const pinVal = customPinOverrides[overrideKey] || sig.defaultPins[currentBoard.id] || "0";
          const gpioNum = pinVal.replace(/[^0-9]/g, "") || "0";
          code += `PIN_${varPrefix.toUpperCase()}_${sig.name.toUpperCase()} = ${gpioNum}  # ${pinVal}\n`;
        }

        if (p.busType === "I2C") {
          const sdaSig = p.signals.find((s) => s.name === "SDA");
          const sclSig = p.signals.find((s) => s.name === "SCL");
          const sdaPin = sdaSig ? (customPinOverrides[`${p.id}_SDA`] || sdaSig.defaultPins[currentBoard.id] || "0").replace(/[^0-9]/g, "") : "0";
          const sclPin = sclSig ? (customPinOverrides[`${p.id}_SCL`] || sclSig.defaultPins[currentBoard.id] || "0").replace(/[^0-9]/g, "") : "0";
          code += `${varPrefix}_i2c = I2C(0, sda=Pin(${sdaPin}), scl=Pin(${sclPin}), freq=400000)\n`;
        }
        code += `\n`;
      }

      return code;
    }

    if (activeCodeLang === "rust") {
      let code = `//! Intel IoT Club - Embedded Rust HAL Board Support Configuration\n//! Board: ${currentBoard.name} (${currentBoard.chip})\n\n#![no_std]\n\n`;
      code += `pub struct BoardPinoutConfig {\n`;

      for (const p of activePeriphs) {
        const fieldName = p.name.split(" ")[0].toLowerCase().replace(/[^a-z0-9]/g, "_");
        code += `    pub ${fieldName}_pins: ${p.name.split(" ")[0]}Pins,\n`;
      }
      code += `}\n\n`;

      for (const p of activePeriphs) {
        const structName = `${p.name.split(" ")[0]}Pins`;
        code += `pub struct ${structName} {\n`;
        for (const sig of p.signals) {
          code += `    pub ${sig.name.toLowerCase()}: u8,\n`;
        }
        code += `}\n\n`;
      }

      code += `impl BoardPinoutConfig {\n    pub const fn default_config() -> Self {\n        Self {\n`;
      for (const p of activePeriphs) {
        const fieldName = p.name.split(" ")[0].toLowerCase().replace(/[^a-z0-9]/g, "_");
        const structName = `${p.name.split(" ")[0]}Pins`;
        code += `            ${fieldName}_pins: ${structName} {\n`;
        for (const sig of p.signals) {
          const overrideKey = `${p.id}_${sig.name}`;
          const pinVal = customPinOverrides[overrideKey] || sig.defaultPins[currentBoard.id] || "0";
          const gpioNum = pinVal.replace(/[^0-9]/g, "") || "0";
          code += `                ${sig.name.toLowerCase()}: ${gpioNum}, /* ${pinVal} */\n`;
        }
        code += `            },\n`;
      }
      code += `        }\n    }\n}\n`;

      return code;
    }

    return "";
  }, [activeCodeLang, activePeripheralIds, catalog, currentBoard, customPinOverrides]);

  return (
    <section
      id="pinout-workbench"
      aria-label="Interactive Pinout and GPIO Multiplexing Visualizer"
      className="space-y-8"
    >
      {/* ── Top Header & Board Selector ─────────────────────────────── */}
      <div className="bg-surface border border-border p-6 rounded-[var(--radius-panel)]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-mono text-xs text-accent">hardware visualizer</span>
              <span className="font-mono text-xs text-muted">/ gpio multiplexer</span>
            </div>
            <h2 className="font-display text-ink text-[length:var(--text-h2)] leading-tight">
              Interactive Microcontroller Pinout &amp; GPIO Visualizer
            </h2>
            <p className="text-sm text-muted mt-1 max-w-2xl">
              Inspect board pin banks, filter multiplexed peripheral lines, detect pin contention across your planned sensor payload, and generate production firmware header definitions.
            </p>
          </div>

          {/* Board Selector */}
          <div className="shrink-0 flex flex-col gap-1.5">
            <label htmlFor="board-select" className="text-xs font-mono text-muted uppercase">
              Select Board Architecture
            </label>
            <div className="relative">
              <select
                id="board-select"
                value={selectedBoardId}
                onChange={(e) => handleBoardChange(e.target.value)}
                className="w-full sm:w-64 bg-bg border border-border text-ink px-3 py-2 text-sm rounded-[var(--radius-control)] cursor-pointer hover:border-accent transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              >
                {boards.map((b) => (
                  <option key={b.id} value={b.id} className="bg-surface text-ink">
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Board Meta Strip */}
        <div className="mt-6 pt-4 border-t border-border grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs font-mono">
          <div>
            <span className="block text-muted">Silicon Core</span>
            <span className="text-ink truncate block mt-0.5" title={currentBoard.chip}>
              {currentBoard.chip}
            </span>
          </div>
          <div>
            <span className="block text-muted">Form Factor</span>
            <span className="text-ink truncate block mt-0.5">{currentBoard.package}</span>
          </div>
          <div>
            <span className="block text-muted">Logic Level</span>
            <span className="text-accent truncate block mt-0.5">{currentBoard.operatingVoltage}</span>
          </div>
          <div>
            <span className="block text-muted">Header Pin Count</span>
            <span className="text-ink truncate block mt-0.5">{currentBoard.pins.length} Pins</span>
          </div>
        </div>
      </div>

      {/* ── Conflict Banner (Alerts if any resource conflict exists) ── */}
      {conflicts.length > 0 && (
        <div
          role="alert"
          aria-live="polite"
          className="p-4 bg-surface border-2 border-accent text-ink rounded-[var(--radius-panel)] flex flex-col sm:flex-row items-start gap-3"
        >
          <div className="shrink-0 mt-0.5 p-1 bg-accent-dim text-accent rounded-[var(--radius-control)]">
            <svg
              aria-hidden="true"
              className="w-5 h-5 text-accent"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path d="M10 2L2 17h16L10 2z" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M10 8v4M10 14h.01" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs uppercase font-medium text-accent">
                Hardware Resource Contention Detected ({conflicts.length})
              </span>
            </div>
            <div className="mt-2 space-y-2 text-xs">
              {conflicts.map((c) => (
                <div key={c.pinLabel} className="bg-bg/60 p-2.5 rounded-[var(--radius-control)] border border-border">
                  <div className="font-mono text-ink">
                    <span className="text-accent font-semibold">{c.pinLabel}</span> is simultaneously claimed by:{" "}
                    {c.claimants.map((cl, i) => (
                      <span key={i} className="text-muted">
                        {i > 0 && " and "}
                        <strong className="text-ink">{cl.peripheralName}</strong> ({cl.signalName})
                      </span>
                    ))}
                  </div>
                  {c.suggestedAlternates.length > 0 && (
                    <div className="mt-1.5 text-muted font-mono flex items-center gap-2 flex-wrap">
                      <span>Suggested free alternate pins:</span>
                      {c.suggestedAlternates.map((alt) => (
                        <button
                          key={alt}
                          type="button"
                          onClick={() => {
                            // Find the second claimant and reassign to this alternate
                            const claimant = c.claimants[1];
                            const periph = catalog.find((p) => p.name === claimant.peripheralName);
                            if (periph) {
                              setCustomPinOverrides((prev) => ({
                                ...prev,
                                [`${periph.id}_${claimant.signalName}`]: alt,
                              }));
                            }
                          }}
                          className="px-2 py-0.5 text-[11px] bg-accent-dim text-ink border border-accent/40 rounded-[var(--radius-control)] hover:bg-accent hover:text-bg transition-colors cursor-pointer"
                        >
                          Assign to {alt}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ── Subsystem Quick-Filter Toolbar ─────────────────────────── */}
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <span className="text-xs font-mono text-muted uppercase">
            Multiplex Subsystem Filter
          </span>
          <span className="text-xs font-mono text-muted">
            Showing <strong className="text-accent">{subsystemCounts[activeSubsystem]}</strong> pins matching{" "}
            <span className="text-ink font-semibold">{activeSubsystem}</span>
          </span>
        </div>

        <div
          role="toolbar"
          aria-label="Filter pins by peripheral subsystem"
          className="flex items-center gap-1.5 flex-wrap"
        >
          {(
            ["All", "I2C", "SPI", "UART", "ADC/DAC", "PWM", "Power", "Touch", "JTAG"] as SubsystemFilter[]
          ).map((sub) => {
            const isSelected = activeSubsystem === sub;
            const count = subsystemCounts[sub] || 0;

            return (
              <button
                key={sub}
                type="button"
                onClick={() => setActiveSubsystem(sub)}
                aria-pressed={isSelected}
                className={[
                  "px-3 py-1.5 text-xs font-mono rounded-[var(--radius-control)] transition-all cursor-pointer flex items-center gap-2 border",
                  isSelected
                    ? "bg-accent text-bg border-accent font-medium shadow-none"
                    : "bg-surface text-muted border-border hover:text-ink hover:border-accent hover:bg-accent-dim",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
                ].join(" ")}
              >
                <span>{sub}</span>
                <span
                  className={[
                    "text-[10px] px-1 py-0.2 rounded-[var(--radius-control)]",
                    isSelected ? "bg-bg text-ink" : "bg-bg text-muted",
                  ].join(" ")}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Main Layout: Visualizer & Peripheral Workbench ─────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Visual Vector Schematic (7 Cols) */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between text-xs text-muted font-mono">
            <span>Left Pin Bank (Pins 1-{leftPins.length})</span>
            <span>Use Arrow Keys to navigate</span>
            <span>Right Pin Bank (Pins {leftPins.length + 1}-{currentBoard.pins.length})</span>
          </div>

          {/* Board PCB Canvas Box */}
          <div
            ref={boardRef}
            tabIndex={0}
            role="region"
            aria-label={`${currentBoard.name} interactive schematic board`}
            className="p-4 sm:p-6 bg-surface border border-border rounded-[var(--radius-panel)] relative overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            {/* Top USB-C / Micro-USB connector graphic */}
            <div className="flex justify-center mb-6">
              <div className="w-20 h-6 border-t border-x border-border bg-bg/80 rounded-t-[var(--radius-control)] flex items-center justify-center">
                <span className="text-[10px] font-mono text-muted tracking-wider">USB INTERFACE</span>
              </div>
            </div>

            {/* Main Header Banks + Center MCU Area */}
            <div className="grid grid-cols-[1fr_auto_1fr] gap-2 sm:gap-4 items-stretch">
              {/* Left Header Bank */}
              <div className="flex flex-col gap-1.5" role="list" aria-label="Left header pins">
                {leftPins.map((pin) => {
                  const isMatch = matchesSubsystem(pin);
                  const isSelected = (hoveredPinNumber ?? selectedPinNumber) === pin.pin;
                  const assignments = pinToAssignmentsMap.get(pin.label) || [];
                  const isConflicted = assignments.length > 1;
                  const isAssigned = assignments.length > 0;

                  return (
                    <button
                      key={pin.pin}
                      id={`pin-btn-${pin.pin}`}
                      type="button"
                      role="listitem"
                      aria-label={`Pin ${pin.pin}, ${pin.label}, voltage ${pin.voltage}, subsystems ${pin.subsystems.join(", ")}`}
                      tabIndex={selectedPinNumber === pin.pin ? 0 : -1}
                      onClick={() => setSelectedPinNumber(pin.pin)}
                      onMouseEnter={() => setHoveredPinNumber(pin.pin)}
                      onMouseLeave={() => setHoveredPinNumber(null)}
                      onKeyDown={(e) => handlePinKeyDown(e, pin)}
                      className={[
                        "group relative flex items-center justify-between px-2.5 py-1 text-xs font-mono rounded-[var(--radius-control)] border transition-all cursor-pointer text-left",
                        !isMatch ? "opacity-25" : "opacity-100",
                        isConflicted
                          ? "bg-accent/20 border-accent text-accent font-semibold"
                          : isSelected
                          ? "bg-accent-dim border-accent text-ink"
                          : isAssigned
                          ? "bg-surface border-accent/60 text-ink"
                          : "bg-bg/80 border-border text-muted hover:border-accent hover:text-ink hover:bg-accent-dim",
                        "focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
                      ].join(" ")}
                    >
                      {/* Left: Physical Pin Number & Square Pad */}
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`w-4 text-[10px] shrink-0 text-right ${isSelected ? "text-ink" : "text-muted"}`}>
                          {pin.pin}
                        </span>
                        <span
                          className={[
                            "w-2 h-2 rounded-[1px] shrink-0 border",
                            pin.voltage === "0V"
                              ? "bg-border border-border"
                              : pin.subsystems.includes("Power")
                              ? "bg-accent/40 border-accent"
                              : isConflicted
                              ? "bg-accent border-accent animate-pulse"
                              : "bg-accent-dim border-accent",
                          ].join(" ")}
                        />
                        <span className="font-semibold text-ink truncate text-[11px] sm:text-xs">
                          {pin.label}
                        </span>
                      </div>

                      {/* Right: Tag / Subsystem Indicator */}
                      <div className="flex items-center gap-1 shrink-0 ml-1">
                        {isConflicted ? (
                          <span className="text-[9px] px-1 py-0.2 bg-accent text-bg font-bold rounded-[var(--radius-control)]">
                            CONFLICT
                          </span>
                        ) : isAssigned ? (
                          <span className="text-[9px] px-1 py-0.2 bg-accent-dim text-ink border border-accent/40 rounded-[var(--radius-control)] truncate max-w-[80px]">
                            {assignments[0].signalName}
                          </span>
                        ) : (
                          <span className={`text-[10px] hidden sm:inline ${isSelected ? "text-ink" : "text-muted"}`}>
                            {pin.adcChannel ? "ADC" : pin.subsystems[1] || pin.subsystems[0]}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Center Board PCB Detail (MCU Silicon Package) */}
              <div className="hidden sm:flex flex-col items-center justify-between py-6 px-3 bg-bg/50 border border-border rounded-[var(--radius-control)] w-28 text-center select-none">
                <div className="space-y-1">
                  <div className="w-4 h-4 mx-auto border border-border rounded-full flex items-center justify-center text-[8px] text-muted font-mono">
                    PWR
                  </div>
                  <span className="text-[9px] font-mono text-muted uppercase block">LED</span>
                </div>

                {/* Central SoC IC package */}
                <div className="w-20 h-28 border border-border bg-surface p-2 rounded-[var(--radius-control)] flex flex-col justify-between items-center my-4">
                  <div className="w-full flex justify-between">
                    <span className="w-1.5 h-1.5 rounded-full bg-border" />
                    <span className="text-[7px] font-mono text-muted uppercase">MCU</span>
                  </div>
                  <div>
                    <span className="font-mono text-[9px] font-bold text-accent block leading-tight">
                      {currentBoard.id.split("-")[0].toUpperCase()}
                    </span>
                    <span className="font-mono text-[7px] text-muted block mt-0.5">
                      32-BIT CORE
                    </span>
                  </div>
                  <div className="w-full flex justify-center">
                    <span className="w-4 h-0.5 bg-border" />
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="px-2 py-1 border border-border text-[8px] font-mono text-muted rounded-[var(--radius-control)]">
                    BOOT
                  </div>
                  <div className="px-2 py-1 border border-border text-[8px] font-mono text-muted rounded-[var(--radius-control)]">
                    RESET
                  </div>
                </div>
              </div>

              {/* Right Header Bank */}
              <div className="flex flex-col gap-1.5" role="list" aria-label="Right header pins">
                {rightPins.map((pin) => {
                  const isMatch = matchesSubsystem(pin);
                  const isSelected = (hoveredPinNumber ?? selectedPinNumber) === pin.pin;
                  const assignments = pinToAssignmentsMap.get(pin.label) || [];
                  const isConflicted = assignments.length > 1;
                  const isAssigned = assignments.length > 0;

                  return (
                    <button
                      key={pin.pin}
                      id={`pin-btn-${pin.pin}`}
                      type="button"
                      role="listitem"
                      aria-label={`Pin ${pin.pin}, ${pin.label}, voltage ${pin.voltage}, subsystems ${pin.subsystems.join(", ")}`}
                      tabIndex={selectedPinNumber === pin.pin ? 0 : -1}
                      onClick={() => setSelectedPinNumber(pin.pin)}
                      onMouseEnter={() => setHoveredPinNumber(pin.pin)}
                      onMouseLeave={() => setHoveredPinNumber(null)}
                      onKeyDown={(e) => handlePinKeyDown(e, pin)}
                      className={[
                        "group relative flex items-center justify-between px-2.5 py-1 text-xs font-mono rounded-[var(--radius-control)] border transition-all cursor-pointer text-right",
                        !isMatch ? "opacity-25" : "opacity-100",
                        isConflicted
                          ? "bg-accent/20 border-accent text-accent font-semibold"
                          : isSelected
                          ? "bg-accent-dim border-accent text-ink"
                          : isAssigned
                          ? "bg-surface border-accent/60 text-ink"
                          : "bg-bg/80 border-border text-muted hover:border-accent hover:text-ink hover:bg-accent-dim",
                        "focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
                      ].join(" ")}
                    >
                      {/* Left side in right bank: Tag / Subsystem Indicator */}
                      <div className="flex items-center gap-1 shrink-0 mr-1">
                        {isConflicted ? (
                          <span className="text-[9px] px-1 py-0.2 bg-accent text-bg font-bold rounded-[var(--radius-control)]">
                            CONFLICT
                          </span>
                        ) : isAssigned ? (
                          <span className="text-[9px] px-1 py-0.2 bg-accent-dim text-ink border border-accent/40 rounded-[var(--radius-control)] truncate max-w-[80px]">
                            {assignments[0].signalName}
                          </span>
                        ) : (
                          <span className={`text-[10px] hidden sm:inline ${isSelected ? "text-ink" : "text-muted"}`}>
                            {pin.adcChannel ? "ADC" : pin.subsystems[1] || pin.subsystems[0]}
                          </span>
                        )}
                      </div>

                      {/* Right side in right bank: Pin Label & Physical Index */}
                      <div className="flex items-center gap-2 min-w-0 justify-end">
                        <span className="font-semibold text-ink truncate text-[11px] sm:text-xs">
                          {pin.label}
                        </span>
                        <span
                          className={[
                            "w-2 h-2 rounded-[1px] shrink-0 border",
                            pin.voltage === "0V"
                              ? "bg-border border-border"
                              : pin.subsystems.includes("Power")
                              ? "bg-accent/40 border-accent"
                              : isConflicted
                              ? "bg-accent border-accent animate-pulse"
                              : "bg-accent-dim border-accent",
                          ].join(" ")}
                        />
                        <span className="w-4 text-[10px] text-muted shrink-0 text-left">
                          {pin.pin}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom PCB Silkscreen Footer */}
            <div className="mt-6 pt-4 border-t border-border flex items-center justify-between text-[11px] font-mono text-muted">
              <span>INTEL IOT CLUB LAB</span>
              <span>{currentBoard.name}</span>
              <span>REV 2.0</span>
            </div>
          </div>
        </div>

        {/* Right Column: Pin Inspector, Peripheral Planner, & Code Generator (5 Cols) */}
        <div className="lg:col-span-5 space-y-6">
          {/* Sub-Tabs: Visual Inspector vs Conflict Workbench vs Code Gen */}
          <div
            role="tablist"
            aria-label="Pinout Workbench Modes"
            className="flex border-b border-border gap-4 text-sm"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeWorkbenchTab === "visualizer"}
              onClick={() => setActiveWorkbenchTab("visualizer")}
              className={[
                "pb-2 font-mono transition-colors cursor-pointer border-b-2 -mb-px",
                activeWorkbenchTab === "visualizer"
                  ? "border-accent text-accent font-medium"
                  : "border-transparent text-muted hover:text-ink",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
              ].join(" ")}
            >
              Pin Inspector
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeWorkbenchTab === "conflicts"}
              onClick={() => setActiveWorkbenchTab("conflicts")}
              className={[
                "pb-2 font-mono transition-colors cursor-pointer border-b-2 -mb-px flex items-center gap-1.5",
                activeWorkbenchTab === "conflicts"
                  ? "border-accent text-accent font-medium"
                  : "border-transparent text-muted hover:text-ink",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
              ].join(" ")}
            >
              <span>Peripherals ({activePeripheralIds.length})</span>
              {conflicts.length > 0 && (
                <span className="w-2 h-2 rounded-full bg-accent animate-ping" />
              )}
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={activeWorkbenchTab === "codegen"}
              onClick={() => setActiveWorkbenchTab("codegen")}
              className={[
                "pb-2 font-mono transition-colors cursor-pointer border-b-2 -mb-px",
                activeWorkbenchTab === "codegen"
                  ? "border-accent text-accent font-medium"
                  : "border-transparent text-muted hover:text-ink",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
              ].join(" ")}
            >
              Generate Code
            </button>
          </div>

          {/* TAB 1: PIN INSPECTOR DRAWER */}
          {activeWorkbenchTab === "visualizer" && (
            <div className="bg-surface border border-border p-6 rounded-[var(--radius-panel)] space-y-6 animate-fade">
              <div className="flex items-start justify-between gap-4 border-b border-border pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs text-accent">
                      Physical Pin {activePin.pin} ({activePin.side.toUpperCase()} BANK)
                    </span>
                  </div>
                  <h3 className="font-display text-ink text-2xl mt-1">
                    {activePin.label}
                  </h3>
                </div>
                <div className="text-right">
                  <span className="text-xs font-mono text-muted block">Operating Voltage</span>
                  <span className="font-mono text-sm text-accent font-semibold">
                    {activePin.voltage}
                  </span>
                </div>
              </div>

              {/* Pin Attributes Grid */}
              <div className="grid grid-cols-2 gap-4 text-xs font-mono">
                <div className="bg-bg/60 p-3 rounded-[var(--radius-control)] border border-border">
                  <span className="text-muted block">Pull-up / Pull-down</span>
                  <span className="text-ink font-medium mt-1 block">
                    {activePin.pull}
                  </span>
                </div>
                <div className="bg-bg/60 p-3 rounded-[var(--radius-control)] border border-border">
                  <span className="text-muted block">Analog Channel</span>
                  <span className="text-ink font-medium mt-1 block">
                    {activePin.adcChannel || "None (Digital Only)"}
                  </span>
                </div>
              </div>

              {/* Multiplexed Functions */}
              <div>
                <span className="text-xs font-mono text-muted uppercase block mb-2">
                  Multiplexed Alternate Functions ({activePin.functions.length})
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {activePin.functions.map((fn) => (
                    <span
                      key={fn}
                      className="px-2.5 py-1 text-xs font-mono bg-bg border border-border text-ink rounded-[var(--radius-control)]"
                    >
                      {fn}
                    </span>
                  ))}
                </div>
              </div>

              {/* Subsystem Capabilities */}
              <div>
                <span className="text-xs font-mono text-muted uppercase block mb-2">
                  Subsystem Protocols
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {activePin.subsystems.map((sub) => (
                    <span
                      key={sub}
                      className="px-2 py-0.5 text-[11px] font-mono bg-accent-dim text-ink border border-accent/40 rounded-[var(--radius-control)]"
                    >
                      {sub}
                    </span>
                  ))}
                </div>
              </div>

              {/* Active Peripheral Claim on this Pin */}
              <div>
                <span className="text-xs font-mono text-muted uppercase block mb-2">
                  Current Workbench Mapping
                </span>
                {(() => {
                  const claims = pinToAssignmentsMap.get(activePin.label) || [];
                  if (claims.length === 0) {
                    return (
                      <p className="text-xs text-muted font-mono bg-bg/40 p-3 rounded-[var(--radius-control)] border border-border">
                        Pin is currently unassigned and available for peripheral routing.
                      </p>
                    );
                  }
                  return (
                    <div className="space-y-2">
                      {claims.map((cl, i) => (
                        <div
                          key={i}
                          className="flex items-center justify-between p-2.5 bg-bg border border-border rounded-[var(--radius-control)] text-xs font-mono"
                        >
                          <div>
                            <span className="text-ink font-semibold">{cl.peripheralName}</span>
                            <span className="text-muted block text-[11px]">Signal: {cl.signalName} ({cl.subsystem})</span>
                          </div>
                          <span className="text-ink text-[11px] px-2 py-0.5 bg-accent-dim border border-accent/40 rounded-[var(--radius-control)]">
                            Assigned
                          </span>
                        </div>
                      ))}
                    </div>
                  );
                })()}
              </div>

              {/* Engineering Notes */}
              {activePin.notes && (
                <div className="p-3 bg-bg/60 border border-border rounded-[var(--radius-control)] text-xs text-muted">
                  <strong className="text-ink font-mono block mb-1">Hardware Engineering Note:</strong>
                  {activePin.notes}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: PERIPHERAL CONFLICT CHECKER WORKBENCH */}
          {activeWorkbenchTab === "conflicts" && (
            <div className="bg-surface border border-border p-6 rounded-[var(--radius-panel)] space-y-6 animate-fade">
              <div>
                <h3 className="font-display text-ink text-xl">
                  Planned Peripheral Payload
                </h3>
                <p className="text-xs text-muted mt-1">
                  Select connected hardware modules. The collision detection engine maps signals to available pins and verifies bus availability.
                </p>
              </div>

              {/* Peripherals Toggle List */}
              <div className="space-y-3">
                {catalog.map((periph) => {
                  const isChecked = activePeripheralIds.includes(periph.id);

                  return (
                    <div
                      key={periph.id}
                      className={[
                        "p-3.5 border rounded-[var(--radius-control)] transition-all",
                        isChecked
                          ? "bg-bg/90 border-accent/80"
                          : "bg-bg/40 border-border hover:border-border/80",
                      ].join(" ")}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <label className="flex items-start gap-3 cursor-pointer select-none min-w-0">
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={() => togglePeripheral(periph.id)}
                            className="mt-1 w-4 h-4 accent-accent rounded-[var(--radius-control)] cursor-pointer"
                          />
                          <div>
                            <span className="font-mono text-sm font-semibold text-ink block">
                              {periph.name}
                            </span>
                            <span className="text-xs text-muted block mt-0.5">
                              {periph.description}
                            </span>
                          </div>
                        </label>
                        <span className="text-[11px] font-mono px-2 py-0.5 bg-accent-dim text-accent rounded-[var(--radius-control)] shrink-0">
                          {periph.busType}
                        </span>
                      </div>

                      {/* Configurable Pin Mapping Row (when enabled) */}
                      {isChecked && (
                        <div className="mt-3 pt-3 border-t border-border/60 space-y-2">
                          <span className="text-[11px] font-mono text-muted uppercase block">
                            Signal Route Mapping:
                          </span>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-mono">
                            {periph.signals.map((sig) => {
                              const overrideKey = `${periph.id}_${sig.name}`;
                              const currentVal =
                                customPinOverrides[overrideKey] ||
                                sig.defaultPins[currentBoard.id] ||
                                "";

                              // Compatible pins for this signal's subsystem
                              const compatiblePins = currentBoard.pins.filter((p) => {
                                if (p.voltage === "0V") return false;
                                if (p.subsystems.includes("Power")) return false;
                                if (sig.subsystem === "ADC") return Boolean(p.adcChannel);
                                return p.subsystems.includes(sig.subsystem);
                              });

                              return (
                                <div
                                  key={sig.name}
                                  className="flex items-center justify-between gap-2 bg-surface p-2 rounded-[var(--radius-control)] border border-border"
                                >
                                  <span className="text-muted truncate">
                                    {sig.name} ({sig.label.split(" ")[0]}):
                                  </span>
                                  <select
                                    aria-label={`Assign pin for ${periph.name} ${sig.name}`}
                                    value={currentVal}
                                    onChange={(e) => {
                                      setCustomPinOverrides((prev) => ({
                                        ...prev,
                                        [overrideKey]: e.target.value,
                                      }));
                                    }}
                                    className="bg-bg border border-border text-accent px-1.5 py-0.5 rounded-[var(--radius-control)] text-xs cursor-pointer hover:border-accent"
                                  >
                                    {compatiblePins.map((cp) => (
                                      <option key={cp.pin} value={cp.label} className="bg-surface text-ink">
                                        {cp.label} (Pin {cp.pin})
                                      </option>
                                    ))}
                                  </select>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: FIRMWARE CODE GENERATOR */}
          {activeWorkbenchTab === "codegen" && (
            <div className="bg-surface border border-border p-6 rounded-[var(--radius-panel)] space-y-6 animate-fade">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h3 className="font-display text-ink text-xl">
                    Firmware Boilerplate Generator
                  </h3>
                  <p className="text-xs text-muted mt-1">
                    Ready-to-use pin definitions for your target firmware architecture.
                  </p>
                </div>
                <CopyButton textToCopy={generatedCode} label="Copy Code" />
              </div>

              {/* Language Selector */}
              <div
                role="tablist"
                aria-label="Code language targets"
                className="flex items-center gap-2"
              >
                {[
                  { id: "c", label: "C / ESP-IDF" },
                  { id: "micropython", label: "MicroPython" },
                  { id: "rust", label: "Embedded Rust" },
                ].map((lang) => (
                  <button
                    key={lang.id}
                    type="button"
                    role="tab"
                    aria-selected={activeCodeLang === lang.id}
                    onClick={() => setActiveCodeLang(lang.id as CodeLanguage)}
                    className={[
                      "px-3 py-1 text-xs font-mono rounded-[var(--radius-control)] border transition-all cursor-pointer",
                      activeCodeLang === lang.id
                        ? "bg-accent text-bg border-accent font-medium"
                        : "bg-bg text-muted border-border hover:text-ink hover:border-accent",
                      "focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
                    ].join(" ")}
                  >
                    {lang.label}
                  </button>
                ))}
              </div>

              {/* Code Snippet Box */}
              <div className="relative">
                <pre
                  tabIndex={0}
                  role="region"
                  aria-label="Generated firmware boilerplate code snippet"
                  className="p-4 bg-bg border border-border rounded-[var(--radius-control)] text-xs font-mono text-ink overflow-x-auto max-h-96 leading-relaxed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <code>{generatedCode}</code>
                </pre>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
