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

const CMSIS_MAP: Record<string, string> = {
  "irq-timer": "TIM1_UP_TIM10_IRQn",
  "irq-gpio": "EXTI0_IRQn",
  "irq-uart": "USART1_IRQn",
  "irq-adc": "ADC_IRQn",
  "irq-i2c": "I2C1_EV_IRQn",
};

const TICKS = [0, 30, 60, 90, 120];
const SIMULATION_MAX_TIME_US = 120;
const PRIORITY_LABELS = ["Highest", "High", "Medium", "Low"];

const FOCUS_RING = "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const BTN_BASE = `rounded-[var(--radius-control)] font-mono text-xs transition-colors duration-[var(--dur-fast)] ${FOCUS_RING} active:translate-y-px`;
const BTN_ACCENT = `${BTN_BASE} border border-accent bg-accent-dim px-3 py-1.5 font-semibold text-ink hover:bg-surface`;
const BTN_MUTED = `${BTN_BASE} border border-border bg-surface px-2.5 py-1.5 text-muted hover:border-ink hover:text-ink`;
const SCROLL_FOCUS = `overflow-x-auto ${FOCUS_RING}`;
const INPUT_SELECT = `mt-1 w-full rounded-[var(--radius-control)] border border-border bg-bg px-2 py-1 font-mono text-xs text-ink ${FOCUS_RING}`;
const PANEL_BOX = "rounded-[var(--radius-panel)] border border-border bg-bg p-4 sm:p-5";
const H3_TITLE = "font-mono text-sm font-semibold text-ink";
const HUD_LABEL = "block font-mono text-xs text-muted";

const BLOCK_STYLES: Record<string, { fill: string; stroke: string; dash?: string; text: string; label: string }> = {
  executing: { fill: "var(--accent)", stroke: "var(--accent)", text: "var(--bg)", label: "Active ISR" },
  preempted: { fill: "var(--accent-dim)", stroke: "var(--accent)", dash: "3 2", text: "var(--ink)", label: "Preempted" },
  push: { fill: "var(--surface)", stroke: "var(--border)", text: "var(--muted)", label: "Push 12c" },
  pop: { fill: "var(--surface)", stroke: "var(--border)", text: "var(--muted)", label: "Pop 12c" },
  tailchain: { fill: "var(--accent-dim)", stroke: "var(--accent)", text: "var(--ink)", label: "Tail-Chain 6c" },
};

const LEGEND = [
  { label: "Executing", cls: "bg-accent" },
  { label: "Preempted", cls: "border border-dashed border-accent bg-accent-dim" },
  { label: "Push / Pop (12c)", cls: "border border-border bg-surface", text: "text-muted" },
  { label: "Tail-Chain (6c)", cls: "bg-accent/60" },
];

const TABLE_COLS = ["Interrupt", "Priority", "Triggered", "Serviced", "Latency", "Preempts", "Deadline"];

