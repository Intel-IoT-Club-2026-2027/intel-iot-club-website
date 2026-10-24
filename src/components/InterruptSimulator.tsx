"use client";

import React, { useState, useId, useMemo, useEffect, useRef } from "react";
import scenariosData from "@/content/interrupt-scenarios.json";

export interface InterruptConfig {
  id: string;
  name: string;
  preemptionPriority: number;
  subPriority: number;
  durationUs: number;
  triggerAtUs: number;
  description: string;
}

export interface InterruptScenario {
  id: string;
  title: string;
  mcuArchitecture: string;
  clockFrequencyMhz: number;
  contextSwitchCycles: number;
  interrupts: InterruptConfig[];
}

export interface TimelineBlock {
  trackId: string;
  type: "executing" | "preempted" | "push" | "pop" | "tailchain";
  startUs: number;
  endUs: number;
  irqId?: string;
  irqName?: string;
  details?: string;
}

export interface LatencyMetric {
  irqId: string;
  name: string;
  preemptionPriority: number;
  subPriority: number;
  triggerAtUs: number;
  serviceStartUs: number;
  completionUs: number;
  latencyUs: number;
  preemptedCount: number;
  deadlineMissed: boolean;
}

const CMSIS_IRQ_MAP: Record<string, string> = {
  "irq-timer": "TIM1_UP_TIM10_IRQn",
  "irq-gpio": "EXTI0_IRQn",
  "irq-uart": "USART1_IRQn",
  "irq-adc": "ADC_IRQn",
  "irq-i2c": "I2C1_EV_IRQn",
};

// Friendly track display names for clean rendering without ellipsis truncation
const TRACK_SHORT_NAMES: Record<string, string> = {
  "irq-timer": "TIM1 Emergency E-Stop",
  "irq-gpio": "EXTI0 Motor Encoder",
  "irq-uart": "USART1 Telemetry RX",
  "irq-adc": "ADC Conversion IRQ",
  "irq-i2c": "I2C Transaction IRQ",
  "main-thread": "Main Thread Loop",
};

// Simulation overhead constants in microseconds for visual clarity
const OVERHEAD_PUSH_US = 1.0; // 12 cycles context save
const OVERHEAD_POP_US = 1.0; // 12 cycles context restore
const OVERHEAD_TAILCHAIN_US = 0.5; // 6 cycles tail-chain transition
const SIMULATION_MAX_TIME_US = 120;

