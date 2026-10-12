import React from "react";
import { WingIcon } from "@/src/components/WingIcon";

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
  head: WingHead;
  focusAreas: WingFocusArea[];
  technologies: string[];
  projects: string[];
}

export interface WingCardProps {
  wing: WingData;
  index: number;
}

/**
 * WingCard — Editorial asymmetric wing presentation section.
 * Adheres strictly to CLAUDE.md design system:
 * - 24ch label column + wide content column.
 * - 1px border-border dividers without box shadows or generic cards.
 * - Color tokens: bg-surface, border-border, text-ink, text-muted, text-accent, bg-accent-dim.
 * - Sentence case headings, no emoji, no gradients.
 */
export function WingCard({ wing, index }: WingCardProps) {
  const indexFormatted = String(index).padStart(2, "0");

  return (
    <section
      id={wing.id}
      aria-labelledby={`wing-${wing.id}-title`}
      className="scroll-mt-24 py-16 lg:py-20 first:pt-10 last:pb-16"
    >
      <div className="flex flex-col lg:flex-row gap-x-14 gap-y-10">
        {/* Asymmetric label & leadership column */}
        <div className="w-full lg:w-[var(--label-col)] shrink-0 flex flex-col justify-between gap-6">
          <div>
            <div className="flex items-center gap-2.5 mb-3">
              <span className="p-1 border border-border bg-surface text-accent rounded-[var(--radius-control)] inline-flex items-center justify-center">
                <WingIcon id={wing.id} className="w-3.5 h-3.5" />
              </span>
              <span className="font-mono text-xs text-accent">
                {indexFormatted}
              </span>
              <span className="font-mono text-xs text-muted">
                / specialist wing
              </span>
            </div>

            <h2
              id={`wing-${wing.id}-title`}
              className="font-display text-ink text-3xl lg:text-4xl leading-[1.15] mb-3"
            >
              {wing.name}
            </h2>

            {wing.tagline && (
              <p className="text-sm text-muted leading-relaxed font-body">
                {wing.tagline}
              </p>
            )}
          </div>

          {/* Wing leadership panel */}
          <div className="border border-border bg-surface p-4 rounded-[var(--radius-panel)]">
            <div className="flex items-center justify-between gap-2 pb-2.5 mb-2.5 border-b border-border">
              <span className="text-xs font-mono text-muted">
                Wing leadership
              </span>
              {wing.head.confirmed ? (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-accent border border-accent/40 bg-accent-dim/40 px-2 py-0.5 rounded-[var(--radius-control)]">
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-accent"
                    aria-hidden="true"
                  />
                  Confirmed
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-muted border border-border px-2 py-0.5 rounded-[var(--radius-control)]">
                  <span
                    className="w-1.5 h-1.5 rounded-full border border-muted"
                    aria-hidden="true"
                  />
                  TBA
                </span>
              )}
            </div>

            <div className="text-sm font-medium text-ink mb-0.5">
              {wing.head.name}
            </div>
            <div className="text-xs text-muted mb-2 font-body">
              {wing.head.role}
            </div>
            <p className="text-xs text-muted leading-relaxed font-body">
              {wing.head.note}
            </p>
          </div>
        </div>

        {/* Wide content column */}
        <div className="flex-1 min-w-0 space-y-10">
          {/* Mission overview */}
          <div>
            <div className="text-xs font-mono text-muted mb-2">
              Mission overview
            </div>
            <p className="text-ink text-lg sm:text-xl font-normal leading-relaxed max-w-[var(--measure)] font-body">
              {wing.mission}
            </p>
          </div>

          {/* Core domain focus areas — cohesive architectural grid */}
          <div>
            <div className="text-xs font-mono text-muted mb-3">
              Core domain focus areas
            </div>
            <div className="border border-border rounded-[var(--radius-panel)] overflow-hidden bg-surface/20 divide-y divide-border">
              {/* Row 1 */}
              <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-border">
                {wing.focusAreas.slice(0, 2).map((area, areaIdx) => (
                  <div
                    key={area.title}
                    className="p-5 hover:bg-surface/50 transition-colors duration-[var(--dur-fast)] group"
                  >
                    <div className="flex items-baseline gap-2 mb-1.5">
                      <span className="font-mono text-xs text-accent select-none">
                        {`0${areaIdx + 1}`}
                      </span>
                      <h3 className="text-sm font-medium text-ink group-hover:text-accent transition-colors duration-[var(--dur-fast)]">
                        {area.title}
                      </h3>
                    </div>
                    <p className="text-xs text-muted leading-relaxed pl-5 font-body">
                      {area.description}
                    </p>
                  </div>
                ))}
              </div>

              {/* Row 2 */}
              <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-border">
                {wing.focusAreas.slice(2, 4).map((area, areaIdx) => (
                  <div
                    key={area.title}
                    className="p-5 hover:bg-surface/50 transition-colors duration-[var(--dur-fast)] group"
                  >
                    <div className="flex items-baseline gap-2 mb-1.5">
                      <span className="font-mono text-xs text-accent select-none">
                        {`0${areaIdx + 3}`}
                      </span>
                      <h3 className="text-sm font-medium text-ink group-hover:text-accent transition-colors duration-[var(--dur-fast)]">
                        {area.title}
                      </h3>
                    </div>
                    <p className="text-xs text-muted leading-relaxed pl-5 font-body">
                      {area.description}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Technical specification & representative projects */}
          <div className="pt-6 border-t border-border grid grid-cols-1 sm:grid-cols-2 gap-8">
            <div>
              <div className="text-xs font-mono text-muted mb-3">
                Core technical stacks
              </div>
              <ul
                className="flex flex-wrap gap-1.5"
                aria-label={`${wing.name} core technical stack`}
              >
                {wing.technologies.map((tech) => (
                  <li
                    key={tech}
                    className="text-xs font-mono text-muted hover:text-ink hover:border-accent/60 border border-border bg-surface px-2.5 py-1 rounded-[var(--radius-control)] transition-colors duration-[var(--dur-fast)]"
                  >
                    {tech}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <div className="text-xs font-mono text-muted mb-3">
                Typical projects
              </div>
              <ul
                className="space-y-2 text-xs text-muted"
                aria-label={`${wing.name} typical projects`}
              >
                {wing.projects.map((proj) => (
                  <li key={proj} className="flex items-start gap-2 group">
                    <span
                      className="text-accent select-none mt-0.5 shrink-0"
                      aria-hidden="true"
                    >
                      —
                    </span>
                    <span className="text-ink/90 group-hover:text-accent transition-colors duration-[var(--dur-fast)] leading-relaxed font-body">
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