export function InterruptSimulator() {
  const baseId = useId();
  const scenarios = scenariosData as InterruptScenario[];
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const [activeScenarioId, setActiveScenarioId] = useState<string>(
    scenarios[0]?.id ?? "motor-encoder-vs-telemetry"
  );
  const activeScenario = scenarios.find((s) => s.id === activeScenarioId) ?? scenarios[0];

  const [customPriorities, setCustomPriorities] = useState<Record<string, { preemption: number; sub: number }>>({});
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
    return activeScenario.interrupts.map((irq) => ({
      ...irq,
      preemptionPriority: customPriorities[irq.id]?.preemption ?? irq.preemptionPriority,
      subPriority: customPriorities[irq.id]?.sub ?? irq.subPriority,
    }));
  }, [activeScenario, customPriorities]);

  const simulationResults = useMemo(() => {
    const blocks: TimelineBlock[] = [];
    const metricsMap: Record<string, LatencyMetric> = {};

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

    interface ExecContext {
      irqId: string;
      name: string;
      remainingUs: number;
      preemptionPriority: number;
      subPriority: number;
      triggerAtUs?: number;
    }

    let t = 0;
    let currentExec: ExecContext | null = null;
    const execStack: ExecContext[] = [];
    const pendingQueue: ExecContext[] = [];
    const triggeredSet = new Set<string>();

    const pushBlock = (trackId: string, type: TimelineBlock["type"], startUs: number, endUs: number, irqName?: string, details?: string) => {
      blocks.push({ trackId, type, startUs, endUs, irqName, details });
    };

    const checkTriggers = (time: number) => {
      activeInterrupts.forEach((irq) => {
        if (irq.triggerAtUs <= time && !triggeredSet.has(irq.id)) {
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
      pendingQueue.sort(
        (a, b) =>
          a.preemptionPriority - b.preemptionPriority ||
          a.subPriority - b.subPriority ||
          (a.triggerAtUs ?? 0) - (b.triggerAtUs ?? 0)
      );
    };

    while (t < SIMULATION_MAX_TIME_US) {
      checkTriggers(t);

      if (pendingQueue.length > 0) {
        const candidate = pendingQueue[0];
        if (!currentExec || candidate.preemptionPriority < currentExec.preemptionPriority) {
          if (currentExec) {
            execStack.push(currentExec);
            metricsMap[currentExec.irqId].preemptedCount += 1;
          }
          pendingQueue.shift();

          const pushEnd = Math.min(t + 1.0, SIMULATION_MAX_TIME_US);
          pushBlock(candidate.irqId, "push", t, pushEnd, candidate.name, "Context save (12c)");
          t = pushEnd;

          if (metricsMap[candidate.irqId].serviceStartUs === -1) {
            metricsMap[candidate.irqId].serviceStartUs = t;
            metricsMap[candidate.irqId].latencyUs = Math.max(0, t - (candidate.triggerAtUs ?? 0));
          }

          currentExec = { ...candidate };
          continue;
        }
      }

      if (currentExec) {
        const nextTrigger = activeInterrupts
          .filter((i) => i.triggerAtUs > t && !triggeredSet.has(i.id))
          .reduce((min, i) => Math.min(min, i.triggerAtUs), SIMULATION_MAX_TIME_US);

        const nextTime = Math.min(t + currentExec.remainingUs, nextTrigger, SIMULATION_MAX_TIME_US);
        const elapsed = nextTime - t;

        if (elapsed > 0) {
          pushBlock(currentExec.irqId, "executing", t, nextTime, currentExec.name, `Active ISR (${elapsed.toFixed(1)} µs)`);
          execStack.forEach((stacked) => {
            pushBlock(stacked.irqId, "preempted", t, nextTime, stacked.name, "Preempted");
          });
          currentExec.remainingUs -= elapsed;
          t = nextTime;
        }

        if (currentExec.remainingUs <= 0.001) {
          metricsMap[currentExec.irqId].completionUs = t;
          checkTriggers(t);

          const nextPending = pendingQueue[0];
          const topOfStack = execStack[execStack.length - 1];

          if (nextPending && (!topOfStack || nextPending.preemptionPriority <= topOfStack.preemptionPriority)) {
            pendingQueue.shift();
            const tcEnd = Math.min(t + 0.5, SIMULATION_MAX_TIME_US);
            pushBlock(nextPending.irqId, "tailchain", t, tcEnd, nextPending.name, "Tail-chain (6c)");
            t = tcEnd;

            if (metricsMap[nextPending.irqId].serviceStartUs === -1) {
              metricsMap[nextPending.irqId].serviceStartUs = t;
              metricsMap[nextPending.irqId].latencyUs = Math.max(0, t - (nextPending.triggerAtUs ?? 0));
            }

            currentExec = { ...nextPending };
          } else {
            const popEnd = Math.min(t + 1.0, SIMULATION_MAX_TIME_US);
            pushBlock(currentExec.irqId, "pop", t, popEnd, currentExec.name, "Context restore (12c)");
            t = popEnd;
            currentExec = execStack.pop() ?? null;
          }
        }
      } else {
        const nextTrigger = activeInterrupts
          .filter((i) => i.triggerAtUs > t && !triggeredSet.has(i.id))
          .reduce((min, i) => Math.min(min, i.triggerAtUs), SIMULATION_MAX_TIME_US);

        const nextTime = Math.min(nextTrigger, SIMULATION_MAX_TIME_US);
        const elapsed = nextTime - t;

        if (elapsed > 0) {
          pushBlock("main-thread", "executing", t, nextTime, undefined, "Background loop");
          t = nextTime;
        } else {
          t += 0.5;
        }
      }
    }

    Object.values(metricsMap).forEach((m) => {
      m.deadlineMissed = m.latencyUs > (m.preemptionPriority === 0 ? 2.0 : 10.0);
    });

    return { blocks, metrics: Object.values(metricsMap) };
  }, [activeInterrupts]);

  useEffect(() => {
    let animId: number;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const deltaSec = (now - lastTime) / 1000;
      lastTime = now;

      if (isPlaying) {
        setCurrentTimeUs((prev) => {
          const next = prev + deltaSec * 25 * playSpeed;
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

  const handleTabKeyDown = (e: React.KeyboardEvent, idx: number) => {
    let nextIdx = idx;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") nextIdx = (idx + 1) % scenarios.length;
    else if (e.key === "ArrowLeft" || e.key === "ArrowUp") nextIdx = (idx - 1 + scenarios.length) % scenarios.length;

    if (nextIdx !== idx) {
      e.preventDefault();
      handleSelectScenario(scenarios[nextIdx].id);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  const handleTriggerInversionPreset = () => {
    setCustomPriorities({
      "irq-uart": { preemption: 0, sub: 0 },
      "irq-gpio": { preemption: 2, sub: 0 },
    });
    setCurrentTimeUs(0);
  };

  const activeBlockAtCursor = useMemo(() => {
    return simulationResults.blocks.find(
      (b) => b.type === "executing" && currentTimeUs >= b.startUs && currentTimeUs < b.endUs
    );
  }, [simulationResults.blocks, currentTimeUs]);

  const stackDepthAtCursor = useMemo(() => {
    return simulationResults.blocks.filter(
      (b) => b.type === "preempted" && currentTimeUs >= b.startUs && currentTimeUs < b.endUs
    ).length;
  }, [simulationResults.blocks, currentTimeUs]);

  const generatedCmsisCode = useMemo(() => {
    const body = activeInterrupts
      .map((i) => {
        const c = CMSIS_MAP[i.id] ?? `${i.id.toUpperCase()}_IRQn`;
        return `// ${i.name}\nNVIC_SetPriority(${c}, NVIC_EncodePriority(NVIC_GetPriorityGrouping(), ${i.preemptionPriority}, ${i.subPriority}));\nNVIC_EnableIRQ(${c});`;
      })
      .join("\n\n");
    return `/* ARM Cortex-M NVIC (CMSIS) */\nNVIC_SetPriorityGrouping(NVIC_PRIORITYGROUP_4);\n\n${body}`;
  }, [activeInterrupts]);

  const handleCopyCode = () => {
    navigator.clipboard?.writeText(generatedCmsisCode).then(() => {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    });
  };

  const SVG_WIDTH = 960;
  const LABEL_WIDTH = 210;
  const TIMELINE_WIDTH = SVG_WIDTH - LABEL_WIDTH - 20;

  const tracks = useMemo(() => {
    return [
      ...activeInterrupts.map((irq, idx) => ({
        id: irq.id,
        name: irq.name,
        y: 40 + idx * 42,
        badge: `P${irq.preemptionPriority}`,
      })),
      {
        id: "main-thread",
        name: "Main Loop",
        y: 40 + activeInterrupts.length * 42,
        badge: "Foreground",
      },
    ];
  }, [activeInterrupts]);

  const totalSvgHeight = 76 + activeInterrupts.length * 42;
  const getX = (us: number) =>
    LABEL_WIDTH + (Math.max(0, Math.min(us, SIMULATION_MAX_TIME_US)) / SIMULATION_MAX_TIME_US) * TIMELINE_WIDTH;

  return (
    <section
      aria-labelledby={`${baseId}-title`}
      className="rounded-[var(--radius-panel)] border border-border bg-surface p-4 sm:p-6"
    >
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
        <h2 id={`${baseId}-title`} className="font-display text-xl sm:text-2xl text-ink leading-tight mb-2">
          Microcontroller interrupt latency and nested ISR execution simulator
        </h2>
        <p className="text-sm text-muted max-w-[var(--measure)]">
          Model nested interrupt preemption, context switch overhead (12–16 cycles), priority grouping, and tail-chaining.
        </p>
      </div>

      <div role="tablist" aria-label="Interrupt simulation scenario selector" className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {scenarios.map((scen, idx) => {
          const isSelected = activeScenarioId === scen.id;
          return (
            <button
              key={scen.id}
              ref={(el) => { tabRefs.current[idx] = el; }}
              id={`${baseId}-tab-${scen.id}`}
              role="tab"
              type="button"
              aria-selected={isSelected}
              aria-controls={`${baseId}-panel-${scen.id}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => handleSelectScenario(scen.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={`rounded-[var(--radius-control)] border p-3.5 text-left transition-colors duration-[var(--dur-fast)] ${FOCUS_RING} ${
                isSelected ? "border-accent bg-accent-dim text-ink" : "border-border bg-surface text-muted hover:border-ink hover:text-ink"
              }`}
            >
              <span className="block font-mono text-xs font-semibold text-ink">{scen.title}</span>
              <span className={`mt-1 block font-mono text-[11px] ${isSelected ? "text-ink" : "text-muted"}`}>
                {scen.clockFrequencyMhz} MHz Clock / {scen.contextSwitchCycles} Cycles Context Switch
              </span>
            </button>
          );
        })}
      </div>

      <div
        id={`${baseId}-panel-${activeScenario.id}`}
        role="tabpanel"
        aria-labelledby={`${baseId}-tab-${activeScenario.id}`}
        tabIndex={0}
        className="mt-6 space-y-6 focus-visible:outline-none"
      >
        <div className={PANEL_BOX}>
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
            <div className="flex min-w-0 flex-wrap items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={() => setIsPlaying(!isPlaying)}
                aria-label={isPlaying ? "Pause timeline" : "Play timeline"}
                className={BTN_ACCENT}
              >
                {isPlaying ? "Pause" : "Play"}
              </button>
              <button type="button" onClick={resetPriorities} className={BTN_MUTED}>Reset (0 µs)</button>
              <button type="button" onClick={() => setCurrentTimeUs((t) => Math.max(0, t - 5))} className={BTN_MUTED} title="-5 µs">-5 µs</button>
              <button type="button" onClick={() => setCurrentTimeUs((t) => Math.min(SIMULATION_MAX_TIME_US, t + 5))} className={BTN_MUTED} title="+5 µs">+5 µs</button>

              <div className="flex items-center gap-1 border-l border-border pl-3">
                <span className="font-mono text-[11px] text-muted">Speed:</span>
                {[0.5, 1, 2].map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => setPlaySpeed(spd)}
                    className={`rounded-[var(--radius-control)] px-2 py-0.5 font-mono text-[11px] transition-colors ${
                      playSpeed === spd ? "bg-accent-dim text-ink border border-accent" : "text-muted hover:text-ink"
                    }`}
                  >
                    {spd}x
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="font-mono text-xs text-muted">Timeline:</span>
              <span className="rounded-[var(--radius-control)] border border-border bg-surface px-3 py-1 font-mono text-sm font-bold text-ink">
                t = {currentTimeUs.toFixed(1)} µs
              </span>
            </div>
          </div>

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
              className={`w-full h-2 cursor-pointer rounded-[var(--radius-control)] bg-surface accent-accent ${FOCUS_RING}`}
            />
          </div>
        </div>

        <div className={`${PANEL_BOX} overflow-hidden`}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3 mb-3">
            <h3 className={H3_TITLE}>Execution timeline &amp; preemption tracks</h3>
            <div className="flex flex-wrap items-center gap-3 text-[11px] font-mono">
              {LEGEND.map((l) => (
                <span key={l.label} className={`flex items-center gap-1.5 ${l.text ?? "text-ink"}`}>
                  <span className={`inline-block h-2.5 w-2.5 rounded-[var(--radius-control)] ${l.cls}`} /> {l.label}
                </span>
              ))}
            </div>
          </div>

          <div tabIndex={0} role="region" aria-label="Execution timeline and preemption tracks" className={SCROLL_FOCUS}>
            <svg
              viewBox={`0 0 ${SVG_WIDTH} ${totalSvgHeight}`}
              className="w-full min-w-[760px] select-none text-xs"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const clickX = ((e.clientX - rect.left) / rect.width) * SVG_WIDTH;
                if (clickX >= LABEL_WIDTH && clickX <= SVG_WIDTH - 20) {
                  const clickedTime = ((clickX - LABEL_WIDTH) / TIMELINE_WIDTH) * SIMULATION_MAX_TIME_US;
                  setCurrentTimeUs(Math.max(0, Math.min(SIMULATION_MAX_TIME_US, clickedTime)));
                }
              }}
            >
              {TICKS.map((tickUs) => {
                const xPos = getX(tickUs);
                return (
                  <g key={tickUs}>
                    <line x1={xPos} y1={32} x2={xPos} y2={totalSvgHeight - 16} stroke="var(--border)" strokeWidth="1" strokeDasharray="2 4" />
                    <text x={xPos} y={24} fill="var(--muted)" fontSize="10" fontFamily="monospace" textAnchor="middle">
                      {tickUs} µs
                    </text>
                  </g>
                );
              })}

              {tracks.map((track) => (
                <g key={track.id}>
                  <rect x={0} y={track.y} width={SVG_WIDTH} height={36} fill="var(--surface)" rx="2" />
                  <text x={12} y={track.y + 17} fill="var(--ink)" fontSize="11" fontFamily="monospace" fontWeight="600">{track.name}</text>
                  <text x={12} y={track.y + 29} fill="var(--muted)" fontSize="9" fontFamily="monospace">{track.badge}</text>
                </g>
              ))}

              {simulationResults.blocks.map((block, idx) => {
                const track = tracks.find((t) => t.id === block.trackId);
                if (!track) return null;

                const x1 = getX(block.startUs);
                const x2 = getX(block.endUs);
                const blockWidth = Math.max(2, x2 - x1);
                const yPos = track.y + 4;
                const blockHeight = 28;

                const st = BLOCK_STYLES[block.type] ?? BLOCK_STYLES.executing;
                const label = block.trackId === "main-thread" && block.type === "executing" ? "Main Loop" : st.label;

                return (
                  <g key={`${block.trackId}-${idx}`}>
                    <rect
                      x={x1}
                      y={yPos}
                      width={blockWidth}
                      height={blockHeight}
                      fill={st.fill}
                      stroke={st.stroke}
                      strokeWidth="1"
                      strokeDasharray={st.dash}
                      rx="2"
                    >
                      <title>{`${block.irqName ?? block.trackId} [${block.startUs.toFixed(1)} µs - ${block.endUs.toFixed(1)} µs]: ${block.details}`}</title>
                    </rect>
                    {blockWidth > 32 && (
                      <text
                        x={x1 + blockWidth / 2}
                        y={yPos + 17}
                        fill={st.text}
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

              {activeInterrupts.map((irq) => {
                const track = tracks.find((t) => t.id === irq.id);
                if (!track) return null;
                const trigX = getX(irq.triggerAtUs);

                return (
                  <g key={`trig-${irq.id}`}>
                    <line x1={trigX} y1={track.y - 2} x2={trigX} y2={track.y + 38} stroke="var(--accent)" strokeWidth="1.5" />
                    <polygon points={`${trigX - 4},${track.y - 4} ${trigX + 4},${track.y - 4} ${trigX},${track.y + 2}`} fill="var(--accent)" />
                    <text x={trigX} y={track.y - 7} fill="var(--accent)" fontSize="9" fontFamily="monospace" textAnchor="middle">
                      Trig {irq.triggerAtUs}µs
                    </text>
                  </g>
                );
              })}

              <line x1={getX(currentTimeUs)} y1={24} x2={getX(currentTimeUs)} y2={totalSvgHeight - 8} stroke="var(--ink)" strokeWidth="2" pointerEvents="none" />
              <polygon points={`${getX(currentTimeUs) - 5},24 ${getX(currentTimeUs) + 5},24 ${getX(currentTimeUs)},32`} fill="var(--ink)" pointerEvents="none" />
            </svg>
          </div>
        </div>

        <div className={PANEL_BOX}>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 sm:divide-x sm:divide-border">
            <div className="sm:pr-4">
              <span className={HUD_LABEL}>Active CPU context</span>
              <div className="mt-2 flex items-center gap-2">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-accent animate-pulse" />
                <span className="font-mono text-sm font-semibold text-ink">
                  {activeBlockAtCursor?.irqName ?? "Main Thread"}
                </span>
              </div>
              <p className="mt-1 text-xs text-muted leading-relaxed">
                {activeBlockAtCursor?.details ?? "Background loop."}
              </p>
            </div>

            <div className="sm:px-4">
              <span className={HUD_LABEL}>NVIC nested stack depth</span>
              <div className="mt-2 font-mono text-sm font-semibold text-ink">
                {stackDepthAtCursor} Frame{stackDepthAtCursor === 1 ? "" : "s"}
              </div>
              <p className="mt-1 text-xs text-muted leading-relaxed">
                {stackDepthAtCursor > 0 ? `${stackDepthAtCursor * 8} words stacked to PSP.` : "No frames stacked."}
              </p>
            </div>

            <div className="sm:pl-4">
              <span className={HUD_LABEL}>Tail-chaining engine</span>
              <div className="mt-2 font-mono text-sm font-semibold text-accent">Active in NVIC</div>
              <p className="mt-1 text-xs text-muted leading-relaxed">
                6 cycles transition without stack pop/push overhead.
              </p>
            </div>
          </div>
        </div>

        <div className={PANEL_BOX}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <div>
              <h3 className={H3_TITLE}>Real-time interrupt latency &amp; deadline verification</h3>
              <p className="mt-0.5 text-xs text-muted">Calculates latency t_latency = t_service - t_trigger and verifies jitter bounds.</p>
            </div>
            <span className="rounded-[var(--radius-control)] border border-border bg-surface px-2.5 py-1 font-mono text-xs text-muted">
              Clock: {activeScenario.clockFrequencyMhz} MHz
            </span>
          </div>

          <div tabIndex={0} role="region" aria-label="Real-time interrupt latency and deadline verification table" className={`mt-4 ${SCROLL_FOCUS}`}>
            <table className="w-full border-collapse font-mono text-xs text-left">
              <thead>
                <tr className="border-b border-border text-muted">
                  {TABLE_COLS.map((col, idx) => (
                    <th key={col} className={`py-2 ${idx === 0 ? "pr-4" : idx === 6 ? "pl-3" : "px-3"} font-medium`}>{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y border-border">
                {simulationResults.metrics.map((m) => (
                  <tr key={m.irqId} className="hover:bg-surface/50 transition-colors">
                    <td className="py-2.5 pr-4 text-ink font-semibold">{m.name}</td>
                    <td className="py-2.5 px-3 text-muted">Preempt {m.preemptionPriority} / Sub {m.subPriority}</td>
                    <td className="py-2.5 px-3 text-ink">{m.triggerAtUs.toFixed(1)} µs</td>
                    <td className="py-2.5 px-3 text-ink">{m.serviceStartUs >= 0 ? `${m.serviceStartUs.toFixed(1)} µs` : "Pending"}</td>
                    <td className="py-2.5 px-3 font-bold text-accent">{m.latencyUs.toFixed(1)} µs</td>
                    <td className="py-2.5 px-3 text-muted">{m.preemptedCount} time{m.preemptedCount === 1 ? "" : "s"}</td>
                    <td className="py-2.5 pl-3">
                      <span className={`rounded-[var(--radius-control)] border px-2 py-0.5 font-bold text-ink ${m.deadlineMissed ? "border-border bg-surface" : "border-accent bg-accent-dim"}`}>
                        {m.deadlineMissed ? "CRITICAL JITTER (VIOLATION)" : "DEADLINE MET"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className={PANEL_BOX}>
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
            <div>
              <h3 className={H3_TITLE}>Interactive NVIC priority adjuster</h3>
              <p className="mt-1 text-xs text-muted">
                Adjust Preemption Priority (0 = highest urgency) to observe latency and preemption changes.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={handleTriggerInversionPreset} className={BTN_ACCENT}>
                Simulate Priority Inversion (UART &gt; Encoder)
              </button>
              <button type="button" onClick={resetPriorities} className={BTN_MUTED}>
                Restore Defaults
              </button>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {activeInterrupts.map((irq) => (
              <div key={irq.id} className="rounded-[var(--radius-control)] border border-border bg-surface p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <span className="font-mono text-xs font-semibold text-ink">{irq.name}</span>
                  <span className="rounded-[var(--radius-control)] border border-border bg-bg px-2 py-0.5 font-mono text-[11px] text-muted">
                    {irq.durationUs} µs runtime
                  </span>
                </div>
                <p className="text-[11px] text-muted leading-relaxed">{irq.description}</p>

                <div className="grid grid-cols-2 gap-3 border-t border-border pt-3">
                  <div>
                    <label htmlFor={`${baseId}-preempt-${irq.id}`} className="block font-mono text-[10px] text-muted">
                      Preemption:
                    </label>
                    <select
                      id={`${baseId}-preempt-${irq.id}`}
                      value={irq.preemptionPriority}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        setCustomPriorities((prev) => ({
                          ...prev,
                          [irq.id]: { preemption: val, sub: prev[irq.id]?.sub ?? irq.subPriority },
                        }));
                      }}
                      className={INPUT_SELECT}
                    >
                      {[0, 1, 2, 3].map((p) => (
                        <option key={p} value={p}>{p} ({PRIORITY_LABELS[p]})</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor={`${baseId}-sub-${irq.id}`} className="block font-mono text-[10px] text-muted">
                      Sub-Priority:
                    </label>
                    <select
                      id={`${baseId}-sub-${irq.id}`}
                      value={irq.subPriority}
                      onChange={(e) => {
                        const val = parseInt(e.target.value, 10);
                        setCustomPriorities((prev) => ({
                          ...prev,
                          [irq.id]: { preemption: prev[irq.id]?.preemption ?? irq.preemptionPriority, sub: val },
                        }));
                      }}
                      className={INPUT_SELECT}
                    >
                      {[0, 1, 2, 3].map((s) => (
                        <option key={s} value={s}>{s} (Sub {s})</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className={PANEL_BOX}>
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-3">
            <div>
              <h3 className={H3_TITLE}>Generated C CMSIS NVIC configuration</h3>
              <p className="mt-0.5 text-xs text-muted">Production C code exporting your validated NVIC priority configuration.</p>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              aria-label="Copy CMSIS configuration code to clipboard"
              className={BTN_MUTED}
            >
              {copiedCode ? "Copied to clipboard!" : "Copy CMSIS code"}
            </button>
          </div>

          <pre
            tabIndex={0}
            role="region"
            aria-label="Generated C CMSIS NVIC configuration code"
            className={`mt-4 ${SCROLL_FOCUS} rounded-[var(--radius-control)] border border-border bg-surface p-4 font-mono text-xs text-ink leading-relaxed`}
          >
            <code>{generatedCmsisCode}</code>
          </pre>
        </div>
      </div>
    </section>
  );
}

export default InterruptSimulator;
