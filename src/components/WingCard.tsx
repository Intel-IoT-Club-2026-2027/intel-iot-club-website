"use client";

import React from "react";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { Camera } from "lucide-react";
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
  image?: string | null;
  head: WingHead;
  focusAreas: WingFocusArea[];
  technologies: string[];
  projects: string[];
}

export interface WingCardProps {
  wing: WingData;
  index: number;
}

export function WingCard({ wing, index }: WingCardProps) {
  const indexFormatted = String(index).padStart(2, "0");
  const shouldReduceMotion = useReducedMotion();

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
        <div className="w-full lg:w-[var(--label-col)] shrink-0 flex flex-col justify-between gap-6">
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

          {/* Wing leadership card */}
          <motion.div
            whileHover={shouldReduceMotion ? undefined : { y: -2 }}
            transition={{ duration: 0.2 }}
            className="bg-[var(--bg-card)] border border-[var(--border)] hover:border-[var(--accent)] rounded-[var(--radius-md)] shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-hover)] p-6 transition-[var(--transition)]"
          >
            <div className="flex items-center justify-between gap-2 pb-3 mb-3 border-b border-[var(--border)]">
              <span className="text-xs font-[var(--font-mono)] text-[var(--text-secondary)]">
                Wing leadership
              </span>
              {wing.head.confirmed ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-medium bg-[var(--accent-light)] text-[var(--accent-dark)] px-2.5 py-0.5 rounded-[var(--radius-full)]">
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]"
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

            <div className="text-base font-semibold text-[var(--text-primary)] font-[var(--font-heading)] mb-0.5">
              {wing.head.name}
            </div>
            <div className="text-xs text-[var(--text-secondary)] mb-2 font-[var(--font-body)]">
              {wing.head.role}
            </div>
            <p className="text-[13px] text-[var(--text-secondary)] leading-relaxed font-[var(--font-body)]">
              {wing.head.note}
            </p>
          </motion.div>
        </div>

        {/* Wide content column */}
        <div className="flex-1 min-w-0 space-y-8">
          {/* Image placeholder slot */}
          <div className="relative w-full h-[200px] rounded-[var(--radius-md)] overflow-hidden border border-[var(--border)] bg-[linear-gradient(135deg,#F1F5F9,#E2E8F0)] flex items-center justify-center">
            {wing.image ? (
              <Image
                src={wing.image}
                alt={wing.name}
                fill
                className="object-cover"
              />
            ) : (
              <Camera
                size={24}
                className="text-[var(--text-muted)]"
                aria-hidden="true"
              />
            )}
          </div>

          {/* Mission overview */}
          <div>
            <div className="text-xs font-[var(--font-mono)] text-[var(--text-secondary)] mb-2">
              Mission overview
            </div>
            <p className="text-[var(--text-primary)] text-[18px] leading-[28px] font-normal max-w-[var(--measure)] font-[var(--font-body)]">
              {wing.mission}
            </p>
          </div>

          {/* Core domain focus areas — cards with left cyan border accent */}
          <div>
            <div className="text-xs font-[var(--font-mono)] text-[var(--text-secondary)] mb-3">
              Core domain focus areas
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {wing.focusAreas.map((area, areaIdx) => (
                <motion.div
                  key={area.title}
                  whileHover={shouldReduceMotion ? undefined : { y: -2 }}
                  transition={{ duration: 0.2 }}
                  className="bg-[var(--bg-card)] border border-[var(--border)] border-l-[3px] border-l-[var(--accent)] hover:border-[var(--accent)] rounded-[var(--radius-md)] shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-hover)] p-6 transition-[var(--transition)] group"
                >
                  <div className="flex items-baseline gap-2 mb-2">
                    <span className="font-[var(--font-mono)] text-xs text-[var(--accent)] select-none">
                      {`0${areaIdx + 1}`}
                    </span>
                    <h3 className="text-[16px] font-semibold font-[var(--font-heading)] text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors duration-200">
                      {area.title}
                    </h3>
                  </div>
                  <p className="text-[13px] text-[var(--text-secondary)] leading-[20px] font-[var(--font-body)]">
                    {area.description}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>

          {/* Technical specification & representative projects */}
          <div className="pt-6 border-t border-[var(--border)] grid grid-cols-1 sm:grid-cols-2 gap-8">
            <div>
              <div className="text-xs font-[var(--font-mono)] text-[var(--text-secondary)] mb-3">
                Core technical stacks
              </div>
              <ul
                className="flex flex-wrap gap-1.5"
                aria-label={`${wing.name} core technical stack`}
              >
                {wing.technologies.map((tech) => (
                  <li
                    key={tech}
                    className="text-xs font-[var(--font-mono)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent)] border border-[var(--border)] bg-[var(--bg-card)] px-2.5 py-1 rounded-[var(--radius-sm)] transition-colors duration-200"
                  >
                    {tech}
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <div className="text-xs font-[var(--font-mono)] text-[var(--text-secondary)] mb-3">
                Typical projects
              </div>
              <ul
                className="space-y-2 text-xs text-[var(--text-secondary)]"
                aria-label={`${wing.name} typical projects`}
              >
                {wing.projects.map((proj) => (
                  <li key={proj} className="flex items-start gap-2 group">
                    <span
                      className="text-[var(--accent)] select-none mt-0.5 shrink-0"
                      aria-hidden="true"
                    >
                      —
                    </span>
                    <span className="text-[var(--text-primary)] group-hover:text-[var(--accent)] transition-colors duration-200 leading-relaxed font-[var(--font-body)]">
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
