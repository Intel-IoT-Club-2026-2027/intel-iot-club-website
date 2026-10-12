import React from "react";

export interface WingIconProps {
  id: string;
  className?: string;
}

/**
 * WingIcon — Minimalist vector SVG icons representing each club wing.
 * Adheres strictly to CLAUDE.md: pure stroke geometry, zero emoji, zero gradients.
 */
export function WingIcon({ id, className = "w-4 h-4" }: WingIconProps) {
  if (id === "ai-software") {
    /* Neural computation graph / distributed nodes */
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <circle cx="12" cy="5" r="2.5" />
        <circle cx="5" cy="18" r="2.5" />
        <circle cx="19" cy="18" r="2.5" />
        <line x1="12" y1="7.5" x2="5" y2="15.5" />
        <line x1="12" y1="7.5" x2="19" y2="15.5" />
        <line x1="7.5" y1="18" x2="16.5" y2="18" />
      </svg>
    );
  }

  if (id === "physical-ai") {
    /* Microcontroller / silicon hardware & robotics chip */
    return (
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className={className}
        aria-hidden="true"
      >
        <rect x="5" y="5" width="14" height="14" rx="2" />
        <rect x="9" y="9" width="6" height="6" />
        <line x1="9" y1="1" x2="9" y2="5" />
        <line x1="15" y1="1" x2="15" y2="5" />
        <line x1="9" y1="19" x2="9" y2="23" />
        <line x1="15" y1="19" x2="15" y2="23" />
        <line x1="1" y1="9" x2="5" y2="9" />
        <line x1="1" y1="15" x2="5" y2="15" />
        <line x1="19" y1="9" x2="23" y2="9" />
        <line x1="19" y1="15" x2="23" y2="15" />
      </svg>
    );
  }

  /* pr: Signal broadcast waves / radar aperture / community telemetry */
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <circle cx="12" cy="12" r="2.5" />
      <path d="M16.24 7.76a6 6 0 0 1 0 8.49" />
      <path d="M7.76 16.24a6 6 0 0 1 0-8.49" />
      <path d="M19.07 4.93a10 10 0 0 1 0 14.14" />
      <path d="M4.93 19.07a10 10 0 0 1 0-14.14" />
    </svg>
  );
}
