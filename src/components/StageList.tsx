"use client";

import React, { useState } from "react";
import {
  Terminal,
  GitPullRequest,
  Compass,
  Rocket,
  CheckCircle2,
  ArrowRight,
  ZoomIn,
  ZoomOut,
  RotateCw,
} from "lucide-react";
import { useReducedMotion } from "@/src/hooks/useReducedMotion";

export interface Stage {
  number: number;
  id: string;
  title: string;
  phase: string;
  description: string;
  deliverables: string;
  focusTools: string[];
  icon: React.ElementType;
  positionAngle: number; // Angle in degrees on circular flowchart
}

const STAGES: Stage[] = [
  {
    number: 1,
    id: "fundamentals",
    title: "Fundamentals",
    phase: "Toolchain & Onboarding",
    description:
      "Guided tasks in your wing's core technical stack. Learn local development workflows, Git conventions, firmware flashing, and club standards.",
    deliverables: "Pass automated linting and complete first standalone module bring-up on bench hardware.",
    focusTools: ["Git & PR Workflow", "ESP-IDF / Next.js", "Logic Analyzer", "Linux Shell"],
    icon: Terminal,
    positionAngle: 270, // Top
  },
  {
    number: 2,
    id: "contribution",
    title: "Contribution",
    phase: "Subsystems & Live Repos",
    description:
      "Join an active club repository with a designated project lead. Build alongside experienced members, submit PRs, and ship subsystem features.",
    deliverables: "Merged feature PR into production repository with peer review and test signoff.",
    focusTools: ["Subsystem PRs", "RTOS Tasks", "Sensor Drivers", "API Endpoints"],
    icon: GitPullRequest,
    positionAngle: 0, // Right
  },
  {
    number: 3,
    id: "ownership",
    title: "Ownership",
    phase: "Architecture & Feature Lead",
    description:
      "Lead a subsystem module or major feature. Make architectural decisions, unblock teammates, and write technical design documents.",
    deliverables: "Published RFC design document and module ownership with end-to-end integration responsibility.",
    focusTools: ["System Architecture", "RFC Specs", "Code Review", "Trainee Mentoring"],
    icon: Compass,
    positionAngle: 90, // Bottom
  },
  {
    number: 4,
    id: "ship",
    title: "Production Ship",
    phase: "Physical Deployment",
    description:
      "Your engineering output is running in the physical world or public web. Handles real users, real edge cases, and real physical power constraints.",
    deliverables: "Production deployment with real-world validation, live telemetry, and demonstration.",
    focusTools: ["Field Telemetry", "Power Optimization", "Open Source Release", "Club Showcase"],
    icon: Rocket,
    positionAngle: 180, // Left
  },
];

