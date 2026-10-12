"use client";

import React, { useEffect, useState } from "react";
import { WingIcon } from "@/src/components/WingIcon";

export interface WingNavTarget {
  id: string;
  name: string;
}

export interface WingSideNavProps {
  wings: WingNavTarget[];
}

/**
 * WingSideNav — Floating side dock pinned to the right edge of the viewport.
 * Provides quick one-click smooth scrolling to each specialist wing and tracks the active wing.
 * Strictly uses CLAUDE.md design tokens (bg-surface, border-border, text-accent, text-muted, text-ink).
 */
export function WingSideNav({ wings }: WingSideNavProps) {
  const [activeId, setActiveId] = useState<string>(() => {
    if (typeof window !== "undefined" && window.location.hash) {
      const hashId = window.location.hash.replace("#", "");
      if (wings.some((w) => w.id === hashId)) {
        return hashId;
      }
    }
    return wings[0]?.id || "";
  });

  useEffect(() => {
    const handleHashChange = () => {
      const hashId = window.location.hash.replace("#", "");
      if (wings.some((w) => w.id === hashId)) {
        setActiveId(hashId);
      }
    };

    window.addEventListener("hashchange", handleHashChange);

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        });
      },
      {
        rootMargin: "-20% 0px -50% 0px",
        threshold: 0.1,
      }
    );

    wings.forEach((wing) => {
      const el = document.getElementById(wing.id);
      if (el) observer.observe(el);
    });

    return () => {
      window.removeEventListener("hashchange", handleHashChange);
      observer.disconnect();
    };
  }, [wings]);

  const scrollToWing = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;

    const prefersReduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    el.scrollIntoView({
      behavior: prefersReduced ? "auto" : "smooth",
      block: "start",
    });

    window.history.pushState(null, "", `#${id}`);
    setActiveId(id);
  };

  return (
    <aside
      aria-label="Wing navigation side dock"
      className="fixed right-3 sm:right-6 top-1/2 -translate-y-1/2 z-40"
    >
      <div className="bg-surface border border-border rounded-[var(--radius-panel)] p-1.5 flex flex-col gap-1.5">
        {wings.map((wing, i) => {
          const isActive = activeId === wing.id;
          const indexFormatted = String(i + 1).padStart(2, "0");

          return (
            <button
              key={wing.id}
              type="button"
              onClick={() => scrollToWing(wing.id)}
              aria-label={`Jump to ${wing.name}`}
              aria-current={isActive ? "true" : undefined}
              className={[
                "w-9 h-9 sm:w-10 sm:h-10 flex items-center justify-center rounded-[var(--radius-control)] relative group cursor-pointer",
                "transition-all duration-[var(--dur-fast)]",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                isActive
                  ? "bg-accent-dim text-accent border border-accent/40"
                  : "text-muted hover:text-ink hover:bg-surface/80 border border-transparent",
              ].join(" ")}
            >
              <WingIcon id={wing.id} className="w-4 h-4 sm:w-4.5 sm:h-4.5" />

              {/* Flyout tooltip label */}
              <span
                role="tooltip"
                className={[
                  "absolute right-full mr-2.5 top-1/2 -translate-y-1/2 pointer-events-none",
                  "px-2.5 py-1 text-xs font-mono bg-surface border border-border text-ink rounded-[var(--radius-control)]",
                  "whitespace-nowrap transition-opacity duration-[var(--dur-fast)]",
                  "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100",
                ].join(" ")}
              >
                <span className="text-accent mr-1.5">{indexFormatted}</span>
                <span>{wing.name}</span>
              </span>
            </button>
          );
        })}
      </div>
    </aside>
  );
}
