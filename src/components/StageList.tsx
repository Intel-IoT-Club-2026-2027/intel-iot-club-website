"use client";

import React, { useState, useEffect } from "react";
import {
  Terminal,
  GitPullRequest,
  Compass,
  Rocket,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Play,
  RotateCcw,
} from "lucide-react";
import { useReducedMotion } from "@/src/hooks/useReducedMotion";

export interface TraineeStage {
  number: number;
  id: string;
  title: string;
  subtitle: string;
  description: string;
  deliverable: string;
  progressPercent: number;
  statusBadge: string;
  tools: string[];
  icon: React.ElementType;
}

const STAGES: TraineeStage[] = [
  {
    number: 1,
    id: "fundamentals",
    title: "Fundamentals & Toolchains",
    subtitle: "Onboarding & Lab Foundation",
    description:
      "Guided tasks in your wing's core domain. Master local dev tooling, Git workflows, firmware flashing, and club coding standards.",
    deliverable: "First standalone module pass with automated CI linting and bench bring-up.",
    progressPercent: 25,
    statusBadge: "Phase 01: Core Basics",
    tools: ["Git & GitHub", "ESP-IDF / Next.js", "Logic Analyzer", "Linux Shell"],
    icon: Terminal,
  },
  {
    number: 2,
    id: "contribution",
    title: "Active Contribution",
    subtitle: "Real Subsystems & Hardware",
    description:
      "Join an active club repository with a named project lead. Build alongside experienced engineers, submit PRs, and ship live features.",
    deliverable: "Merged feature PR into production repository with peer review signoff.",
    progressPercent: 50,
    statusBadge: "Phase 02: Team Delivery",
    tools: ["Subsystem PRs", "RTOS Tasks", "Sensor Drivers", "API Endpoints"],
    icon: GitPullRequest,
  },
  {
    number: 3,
    id: "ownership",
    title: "Technical Ownership",
    subtitle: "Feature Lead & Architectural Design",
    description:
      "Lead a subsystem module or major feature. Make architectural decisions, unblock teammates, and write technical specifications.",
    deliverable: "Design RFC and module ownership with end-to-end integration responsibility.",
    progressPercent: 75,
    statusBadge: "Phase 03: Engineering Lead",
    tools: ["System Architecture", "RFC Specs", "Code Review", "Trainee Mentoring"],
    icon: Compass,
  },
  {
    number: 4,
    id: "production-ship",
    title: "Production Deployment",
    subtitle: "Real Edge Constraints & Zero Defects",
    description:
      "Your engineering output is running in the physical world or public web. Handles real users, physical power budgets, and edge cases.",
    deliverable: "Production deployment with real-world validation, telemetry, and club demo day.",
    progressPercent: 100,
    statusBadge: "Phase 04: Shipped & Live",
    tools: ["Field Telemetry", "Power Optimization", "Open Source Release", "Club Showcase"],
    icon: Rocket,
  },
];

