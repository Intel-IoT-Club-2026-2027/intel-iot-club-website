"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Camera, ChevronRight, Cpu, Layers, Sparkles, CheckCircle2, ArrowUpRight } from "lucide-react";
import { WingIcon } from "@/src/components/WingIcon";
import { InteractiveImageFrame } from "@/src/components/InteractiveImageFrame";

export interface WingHead {
  name: string;
  status: string;
  confirmed: boolean;
  role: string;
  note: string;
}

export interface WingFocusArea {
  title: string;
  description: string;
}

export interface WingData {
  id: string;
  name: string;
  title?: string;
  tagline?: string;
  mission: string;
  description?: string;
  image?: string | null;
  head: WingHead;
  coHead?: WingHead;
  focusAreas: WingFocusArea[];
  technologies: string[];
  projects: string[];
}

export interface WingCardProps {
  wing: WingData;
  index: number;
}

function LeadershipCard({ member }: { member: WingHead }) {
  return (
    <div className="group relative bg-[var(--bg-card)] border border-[var(--border)] hover:border-[var(--accent)] rounded-[var(--radius-md)] shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-hover)] p-6 transition-all duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] hover:-translate-y-1 motion-reduce:hover:translate-y-0">
      <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[var(--border)]">
        <span className="text-xs font-[var(--font-mono)] text-[var(--text-secondary)]">
          {member.role}
        </span>
        {member.confirmed ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium bg-[var(--accent-light)] text-[var(--accent-dark)] px-2.5 py-0.5 rounded-[var(--radius-full)]">
            <span
              className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] animate-pulse"
              aria-hidden="true"
            />
            Confirmed
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs font-[var(--font-mono)] text-[var(--text-secondary)] bg-[var(--bg-card-hover)] border border-[var(--border)] px-2.5 py-0.5 rounded-[var(--radius-full)]">
            <span
              className="w-1.5 h-1.5 rounded-full border border-[var(--text-muted)]"
              aria-hidden="true"
            />
            TBA
          </span>
        )}
      </div>

      <div className="text-base font-semibold text-[var(--text-primary)] font-[var(--font-heading)] mb-0.5 group-hover:text-[var(--accent-text)] transition-colors duration-200">
        {member.name}
      </div>
      <div className="text-xs text-[var(--text-secondary)] mb-2 font-[var(--font-body)]">
        {member.role}
      </div>
      <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed font-[var(--font-body)]">
        {member.note}
      </p>
    </div>
  );
}

