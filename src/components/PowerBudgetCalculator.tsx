"use client";

import React, { useState, useId, useMemo } from "react";

/* -------------------------------------------------------------------------- */
/* Types & Interfaces                                                         */
/* -------------------------------------------------------------------------- */

export type RadioProtocol = "lorawan" | "ble" | "wifi" | "nbiot" | "custom";
export type SleepUnit = "s" | "min";

export interface OperatingState {
  currentMa: number;
  durationMs: number;
}

export interface DeepSleepState {
  currentUa: number;
  durationVal: number;
  unit: SleepUnit;
}

export interface BatteryPreset {
  id: string;
  name: string;
  nominalVoltage: number;
  capacityMah: number;
  selfDischargeAnnualPct: number;
}

export interface HardwarePreset {
  id: string;
  name: string;
  description: string;
  protocol: RadioProtocol;
  active: OperatingState;
  sensor: OperatingState;
  radio: OperatingState;
  sleep: DeepSleepState;
  batteryId: string;
  customBattery?: {
    voltage: number;
    capacity: number;
  };
  regulatorEfficiencyPct: number;
  selfDischargeAnnualPct: number;
}

/* -------------------------------------------------------------------------- */
/* Constants & Presets                                                        */
/* -------------------------------------------------------------------------- */

export const BATTERY_PRESETS: BatteryPreset[] = [
  {
    id: "lipo-500",
    name: "LiPo 3.7V (500 mAh)",
    nominalVoltage: 3.7,
    capacityMah: 500,
    selfDischargeAnnualPct: 2.0,
  },
  {
    id: "lipo-1200",
    name: "LiPo 3.7V (1200 mAh)",
    nominalVoltage: 3.7,
    capacityMah: 1200,
    selfDischargeAnnualPct: 2.0,
  },
  {
    id: "lipo-2500",
    name: "LiPo 3.7V (2500 mAh)",
    nominalVoltage: 3.7,
    capacityMah: 2500,
    selfDischargeAnnualPct: 2.0,
  },
  {
    id: "li-ion-2600",
    name: "18650 Li-ion 3.7V (2600 mAh)",
    nominalVoltage: 3.7,
    capacityMah: 2600,
    selfDischargeAnnualPct: 2.5,
  },
  {
    id: "li-ion-3400",
    name: "18650 Li-ion 3.7V (3400 mAh)",
    nominalVoltage: 3.7,
    capacityMah: 3400,
    selfDischargeAnnualPct: 2.5,
  },
  {
    id: "cr2032-225",
    name: "CR2032 Coin Cell 3.0V (225 mAh)",
    nominalVoltage: 3.0,
    capacityMah: 225,
    selfDischargeAnnualPct: 1.0,
  },
  {
    id: "2x-aa-2400",
    name: "2x AA Alkaline Series 3.0V (2400 mAh)",
    nominalVoltage: 3.0,
    capacityMah: 2400,
    selfDischargeAnnualPct: 2.0,
  },
  {
    id: "lifepo4-1500",
    name: "LiFePO4 3.2V (1500 mAh)",
    nominalVoltage: 3.2,
    capacityMah: 1500,
    selfDischargeAnnualPct: 1.5,
  },
  {
    id: "custom",
    name: "Custom Chemistry & Capacity",
    nominalVoltage: 3.7,
    capacityMah: 1000,
    selfDischargeAnnualPct: 2.0,
  },
];

export const HARDWARE_PRESETS: HardwarePreset[] = [
  {
    id: "lorawan-beacon",
    name: "LoRaWAN Environmental Beacon",
    description: "Hourly uplink with BME280 sensor, SF7/14dBm transmission, ultra-low quiescent sleep.",
    protocol: "lorawan",
    active: { currentMa: 12, durationMs: 25 },
    sensor: { currentMa: 5, durationMs: 40 },
    radio: { currentMa: 50, durationMs: 60 },
    sleep: { currentUa: 15, durationVal: 3600, unit: "s" },
    batteryId: "lifepo4-1500",
    regulatorEfficiencyPct: 90,
    selfDischargeAnnualPct: 1.5,
  },
  {
    id: "ble-proximity",
    name: "BLE Proximity Beacon",
    description: "Asset tracking beacon broadcasting advertisement packets at 100ms intervals.",
    protocol: "ble",
    active: { currentMa: 4, durationMs: 2 },
    sensor: { currentMa: 0, durationMs: 0 },
    radio: { currentMa: 8, durationMs: 3 },
    sleep: { currentUa: 2.5, durationVal: 0.1, unit: "s" },
    batteryId: "cr2032-225",
    regulatorEfficiencyPct: 98,
    selfDischargeAnnualPct: 1.0,
  },
  {
    id: "esp32-wifi-cam",
    name: "ESP32 WiFi Camera Node",
    description: "Motion-triggered wakeup every 5 minutes with camera burst capture and TCP image upload.",
    protocol: "wifi",
    active: { currentMa: 80, durationMs: 500 },
    sensor: { currentMa: 45, durationMs: 800 },
    radio: { currentMa: 180, durationMs: 2500 },
    sleep: { currentUa: 80, durationVal: 300, unit: "s" },
    batteryId: "li-ion-2600",
    regulatorEfficiencyPct: 70,
    selfDischargeAnnualPct: 3.0,
  },
  {
    id: "smart-agri-soil",
    name: "Smart Agriculture Soil Node",
    description: "Deep soil probe with moisture and EC measurement on a 4-hour cycle powered by CR2032.",
    protocol: "lorawan",
    active: { currentMa: 10, durationMs: 30 },
    sensor: { currentMa: 15, durationMs: 120 },
    radio: { currentMa: 40, durationMs: 50 },
    sleep: { currentUa: 8, durationVal: 4, unit: "min" }, // will use minutes toggle
    batteryId: "cr2032-225",
    regulatorEfficiencyPct: 90,
    selfDischargeAnnualPct: 1.0,
  },
];

/* -------------------------------------------------------------------------- */
/* Helper Functions                                                           */
/* -------------------------------------------------------------------------- */

