"use client";

import React, { useState } from "react";
import {
  Terminal,
  GitPullRequest,
  Compass,
  Rocket,
  ArrowRight,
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
  const nextStage = STAGES[activeStage.number % STAGES.length];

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
    <div className="mt-4">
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
              style={{
                background: "color-mix(in srgb, var(--bg-page) 74%, transparent)",
              }}
              className={`w-28 h-28 sm:w-32 sm:h-32 rounded-full border border-white/70 backdrop-blur-md flex flex-col items-center justify-center text-center p-3 transition-all duration-300 shadow-[var(--shadow-card)] ${
                isZoomedIn ? "scale-95 border-[var(--accent-dark)]/40" : "scale-100"
              }`}
            >
              <span className="text-[10px] font-[var(--font-mono)] uppercase tracking-wider text-[var(--accent-dark)] font-bold">
                Trainee Path
              </span>
              <span className="text-base font-extrabold font-[var(--font-heading)] text-[var(--text-primary)] mt-1">
                4 Stages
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
                    className={`mt-1.5 px-2.5 py-0.5 rounded-[var(--radius-sm)] text-[11px] font-[var(--font-mono)] font-bold transition-colors duration-200 whitespace-nowrap ${
                      isSelected
                        ? "bg-[var(--accent-dark)] text-white"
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

        {/* Right Column: Clean Architectural Stage Dossier */}
        <div className="lg:col-span-7">
          {isZoomedIn ? (
            <div
              key={activeStage.id}
              style={{
                background: "color-mix(in srgb, var(--bg-page) 72%, transparent)",
              }}
              className={`p-6 sm:p-8 backdrop-blur-md border border-white/70 rounded-[16px] shadow-[0_18px_40px_-24px_rgba(15,23,42,0.24)] transition-all duration-300 ${
                !prefersReduced ? "animate-[section-text-in_280ms_cubic-bezier(0.22,1,0.36,1)]" : ""
              }`}
            >
              {/* Crisp hairline metadata header */}
              <div className="flex items-center justify-between gap-4 pb-3.5 mb-5 border-b border-[var(--text-primary)]/15 font-[var(--font-mono)] text-xs text-[var(--text-primary)]">
                <span className="font-bold text-[var(--accent-dark)] tracking-wider">
                  STAGE 0{activeStage.number} / 04
                </span>
                <span className="font-semibold">{activeStage.phase}</span>
              </div>

              {/* Clean typographic title & natural summary */}
              <h2 className="font-[var(--font-heading)] text-2xl sm:text-[30px] font-extrabold tracking-tight text-[var(--text-primary)] mb-3">
                {activeStage.title}
              </h2>

              <p className="text-[15px] font-medium font-[var(--font-body)] text-[var(--text-primary)] leading-relaxed mb-6">
                {activeStage.description}
              </p>

              {/* Inline structural focus items (no pill clutter) */}
              <div className="border-t border-[var(--text-primary)]/15 pt-4 mb-6 flex flex-wrap items-center gap-x-3 gap-y-1.5 font-[var(--font-mono)] text-xs font-semibold text-[var(--text-primary)]">
                {activeStage.focusTools.map((tool, index) => (
                  <span key={tool} className="inline-flex items-center gap-3">
                    {index > 0 && (
                      <span aria-hidden="true" className="text-[var(--text-secondary)]">
                        /
                      </span>
                    )}
                    <span>{tool}</span>
                  </span>
                ))}
              </div>

              {/* Prominent Interactive Navigation Footer */}
              <div className="pt-5 border-t border-[var(--text-primary)]/15 flex flex-wrap items-center justify-between gap-3 font-[var(--font-mono)]">
                <button
                  type="button"
                  onClick={resetZoom}
                  className="inline-flex items-center justify-center rounded-[10px] border-2 border-[var(--text-primary)]/35 bg-[var(--bg-page)]/85 px-4 py-2 text-sm font-bold text-[var(--text-primary)] hover:border-[var(--accent-dark)] hover:text-[var(--accent-dark)] transition-all duration-200 cursor-pointer shadow-xs"
                >
                  Overview
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setSelectedStageNumber(nextStage.number);
                    setIsZoomedIn(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-[10px] bg-[var(--accent-dark)] px-5 py-2.5 text-sm font-bold !text-white shadow-md hover:bg-[var(--accent-hover)] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
                >
                  <span>Next: {nextStage.title}</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
          ) : (
            /* Zoomed-Out Overview Guidance Card */
            <div
              style={{
                background: "color-mix(in srgb, var(--bg-page) 72%, transparent)",
              }}
              className="p-8 backdrop-blur-md border border-white/70 rounded-[16px] shadow-[0_18px_40px_-24px_rgba(15,23,42,0.24)] space-y-4"
            >
              <div className="flex items-center gap-2 font-[var(--font-mono)] text-xs font-bold text-[var(--accent-dark)]">
                <RotateCw size={14} aria-hidden="true" />
                <span>OVERVIEW</span>
              </div>

              <h2 className="font-[var(--font-heading)] text-[28px] font-extrabold text-[var(--text-primary)]">
                4-Stage Trainee Cycle
              </h2>

              <p className="text-[15px] font-medium font-[var(--font-body)] text-[var(--text-primary)] max-w-md leading-relaxed">
                Trainees progress through onboarding fundamentals, active repository contribution, subsystem ownership, and live deployment.
              </p>

              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedStageNumber(1);
                    setIsZoomedIn(true);
                  }}
                  className="inline-flex items-center gap-2 rounded-[10px] bg-[var(--accent-dark)] px-5 py-2.5 text-sm font-[var(--font-mono)] font-bold !text-white shadow-md hover:bg-[var(--accent-hover)] hover:-translate-y-0.5 transition-all duration-200 cursor-pointer"
                >
                  <span>Inspect Stage 1</span>
                  <ArrowRight size={16} aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
