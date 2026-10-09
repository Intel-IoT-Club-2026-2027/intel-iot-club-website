"use client";

import React, { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";

interface Stage {
  number: number;
  title: string;
  description: string;
}

const STAGES: Stage[] = [
  {
    number: 1,
    title: "Fundamentals",
    description: "Guided tasks in your wing's domain. You learn the tools, the codebase, and how the club works.",
  },
  {
    number: 2,
    title: "Contribution",
    description: "Join a real project with a named owner. You build alongside experienced members and start shipping.",
  },
  {
    number: 3,
    title: "Ownership",
    description: "Lead a feature or a module. You make the decisions, you unblock your teammates.",
  },
  {
    number: 4,
    title: "Ship",
    description: "Your work is running in a real system. It handles real users, real edge cases, real constraints.",
  },
];

interface StageItemProps {
  stage: Stage;
  isVisible: boolean;
  reducedMotion: boolean;
}

function StageItem({ stage, isVisible, reducedMotion }: StageItemProps) {
  const active = reducedMotion || isVisible;

  return (
    <div
      className={[
        "relative pl-8 pb-8 last:pb-0",
        "transition-opacity",
        active ? "opacity-100" : "opacity-40",
        !reducedMotion ? "duration-[400ms]" : "",
      ].join(" ")}
      style={{ transitionTimingFunction: "var(--ease-out)" }}
    >
      {/* Vertical spine */}
      <span
        aria-hidden="true"
        className={[
          "absolute left-0 top-0 bottom-0 w-px",
          "last:hidden",
          "transition-colors",
          active ? "bg-accent" : "bg-border",
          !reducedMotion ? "duration-[400ms]" : "",
        ].join(" ")}
        style={{ transitionTimingFunction: "var(--ease-out)" }}
      />

      {/* Stage number dot */}
      <span
        aria-hidden="true"
        className={[
          "absolute left-0 top-1 w-5 h-5 -translate-x-1/2 rounded-full",
          "flex items-center justify-center",
          "text-[10px] font-medium leading-none border",
          "transition-colors",
          active
            ? "bg-accent text-bg border-accent"
            : "bg-surface text-muted border-border",
          !reducedMotion ? "duration-[400ms]" : "",
        ].join(" ")}
        style={{ transitionTimingFunction: "var(--ease-out)" }}
      >
        {stage.number}
      </span>

      <div className="ml-2">
        <h3 className="text-base font-medium text-ink leading-snug mb-1">
          Stage {stage.number}: {stage.title}
        </h3>
        <p className="text-sm text-muted leading-relaxed max-w-[var(--measure)]">
          {stage.description}
        </p>
      </div>
    </div>
  );
}

/*
 * StageList — vertical ordered list with a scroll-driven fill.
 * Uses IntersectionObserver to activate each stage when it enters the viewport.
 * Reduced motion: all stages shown in completed state immediately.
 */
export function StageList() {
  const prefersReduced = useReducedMotion();
  const [visibleSet, setVisibleSet] = useState<Set<number>>(
    prefersReduced ? new Set(STAGES.map((s) => s.number)) : new Set()
  );
  const refs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    if (prefersReduced) {
      setVisibleSet(new Set(STAGES.map((s) => s.number)));
      return;
    }

    const observers: IntersectionObserver[] = [];

    STAGES.forEach((stage, i) => {
      const el = refs.current[i];
      if (!el) return;

      const observer = new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setVisibleSet((prev) => new Set([...prev, stage.number]));
          }
        },
        { threshold: 0.4 }
      );
      observer.observe(el);
      observers.push(observer);
    });

    return () => observers.forEach((obs) => obs.disconnect());
  }, [prefersReduced]);

  return (
    <ol
      aria-label="Trainee programme stages"
      className="list-none pl-4 mt-6 space-y-0"
    >
      {STAGES.map((stage, i) => (
        <li
          key={stage.number}
          ref={(el) => {
            refs.current[i] = el;
          }}
        >
          <StageItem
            stage={stage}
            isVisible={visibleSet.has(stage.number)}
            reducedMotion={prefersReduced ?? false}
          />
        </li>
      ))}
    </ol>
  );
}