function formatNumber(value: number, decimals = 2): string {
  if (!Number.isFinite(value) || isNaN(value)) return "0.00";
  return value.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function formatDuration(totalDays: number): string {
  if (totalDays < 1) {
    const hours = totalDays * 24;
    return `${formatNumber(hours, 1)} hours`;
  }
  if (totalDays < 60) {
    return `${formatNumber(totalDays, 1)} days`;
  }
  if (totalDays < 365) {
    const months = totalDays / 30.4375;
    return `${formatNumber(months, 1)} months (${formatNumber(totalDays, 0)} days)`;
  }
  const years = totalDays / 365.25;
  return `${formatNumber(years, 2)} years (${formatNumber(totalDays, 0)} days)`;
}

/* -------------------------------------------------------------------------- */
/* Main Component                                                             */
/* -------------------------------------------------------------------------- */

export function PowerBudgetCalculator() {
  const formId = useId();

  // State: Operating profiles
  const [activeCurrent, setActiveCurrent] = useState<number>(12);
  const [activeDuration, setActiveDuration] = useState<number>(25);

  const [sensorCurrent, setSensorCurrent] = useState<number>(5);
  const [sensorDuration, setSensorDuration] = useState<number>(40);

  const [txCurrent, setTxCurrent] = useState<number>(50);
  const [txDuration, setTxDuration] = useState<number>(60);
  const [protocol, setProtocol] = useState<RadioProtocol>("lorawan");

  const [sleepCurrentUa, setSleepCurrentUa] = useState<number>(15);
  const [sleepDurationVal, setSleepDurationVal] = useState<number>(3600);
  const [sleepUnit, setSleepUnit] = useState<SleepUnit>("s");

  // State: Battery & Derating
  const [selectedBatteryId, setSelectedBatteryId] = useState<string>("lifepo4-1500");
  const [customVoltage, setCustomVoltage] = useState<number>(3.7);
  const [customCapacity, setCustomCapacity] = useState<number>(1000);
  const [regulatorEfficiency, setRegulatorEfficiency] = useState<number>(90);
  const [selfDischargeRate, setSelfDischargeRate] = useState<number>(1.5);

  // State: UI feedback
  const [copyStatus, setCopyStatus] = useState<string | null>(null);
  const [activeHoverState, setActiveHoverState] = useState<string | null>(null);

  /* ------------------------------------------------------------------------ */
  /* Engineering Calculations                                                 */
  /* ------------------------------------------------------------------------ */

  const calculations = useMemo(() => {
    // 1. Durations in ms
    const sleepDurationMs =
      sleepUnit === "min" ? sleepDurationVal * 60 * 1000 : sleepDurationVal * 1000;

    const totalCycleMs =
      Math.max(0.1, activeDuration + sensorDuration + txDuration + sleepDurationMs);
    const totalCycleSeconds = totalCycleMs / 1000;

    // 2. Charge per state in mA·ms
    const qActive = Math.max(0, activeCurrent * activeDuration);
    const qSensor = Math.max(0, sensorCurrent * sensorDuration);
    const qTx = Math.max(0, txCurrent * txDuration);
    // sleepCurrent is in µA => in mA it is (sleepCurrentUa / 1000)
    const sleepCurrentMa = Math.max(0, sleepCurrentUa / 1000);
    const qSleep = sleepCurrentMa * Math.max(0, sleepDurationMs);

    const qTotal = Math.max(0.000001, qActive + qSensor + qTx + qSleep);

    // 3. Average Current Draw
    const avgCurrentMa = qTotal / totalCycleMs;
    const avgCurrentUa = avgCurrentMa * 1000;

    // 4. Energy distribution shares (%)
    const pctActive = (qActive / qTotal) * 100;
    const pctSensor = (qSensor / qTotal) * 100;
    const pctTx = (qTx / qTotal) * 100;
    const pctSleep = (qSleep / qTotal) * 100;

    // 5. Battery parameters
    const preset = BATTERY_PRESETS.find((b) => b.id === selectedBatteryId);
    const nominalVoltage =
      selectedBatteryId === "custom"
        ? Math.max(0.5, customVoltage)
        : preset?.nominalVoltage ?? 3.7;
    const nominalCapacityMah =
      selectedBatteryId === "custom"
        ? Math.max(1, customCapacity)
        : preset?.capacityMah ?? 1500;

    // 6. Daily consumption
    const dailyChargeMah = avgCurrentMa * 24;
    const dailyEnergyMwh = dailyChargeMah * nominalVoltage;
    const cyclesPerDay = (24 * 3600 * 1000) / totalCycleMs;

    // 7. Deratings & Lifetime
    // Regulator efficiency factor (e.g. 90% => 0.9)
    const regEff = Math.max(0.1, Math.min(1.0, regulatorEfficiency / 100));
    // Load current reflected to battery
    const loadCurrentFromBattery = avgCurrentMa / regEff;

    // Annual self-discharge converted to equivalent hourly leakage current:
    // 8760 hours in a standard year
    const annualSelfDischargeFraction = Math.max(0, selfDischargeRate / 100);
    const selfDischargeLeakageMa = (nominalCapacityMah * annualSelfDischargeFraction) / 8760;

    // Total effective discharge current seen by the cell
    const effectiveDischargeCurrentMa = loadCurrentFromBattery + selfDischargeLeakageMa;

    // Projected battery lifetime in hours, days, months, years
    const lifetimeHours =
      effectiveDischargeCurrentMa > 0
        ? nominalCapacityMah / effectiveDischargeCurrentMa
        : 0;
    const lifetimeDays = lifetimeHours / 24;
    const lifetimeMonths = lifetimeDays / 30.4375;
    const lifetimeYears = lifetimeDays / 365.25;

    // 8. Dominant Power Hog Diagnostic
    let dominantState = "Radio Transmission";
    let dominantPct = pctTx;
    let engineeringTip =
      "Radio transmission dominates the power budget. Optimize airtime by reducing payload size, increasing SF/baud where permissible, or aggregating telemetry readings.";

    if (pctSleep >= pctActive && pctSleep >= pctSensor && pctSleep >= pctTx) {
      dominantState = "Deep Sleep Quiescent Leakage";
      dominantPct = pctSleep;
      engineeringTip =
        "Sleep leakage accounts for most energy consumed due to long sleep intervals (>99% duty cycle). Upgrading to sub-10µA quiescent regulators and isolating sensor pull-ups will yield the largest longevity boost.";
    } else if (pctActive >= pctSensor && pctActive >= pctTx) {
      dominantState = "MCU Active Processing";
      dominantPct = pctActive;
      engineeringTip =
        "Processing time dominates the active cycle. Consider leveraging MCU sleep modes during peripherals init, clock gating unused domains, or running at higher MHz to race-to-sleep faster.";
    } else if (pctSensor >= pctTx) {
      dominantState = "Sensor Sampling Burst";
      dominantPct = pctSensor;
      engineeringTip =
        "Sensor acquisition draws the largest share of energy. Reduce warmup settling time or enable high-speed single-shot measurement mode.";
    }

    return {
      totalCycleMs,
      totalCycleSeconds,
      qActive,
      qSensor,
      qTx,
      qSleep,
      qTotal,
      avgCurrentMa,
      avgCurrentUa,
      pctActive,
      pctSensor,
      pctTx,
      pctSleep,
      nominalVoltage,
      nominalCapacityMah,
      dailyChargeMah,
      dailyEnergyMwh,
      cyclesPerDay,
      loadCurrentFromBattery,
      selfDischargeLeakageMa,
      effectiveDischargeCurrentMa,
      lifetimeHours,
      lifetimeDays,
      lifetimeMonths,
      lifetimeYears,
      dominantState,
      dominantPct,
      engineeringTip,
    };
  }, [
    activeCurrent,
    activeDuration,
    sensorCurrent,
    sensorDuration,
    txCurrent,
    txDuration,
    sleepCurrentUa,
    sleepDurationVal,
    sleepUnit,
    selectedBatteryId,
    customVoltage,
    customCapacity,
    regulatorEfficiency,
    selfDischargeRate,
  ]);

  /* ------------------------------------------------------------------------ */
  /* Preset Loader                                                            */
  /* ------------------------------------------------------------------------ */

  const applyHardwarePreset = (preset: HardwarePreset) => {
    setActiveCurrent(preset.active.currentMa);
    setActiveDuration(preset.active.durationMs);

    setSensorCurrent(preset.sensor.currentMa);
    setSensorDuration(preset.sensor.durationMs);

    setTxCurrent(preset.radio.currentMa);
    setTxDuration(preset.radio.durationMs);
    setProtocol(preset.protocol);

    setSleepCurrentUa(preset.sleep.currentUa);
    setSleepDurationVal(preset.sleep.durationVal);
    setSleepUnit(preset.sleep.unit);

    setSelectedBatteryId(preset.batteryId);
    if (preset.customBattery) {
      setCustomVoltage(preset.customBattery.voltage);
      setCustomCapacity(preset.customBattery.capacity);
    }
    setRegulatorEfficiency(preset.regulatorEfficiencyPct);
    setSelfDischargeRate(preset.selfDischargeAnnualPct);
  };

  /* ------------------------------------------------------------------------ */
  /* Export Markdown Report                                                   */
  /* ------------------------------------------------------------------------ */

  const generateMarkdownReport = (): string => {
    const batteryName =
      selectedBatteryId === "custom"
        ? `Custom (${customVoltage}V, ${customCapacity} mAh)`
        : BATTERY_PRESETS.find((b) => b.id === selectedBatteryId)?.name ?? "Standard Cell";

    return [
      "# IoT Node Power Budget & Battery Longevity Report",
      `*Generated by Intel IoT Club Engineering Workbench — ${new Date().toISOString().split("T")[0]}*`,
      "",
      "## 1. System & Power Specifications",
      `- **Battery Chemistry / Cell**: ${batteryName}`,
      `- **Nominal Voltage**: ${formatNumber(calculations.nominalVoltage, 2)} V`,
      `- **Nominal Capacity**: ${formatNumber(calculations.nominalCapacityMah, 0)} mAh`,
      `- **Regulator Efficiency**: ${regulatorEfficiency}%`,
      `- **Annual Self-Discharge**: ${selfDischargeRate}% / year`,
      `- **Radio Protocol**: ${protocol.toUpperCase()}`,
      `- **Full Cycle Period**: ${formatNumber(calculations.totalCycleSeconds, 3)} s (${formatNumber(calculations.cyclesPerDay, 1)} cycles/day)`,
      "",
      "## 2. Multi-State Operating Profile",
      "| Operating State | Current Draw | Duration | Charge / Cycle | Share (%) |",
      "| :--- | :--- | :--- | :--- | :--- |",
      `| MCU Active Processing | ${formatNumber(activeCurrent, 2)} mA | ${formatNumber(activeDuration, 1)} ms | ${formatNumber(calculations.qActive, 2)} mA·ms | ${formatNumber(calculations.pctActive, 2)}% |`,
      `| Sensor Sampling Burst | ${formatNumber(sensorCurrent, 2)} mA | ${formatNumber(sensorDuration, 1)} ms | ${formatNumber(calculations.qSensor, 2)} mA·ms | ${formatNumber(calculations.pctSensor, 2)}% |`,
      `| Wireless Transmission | ${formatNumber(txCurrent, 2)} mA | ${formatNumber(txDuration, 1)} ms | ${formatNumber(calculations.qTx, 2)} mA·ms | ${formatNumber(calculations.pctTx, 2)}% |`,
      `| Deep Sleep Quiescent | ${formatNumber(sleepCurrentUa, 2)} µA | ${sleepDurationVal} ${sleepUnit} | ${formatNumber(calculations.qSleep, 2)} mA·ms | ${formatNumber(calculations.pctSleep, 2)}% |`,
      "",
      "## 3. Power & Energy Consumption Metrics",
      `- **Average Operating Current**: ${formatNumber(calculations.avgCurrentMa, 5)} mA (${formatNumber(calculations.avgCurrentUa, 2)} µA)`,
      `- **Effective Battery Drain**: ${formatNumber(calculations.effectiveDischargeCurrentMa, 5)} mA (including regulator & self-discharge)`,
      `- **Daily Charge Consumption**: ${formatNumber(calculations.dailyChargeMah, 4)} mAh / day`,
      `- **Daily Energy Consumption**: ${formatNumber(calculations.dailyEnergyMwh, 4)} mWh / day`,
      "",
      "## 4. Projected Battery Longevity",
      `- **Hours**: ${formatNumber(calculations.lifetimeHours, 0)} hours`,
      `- **Days**: ${formatNumber(calculations.lifetimeDays, 1)} days`,
      `- **Months**: ${formatNumber(calculations.lifetimeMonths, 1)} months`,
      `- **Years**: ${formatNumber(calculations.lifetimeYears, 2)} years`,
      "",
      "## 5. Engineering Insight",
      `> **Dominant State**: ${calculations.dominantState} (${formatNumber(calculations.dominantPct, 1)}% of total energy)`,
      `> ${calculations.engineeringTip}`,
      "",
      "---",
      "*Intel IoT Club • Amrita Vishwa Vidyapeetham • Edge IoT Hardware Engineering*",
    ].join("\n");
  };

  const handleExport = async () => {
    const report = generateMarkdownReport();
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(report);
        setCopyStatus("Copied Markdown report to clipboard");
      } else {
        // Fallback
        const textarea = document.createElement("textarea");
        textarea.value = report;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand("copy");
        document.body.removeChild(textarea);
        setCopyStatus("Copied Markdown report to clipboard");
      }
    } catch {
      setCopyStatus("Failed to copy automatically. Please copy the text below.");
    }

    setTimeout(() => {
      setCopyStatus(null);
    }, 4000);
  };

  /* ------------------------------------------------------------------------ */
  /* Render                                                                   */
  /* ------------------------------------------------------------------------ */

  return (
    <div className="space-y-12">
      {/* 1. Header & Hardware Presets */}
      <section aria-labelledby={`${formId}-presets-heading`}>
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-4 pb-4 border-b border-border">
          <div>
            <h2
              id={`${formId}-presets-heading`}
              className="text-lg font-medium text-ink tracking-tight font-body"
            >
              Hardware engineering presets
            </h2>
            <p className="text-xs text-muted mt-1">
              Select a benchmark IoT node profile to auto-populate canonical timing and power profiles.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted">Radio Target:</span>
            <span className="text-xs font-mono px-2 py-0.5 rounded-[var(--radius-control)] border border-border bg-surface text-ink">
              {protocol.toUpperCase()}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3 mt-4">
          {HARDWARE_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyHardwarePreset(preset)}
              className={[
                "text-left p-4 rounded-[var(--radius-panel)] border transition-all duration-[var(--dur-fast)]",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                "cursor-pointer group flex flex-col justify-between",
                "bg-surface border-border hover:border-accent hover:bg-accent-dim/20",
              ].join(" ")}
            >
              <div>
                <span className="inline-block text-xs font-mono uppercase text-accent mb-1 tracking-wider">
                  {preset.protocol}
                </span>
                <p className="text-sm font-medium text-ink group-hover:text-accent transition-colors">
                  {preset.name}
                </p>
                <p className="text-xs text-muted mt-1 leading-relaxed line-clamp-2">
                  {preset.description}
                </p>
              </div>
              <div className="mt-3 pt-2 border-t border-border flex items-center justify-between text-[11px] text-muted">
                <span>Load preset</span>
                <span className="text-accent group-hover:translate-x-0.5 transition-transform">
                  &rarr;
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 2. Main 2-Column Profiler Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Multi-State Inputs & Battery Configuration */}
        <div className="lg:col-span-7 space-y-8">
          {/* Operating States Form */}
          <section
            aria-labelledby={`${formId}-states-heading`}
            className="p-6 rounded-[var(--radius-panel)] border border-border bg-surface"
          >
            <div className="flex items-center justify-between pb-3 border-b border-border mb-5">
              <h3
                id={`${formId}-states-heading`}
                className="text-base font-medium text-ink"
              >
                1. Operating state parameters
              </h3>
              <span className="text-xs text-muted font-mono">
                Cycle: {formatNumber(calculations.totalCycleSeconds, 2)} s
              </span>
            </div>

            <div className="space-y-6">
              {/* State 1: Active Processing */}
              <fieldset className="border border-border p-4 rounded-[var(--radius-control)]">
                <legend className="px-2 text-xs font-medium text-accent uppercase tracking-wider">
                  State 1: MCU Active Processing
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
                  <div>
                    <label
                      htmlFor={`${formId}-active-curr`}
                      className="block text-xs text-muted mb-1"
                    >
                      Active Current (mA)
                    </label>
                    <div className="relative">
                      <input
                        id={`${formId}-active-curr`}
                        type="number"
                        min="0.1"
                        max="500"
                        step="0.1"
                        value={activeCurrent}
                        onChange={(e) => setActiveCurrent(Number(e.target.value) || 0)}
                        className="w-full bg-bg border border-border rounded-[var(--radius-control)] px-3 py-1.5 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                      />
                      <span className="absolute right-3 top-1.5 text-xs text-muted pointer-events-none">
                        mA
                      </span>
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor={`${formId}-active-dur`}
                      className="block text-xs text-muted mb-1"
                    >
                      Duration (ms)
                    </label>
                    <div className="relative">
                      <input
                        id={`${formId}-active-dur`}
                        type="number"
                        min="0.1"
                        max="10000"
                        step="1"
                        value={activeDuration}
                        onChange={(e) => setActiveDuration(Number(e.target.value) || 0)}
                        className="w-full bg-bg border border-border rounded-[var(--radius-control)] px-3 py-1.5 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                      />
                      <span className="absolute right-3 top-1.5 text-xs text-muted pointer-events-none">
                        ms
                      </span>
                    </div>
                  </div>
                </div>
              </fieldset>

              {/* State 2: Sensor Burst */}
              <fieldset className="border border-border p-4 rounded-[var(--radius-control)]">
                <legend className="px-2 text-xs font-medium text-accent uppercase tracking-wider">
                  State 2: Sensor Sampling Burst
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
                  <div>
                    <label
                      htmlFor={`${formId}-sensor-curr`}
                      className="block text-xs text-muted mb-1"
                    >
                      Sensor Draw (mA)
                    </label>
                    <div className="relative">
                      <input
                        id={`${formId}-sensor-curr`}
                        type="number"
                        min="0"
                        max="300"
                        step="0.1"
                        value={sensorCurrent}
                        onChange={(e) => setSensorCurrent(Number(e.target.value) || 0)}
                        className="w-full bg-bg border border-border rounded-[var(--radius-control)] px-3 py-1.5 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                      />
                      <span className="absolute right-3 top-1.5 text-xs text-muted pointer-events-none">
                        mA
                      </span>
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor={`${formId}-sensor-dur`}
                      className="block text-xs text-muted mb-1"
                    >
                      Sampling Duration (ms)
                    </label>
                    <div className="relative">
                      <input
                        id={`${formId}-sensor-dur`}
                        type="number"
                        min="0"
                        max="10000"
                        step="1"
                        value={sensorDuration}
                        onChange={(e) => setSensorDuration(Number(e.target.value) || 0)}
                        className="w-full bg-bg border border-border rounded-[var(--radius-control)] px-3 py-1.5 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                      />
                      <span className="absolute right-3 top-1.5 text-xs text-muted pointer-events-none">
                        ms
                      </span>
                    </div>
                  </div>
                </div>
              </fieldset>

              {/* State 3: Radio Tx */}
              <fieldset className="border border-border p-4 rounded-[var(--radius-control)]">
                <div className="flex items-center justify-between">
                  <legend className="px-2 text-xs font-medium text-accent uppercase tracking-wider">
                    State 3: Wireless Transmission Burst
                  </legend>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-2">
                  <div>
                    <label
                      htmlFor={`${formId}-radio-protocol`}
                      className="block text-xs text-muted mb-1"
                    >
                      Protocol Standard
                    </label>
                    <select
                      id={`${formId}-radio-protocol`}
                      value={protocol}
                      onChange={(e) => setProtocol(e.target.value as RadioProtocol)}
                      className="w-full bg-bg border border-border rounded-[var(--radius-control)] px-3 py-1.5 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                    >
                      <option value="lorawan">LoRaWAN</option>
                      <option value="ble">BLE (Bluetooth 5)</option>
                      <option value="wifi">WiFi (802.11 b/g/n)</option>
                      <option value="nbiot">NB-IoT / LTE-M</option>
                      <option value="custom">Custom RF</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor={`${formId}-tx-curr`}
                      className="block text-xs text-muted mb-1"
                    >
                      Tx Current (mA)
                    </label>
                    <div className="relative">
                      <input
                        id={`${formId}-tx-curr`}
                        type="number"
                        min="0.1"
                        max="800"
                        step="0.5"
                        value={txCurrent}
                        onChange={(e) => setTxCurrent(Number(e.target.value) || 0)}
                        className="w-full bg-bg border border-border rounded-[var(--radius-control)] px-3 py-1.5 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                      />
                      <span className="absolute right-3 top-1.5 text-xs text-muted pointer-events-none">
                        mA
                      </span>
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor={`${formId}-tx-dur`}
                      className="block text-xs text-muted mb-1"
                    >
                      Tx Duration (ms)
                    </label>
                    <div className="relative">
                      <input
                        id={`${formId}-tx-dur`}
                        type="number"
                        min="0.1"
                        max="30000"
                        step="1"
                        value={txDuration}
                        onChange={(e) => setTxDuration(Number(e.target.value) || 0)}
                        className="w-full bg-bg border border-border rounded-[var(--radius-control)] px-3 py-1.5 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                      />
                      <span className="absolute right-3 top-1.5 text-xs text-muted pointer-events-none">
                        ms
                      </span>
                    </div>
                  </div>
                </div>
              </fieldset>

              {/* State 4: Deep Sleep */}
              <fieldset className="border border-border p-4 rounded-[var(--radius-control)]">
                <legend className="px-2 text-xs font-medium text-accent uppercase tracking-wider">
                  State 4: Deep Sleep / Quiescent
                </legend>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-2">
                  <div>
                    <label
                      htmlFor={`${formId}-sleep-curr`}
                      className="block text-xs text-muted mb-1"
                    >
                      Quiescent Current (µA)
                    </label>
                    <div className="relative">
                      <input
                        id={`${formId}-sleep-curr`}
                        type="number"
                        min="0.01"
                        max="5000"
                        step="0.1"
                        value={sleepCurrentUa}
                        onChange={(e) => setSleepCurrentUa(Number(e.target.value) || 0)}
                        className="w-full bg-bg border border-border rounded-[var(--radius-control)] px-3 py-1.5 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                      />
                      <span className="absolute right-3 top-1.5 text-xs text-muted pointer-events-none">
                        µA
                      </span>
                    </div>
                  </div>
                  <div>
                    <label
                      htmlFor={`${formId}-sleep-dur`}
                      className="block text-xs text-muted mb-1"
                    >
                      Sleep Interval Duration
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          id={`${formId}-sleep-dur`}
                          type="number"
                          min="0.001"
                          max="86400"
                          step="1"
                          value={sleepDurationVal}
                          onChange={(e) => setSleepDurationVal(Number(e.target.value) || 0)}
                          className="w-full bg-bg border border-border rounded-[var(--radius-control)] px-3 py-1.5 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                        />
                      </div>
                      <div className="inline-flex rounded-[var(--radius-control)] border border-border bg-bg p-0.5">
                        <button
                          type="button"
                          onClick={() => setSleepUnit("s")}
                          className={[
                            "px-2.5 py-1 text-xs rounded-[var(--radius-control)] transition-colors",
                            sleepUnit === "s"
                              ? "bg-accent text-bg font-medium"
                              : "text-muted hover:text-ink",
                          ].join(" ")}
                        >
                          Sec
                        </button>
                        <button
                          type="button"
                          onClick={() => setSleepUnit("min")}
                          className={[
                            "px-2.5 py-1 text-xs rounded-[var(--radius-control)] transition-colors",
                            sleepUnit === "min"
                              ? "bg-accent text-bg font-medium"
                              : "text-muted hover:text-ink",
                          ].join(" ")}
                        >
                          Min
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </fieldset>
            </div>
          </section>

          {/* Battery Chemistry & Derating Selector */}
          <section
            aria-labelledby={`${formId}-battery-heading`}
            className="p-6 rounded-[var(--radius-panel)] border border-border bg-surface"
          >
            <div className="pb-3 border-b border-border mb-5">
              <h3
                id={`${formId}-battery-heading`}
                className="text-base font-medium text-ink"
              >
                2. Battery chemistry & engineering derating
              </h3>
              <p className="text-xs text-muted mt-1">
                Configure cell capacity, self-discharge leakage, and power management conversion efficiency.
              </p>
            </div>

            <div className="space-y-5">
              {/* Battery Selector */}
              <div>
                <label
                  htmlFor={`${formId}-battery-preset`}
                  className="block text-xs text-muted mb-1.5"
                >
                  Battery Cell Chemistry & Form Factor
                </label>
                <select
                  id={`${formId}-battery-preset`}
                  value={selectedBatteryId}
                  onChange={(e) => {
                    const nextId = e.target.value;
                    setSelectedBatteryId(nextId);
                    const b = BATTERY_PRESETS.find((p) => p.id === nextId);
                    if (b && nextId !== "custom") {
                      setSelfDischargeRate(b.selfDischargeAnnualPct);
                    }
                  }}
                  className="w-full bg-bg border border-border rounded-[var(--radius-control)] px-3 py-2 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                >
                  {BATTERY_PRESETS.map((preset) => (
                    <option key={preset.id} value={preset.id}>
                      {preset.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Custom Battery Specs if Custom selected */}
              {selectedBatteryId === "custom" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 p-4 rounded-[var(--radius-control)] border border-border bg-bg/40">
                  <div>
                    <label
                      htmlFor={`${formId}-custom-volt`}
                      className="block text-xs text-muted mb-1"
                    >
                      Nominal Voltage (V)
                    </label>
                    <input
                      id={`${formId}-custom-volt`}
                      type="number"
                      step="0.1"
                      min="1.0"
                      max="48.0"
                      value={customVoltage}
                      onChange={(e) => setCustomVoltage(Number(e.target.value) || 0)}
                      className="w-full bg-bg border border-border rounded-[var(--radius-control)] px-3 py-1.5 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor={`${formId}-custom-cap`}
                      className="block text-xs text-muted mb-1"
                    >
                      Nominal Capacity (mAh)
                    </label>
                    <input
                      id={`${formId}-custom-cap`}
                      type="number"
                      step="10"
                      min="10"
                      max="100000"
                      value={customCapacity}
                      onChange={(e) => setCustomCapacity(Number(e.target.value) || 0)}
                      className="w-full bg-bg border border-border rounded-[var(--radius-control)] px-3 py-1.5 text-sm text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                    />
                  </div>
                </div>
              )}

              {/* Derating Controls: Regulator Efficiency & Self-Discharge */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
                <div>
                  <div className="flex justify-between items-baseline mb-1">
                    <label
                      htmlFor={`${formId}-regulator-eff`}
                      className="text-xs text-muted"
                    >
                      Power Regulator Efficiency
                    </label>
                    <span className="text-xs font-mono text-ink">
                      {regulatorEfficiency}%
                    </span>
                  </div>
                  <input
                    id={`${formId}-regulator-eff`}
                    type="range"
                    min="50"
                    max="100"
                    step="1"
                    value={regulatorEfficiency}
                    onChange={(e) => setRegulatorEfficiency(Number(e.target.value))}
                    className="w-full accent-[var(--accent)] cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-muted mt-1">
                    <button
                      type="button"
                      onClick={() => setRegulatorEfficiency(70)}
                      className="hover:text-accent underline decoration-transparent hover:decoration-accent"
                    >
                      LDO (70%)
                    </button>
                    <button
                      type="button"
                      onClick={() => setRegulatorEfficiency(90)}
                      className="hover:text-accent underline decoration-transparent hover:decoration-accent"
                    >
                      Buck (90%)
                    </button>
                    <button
                      type="button"
                      onClick={() => setRegulatorEfficiency(98)}
                      className="hover:text-accent underline decoration-transparent hover:decoration-accent"
                    >
                      Direct (98%)
                    </button>
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-baseline mb-1">
                    <label
                      htmlFor={`${formId}-self-discharge`}
                      className="text-xs text-muted"
                    >
                      Annual Self-Discharge Rate
                    </label>
                    <span className="text-xs font-mono text-ink">
                      {selfDischargeRate}% / yr
                    </span>
                  </div>
                  <input
                    id={`${formId}-self-discharge`}
                    type="range"
                    min="0"
                    max="15"
                    step="0.5"
                    value={selfDischargeRate}
                    onChange={(e) => setSelfDischargeRate(Number(e.target.value))}
                    className="w-full accent-[var(--accent)] cursor-pointer"
                  />
                  <div className="flex justify-between text-[11px] text-muted mt-1">
                    <span>0% (Ideal)</span>
                    <span>1-2% (Li-ion/Coin)</span>
                    <span>5-10% (NiMH/Cold)</span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Calculations, Lifetime & Energy Stacked Chart */}
        <div className="lg:col-span-5 space-y-6">
          {/* Projected Longevity Hero Metric Card */}
          <div
            className="p-6 rounded-[var(--radius-panel)] border border-border bg-surface"
            aria-live="polite"
          >
            <div className="flex items-center justify-between pb-3 border-b border-border mb-4">
              <span className="text-xs font-medium text-muted uppercase tracking-wider">
                Projected Battery Longevity
              </span>
              <span className="text-xs px-2 py-0.5 rounded-[var(--radius-control)] bg-accent-dim text-ink font-mono">
                {calculations.nominalCapacityMah} mAh @ {calculations.nominalVoltage}V
              </span>
            </div>

            <div className="my-2">
              <div className="text-3xl font-display text-ink tracking-tight">
                {formatDuration(calculations.lifetimeDays)}
              </div>
              <p className="text-xs text-muted mt-1">
                Equivalent to {formatNumber(calculations.lifetimeHours, 0)} operating hours under continuous periodic cycling.
              </p>
            </div>

            {/* Granular Lifetime Grid */}
            <dl className="grid grid-cols-3 gap-2 mt-5 pt-4 border-t border-border text-center">
              <div className="p-2 rounded-[var(--radius-control)] bg-bg/50 border border-border/70">
                <dt className="text-[11px] text-muted">Days</dt>
                <dd className="text-sm font-mono text-ink font-medium mt-0.5">
                  {formatNumber(calculations.lifetimeDays, 0)}
                </dd>
              </div>
              <div className="p-2 rounded-[var(--radius-control)] bg-bg/50 border border-border/70">
                <dt className="text-[11px] text-muted">Months</dt>
                <dd className="text-sm font-mono text-ink font-medium mt-0.5">
                  {formatNumber(calculations.lifetimeMonths, 1)}
                </dd>
              </div>
              <div className="p-2 rounded-[var(--radius-control)] bg-bg/50 border border-border/70">
                <dt className="text-[11px] text-muted">Years</dt>
                <dd className="text-sm font-mono text-accent font-medium mt-0.5">
                  {formatNumber(calculations.lifetimeYears, 2)}
                </dd>
              </div>
            </dl>
          </div>

          {/* Average Current & Daily Consumption Card */}
          <div className="p-6 rounded-[var(--radius-panel)] border border-border bg-surface">
            <h3 className="text-sm font-medium text-ink pb-3 border-b border-border mb-4">
              Energy & Current Draw Budget
            </h3>

            <dl className="space-y-3 text-xs">
              <div className="flex justify-between items-baseline py-1 border-b border-border/50">
                <dt className="text-muted">Average Current Draw (I_avg)</dt>
                <dd className="font-mono text-ink font-medium text-sm">
                  {formatNumber(calculations.avgCurrentMa, 4)} mA
                  <span className="text-muted text-xs ml-1 font-normal">
                    ({formatNumber(calculations.avgCurrentUa, 1)} µA)
                  </span>
                </dd>
              </div>

              <div className="flex justify-between items-baseline py-1 border-b border-border/50">
                <dt className="text-muted">Daily Charge Consumption</dt>
                <dd className="font-mono text-ink font-medium">
                  {formatNumber(calculations.dailyChargeMah, 3)} mAh / day
                </dd>
              </div>

              <div className="flex justify-between items-baseline py-1 border-b border-border/50">
                <dt className="text-muted">Daily Energy Consumption</dt>
                <dd className="font-mono text-ink font-medium">
                  {formatNumber(calculations.dailyEnergyMwh, 3)} mWh / day
                </dd>
              </div>

              <div className="flex justify-between items-baseline py-1 border-b border-border/50">
                <dt className="text-muted">Effective Cell Drain Current</dt>
                <dd className="font-mono text-ink">
                  {formatNumber(calculations.effectiveDischargeCurrentMa, 4)} mA
                </dd>
              </div>

              <div className="flex justify-between items-baseline py-1">
                <dt className="text-muted">Total Charge Per Cycle</dt>
                <dd className="font-mono text-ink">
                  {formatNumber(calculations.qTotal, 2)} mA·ms
                </dd>
              </div>
            </dl>
          </div>

          {/* 3. Interactive Energy Distribution Stacked Bar Chart */}
          <div className="p-6 rounded-[var(--radius-panel)] border border-border bg-surface">
            <div className="flex items-center justify-between pb-3 border-b border-border mb-4">
              <h3 className="text-sm font-medium text-ink">
                Energy distribution per state
              </h3>
              <span className="text-[11px] text-muted">
                Share of {formatNumber(calculations.qTotal, 1)} mA·ms
              </span>
            </div>

            {/* SVG Stacked Horizontal Bar */}
            <figure className="my-3">
              <svg
                viewBox="0 0 1000 36"
                className="w-full h-9 rounded-[var(--radius-control)] border border-border bg-bg overflow-hidden"
                role="img"
                aria-label="Stacked energy share bar chart"
              >
                {/* Active Segment */}
                {calculations.pctActive > 0 && (
                  <rect
                    x={0}
                    y={0}
                    width={calculations.pctActive * 10}
                    height={36}
                    fill="var(--accent)"
                    opacity={activeHoverState === "active" || !activeHoverState ? 1 : 0.4}
                    style={{
                      transition: "x var(--dur-base) var(--ease-out), width var(--dur-base) var(--ease-out), opacity var(--dur-fast) var(--ease-out)",
                    }}
                  >
                    <title>
                      {`MCU Active: ${formatNumber(calculations.pctActive, 1)}% (${formatNumber(calculations.qActive, 1)} mA·ms)`}
                    </title>
                  </rect>
                )}

                {/* Sensor Segment */}
                {calculations.pctSensor > 0 && (
                  <rect
                    x={calculations.pctActive * 10}
                    y={0}
                    width={calculations.pctSensor * 10}
                    height={36}
                    fill="var(--accent-dim)"
                    stroke="var(--accent)"
                    strokeWidth="1"
                    opacity={activeHoverState === "sensor" || !activeHoverState ? 1 : 0.4}
                    style={{
                      transition: "x var(--dur-base) var(--ease-out), width var(--dur-base) var(--ease-out), opacity var(--dur-fast) var(--ease-out)",
                    }}
                  >
                    <title>
                      {`Sensor Burst: ${formatNumber(calculations.pctSensor, 1)}% (${formatNumber(calculations.qSensor, 1)} mA·ms)`}
                    </title>
                  </rect>
                )}

                {/* Radio Tx Segment */}
                {calculations.pctTx > 0 && (
                  <rect
                    x={(calculations.pctActive + calculations.pctSensor) * 10}
                    y={0}
                    width={calculations.pctTx * 10}
                    height={36}
                    fill="var(--ink)"
                    opacity={activeHoverState === "tx" || !activeHoverState ? 0.95 : 0.3}
                    style={{
                      transition: "x var(--dur-base) var(--ease-out), width var(--dur-base) var(--ease-out), opacity var(--dur-fast) var(--ease-out)",
                    }}
                  >
                    <title>
                      {`Radio Tx: ${formatNumber(calculations.pctTx, 1)}% (${formatNumber(calculations.qTx, 1)} mA·ms)`}
                    </title>
                  </rect>
                )}

                {/* Deep Sleep Segment */}
                {calculations.pctSleep > 0 && (
                  <rect
                    x={(calculations.pctActive + calculations.pctSensor + calculations.pctTx) * 10}
                    y={0}
                    width={calculations.pctSleep * 10}
                    height={36}
                    fill="var(--muted)"
                    opacity={activeHoverState === "sleep" || !activeHoverState ? 0.6 : 0.25}
                    style={{
                      transition: "x var(--dur-base) var(--ease-out), width var(--dur-base) var(--ease-out), opacity var(--dur-fast) var(--ease-out)",
                    }}
                  >
                    <title>
                      {`Deep Sleep: ${formatNumber(calculations.pctSleep, 1)}% (${formatNumber(calculations.qSleep, 1)} mA·ms)`}
                    </title>
                  </rect>
                )}
              </svg>
            </figure>

            {/* Interactive Legend with values */}
            <div className="grid grid-cols-2 gap-2 text-xs mt-4">
              <button
                type="button"
                onMouseEnter={() => setActiveHoverState("active")}
                onMouseLeave={() => setActiveHoverState(null)}
                className="flex items-center gap-2 p-1.5 rounded-[var(--radius-control)] hover:bg-bg/60 text-left transition-colors duration-[var(--dur-fast)]"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-accent shrink-0" />
                <div className="min-w-0">
                  <div className="text-ink truncate">Active MCU</div>
                  <div className="text-muted font-mono text-[11px]">
                    {formatNumber(calculations.pctActive, 1)}%
                  </div>
                </div>
              </button>

              <button
                type="button"
                onMouseEnter={() => setActiveHoverState("sensor")}
                onMouseLeave={() => setActiveHoverState(null)}
                className="flex items-center gap-2 p-1.5 rounded-[var(--radius-control)] hover:bg-bg/60 text-left transition-colors duration-[var(--dur-fast)]"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-accent-dim border border-accent shrink-0" />
                <div className="min-w-0">
                  <div className="text-ink truncate">Sensor Burst</div>
                  <div className="text-muted font-mono text-[11px]">
                    {formatNumber(calculations.pctSensor, 1)}%
                  </div>
                </div>
              </button>

              <button
                type="button"
                onMouseEnter={() => setActiveHoverState("tx")}
                onMouseLeave={() => setActiveHoverState(null)}
                className="flex items-center gap-2 p-1.5 rounded-[var(--radius-control)] hover:bg-bg/60 text-left transition-colors duration-[var(--dur-fast)]"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-ink shrink-0" />
                <div className="min-w-0">
                  <div className="text-ink truncate">Radio Tx</div>
                  <div className="text-muted font-mono text-[11px]">
                    {formatNumber(calculations.pctTx, 1)}%
                  </div>
                </div>
              </button>

              <button
                type="button"
                onMouseEnter={() => setActiveHoverState("sleep")}
                onMouseLeave={() => setActiveHoverState(null)}
                className="flex items-center gap-2 p-1.5 rounded-[var(--radius-control)] hover:bg-bg/60 text-left transition-colors duration-[var(--dur-fast)]"
              >
                <span className="w-2.5 h-2.5 rounded-full bg-muted shrink-0" />
                <div className="min-w-0">
                  <div className="text-ink truncate">Deep Sleep</div>
                  <div className="text-muted font-mono text-[11px]">
                    {formatNumber(calculations.pctSleep, 1)}%
                  </div>
                </div>
              </button>
            </div>

            {/* Diagnostic Insight Callout */}
            <div className="mt-5 pt-4 border-t border-border">
              <div className="flex items-start gap-2">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-4 h-4 text-accent shrink-0 mt-0.5"
                >
                  <circle cx="12" cy="12" r="10" />
                  <line x1="12" y1="16" x2="12" y2="12" />
                  <line x1="12" y1="8" x2="12.01" y2="8" />
                </svg>
                <div>
                  <p className="text-xs font-medium text-ink">
                    Dominant: {calculations.dominantState} ({formatNumber(calculations.dominantPct, 1)}%)
                  </p>
                  <p className="text-[11px] text-muted mt-1 leading-relaxed">
                    {calculations.engineeringTip}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Export Report Action */}
          <div className="p-4 rounded-[var(--radius-panel)] border border-border bg-surface flex flex-col sm:flex-row items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-ink">Engineering Power Report</p>
              <p className="text-[11px] text-muted">
                Copy calculated energy profile summary in Markdown format.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExport}
              className={[
                "inline-flex items-center justify-center gap-2 px-4 py-2",
                "text-xs font-medium rounded-[var(--radius-control)] cursor-pointer",
                "bg-accent text-bg hover:brightness-95 active:translate-y-px",
                "transition-all duration-[var(--dur-fast)] shrink-0",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
              ].join(" ")}
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="w-3.5 h-3.5"
              >
                <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2" />
                <rect x="8" y="2" width="8" height="4" rx="1" ry="1" />
              </svg>
              Export Power Profile
            </button>
          </div>

          {copyStatus && (
            <div
              role="status"
              aria-live="polite"
              className="text-xs text-ink bg-surface border border-accent/40 px-3 py-2 rounded-[var(--radius-control)] text-center transition-opacity duration-[var(--dur-base)] ease-[var(--ease-out)]"
            >
              {copyStatus}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