export function WingCard({ wing, index }: WingCardProps) {
  const indexFormatted = String(index).padStart(2, "0");
  const [selectedTech, setSelectedTech] = useState<string | null>(null);
  const [expandedArea, setExpandedArea] = useState<number | null>(null);

  return (
    <section
      id={wing.id}
      aria-labelledby={`wing-${wing.id}-title`}
      className="scroll-mt-24 py-14 first:pt-8 last:pb-16"
    >
      {/* Subtle horizontal rule with wing icon */}
      <div className="flex items-center gap-3 mb-8">
        <span className="p-1.5 border border-[var(--border)] bg-[var(--bg-card)] text-[var(--accent)] rounded-[var(--radius-sm)] inline-flex items-center justify-center shadow-[var(--shadow-card)]">
          <WingIcon id={wing.id} className="w-4 h-4" />
        </span>
        <span className="font-[var(--font-mono)] text-xs font-medium text-[var(--accent)]">
          {indexFormatted}
        </span>
        <span className="font-[var(--font-mono)] text-xs text-[var(--text-secondary)]">
          / specialist wing
        </span>
        <div className="flex-1 h-px bg-[var(--border)]" aria-hidden="true" />
      </div>

      <div className="flex flex-col lg:flex-row gap-x-12 gap-y-10">
        {/* Asymmetric label & leadership column */}
        <div className="w-full lg:w-[var(--label-col)] shrink-0 flex flex-col gap-6">
          <div>
            <h2
              id={`wing-${wing.id}-title`}
              className="font-[var(--font-heading)] text-[var(--text-primary)] text-[30px] lg:text-[36px] font-bold leading-[1.15] tracking-[-0.01em] mb-3"
            >
              {wing.name}
            </h2>

            {wing.tagline && (
              <p className="text-[14px] text-[var(--text-secondary)] leading-relaxed font-[var(--font-body)]">
                {wing.tagline}
              </p>
            )}
          </div>

          <div className="flex flex-col gap-4">
            <LeadershipCard member={wing.head} />
            {wing.coHead && <LeadershipCard member={wing.coHead} />}
          </div>
        </div>

        {/* Wide content column */}
        <div className="flex-1 min-w-0 space-y-8">
          {/* Dynamic Interactive Banner Slot */}
          {wing.image ? (
            <InteractiveImageFrame
              className="w-full aspect-[4/3] sm:aspect-video bg-[var(--bg-dark)] rounded-tl-[28px] rounded-tr-[16px] rounded-br-[28px] rounded-bl-[16px] hover:rounded-[22px]"
              maxTilt={3.5}
              maxPan={8}
              hoverScale={1.06}
              overlay={
                <>
                  {/* Cinematic gradient scrim */}
                  <div
                    className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/30 to-transparent pointer-events-none"
                    aria-hidden="true"
                  />

                  {/* Top badge bar */}
                  <div className="absolute top-4 left-4 right-4 flex items-center justify-between gap-3 pointer-events-none">
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[var(--radius-full)] bg-black/60 backdrop-blur-md border border-white/20 text-white text-xs font-[var(--font-mono)]">
                      <WingIcon id={wing.id} className="w-3.5 h-3.5 text-[var(--accent)]" />
                      <span>{wing.name}</span>
                    </span>

                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[var(--radius-full)] bg-black/60 backdrop-blur-md border border-white/20 text-white text-xs font-[var(--font-mono)]">
                      <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                      <span>Active Division</span>
                    </span>
                  </div>

                  {/* Bottom stats overlay */}
                  <div className="absolute bottom-4 left-4 right-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3 pointer-events-none text-white">
                    <div>
                      <span className="text-[11px] font-[var(--font-mono)] uppercase tracking-wider text-white/70 block mb-1">
                        Division Scope
                      </span>
                      <p className="text-sm font-medium line-clamp-1 drop-shadow-sm max-w-lg">
                        {wing.tagline || wing.mission}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-[var(--font-mono)] bg-white/20 backdrop-blur-md px-2.5 py-1 rounded-[var(--radius-sm)] border border-white/20">
                        {wing.focusAreas.length} Domains
                      </span>
                      <span className="text-xs font-[var(--font-mono)] bg-white/20 backdrop-blur-md px-2.5 py-1 rounded-[var(--radius-sm)] border border-white/20">
                        {wing.technologies.length} Stacks
                      </span>
                    </div>
                  </div>
                </>
              }
            >
              <Image
                src={wing.image}
                alt={`${wing.name} division banner`}
                fill
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 100vw, 850px"
                priority={index === 1}
                className="object-contain object-center"
              />
            </InteractiveImageFrame>
          ) : (
            <div className="relative w-full aspect-[4/3] sm:aspect-video rounded-tl-[28px] rounded-tr-[16px] rounded-br-[28px] rounded-bl-[16px] overflow-hidden border border-[var(--border)] shadow-[var(--shadow-card)] flex flex-col items-center justify-center gap-2 bg-[linear-gradient(135deg,#F1F5F9,#E2E8F0)]">
              <Camera size={28} className="text-[var(--text-muted)]" aria-hidden="true" />
              <span className="text-xs font-[var(--font-mono)] text-[var(--text-secondary)]">
                Visual banner slot
              </span>
            </div>
          )}

          {/* Mission overview */}
          <div className="p-6 bg-[var(--bg-card)] border border-[var(--border)] rounded-[var(--radius-md)] shadow-[var(--shadow-card)]">
            <div className="flex items-center gap-2 text-xs font-[var(--font-mono)] text-[var(--accent)] mb-2">
              <Sparkles size={14} aria-hidden="true" />
              <span>Mission overview</span>
            </div>
            <p className="text-[var(--text-primary)] text-[17px] sm:text-[18px] leading-[28px] font-normal font-[var(--font-body)]">
              {wing.mission}
            </p>
          </div>

          {/* Core domain focus areas — dynamic interactive cards */}
          <div>
            <div className="flex items-center justify-between gap-3 mb-3">
              <div className="text-xs font-[var(--font-mono)] text-[var(--text-secondary)] flex items-center gap-1.5">
                <Layers size={14} className="text-[var(--accent)]" aria-hidden="true" />
                <span>Core domain focus areas</span>
              </div>
              <span className="text-[11px] font-[var(--font-mono)] text-[var(--text-muted)] hidden sm:block">
                Click any domain for details
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {wing.focusAreas.map((area, areaIdx) => {
                const isExpanded = expandedArea === areaIdx;
                return (
                  <button
                    key={area.title}
                    type="button"
                    onClick={() => setExpandedArea(isExpanded ? null : areaIdx)}
                    aria-expanded={isExpanded}
                    className={`text-left transition-all duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] bg-[var(--bg-card)] border rounded-[var(--radius-md)] p-6 group focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] cursor-pointer ${
                      isExpanded
                        ? "border-[var(--accent)] shadow-[var(--shadow-hover)] -translate-y-1"
                        : "border-[var(--border)] border-l-[3px] border-l-[var(--accent)] hover:border-[var(--accent)] shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-hover)] hover:-translate-y-1"
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2 mb-2">
                      <div className="flex items-baseline gap-2">
                        <span className="font-[var(--font-mono)] text-xs text-[var(--accent)] font-semibold select-none">
                          {`0${areaIdx + 1}`}
                        </span>
                        <h3 className="text-[16px] font-semibold font-[var(--font-heading)] text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors duration-200">
                          {area.title}
                        </h3>
                      </div>
                      <ChevronRight
                        size={16}
                        className={`text-[var(--text-secondary)] group-hover:text-[var(--accent)] transition-transform duration-300 shrink-0 ${
                          isExpanded ? "rotate-90 text-[var(--accent)]" : ""
                        }`}
                        aria-hidden="true"
                      />
                    </div>

                    <p className="text-[13px] text-[var(--text-secondary)] leading-[20px] font-[var(--font-body)]">
                      {area.description}
                    </p>

                    {isExpanded && (
                      <div className="mt-4 pt-3 border-t border-[var(--border)] text-xs font-[var(--font-mono)] text-[var(--accent)] flex items-center gap-1.5 animate-fadeIn">
                        <CheckCircle2 size={13} aria-hidden="true" />
                        <span>Core competency for trainee inductions</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Technical specification & representative projects */}
          <div className="pt-6 border-t border-[var(--border)] grid grid-cols-1 sm:grid-cols-2 gap-8">
            {/* Core technical stacks */}
            <div>
              <div className="text-xs font-[var(--font-mono)] text-[var(--text-secondary)] mb-3 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Cpu size={14} className="text-[var(--accent)]" aria-hidden="true" />
                  <span>Core technical stacks</span>
                </span>
                {selectedTech && (
                  <button
                    type="button"
                    onClick={() => setSelectedTech(null)}
                    className="text-[11px] text-[var(--accent)] hover:underline"
                  >
                    Reset
                  </button>
                )}
              </div>

              <ul
                className="flex flex-wrap gap-2"
                aria-label={`${wing.name} core technical stack`}
              >
                {wing.technologies.map((tech) => {
                  const isSelected = selectedTech === tech;
                  return (
                    <li key={tech}>
                      <button
                        type="button"
                        onClick={() => setSelectedTech(isSelected ? null : tech)}
                        className={`text-xs font-[var(--font-mono)] px-3 py-1.5 rounded-[var(--radius-sm)] border transition-all duration-200 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${
                          isSelected
                            ? "bg-[var(--accent)] text-white border-[var(--accent)] shadow-sm scale-105"
                            : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent)] hover:bg-[var(--bg-card-hover)] border-[var(--border)] bg-[var(--bg-card)]"
                        }`}
                      >
                        {tech}
                      </button>
                    </li>
                  );
                })}
              </ul>

              {selectedTech && (
                <div className="mt-3 p-3 rounded-[var(--radius-sm)] bg-[var(--bg-page)] border border-[var(--border)] text-xs font-[var(--font-mono)] text-[var(--text-secondary)]">
                  Active stack filter: <span className="font-semibold text-[var(--accent)]">{selectedTech}</span> utilized across {wing.name} projects.
                </div>
              )}
            </div>

            {/* Typical projects */}
            <div>
              <div className="text-xs font-[var(--font-mono)] text-[var(--text-secondary)] mb-3 flex items-center gap-1.5">
                <ArrowUpRight size={14} className="text-[var(--accent)]" aria-hidden="true" />
                <span>Representative projects</span>
              </div>

              <ul
                className="space-y-2.5 text-xs text-[var(--text-secondary)]"
                aria-label={`${wing.name} typical projects`}
              >
                {wing.projects.map((proj) => (
                  <li
                    key={proj}
                    className="p-3 bg-[var(--bg-card)] border border-[var(--border)] hover:border-[var(--accent)] rounded-[var(--radius-sm)] shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-hover)] transition-all duration-200 flex items-start gap-2.5 group cursor-default"
                  >
                    <span
                      className="text-[var(--accent)] font-bold select-none mt-0.5 shrink-0 group-hover:translate-x-0.5 transition-transform duration-200"
                      aria-hidden="true"
                    >
                      →
                    </span>
                    <span className="text-[var(--text-primary)] group-hover:text-[var(--accent-text)] transition-colors duration-200 leading-relaxed font-[var(--font-body)] font-medium">
                      {proj}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