export function StageList({ revealOnScroll = false }: { revealOnScroll?: boolean }) {
  const [selectedStageNumber, setSelectedStageNumber] = useState<number | null>(1);
  const [isZoomedIn, setIsZoomedIn] = useState<boolean>(true);
  const prefersReduced = useReducedMotion();

  const activeStage =
    STAGES.find((s) => s.number === selectedStageNumber) || STAGES[0];
  const ActiveIcon = activeStage.icon;

  const handleStageClick = (stageNumber: number) => {
    if (selectedStageNumber === stageNumber && isZoomedIn) {
      // Toggle zoom out if clicking the same stage
      setIsZoomedIn(false);
    } else {
      setSelectedStageNumber(stageNumber);
      setIsZoomedIn(true);
    }
  };

  const resetZoom = () => {
    setIsZoomedIn(false);
  };

  return (
    <div className="mt-8 space-y-10">
      {/* Top Controller Bar */}
      <div data-scroll-reveal={revealOnScroll ? "text" : undefined} className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-[var(--border)]">
        <div>
          <div className="flex items-center gap-2">
            <RotateCw size={14} className="text-[var(--accent)]" aria-hidden="true" />
            <span className="text-xs font-[var(--font-mono)] font-semibold uppercase tracking-wider text-[var(--accent)]">
              Trainee Engineering Cycle
            </span>
          </div>
          <p className="text-xs font-[var(--font-body)] text-[var(--text-secondary)] mt-1">
            Click any node on the circular flowchart to zoom in on its technical deliverables.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {isZoomedIn ? (
            <button
              type="button"
              onClick={resetZoom}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-[var(--font-mono)] rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg-card)] hover:bg-[var(--bg-card-hover)] text-[var(--text-primary)] transition-all duration-200 cursor-pointer shadow-sm"
            >
              <ZoomOut size={13} aria-hidden="true" />
              <span>Zoom Out to Overview</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                setSelectedStageNumber(1);
                setIsZoomedIn(true);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-[var(--font-mono)] rounded-[var(--radius-sm)] bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] transition-all duration-200 cursor-pointer shadow-sm"
            >
              <ZoomIn size={13} aria-hidden="true" />
              <span>Inspect Stage 1</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Flowchart & Detail Grid */}
      <div data-scroll-reveal={revealOnScroll ? "stages" : undefined} className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left Column: Circular Flowchart Diagram */}
        <div className="lg:col-span-5 flex flex-col items-center justify-center p-2 sm:p-4">
          <div className="relative w-[300px] h-[300px] sm:w-[360px] sm:h-[360px] flex items-center justify-center select-none">
            {/* SVG Connecting Circular Flow Ring with Directional Markers */}
            <svg
              className="absolute inset-0 w-full h-full pointer-events-none"
              viewBox="0 0 360 360"
              aria-hidden="true"
            >
              <defs>
                <marker
                  id="flow-arrow"
                  viewBox="0 0 10 10"
                  refX="6"
                  refY="5"
                  markerWidth="5"
                  markerHeight="5"
                  orient="auto-start-reverse"
                >
                  <path d="M 0 1.5 L 8 5 L 0 8.5 z" fill="var(--accent)" />
                </marker>
              </defs>

              {/* Main Circular Track */}
              <circle
                cx="180"
                cy="180"
                r="130"
                fill="none"
                stroke="var(--border)"
                strokeWidth="2"
                strokeDasharray="6 6"
              />

              {/* Directional Flow Arrows connecting nodes in a clockwise loop */}
              {/* Top to Right */}
              <path
                d="M 215 58 A 130 130 0 0 1 302 145"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="1.5"
                markerEnd="url(#flow-arrow)"
                opacity="0.8"
              />
              {/* Right to Bottom */}
              <path
                d="M 302 215 A 130 130 0 0 1 215 302"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="1.5"
                markerEnd="url(#flow-arrow)"
                opacity="0.8"
              />
              {/* Bottom to Left */}
              <path
                d="M 145 302 A 130 130 0 0 1 58 215"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="1.5"
                markerEnd="url(#flow-arrow)"
                opacity="0.8"
              />
              {/* Left to Top */}
              <path
                d="M 58 145 A 130 130 0 0 1 145 58"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="1.5"
                markerEnd="url(#flow-arrow)"
                opacity="0.8"
              />
            </svg>

            {/* Central Orbital Core / Status Hub */}
            <div
              className={`w-28 h-28 sm:w-32 sm:h-32 rounded-full border border-[var(--border)] bg-[var(--bg-card)] flex flex-col items-center justify-center text-center p-3 transition-all duration-300 shadow-[var(--shadow-card)] ${
                isZoomedIn ? "scale-95 border-[var(--accent)]" : "scale-100"
              }`}
            >
              <span className="text-[10px] font-[var(--font-mono)] uppercase tracking-wider text-[var(--accent)] font-semibold">
                Trainee Path
              </span>
              <span className="text-sm font-bold font-[var(--font-heading)] text-[var(--text-primary)] mt-0.5">
                4 Stages
              </span>
              <span className="text-[10px] font-[var(--font-mono)] text-[var(--text-secondary)] mt-0.5">
                Continuous Cycle
              </span>
            </div>

            {/* 4 Interactive Stage Nodes positioned along the circumference */}
            {STAGES.map((stage) => {
              const isSelected = selectedStageNumber === stage.number && isZoomedIn;
              const StageIcon = stage.icon;

              // Placement coordinates around circle radius ~130px
              let positionClass = "";
              if (stage.number === 1) positionClass = "top-0 left-1/2 -translate-x-1/2";
              else if (stage.number === 2) positionClass = "top-1/2 right-0 -translate-y-1/2";
              else if (stage.number === 3) positionClass = "bottom-0 left-1/2 -translate-x-1/2";
              else if (stage.number === 4) positionClass = "top-1/2 left-0 -translate-y-1/2";

              return (
                <button
                  key={stage.id}
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={`Stage ${stage.number}: ${stage.title}`}
                  onClick={() => handleStageClick(stage.number)}
                  className={`absolute ${positionClass} z-10 flex flex-col items-center group cursor-pointer transition-all duration-300 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] rounded-full ${
                    isSelected
                      ? "scale-125 z-20"
                      : isZoomedIn
                      ? "scale-90 opacity-65 hover:opacity-100 hover:scale-105"
                      : "scale-100 hover:scale-110"
                  }`}
                >
                  <div
                    className={`w-14 h-14 sm:w-16 sm:h-16 rounded-full border-2 flex flex-col items-center justify-center transition-all duration-300 shadow-[var(--shadow-card)] ${
                      isSelected
                        ? "bg-[var(--accent)] border-[var(--accent)] text-white shadow-lg ring-4 ring-[var(--accent)]/20"
                        : "bg-[var(--bg-card)] border-[var(--border)] text-[var(--text-primary)] hover:border-[var(--accent)]"
                    }`}
                  >
                    <StageIcon size={18} className={isSelected ? "text-white" : "text-[var(--accent)]"} />
                    <span
                      className={`text-[10px] font-[var(--font-mono)] font-bold mt-0.5 ${
                        isSelected ? "text-white" : "text-[var(--text-primary)]"
                      }`}
                    >
                      0{stage.number}
                    </span>
                  </div>

                  {/* Stage Label Under Node */}
                  <span
                    className={`mt-1.5 px-2 py-0.5 rounded-[var(--radius-sm)] text-[11px] font-[var(--font-mono)] font-medium transition-colors duration-200 whitespace-nowrap ${
                      isSelected
                        ? "bg-[var(--accent)] text-white font-semibold"
                        : "bg-[var(--bg-page)] text-[var(--text-primary)] border border-[var(--border)] group-hover:border-[var(--accent)]"
                    }`}
                  >
                    {stage.title}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Column: Zoom In / Out Stage Details Card */}
        <div className="lg:col-span-7">
          {isZoomedIn ? (
            /* Zoomed-In Interactive Details Card */
            <div
              key={activeStage.id}
              className={`p-6 sm:p-8 bg-[var(--bg-card)] border-2 border-[var(--accent)] rounded-[var(--radius-lg)] shadow-[var(--shadow-card)] transition-all duration-300 ${
                !prefersReduced ? "animate-in fade-in zoom-in-95" : ""
              }`}
            >
              <div className="flex flex-row items-center justify-between gap-4 pb-4 mb-5 border-b border-[var(--border)]">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-full bg-[var(--accent)] text-white flex items-center justify-center shrink-0 shadow-sm">
                    <ActiveIcon size={20} aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <span className="text-[11px] font-[var(--font-mono)] uppercase tracking-wider text-[var(--accent)] font-semibold block">
                      {activeStage.phase}
                    </span>
                    <h2 className="font-[var(--font-heading)] text-xl sm:text-2xl font-bold text-[var(--text-primary)] leading-tight truncate">
                      Stage {activeStage.number}: {activeStage.title}
                    </h2>
                  </div>
                </div>

                <div className="shrink-0">
                  <span className="text-xs font-[var(--font-mono)] px-3.5 py-1.5 rounded-full bg-[var(--accent-light)] text-[var(--accent-dark)] font-semibold whitespace-nowrap inline-block">
                    Step {activeStage.number} of 4
                  </span>
                </div>
              </div>

              {/* Stage Description */}
              <p className="text-[15px] font-[var(--font-body)] text-[var(--text-secondary)] leading-relaxed mb-6">
                {activeStage.description}
              </p>

              {/* Milestone Deliverable Box */}
              <div className="p-4 rounded-[var(--radius-md)] bg-[var(--bg-page)] border border-[var(--border)] mb-6 flex items-start gap-3">
                <CheckCircle2 size={18} className="text-emerald-500 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <span className="text-xs font-[var(--font-mono)] uppercase tracking-wider text-[var(--text-primary)] font-bold block mb-0.5">
                    Stage Milestone Deliverable
                  </span>
                  <p className="text-xs font-[var(--font-body)] text-[var(--text-secondary)] leading-relaxed">
                    {activeStage.deliverables}
                  </p>
                </div>
              </div>

              {/* Toolchain & Competency Chips */}
              <div className="mb-6">
                <span className="text-[11px] font-[var(--font-mono)] text-[var(--text-secondary)] uppercase tracking-wider block mb-2 font-semibold">
                  Required Competencies:
                </span>
                <div className="flex flex-wrap gap-2">
                  {activeStage.focusTools.map((tool) => (
                    <span
                      key={tool}
                      className="text-xs font-[var(--font-mono)] px-3 py-1 rounded-[var(--radius-sm)] bg-[var(--bg-page)] border border-[var(--border)] text-[var(--text-primary)]"
                    >
                      {tool}
                    </span>
                  ))}
                </div>
              </div>

              {/* Next Stage Navigation Footer */}
              <div className="pt-4 border-t border-[var(--border)] flex items-center justify-between gap-3">
                <button
                  type="button"
                  onClick={resetZoom}
                  className="text-xs font-[var(--font-mono)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:underline cursor-pointer"
                >
                  ← Overview flowchart
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const nextNum = (activeStage.number % 4) + 1;
                    setSelectedStageNumber(nextNum);
                    setIsZoomedIn(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-[var(--font-mono)] font-semibold rounded-[var(--radius-sm)] bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] transition-colors duration-200 cursor-pointer shadow-sm"
                >
                  <span>Advance to Stage {(activeStage.number % 4) + 1}</span>
                  <ArrowRight size={13} aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            /* Zoomed-Out Overview Guidance Card */
            <div className="p-8 bg-[var(--bg-card)] border border-[var(--border)] rounded-[var(--radius-lg)] shadow-[var(--shadow-card)] text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-[var(--bg-page)] border border-[var(--border)] flex items-center justify-center mx-auto text-[var(--accent)]">
                <RotateCw size={22} />
              </div>

              <h2 className="font-[var(--font-heading)] text-[22px] font-bold text-[var(--text-primary)]">
                The 4-Stage Trainee Flowchart
              </h2>

              <p className="text-sm font-[var(--font-body)] text-[var(--text-secondary)] max-w-md mx-auto leading-relaxed">
                Trainees progress through a continuous 4-stage cycle from onboarding fundamentals to active contribution, module ownership, and shipping physical or web deployments.
              </p>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStageNumber(1);
                    setIsZoomedIn(true);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-[var(--font-mono)] font-semibold rounded-[var(--radius-sm)] bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] transition-all duration-200 cursor-pointer shadow-sm"
                >
                  <ZoomIn size={14} />
                  <span>Click to zoom in on Stage 1</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