export function StageList() {
  const [activeStageIndex, setActiveStageIndex] = useState(0);
  const [isSimulating, setIsSimulating] = useState(false);
  const prefersReduced = useReducedMotion();

  // Autoplay simulation if user clicks Simulate
  useEffect(() => {
    if (!isSimulating || prefersReduced) return;

    const interval = setInterval(() => {
      setActiveStageIndex((prev) => {
        if (prev >= STAGES.length - 1) {
          setIsSimulating(false);
          return prev;
        }
        return prev + 1;
      });
    }, 2800);

    return () => clearInterval(interval);
  }, [isSimulating, prefersReduced]);

  const activeStage = STAGES[activeStageIndex];
  const IconComponent = activeStage.icon;

  return (
    <div className="mt-8 space-y-8">
      {/* Interactive Stepper Track Bar */}
      <div className="relative p-2 bg-[var(--bg-card)] border border-[var(--border)] rounded-[var(--radius-lg)] shadow-[var(--shadow-card)]">
        {/* Animated Connecting Progress Line */}
        <div
          className="absolute top-1/2 left-6 right-6 -translate-y-1/2 h-[2px] bg-[var(--border)] hidden md:block"
          aria-hidden="true"
        >
          <div
            className="h-full bg-gradient-to-r from-[var(--accent)] to-sky-400 transition-all duration-500 ease-out"
            style={{
              width: `${(activeStageIndex / (STAGES.length - 1)) * 100}%`,
            }}
          />
        </div>

        {/* Stepper Buttons */}
        <div
          role="tablist"
          aria-label="Trainee journey progression milestones"
          className="relative z-10 grid grid-cols-2 md:grid-cols-4 gap-2"
        >
          {STAGES.map((stage, idx) => {
            const isCurrent = activeStageIndex === idx;
            const isCompleted = activeStageIndex > idx;

            return (
              <button
                key={stage.id}
                role="tab"
                type="button"
                aria-selected={isCurrent}
                aria-controls={`stage-panel-${stage.id}`}
                onClick={() => {
                  setIsSimulating(false);
                  setActiveStageIndex(idx);
                }}
                className={`group relative flex items-center gap-3 p-3 rounded-[var(--radius-md)] transition-all duration-300 text-left cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${
                  isCurrent
                    ? "bg-[var(--accent)] text-white shadow-md scale-[1.02]"
                    : isCompleted
                    ? "bg-[var(--bg-card-hover)] text-[var(--text-primary)] hover:border-[var(--accent)]"
                    : "bg-[var(--bg-page)] text-[var(--text-secondary)] hover:bg-[var(--bg-card-hover)]"
                } border ${isCurrent ? "border-[var(--accent)]" : "border-[var(--border)]"}`}
              >
                <div
                  className={`w-9 h-9 rounded-full shrink-0 flex items-center justify-center font-[var(--font-mono)] text-xs font-bold transition-all duration-300 ${
                    isCurrent
                      ? "bg-white text-[var(--accent)] shadow-sm"
                      : isCompleted
                      ? "bg-emerald-500/15 text-emerald-600 border border-emerald-500/30"
                      : "bg-[var(--bg-card)] text-[var(--text-secondary)] border border-[var(--border)]"
                  }`}
                  aria-hidden="true"
                >
                  {isCompleted ? <CheckCircle2 size={16} /> : `0${stage.number}`}
                </div>

                <div className="min-w-0 flex-1">
                  <div
                    className={`text-[10px] font-[var(--font-mono)] tracking-wider uppercase font-semibold ${
                      isCurrent ? "text-white" : "text-[var(--text-secondary)]"
                    }`}
                  >
                    Stage {stage.number}
                  </div>
                  <div
                    className={`text-xs font-semibold font-[var(--font-heading)] truncate ${
                      isCurrent ? "text-white" : "text-[var(--text-primary)]"
                    }`}
                  >
                    {stage.title.split(" ")[0]}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Flashy Interactive Stage Display Console */}
      <div
        id={`stage-panel-${activeStage.id}`}
        role="tabpanel"
        tabIndex={0}
        className="relative overflow-hidden p-6 sm:p-8 bg-[var(--bg-card)] border-2 border-[var(--accent)] rounded-[var(--radius-lg)] shadow-[var(--shadow-hover)] transition-all duration-500"
      >
        {/* Subtle background ambient cyber glow */}
        <div
          className="absolute -top-24 -right-24 w-72 h-72 rounded-full bg-[var(--accent)]/10 blur-3xl pointer-events-none"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8">
          {/* Left Column: Stage details & badge */}
          <div className="space-y-4 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[var(--radius-full)] bg-[var(--accent-light)] text-[var(--accent-dark)] text-xs font-[var(--font-mono)] font-semibold">
                <Sparkles size={13} className="text-[var(--accent)] animate-pulse" />
                <span>{activeStage.statusBadge}</span>
              </span>

              <span className="text-xs font-[var(--font-mono)] text-[var(--text-secondary)]">
                {activeStage.subtitle}
              </span>
            </div>

            <h2 className="font-[var(--font-heading)] font-extrabold text-[28px] sm:text-[34px] leading-tight text-[var(--text-primary)]">
              Stage {activeStage.number}: {activeStage.title}
            </h2>

            <p className="font-[var(--font-body)] text-[16px] sm:text-[17px] leading-relaxed text-[var(--text-secondary)]">
              {activeStage.description}
            </p>

            {/* Key Deliverable Callout */}
            <div className="p-4 rounded-[var(--radius-md)] bg-[var(--bg-page)] border border-[var(--border)] flex items-start gap-3">
              <CheckCircle2
                size={20}
                className="text-emerald-500 shrink-0 mt-0.5"
                aria-hidden="true"
              />
              <div>
                <span className="text-xs font-[var(--font-mono)] uppercase tracking-wider text-[var(--text-primary)] font-bold block mb-0.5">
                  Verified Milestone Deliverable
                </span>
                <p className="text-xs font-[var(--font-body)] text-[var(--text-secondary)] leading-relaxed">
                  {activeStage.deliverable}
                </p>
              </div>
            </div>

            {/* Core Toolchains & Competencies */}
            <div>
              <span className="text-[11px] font-[var(--font-mono)] text-[var(--text-secondary)] uppercase tracking-wider block mb-2 font-semibold">
                Core Toolchains &amp; Methods:
              </span>
              <div className="flex flex-wrap gap-2">
                {activeStage.tools.map((tool) => (
                  <span
                    key={tool}
                    className="px-3 py-1 bg-[var(--bg-card)] border border-[var(--border)] hover:border-[var(--accent)] text-[var(--text-primary)] text-xs font-[var(--font-mono)] rounded-[var(--radius-sm)] transition-colors duration-200"
                  >
                    {tool}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Right Column: Flashy Progress Dial & Simulator Controls */}
          <div className="w-full lg:w-72 shrink-0 p-6 bg-[var(--bg-page)] border border-[var(--border)] rounded-[var(--radius-md)] shadow-inner flex flex-col items-center text-center space-y-5">
            {/* Holographic Glowing Stage Icon */}
            <div className="relative w-24 h-24 rounded-full bg-[var(--accent)]/10 border-2 border-[var(--accent)] flex items-center justify-center text-[var(--accent)] shadow-[0_0_24px_rgba(14,116,144,0.2)]">
              <IconComponent size={44} className="transition-transform duration-300 hover:scale-110" />
              <span className="absolute -bottom-2 px-2.5 py-0.5 rounded-full bg-[var(--accent)] text-white text-[11px] font-[var(--font-mono)] font-bold shadow-sm">
                {activeStage.progressPercent}%
              </span>
            </div>

            <div>
              <span className="font-[var(--font-mono)] text-xs font-bold text-[var(--text-primary)] block">
                Progression Gauge
              </span>
              <span className="text-[11px] text-[var(--text-secondary)] font-[var(--font-body)]">
                Stage {activeStage.number} of 4 Completion
              </span>
            </div>

            {/* Glowing Linear Progress Bar */}
            <div className="w-full h-2 rounded-full bg-[var(--border)] overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[var(--accent)] to-cyan-400 transition-all duration-700 ease-out"
                style={{ width: `${activeStage.progressPercent}%` }}
              />
            </div>

            {/* Interactive Simulation / Next Controls */}
            <div className="w-full pt-2 flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  if (activeStageIndex >= STAGES.length - 1) {
                    setActiveStageIndex(0);
                    setIsSimulating(true);
                  } else {
                    setIsSimulating(!isSimulating);
                  }
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-[var(--font-mono)] font-semibold rounded-[var(--radius-sm)] bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] transition-all duration-200 cursor-pointer shadow-sm hover:shadow"
              >
                {isSimulating ? (
                  <>
                    <RotateCcw size={13} className="animate-spin" />
                    <span>Pause Flow</span>
                  </>
                ) : activeStageIndex === STAGES.length - 1 ? (
                  <>
                    <RotateCcw size={13} />
                    <span>Replay Flow</span>
                  </>
                ) : (
                  <>
                    <Play size={13} />
                    <span>Auto-Simulate</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveStageIndex((prev) => (prev + 1) % STAGES.length)}
                aria-label="Next trainee stage"
                className="p-2 border border-[var(--border)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] text-[var(--text-primary)] rounded-[var(--radius-sm)] transition-colors duration-200 cursor-pointer"
              >
                <ArrowRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
