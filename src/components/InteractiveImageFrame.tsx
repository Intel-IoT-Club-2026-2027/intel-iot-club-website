"use client";

import React, { useState, useRef } from "react";
import { useReducedMotion } from "@/src/hooks/useReducedMotion";

export interface InteractiveImageFrameProps {
  children: React.ReactNode;
  /** Optional static overlay (badges/captions) positioned above the parallax media layer. */
  overlay?: React.ReactNode;
  className?: string;
  /** Maximum tilt angle in degrees (default 6deg for cards, lower for wide banners). */
  maxTilt?: number;
  /** Maximum inner image parallax shift in pixels (default 10px). */
  maxPan?: number;
  /** Scale applied to the inner content on hover (default 1.07). */
  hoverScale?: number;
  /** Optional click handler if the image triggers an action. */
  onClick?: () => void;
}

/**
 * Interactive sculpted image container with smooth organic corners, zero-whitespace
 * framing, and cursor-reactive 3D tilt, inner parallax pan, and specular sheen.
 */
export function InteractiveImageFrame({
  children,
  overlay,
  className = "",
  maxTilt = 6,
  maxPan = 10,
  hoverScale = 1.07,
  onClick,
}: InteractiveImageFrameProps) {
  const prefersReduced = useReducedMotion();
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [state, setState] = useState({
    active: false,
    tiltX: 0,
    tiltY: 0,
    panX: 0,
    panY: 0,
    glowX: 50,
    glowY: 50,
  });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReduced || e.pointerType === "touch") return;
    const el = containerRef.current;
    if (!el) return;

    const rect = el.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return;

    // Normalized coordinates in [-0.5, 0.5] centered in the frame
    const normX = (e.clientX - rect.left) / rect.width - 0.5;
    const normY = (e.clientY - rect.top) / rect.height - 0.5;

    setState({
      active: true,
      tiltX: -normY * maxTilt * 2,
      tiltY: normX * maxTilt * 2,
      panX: -normX * maxPan * 2,
      panY: -normY * maxPan * 2,
      glowX: (normX + 0.5) * 100,
      glowY: (normY + 0.5) * 100,
    });
  };

  const handlePointerLeave = () => {
    setState({
      active: false,
      tiltX: 0,
      tiltY: 0,
      panX: 0,
      panY: 0,
      glowX: 50,
      glowY: 50,
    });
  };

  const outerTransform =
    !prefersReduced && state.active
      ? `perspective(900px) rotateX(${state.tiltX.toFixed(2)}deg) rotateY(${state.tiltY.toFixed(2)}deg) translateY(-2px)`
      : "perspective(900px) rotateX(0deg) rotateY(0deg) translateY(0px)";

  const innerTransform =
    !prefersReduced && state.active
      ? `scale(${hoverScale}) translate3d(${state.panX.toFixed(2)}px, ${state.panY.toFixed(2)}px, 0)`
      : "scale(1) translate3d(0px, 0px, 0)";

  return (
    <div
      ref={containerRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onClick={onClick}
      className={[
        "group/frame relative overflow-hidden",
        "rounded-tl-[26px] rounded-tr-[14px] rounded-br-[26px] rounded-bl-[14px]",
        "hover:rounded-[22px] transition-[border-radius,box-shadow,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
        "ring-1 ring-inset ring-slate-900/10 hover:ring-[var(--accent)]/40",
        "shadow-[0_6px_20px_-6px_rgba(15,23,42,0.12)] hover:shadow-[0_18px_36px_-10px_rgba(14,116,144,0.28)]",
        "motion-reduce:transition-none motion-reduce:transform-none",
        className,
      ].join(" ")}
      style={{
        transform: outerTransform,
        willChange: prefersReduced ? "auto" : "transform",
      }}
    >
      {/* Parallax & zoom inner media layer */}
      <div
        className="relative w-full h-full transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none motion-reduce:transform-none"
        style={{
          transform: innerTransform,
          willChange: prefersReduced ? "auto" : "transform",
        }}
      >
        {children}
      </div>

      {/* Soft bottom vignette so edges look polished without hard borders */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/30 via-transparent to-transparent opacity-70 group-hover/frame:opacity-45 transition-opacity duration-500"
      />

      {/* Dynamic pointer-following specular glass sheen */}
      {!prefersReduced && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: state.active ? 1 : 0,
            background: `radial-gradient(circle 180px at ${state.glowX}% ${state.glowY}%, rgba(255, 255, 255, 0.24), transparent 70%)`,
          }}
        />
      )}

      {/* Optional crisp overlay above media & sheen */}
      {overlay}
    </div>
  );
}