export function InterruptSimulator() {
  const baseId = useId();
  const scenarios = scenariosData as InterruptScenario[];
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  // Scenario Selection State
  const [activeScenarioId, setActiveScenarioId] = useState<string>(
    scenarios[0]?.id ?? "motor-encoder-vs-telemetry"
  );
  const activeScenario =
    scenarios.find((s) => s.id === activeScenarioId) ?? scenarios[0];

  // User-adjusted Priorities State (per interrupt id)
  const [customPriorities, setCustomPriorities] = useState<
    Record<string, { preemption: number; sub: number }>
  >({});

  // Scrubber & Playback State
  const [currentTimeUs, setCurrentTimeUs] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [playSpeed, setPlaySpeed] = useState<number>(1);
  const [copiedCode, setCopiedCode] = useState<boolean>(false);

  const handleSelectScenario = (scenId: string) => {
    setActiveScenarioId(scenId);
    setCustomPriorities({});
    setCurrentTimeUs(0);
    setIsPlaying(false);
  };

  const resetPriorities = () => {
    setCustomPriorities({});
    setCurrentTimeUs(0);
    setIsPlaying(false);
  };

  const activeInterrupts = useMemo(() => {
    return activeScenario.interrupts.map((irq) => {
      const custom = customPriorities[irq.id];
      return {
        ...irq,
        preemptionPriority: custom ? custom.preemption : irq.preemptionPriority,
        subPriority: custom ? custom.sub : irq.subPriority,
      };
    });
  }, [activeScenario, customPriorities]);

  // Discrete-event schedule computation
  const simulationResults = useMemo(() => {
    const blocks: TimelineBlock[] = [];
    const metricsMap: Record<string, LatencyMetric> = {};

    // Initial metrics setup
    activeInterrupts.forEach((irq) => {
      metricsMap[irq.id] = {
        irqId: irq.id,
        name: irq.name,
        preemptionPriority: irq.preemptionPriority,
        subPriority: irq.subPriority,
        triggerAtUs: irq.triggerAtUs,
        serviceStartUs: -1,
        completionUs: -1,
        latencyUs: 0,
        preemptedCount: 0,
        deadlineMissed: false,
      };
    });

    interface ActiveExecution {
      irqId: string;
      name: string;
      remainingUs: number;
      preemptionPriority: number;
      subPriority: number;
    }

    interface PendingItem {
      irqId: string;
      name: string;
      remainingUs: number;
      triggerAtUs: number;
      preemptionPriority: number;
      subPriority: number;
    }

    let t = 0;
    let currentExec: ActiveExecution | null = null;
    const execStack: ActiveExecution[] = [];
    const pendingQueue: PendingItem[] = [];

    // Track triggered interrupts
    const triggeredSet = new Set<string>();

    while (t < SIMULATION_MAX_TIME_US) {
      // 1. Check for incoming triggers at or before t
      activeInterrupts.forEach((irq) => {
        if (irq.triggerAtUs <= t && !triggeredSet.has(irq.id)) {
          triggeredSet.add(irq.id);
          pendingQueue.push({
            irqId: irq.id,
            name: irq.name,
            remainingUs: irq.durationUs,
            triggerAtUs: irq.triggerAtUs,
            preemptionPriority: irq.preemptionPriority,
            subPriority: irq.subPriority,
          });
        }
      });

      // Sort pending queue: lowest preemption priority number first, then subPriority, then triggerAtUs
      pendingQueue.sort((a, b) => {
        if (a.preemptionPriority !== b.preemptionPriority) {
          return a.preemptionPriority - b.preemptionPriority;
        }
        if (a.subPriority !== b.subPriority) {
          return a.subPriority - b.subPriority;
        }
        return a.triggerAtUs - b.triggerAtUs;
      });

      // 2. Preemption decision
      if (pendingQueue.length > 0) {
        const candidate = pendingQueue[0];
        const canPreempt =
          !currentExec ||
          candidate.preemptionPriority < currentExec.preemptionPriority;

        if (canPreempt) {
          // Preempt current running context
          if (currentExec) {
            execStack.push(currentExec);
            metricsMap[currentExec.irqId].preemptedCount += 1;
          }

          // Remove candidate from pending
          pendingQueue.shift();

          // Context switch push overhead
          const pushStart = t;
          const pushEnd = Math.min(t + OVERHEAD_PUSH_US, SIMULATION_MAX_TIME_US);
          blocks.push({
            trackId: candidate.irqId,
            type: "push",
            startUs: pushStart,
            endUs: pushEnd,
            irqId: candidate.irqId,
            irqName: candidate.name,
            details: "12 clock cycles context save (R0-R3, R12, LR, PC, xPSR)",
          });
          t = pushEnd;

          // Record service start if not already set
          if (metricsMap[candidate.irqId].serviceStartUs === -1) {
            metricsMap[candidate.irqId].serviceStartUs = t;
            metricsMap[candidate.irqId].latencyUs = Math.max(
              0,
              t - candidate.triggerAtUs
            );
          }

          currentExec = {
            irqId: candidate.irqId,
            name: candidate.name,
            remainingUs: candidate.remainingUs,
            preemptionPriority: candidate.preemptionPriority,
            subPriority: candidate.subPriority,
          };
          continue;
        }
      }

      // 3. Execution step
      if (currentExec) {
        // Find next event time: next trigger or current execution finishing
        const nextTrigger = activeInterrupts
          .filter((i) => i.triggerAtUs > t && !triggeredSet.has(i.id))
          .reduce(
            (min, i) => Math.min(min, i.triggerAtUs),
            SIMULATION_MAX_TIME_US
          );

        const execFinish = t + currentExec.remainingUs;
        const nextTime = Math.min(execFinish, nextTrigger, SIMULATION_MAX_TIME_US);
        const elapsed = nextTime - t;

        if (elapsed > 0) {
          blocks.push({
            trackId: currentExec.irqId,
            type: "executing",
            startUs: t,
            endUs: nextTime,
            irqId: currentExec.irqId,
            irqName: currentExec.name,
            details: `Active ISR execution (${elapsed.toFixed(1)} µs)`,
          });

          // Mark preempted segments for items on the stack
          execStack.forEach((stacked) => {
            blocks.push({
              trackId: stacked.irqId,
              type: "preempted",
              startUs: t,
              endUs: nextTime,
              irqId: stacked.irqId,
              irqName: stacked.name,
              details: "Preempted by higher-priority nested ISR",
            });
          });

          currentExec.remainingUs -= elapsed;
          t = nextTime;
        }

        // Check if finished
        if (currentExec.remainingUs <= 0.001) {
          metricsMap[currentExec.irqId].completionUs = t;

          // Check if another pending interrupt exists for tail-chaining
          activeInterrupts.forEach((irq) => {
            if (irq.triggerAtUs <= t && !triggeredSet.has(irq.id)) {
              triggeredSet.add(irq.id);
              pendingQueue.push({
                irqId: irq.id,
                name: irq.name,
                remainingUs: irq.durationUs,
                triggerAtUs: irq.triggerAtUs,
                preemptionPriority: irq.preemptionPriority,
                subPriority: irq.subPriority,
              });
            }
          });

          pendingQueue.sort((a, b) => {
            if (a.preemptionPriority !== b.preemptionPriority) {
              return a.preemptionPriority - b.preemptionPriority;
            }
            if (a.subPriority !== b.subPriority) {
              return a.subPriority - b.subPriority;
            }
            return a.triggerAtUs - b.triggerAtUs;
          });

          const nextPending = pendingQueue[0];
          const topOfStack = execStack[execStack.length - 1];

          if (
            nextPending &&
            (!topOfStack ||
              nextPending.preemptionPriority <= topOfStack.preemptionPriority)
          ) {
            // Tail-chaining optimization!
            pendingQueue.shift();
            const tcStart = t;
            const tcEnd = Math.min(
              t + OVERHEAD_TAILCHAIN_US,
              SIMULATION_MAX_TIME_US
            );

            blocks.push({
              trackId: nextPending.irqId,
              type: "tailchain",
              startUs: tcStart,
              endUs: tcEnd,
              irqId: nextPending.irqId,
              irqName: nextPending.name,
              details:
                "6 clock cycles hardware tail-chaining transition without pop/push",
            });
            t = tcEnd;

            if (metricsMap[nextPending.irqId].serviceStartUs === -1) {
              metricsMap[nextPending.irqId].serviceStartUs = t;
              metricsMap[nextPending.irqId].latencyUs = Math.max(
                0,
                t - nextPending.triggerAtUs
              );
            }

            currentExec = {
              irqId: nextPending.irqId,
              name: nextPending.name,
              remainingUs: nextPending.remainingUs,
              preemptionPriority: nextPending.preemptionPriority,
              subPriority: nextPending.subPriority,
            };
          } else {
            // Normal context restore pop
            const popStart = t;
            const popEnd = Math.min(t + OVERHEAD_POP_US, SIMULATION_MAX_TIME_US);
            blocks.push({
              trackId: currentExec.irqId,
              type: "pop",
              startUs: popStart,
              endUs: popEnd,
              irqId: currentExec.irqId,
              irqName: currentExec.name,
              details: "12 clock cycles context restore unstacking (POP)",
            });
            t = popEnd;

            if (execStack.length > 0) {
              currentExec = execStack.pop() ?? null;
            } else {
              currentExec = null;
            }
          }
        }
      } else {
        // Main thread is active
        const nextTrigger = activeInterrupts
          .filter((i) => i.triggerAtUs > t && !triggeredSet.has(i.id))
          .reduce(
            (min, i) => Math.min(min, i.triggerAtUs),
            SIMULATION_MAX_TIME_US
          );

        const nextTime = Math.min(nextTrigger, SIMULATION_MAX_TIME_US);
        const elapsed = nextTime - t;

        if (elapsed > 0) {
          blocks.push({
            trackId: "main-thread",
            type: "executing",
            startUs: t,
            endUs: nextTime,
            details: "Background loop task execution",
          });
          t = nextTime;
        } else {
          t += 0.5;
        }
      }
    }

    // Flag deadline violations (e.g. latency > 2µs for high priority or > 10µs for standard)
    Object.values(metricsMap).forEach((m) => {
      const threshold = m.preemptionPriority === 0 ? 2.0 : 10.0;
      m.deadlineMissed = m.latencyUs > threshold;
    });

    return { blocks, metrics: Object.values(metricsMap) };
  }, [activeInterrupts]);

  // Playback timer loop
  useEffect(() => {
    let animId: number;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const deltaSec = (now - lastTime) / 1000;
      lastTime = now;

      if (isPlaying) {
        setCurrentTimeUs((prev) => {
          // Simulation speed: 25 µs of simulation per real-world second at 1x
          const advance = deltaSec * 25 * playSpeed;
          const next = prev + advance;
          if (next >= SIMULATION_MAX_TIME_US) {
            setIsPlaying(false);
            return SIMULATION_MAX_TIME_US;
          }
          return next;
        });
      }
      animId = requestAnimationFrame(tick);
    };

    animId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(animId);
  }, [isPlaying, playSpeed]);

  // Tab Keyboard Navigation
  const handleTabKeyDown = (e: React.KeyboardEvent, currentIndex: number) => {
    let nextIndex = currentIndex;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      nextIndex = (currentIndex + 1) % scenarios.length;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      nextIndex = (currentIndex - 1 + scenarios.length) % scenarios.length;
    }

    if (nextIndex !== currentIndex) {
      handleSelectScenario(scenarios[nextIndex].id);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  // Quick preset: Priority Inversion demonstration
  const handleTriggerInversionPreset = () => {
    const updated: Record<string, { preemption: number; sub: number }> = {};
    activeScenario.interrupts.forEach((irq) => {
      if (irq.id === "irq-uart") {
        updated[irq.id] = { preemption: 0, sub: 0 }; // Elevate UART to priority 0
      } else if (irq.id === "irq-gpio") {
        updated[irq.id] = { preemption: 2, sub: 0 }; // Demote encoder to priority 2
      } else {
        updated[irq.id] = {
          preemption: irq.preemptionPriority,
          sub: irq.subPriority,
        };
      }
    });
    setCustomPriorities(updated);
    setCurrentTimeUs(0);
  };

  // Determine current active context at currentTimeUs
  const activeBlockAtCursor = useMemo(() => {
    return simulationResults.blocks.find(
      (b) =>
        b.type === "executing" &&
        currentTimeUs >= b.startUs &&
        currentTimeUs < b.endUs
    );
  }, [simulationResults.blocks, currentTimeUs]);

  // Calculate stack depth at currentTimeUs
  const stackDepthAtCursor = useMemo(() => {
    const preemptedCount = simulationResults.blocks.filter(
      (b) =>
        b.type === "preempted" &&
        currentTimeUs >= b.startUs &&
        currentTimeUs < b.endUs
    ).length;
    return preemptedCount;
  }, [simulationResults.blocks, currentTimeUs]);

  // Generate C CMSIS Code
  const generatedCmsisCode = useMemo(() => {
    const lines: string[] = [
      "/* -------------------------------------------------------------------------- */",
      "/* ARM Cortex-M NVIC Interrupt Priority & Vector Configuration                */",
      "/* Generated by Intel IoT Club Hardware Lab Simulator                         */",
      "/* -------------------------------------------------------------------------- */",
      "",
      "// Set Priority Grouping: 4 bits preemption priority, 0 bits subpriority",
      "NVIC_SetPriorityGrouping(NVIC_PRIORITYGROUP_4);",
      "",
    ];

    activeInterrupts.forEach((irq) => {
      const cmsisName = CMSIS_IRQ_MAP[irq.id] ?? `${irq.id.toUpperCase()}_IRQn`;
      lines.push(`// ${irq.name}`);
      lines.push(
        `NVIC_SetPriority(${cmsisName}, NVIC_EncodePriority(NVIC_GetPriorityGrouping(), ${irq.preemptionPriority}, ${irq.subPriority}));`
      );
      lines.push(`NVIC_EnableIRQ(${cmsisName});`);
      lines.push("");
    });

    return lines.join("\n");
  }, [activeInterrupts]);

  const handleCopyCode = () => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      navigator.clipboard.writeText(generatedCmsisCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2500);
    }
  };

  // SVG Dimension Constants
  const SVG_WIDTH = 960;
  const TRACK_HEIGHT = 42;
  const TRACK_MARGIN_TOP = 40;
  const LABEL_WIDTH = 210;
  const TIMELINE_WIDTH = SVG_WIDTH - LABEL_WIDTH - 20;

  const tracks = useMemo(() => {
    const list = activeInterrupts.map((irq, idx) => ({
      id: irq.id,
      name: TRACK_SHORT_NAMES[irq.id] ?? irq.name,
      fullName: irq.name,
      y: TRACK_MARGIN_TOP + idx * TRACK_HEIGHT,
      badge: `Priority ${irq.preemptionPriority}`,
    }));
    list.push({
      id: "main-thread",
      name: TRACK_SHORT_NAMES["main-thread"],
      fullName: "Main Thread / Background Loop",
      y: TRACK_MARGIN_TOP + activeInterrupts.length * TRACK_HEIGHT,
      badge: "Foreground",
    });
    return list;
  }, [activeInterrupts]);

  const totalSvgHeight =
    TRACK_MARGIN_TOP + (activeInterrupts.length + 1) * TRACK_HEIGHT + 36;

  // Coordinate helper: maps microsecond to SVG X position
  const getX = (us: number) => {
    return LABEL_WIDTH + (Math.max(0, Math.min(us, SIMULATION_MAX_TIME_US)) / SIMULATION_MAX_TIME_US) * TIMELINE_WIDTH;
  };

  return (
    <section
      aria-labelledby={`${baseId}-title`}
      className="rounded-[var(--radius-panel)] border border-border bg-surface p-4 sm:p-6"
    >
      {/* Component Header */}
      <div className="border-b border-border pb-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-accent">03 embedded systems</span>
            <span className="font-mono text-xs text-muted">/ interrupt latency &amp; nested isr simulator</span>
          </div>
          <span className="rounded-[var(--radius-control)] border border-border bg-bg px-2.5 py-1 font-mono text-xs text-muted">
            {activeScenario.mcuArchitecture}
          </span>
        </div>
        <h2
          id={`${baseId}-title`}
          className="font-display text-xl sm:text-2xl text-ink leading-tight mb-2"
        >
          Microcontroller interrupt latency and nested ISR execution simulator
        </h2>
        <p className="text-sm text-muted max-w-[var(--measure)]">
          Model nested interrupt preemption, context switch stack overhead (12–16 clock cycles on Cortex-M4),
          priority grouping, and tail-chaining optimization for hard real-time systems.
        </p>
      </div>

      {/* Scenario Selector Tabs */}
      <div
        role="tablist"
        aria-label="Interrupt simulation scenario selector"
        className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2"
      >
        {scenarios.map((scen, idx) => {
          const isSelected = activeScenarioId === scen.id;
          return (
            <button
              key={scen.id}
              ref={(el) => {
                tabRefs.current[idx] = el;
              }}
              id={`${baseId}-tab-${scen.id}`}
              role="tab"
              type="button"
              aria-selected={isSelected}
              aria-controls={`${baseId}-panel-${scen.id}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => handleSelectScenario(scen.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={`rounded-[var(--radius-control)] border p-3.5 text-left transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                isSelected
                  ? "border-accent bg-accent-dim text-ink"
                  : "border-border bg-surface text-muted hover:border-ink hover:text-ink"
              }`}
            >
              <span className="block font-mono text-xs font-semibold text-ink">
                {scen.title}
              </span>
              <span
                className={`mt-1 block font-mono text-[11px] ${
                  isSelected ? "text-ink" : "text-muted"
                }`}
              >
                {scen.clockFrequencyMhz} MHz Clock / {scen.contextSwitchCycles} Cycles Context Switch
              </span>
            </button>
          );
        })}
      </div>

      {/* Main Simulation Panel */}
      <div
        id={`${baseId}-panel-${activeScenario.id}`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${activeScenario.id}`}
        tabIndex={0}
        className="mt-6 space-y-6 focus-visible:outline-none"
      >
        {/* Playback Controls & Scrubber Bar */}
        <div className="rounded-[var(--radius-panel)] border border-border bg-bg p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsPlaying(!isPlaying)}
                aria-label={isPlaying ? "Pause timeline simulation" : "Play timeline simulation"}
                className="flex items-center gap-2 rounded-[var(--radius-control)] border border-accent bg-accent-dim px-3.5 py-1.5 font-mono text-xs font-semibold text-ink transition-colors duration-[var(--dur-fast)] hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:translate-y-px"
              >
                {isPlaying ? (
                  <>
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <rect x="6" y="4" width="4" height="16" />
                      <rect x="14" y="4" width="4" height="16" />
                    </svg>
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                      <polygon points="5 3 19 12 5 21 5 3" />
                    </svg>
                    <span>Play</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={resetPriorities}
                className="rounded-[var(--radius-control)] border border-border bg-surface px-3 py-1.5 font-mono text-xs text-muted hover:border-ink hover:text-ink transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:translate-y-px"
              >
                Reset (0 µs)
              </button>

              <button
                type="button"
                onClick={() => setCurrentTimeUs((t) => Math.max(0, t - 5))}
                className="rounded-[var(--radius-control)] border border-border bg-surface px-2.5 py-1.5 font-mono text-xs text-muted hover:border-ink hover:text-ink transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:translate-y-px"
                title="Step backward 5 µs"
              >
                -5 µs
              </button>

              <button
                type="button"
                onClick={() => setCurrentTimeUs((t) => Math.min(SIMULATION_MAX_TIME_US, t + 5))}
                className="rounded-[var(--radius-control)] border border-border bg-surface px-2.5 py-1.5 font-mono text-xs text-muted hover:border-ink hover:text-ink transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:translate-y-px"
                title="Step forward 5 µs"
              >
                +5 µs
              </button>

              {/* Speed toggle */}
              <div className="flex items-center gap-1 border-l border-border pl-3">
                <span className="font-mono text-[11px] text-muted">Speed:</span>
                {[0.5, 1, 2].map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => setPlaySpeed(spd)}
                    className={`rounded-[var(--radius-control)] px-2 py-0.5 font-mono text-[11px] transition-colors ${
                      playSpeed === spd
                        ? "bg-accent-dim text-ink border border-accent"
                        : "text-muted hover:text-ink"
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>
            </div>

            {/* Time Readout Box */}
            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-muted">Timeline:</span>
              <span className="rounded-[var(--radius-control)] border border-border bg-surface px-3 py-1 font-mono text-sm font-bold text-ink">
                t = {currentTimeUs.toFixed(1)} µs
              </span>
            </div>
          </div>

          {/* Time Scrubber Slider */}
          <div className="mt-4 space-y-1">
            <div className="flex justify-between font-mono text-[11px] text-muted">
              <span>0.0 µs</span>
              <span>Scrub timeline position</span>
              <span>120.0 µs</span>
            </div>
            <input
              type="range"
              min={0}
              max={SIMULATION_MAX_TIME_US}
              step={0.5}
              value={currentTimeUs}
              onChange={(e) => setCurrentTimeUs(parseFloat(e.target.value))}
              aria-label="Timeline time scrubber"
              className="w-full h-2 cursor-pointer rounded-[var(--radius-control)] bg-surface accent-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            />
          </div>
        </div>

        {/* Multi-Track Execution Timeline (SVG) */}
        <div className="rounded-[var(--radius-panel)] border border-border bg-bg p-4 sm:p-5 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3 mb-3">
            <h3 className="font-mono text-sm font-semibold text-ink">
              Execution timeline &amp; preemption tracks
            </h3>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono">
              <span className="flex items-center gap-1.5 text-ink">
                <span className="inline-block h-2.5 w-2.5 rounded-[var(--radius-control)] bg-accent" />
                Executing
              </span>
              <span className="flex items-center gap-1.5 text-ink">
                <span className="inline-block h-2.5 w-2.5 rounded-[var(--radius-control)] border border-dashed border-accent bg-accent-dim" />
                Preempted
              </span>
              <span className="flex items-center gap-1.5 text-muted">
                <span className="inline-block h-2.5 w-2.5 rounded-[var(--radius-control)] border border-border bg-surface" />
                Stack Push / Pop (12c)
              </span>
              <span className="flex items-center gap-1.5 text-ink">
                <span className="inline-block h-2.5 w-2.5 rounded-[var(--radius-control)] bg-accent/60" />
                Tail-Chain (6c)
              </span>
            </div>
          </div>

          {/* Responsive SVG Container */}
          <div
            tabIndex={0}
            role="region"
            aria-label="Execution timeline and preemption tracks"
            className="overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <svg
              viewBox={`0 0 ${SVG_WIDTH} ${totalSvgHeight}`}
              className="w-full min-w-[760px] select-none text-xs"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const clickX = ((e.clientX - rect.left) / rect.width) * SVG_WIDTH;
                if (clickX >= LABEL_WIDTH && clickX <= SVG_WIDTH - 20) {
                  const clickedTime =
                    ((clickX - LABEL_WIDTH) / TIMELINE_WIDTH) *
                    SIMULATION_MAX_TIME_US;
                  setCurrentTimeUs(Math.max(0, Math.min(SIMULATION_MAX_TIME_US, clickedTime)));
                }
              }}
            >
              {/* Grid Lines and Time Axis Ticks */}
              {[0, 20, 40, 60, 80, 100, 120].map((tickUs) => {
                const xPos = getX(tickUs);
                return (
                  <g key={tickUs}>
                    <line
                      x1={xPos}
                      y1={TRACK_MARGIN_TOP - 8}
                      x2={xPos}
                      y2={totalSvgHeight - 16}
                      stroke="var(--border)"
                      strokeWidth="1"
                      strokeDasharray="2 4"
                    />
                    <text
                      x={xPos}
                      y={TRACK_MARGIN_TOP - 16}
                      fill="var(--muted)"
                      fontSize="10"
                      fontFamily="monospace"
                      textAnchor="middle"
                    >
                      {tickUs} µs
                    </text>
                  </g>
                );
              })}

              {/* Track Horizontal Rows & Labels */}
              {tracks.map((track) => (
                <g key={track.id}>
                  {/* Track Row Background */}
                  <rect
                    x={0}
                    y={track.y}
                    width={SVG_WIDTH}
                    height={TRACK_HEIGHT - 6}
                    fill="var(--surface)"
                    rx="2"
                  />
                  {/* Track Label */}
                  <text
                    x={12}
                    y={track.y + 17}
                    fill="var(--ink)"
                    fontSize="11"
                    fontFamily="monospace"
                    fontWeight="600"
                  >
                    {track.name}
                  </text>
                  <text
                    x={12}
                    y={track.y + 29}
                    fill="var(--muted)"
                    fontSize="9"
                    fontFamily="monospace"
                  >
                    {track.badge}
                  </text>
                </g>
              ))}

              {/* Timeline Blocks */}
              {simulationResults.blocks.map((block, idx) => {
                const track = tracks.find((t) => t.id === block.trackId);
                if (!track) return null;

                const x1 = getX(block.startUs);
                const x2 = getX(block.endUs);
                const blockWidth = Math.max(2, x2 - x1);
                const yPos = track.y + 4;
                const blockHeight = TRACK_HEIGHT - 14;

                let fill = "var(--surface)";
                let stroke = "var(--border)";
                let strokeDash = "none";
                let textFill = "var(--ink)";
                let label = "";

                if (block.type === "executing") {
                  fill = "var(--accent)";
                  stroke = "var(--accent)";
                  textFill = "var(--bg)";
                  label = block.trackId === "main-thread" ? "Main Loop" : "Active ISR";
                } else if (block.type === "preempted") {
                  fill = "var(--accent-dim)";
                  stroke = "var(--accent)";
                  strokeDash = "3 2";
                  textFill = "var(--ink)";
                  label = "Preempted";
                } else if (block.type === "push") {
                  fill = "var(--surface)";
                  stroke = "var(--border)";
                  textFill = "var(--muted)";
                  label = "Push 12c";
                } else if (block.type === "pop") {
                  fill = "var(--surface)";
                  stroke = "var(--border)";
                  textFill = "var(--muted)";
                  label = "Pop 12c";
                } else if (block.type === "tailchain") {
                  fill = "var(--accent-dim)";
                  stroke = "var(--accent)";
                  textFill = "var(--ink)";
                  label = "Tail-Chain 6c";
                }

                return (
                  <g key={`${block.trackId}-${idx}`}>
                    <rect
                      x={x1}
                      y={yPos}
                      width={blockWidth}
                      height={blockHeight}
                      fill={fill}
                      stroke={stroke}
                      strokeWidth="1"
                      strokeDasharray={strokeDash}
                      rx="2"
                    >
                      <title>{`${block.irqName ?? block.trackId} [${block.startUs.toFixed(1)} µs - ${block.endUs.toFixed(1)} µs]: ${block.details}`}</title>
                    </rect>
                    {blockWidth > 32 && (
                      <text
                        x={x1 + blockWidth / 2}
                        y={yPos + blockHeight / 2 + 3}
                        fill={textFill}
                        fontSize="9"
                        fontFamily="monospace"
                        fontWeight="600"
                        textAnchor="middle"
                        pointerEvents="none"
                      >
                        {label}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Hardware Interrupt Trigger Beacons (Markers) */}
              {activeInterrupts.map((irq) => {
                const track = tracks.find((t) => t.id === irq.id);
                if (!track) return null;
                const trigX = getX(irq.triggerAtUs);

                return (
                  <g key={`trig-${irq.id}`}>
                    <line
                      x1={trigX}
                      y1={track.y - 2}
                      x2={trigX}
                      y2={track.y + TRACK_HEIGHT - 4}
                      stroke="var(--accent)"
                      strokeWidth="1.5"
                    />
                    <polygon
                      points={`${trigX - 4},${track.y - 4} ${trigX + 4},${track.y - 4} ${trigX},${track.y + 2}`}
                      fill="var(--accent)"
                    />
                    <text
                      x={trigX}
                      y={track.y - 7}
                      fill="var(--accent)"
                      fontSize="9"
                      fontFamily="monospace"
                      textAnchor="middle"
                    >
                      Trig {irq.triggerAtUs}µs
                    </text>
                  </g>
                );
              })}

              {/* Current Time Cursor Line */}
              <line
                x1={getX(currentTimeUs)}
                y1={TRACK_MARGIN_TOP - 16}
                x2={getX(currentTimeUs)}
                y2={totalSvgHeight - 8}
                stroke="var(--ink)"
                strokeWidth="2"
                pointerEvents="none"
              />
              <polygon
                points={`${getX(currentTimeUs) - 5},${TRACK_MARGIN_TOP - 16} ${getX(currentTimeUs) + 5},${TRACK_MARGIN_TOP - 16} ${getX(currentTimeUs)},${TRACK_MARGIN_TOP - 8}`}
                fill="var(--ink)"
                pointerEvents="none"
              />
            </svg>
          </div>
        </div>

        {/* Live CPU Context & Hardware Stack Status Telemetry Strip (Unified Panel) */}
        <div className="rounded-[var(--radius-panel)] border border-border bg-bg p-4 sm:p-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:divide-x sm:divide-border">
            {/* Active CPU Context Item */}
            <div className="sm:pr-4">
              <span className="block font-mono text-xs text-muted">
                Active CPU context
              </span>
              <div className="mt-2 flex items-center gap-2">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-accent animate-pulse" />
                <span className="font-mono text-sm font-semibold text-ink">
                  {activeBlockAtCursor?.irqName ?? "Main Thread (Foreground Loop)"}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted leading-relaxed">
                {activeBlockAtCursor?.details ??
                  "Processor executing background loop without preemption."}
              </p>
            </div>

            {/* Hardware Stack Frame Depth Item */}
            <div className="sm:px-4">
              <span className="block font-mono text-xs text-muted">
                NVIC nested stack depth
              </span>
              <div className="mt-2 font-mono text-sm font-semibold text-ink">
                {stackDepthAtCursor} Nested Frame{stackDepthAtCursor === 1 ? "" : "s"}
              </div>
              <p className="mt-1 text-xs text-muted leading-relaxed">
                {stackDepthAtCursor > 0
                  ? `Hardware stacked ${stackDepthAtCursor * 8} words (xPSR, PC, LR, R12, R3-R0) to PSP.`
                  : "No suspended ISR frames currently stacked on hardware stack."}
              </p>
            </div>

            {/* Tail-Chaining Optimization Indicator Item */}
            <div className="sm:pl-4">
              <span className="block font-mono text-xs text-muted">
                Tail-chaining engine
              </span>
              <div className="mt-2 font-mono text-sm font-semibold text-accent">
                Active in NVIC hardware
              </div>
              <p className="mt-1 text-xs text-muted leading-relaxed">
                Pending interrupts transition in 6 cycles (83 ns) by bypassing pop/push overhead.
              </p>
            </div>
          </div>
        </div>

        {/* Real-Time Interrupt Latency & Jitter Monitor Table */}
        <div className="rounded-[var(--radius-panel)] border border-border bg-bg p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <div>
              <h3 className="font-mono text-sm font-semibold text-ink">
                Real-time interrupt latency &amp; deadline verification
              </h3>
              <p className="mt-0.5 text-xs text-muted">
                Calculates latency t_latency = t_service - t_trigger and verifies control loop jitter bounds.
              </p>
            </div>
            <span className="rounded-[var(--radius-control)] border border-border bg-surface px-2.5 py-1 font-mono text-xs text-muted">
              Clock: {activeScenario.clockFrequencyMhz} MHz
            </span>
          </div>

          <div
            tabIndex={0}
            role="region"
            aria-label="Real-time interrupt latency and deadline verification table"
            className="mt-4 overflow-x-auto focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <table className="w-full border-collapse font-mono text-xs text-left">
              <thead>
                <tr className="border-b border-border text-muted">
                  <th className="py-2 pr-4 font-medium">Interrupt Name</th>
                  <th className="py-2 px-3 font-medium">Priority (P/S)</th>
                  <th className="py-2 px-3 font-medium">Triggered (t)</th>
                  <th className="py-2 px-3 font-medium">Serviced (t)</th>
                  <th className="py-2 px-3 font-medium">Latency (t_lat)</th>
                  <th className="py-2 px-3 font-medium">Preemptions</th>
                  <th className="py-2 pl-3 font-medium">Deadline Verdict</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {simulationResults.metrics.map((m) => (
                  <tr key={m.irqId} className="hover:bg-surface/50 transition-colors">
                    <td className="py-2.5 pr-4 text-ink font-semibold">
                      {m.name}
                    </td>
                    <td className="py-2.5 px-3 text-muted">
                      Preempt {m.preemptionPriority} / Sub {m.subPriority}
                    </td>
                    <td className="py-2.5 px-3 text-ink">
                      {m.triggerAtUs.toFixed(1)} µs
                    </td>
                    <td className="py-2.5 px-3 text-ink">
                      {m.serviceStartUs >= 0
                        ? `${m.serviceStartUs.toFixed(1)} µs`
                        : "Pending"}
                    </td>
                    <td className="py-2.5 px-3 font-bold text-accent">
                      {m.latencyUs.toFixed(1)} µs
                    </td>
                    <td className="py-2.5 px-3 text-muted">
                      {m.preemptedCount} time{m.preemptedCount === 1 ? "" : "s"}
                    </td>
                    <td className="py-2.5 pl-3">
                      {m.deadlineMissed ? (
                        <span className="rounded-[var(--radius-control)] border border-border bg-surface px-2 py-0.5 font-bold text-ink">
                          CRITICAL JITTER (VIOLATION)
                        </span>
                      ) : (
                        <span className="rounded-[var(--radius-control)] border border-accent bg-accent-dim px-2 py-0.5 font-bold text-ink">
                          DEADLINE MET
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Interactive Priority Adjuster & Preemption Experimenter */}
        <div className="rounded-[var(--radius-panel)] border border-border bg-bg p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
            <div>
              <h3 className="font-mono text-sm font-semibold text-ink">
                Interactive NVIC priority adjuster
              </h3>
              <p className="mt-1 text-xs text-muted">
                Adjust Preemption Priority (0 = highest urgency). Observe how reordering priorities alters latency, preemption, and missed deadlines.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleTriggerInversionPreset}
                className="rounded-[var(--radius-control)] border border-accent bg-accent-dim px-3 py-1.5 font-mono text-xs font-semibold text-ink transition-colors duration-[var(--dur-fast)] hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:translate-y-px"
              >
                Simulate Priority Inversion (UART &gt; Encoder)
              </button>
              <button
                type="button"
                onClick={resetPriorities}
                className="rounded-[var(--radius-control)] border border-border bg-surface px-3 py-1.5 font-mono text-xs text-muted hover:border-ink hover:text-ink transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:translate-y-px"
              >
                Restore Defaults
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {activeInterrupts.map((irq) => (
              <div
                key={irq.id}
                className="rounded-[var(--radius-control)] border border-border bg-surface p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-ink">
                    {irq.name}
                  </span>
                  <span className="rounded-[var(--radius-control)] border border-border bg-bg px-2 py-0.5 font-mono text-[11px] text-muted">
                    {irq.durationUs} µs runtime
                  </span>
                </div>
                <p className="text-[11px] text-muted leading-relaxed">
                  {irq.description}
                </p>

                <div className="grid grid-cols-2 gap-3 border-t border-border pt-3">
                  <div>
                    <label
                      htmlFor={`${baseId}-preempt-${irq.id}`}
                      className="block font-mono text-[10px] text-muted"
                    >
                      Preemption:
                    </label>
                    <select
                      id={`${baseId}-preempt-${irq.id}`}
                      value={irq.preemptionPriority}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        setCustomPriorities((prev) => ({
                          ...prev,
                          [irq.id]: {
                            preemption: val,
                            sub: prev[irq.id]?.sub ?? irq.subPriority,
                          },
                        }));
                      }}
                      className="mt-1 w-full rounded-[var(--radius-control)] border border-border bg-bg px-2 py-1 font-mono text-xs text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      <option value={0}>0 (Highest)</option>
                      <option value={1}>1 (High)</option>
                      <option value={2}>2 (Medium)</option>
                      <option value={3}>3 (Low)</option>
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor={`${baseId}-sub-${irq.id}`}
                      className="block font-mono text-[10px] text-muted"
                    >
                      Sub-Priority:
                    </label>
                    <select
                      id={`${baseId}-sub-${irq.id}`}
                      value={irq.subPriority}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        setCustomPriorities((prev) => ({
                          ...prev,
                          [irq.id]: {
                            preemption: prev[irq.id]?.preemption ?? irq.preemptionPriority,
                            sub: val,
                          },
                        }));
                      }}
                      className="mt-1 w-full rounded-[var(--radius-control)] border border-border bg-bg px-2 py-1 font-mono text-xs text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                    >
                      <option value={0}>0 (Sub 0)</option>
                      <option value={1}>1 (Sub 1)</option>
                      <option value={2}>2 (Sub 2)</option>
                      <option value={3}>3 (Sub 3)</option>
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* C CMSIS Hardware Configuration Code Generator */}
        <div className="rounded-[var(--radius-panel)] border border-border bg-bg p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-3">
            <div>
              <h3 className="font-mono text-sm font-semibold text-ink">
                Generated C CMSIS NVIC configuration
              </h3>
              <p className="mt-0.5 text-xs text-muted">
                Production-ready C code exporting your validated NVIC priority configuration.
              </p>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              aria-label="Copy CMSIS configuration code to clipboard"
              className="rounded-[var(--radius-control)] border border-border bg-surface px-3 py-1.5 font-mono text-xs text-ink hover:border-ink transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:translate-y-px"
            >
              {copiedCode ? "Copied to clipboard!" : "Copy CMSIS code"}
            </button>
          </div>

          <pre
            tabIndex={0}
            role="region"
            aria-label="Generated C CMSIS NVIC configuration code"
            className="mt-4 overflow-x-auto rounded-[var(--radius-control)] border border-border bg-surface p-4 font-mono text-xs text-ink leading-relaxed focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
          >
            <code>{generatedCmsisCode}</code>
          </pre>
        </div>
      </div>
    </section>
  );
}

export default InterruptSimulator;
