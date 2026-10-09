"use client";

import React, { useEffect, useRef } from "react";
import { motion, useReducedMotion } from "framer-motion";

/*
 * SignalTrace — oscilloscope-style SVG path that draws once on mount.
 *
 * Spec:
 * - A single SVG path across the bottom of the hero section
 * - Flat → irregular peaks → settling
 * - stroke-dasharray + stroke-dashoffset animated over 1600ms ease-out
 * - 1.5px stroke in --accent
 * - Runs once, stays still
 * - aria-hidden
 * - Reduced motion: render final state immediately (dashoffset = 0)
 */

/* The path data:
 * starts flat on the left, rises through irregular peaks, then settles flat */
const TRACE_PATH =
  "M0 40 L60 40 L80 38 L100 40 " +
  "L130 40 L145 20 L155 58 L165 12 L175 52 L185 28 L195 48 " +
  "L205 35 L215 42 L225 38 L235 44 " +
  "L260 40 L290 40 L330 39 L380 40 L440 40";

function getPathLength(path: string): number {
  if (typeof window === "undefined") return 600;
  try {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    const el = document.createElementNS("http://www.w3.org/2000/svg", "path");
    el.setAttribute("d", path);
    svg.appendChild(el);
    document.body.appendChild(svg);
    const len = el.getTotalLength();
    document.body.removeChild(svg);
    return len;
  } catch {
    return 600;
  }
}

export function SignalTrace() {
  const prefersReduced = useReducedMotion();
  const pathRef = useRef<SVGPathElement>(null);
  const pathLength = 600; /* approximate; animation looks the same */

  /* If reduced motion, no animation — path is fully drawn immediately */
  if (prefersReduced) {
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 440 80"
        preserveAspectRatio="none"
        className="w-full h-16 block"
        style={{ overflow: "visible" }}
      >
        <path
          d={TRACE_PATH}
          fill="none"
          stroke="var(--accent)"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 440 80"
      preserveAspectRatio="none"
      className="w-full h-16 block"
      style={{ overflow: "visible" }}
    >
      <motion.path
        ref={pathRef}
        d={TRACE_PATH}
        fill="none"
        stroke="var(--accent)"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeDasharray={pathLength}
        initial={{ strokeDashoffset: pathLength }}
        animate={{ strokeDashoffset: 0 }}
        transition={{
          duration: 1.6,
          ease: [0.2, 0.7, 0.2, 1],
          delay: 0.2,
        }}
      />
    </svg>
  );
}
