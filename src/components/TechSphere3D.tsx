"use client";

import React, { useEffect, useRef, useState, useMemo } from "react";
import { useReducedMotion } from "@/src/hooks/useReducedMotion";

export interface TechTag {
  id: string;
  name: string;
  category: "Intel" | "Embedded" | "AI/ML" | "Protocols" | "Hardware" | "Domains";
  highlight?: boolean;
}

const DEFAULT_TAGS: TechTag[] = [
  { id: "embedded", name: "Embedded Systems", category: "Embedded", highlight: true },
  { id: "rpi", name: "Raspberry Pi", category: "Embedded" },
  { id: "esp32", name: "ESP32", category: "Embedded" },
  { id: "drone", name: "Drone Technology", category: "Hardware", highlight: true },
  { id: "industry4", name: "Industry 4.0", category: "Domains" },
  { id: "ml", name: "Machine Learning", category: "AI/ML", highlight: true },
  { id: "research", name: "Research", category: "Domains" },
  { id: "health", name: "Healthcare IoT", category: "Domains" },
  { id: "agri", name: "Smart Agriculture", category: "Domains" },
  { id: "ai", name: "AI", category: "AI/ML", highlight: true },
  { id: "oneapi", name: "Intel oneAPI", category: "Intel", highlight: true },
  { id: "openvino", name: "OpenVINO Toolkit", category: "Intel", highlight: true },
  { id: "tinyml", name: "Edge AI & TinyML", category: "AI/ML", highlight: true },
  { id: "freertos", name: "FreeRTOS Kernel", category: "Embedded" },
  { id: "robotics", name: "Autonomous Robotics", category: "Hardware" },
  { id: "lora", name: "LoRaWAN Mesh", category: "Protocols" },
  { id: "cv", name: "Computer Vision", category: "AI/ML" },
  { id: "dsp", name: "Digital Signal Processing", category: "AI/ML" },
];

interface Point3D {
  x: number;
  y: number;
  z: number;
  tag: TechTag;
}

interface PillLayout {
  x: number;
  y: number;
  width: number;
  height: number;
  z: number;
  tag: TechTag;
}

/**
 * Resolve 2D bounding-box collisions between projected pills so labels never
 * overlap on desktop or mobile viewports while staying inside the canvas.
 */
function resolvePillCollisions(
  xs: number[],
  ys: number[],
  widths: number[],
  heights: number[],
  targetXs: number[],
  targetYs: number[],
  canvasWidth: number,
  canvasHeight: number,
  gapX: number,
  gapY: number,
  marginX: number,
  marginY: number,
  iterations: number,
  springStrength: number
) {
  const n = xs.length;
  const clampPoint = (idx: number) => {
    const minX = widths[idx] / 2 + marginX;
    const maxX = Math.max(minX, canvasWidth - widths[idx] / 2 - marginX);
    const minY = heights[idx] / 2 + marginY;
    const maxY = Math.max(minY, canvasHeight - heights[idx] / 2 - marginY);
    if (xs[idx] < minX) xs[idx] = minX;
    else if (xs[idx] > maxX) xs[idx] = maxX;
    if (ys[idx] < minY) ys[idx] = minY;
    else if (ys[idx] > maxY) ys[idx] = maxY;
  };

  for (let iter = 0; iter < iterations; iter++) {
    if (springStrength > 0) {
      for (let i = 0; i < n; i++) {
        xs[i] += (targetXs[i] - xs[i]) * springStrength;
        ys[i] += (targetYs[i] - ys[i]) * springStrength;
      }
    }

    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        const minSepX = (widths[i] + widths[j]) / 2 + gapX;
        const minSepY = (heights[i] + heights[j]) / 2 + gapY;

        const dx = xs[j] - xs[i];
        const dy = ys[j] - ys[i];
        const ox = minSepX - Math.abs(dx);
        const oy = minSepY - Math.abs(dy);

        if (ox > 0 && oy > 0) {
          // Prefer vertical separation for wide horizontal pills to minimize drift
          if (oy / minSepY <= ox / minSepX) {
            const sign = dy === 0 ? (i % 2 === 0 ? 1 : -1) : Math.sign(dy);
            const push = (oy * 0.52) * sign;
            ys[i] -= push;
            ys[j] += push;
          } else {
            const sign = dx === 0 ? (i % 2 === 0 ? 1 : -1) : Math.sign(dx);
            const push = (ox * 0.52) * sign;
            xs[i] -= push;
            xs[j] += push;
          }
          clampPoint(i);
          clampPoint(j);
        }
      }
    }

    for (let i = 0; i < n; i++) {
      clampPoint(i);
    }
  }
}

export function TechSphere3D({ tags = DEFAULT_TAGS }: { tags?: TechTag[] }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const shouldReduceMotion = useReducedMotion();
  const [activeTag, setActiveTag] = useState<TechTag | null>(null);

  // Fibonacci sphere 3D distribution
  const initialPoints: Point3D[] = useMemo(() => {
    const pts: Point3D[] = [];
    const n = tags.length;
    const phi = Math.PI * (3 - Math.sqrt(5)); // Golden angle

    for (let i = 0; i < n; i++) {
      const y = 1 - (i / (n - 1)) * 2; // y goes from 1 to -1
      const radiusAtY = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = phi * i;

      const x = Math.cos(theta) * radiusAtY;
      const z = Math.sin(theta) * radiusAtY;

      pts.push({ x, y, z, tag: tags[i] });
    }
    return pts;
  }, [tags]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let width = container.clientWidth || 500;
    let height = container.clientHeight || 460;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;

    // Clone points for live rotation
    const points = initialPoints.map((p) => ({ ...p }));
    const n = points.length;
    const smoothXs = new Array<number>(n).fill(width / 2);
    const smoothYs = new Array<number>(n).fill(height / 2);
    let hasInitializedLayout = false;
    let latestLayouts: PillLayout[] = [];

    // Mouse velocity & rotational physics
    let mouseX = 0;
    let mouseY = 0;
    let targetSpeedX = 0.0012;
    let targetSpeedY = 0.0018;
    let speedX = 0.0012;
    let speedY = 0.0018;
    let isHovered = false;
    let tappedTagId: string | null = null;

    const handleResize = () => {
      if (!container || !canvas) return;
      width = container.clientWidth || 500;
      height = container.clientHeight || 460;
      const currentDpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(width * currentDpr);
      canvas.height = Math.round(height * currentDpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
    };

    window.addEventListener("resize", handleResize);
    const resizeObserver = new ResizeObserver(() => {
      handleResize();
    });
    resizeObserver.observe(container);

    const onPointerMove = (e: PointerEvent) => {
      // Never call preventDefault() so vertical mobile touch swipes scroll freely
      if (e.pointerType === "touch") return;

      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left - width / 2;
      const y = e.clientY - rect.top - height / 2;
      mouseX = x;
      mouseY = y;
      isHovered = true;

      // Smooth, gentle rotational velocity proportional to mouse offset with fluid damping
      targetSpeedY = (x / width) * 0.0085;
      targetSpeedX = -(y / height) * 0.0085;
    };

    const onPointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;

      // Hit-test front-to-back against resolved pill positions for mobile tap & click
      let tapped: TechTag | null = null;
      for (let i = latestLayouts.length - 1; i >= 0; i--) {
        const pill = latestLayouts[i];
        if (
          Math.abs(px - pill.x) <= pill.width / 2 + 4 &&
          Math.abs(py - pill.y) <= pill.height / 2 + 4
        ) {
          tapped = pill.tag;
          break;
        }
      }

      if (e.pointerType === "touch") {
        tappedTagId = tapped ? tapped.id : null;
        setActiveTag(tapped);
        // Gentle horizontal nudge on tap without locking vertical scroll
        const offsetX = px - width / 2;
        targetSpeedY = Math.max(-0.006, Math.min(0.006, (offsetX / width) * 0.008));
      } else if (tapped) {
        setActiveTag(tapped);
      }
    };

    const onPointerLeave = () => {
      isHovered = false;
      targetSpeedX = 0.0008;
      targetSpeedY = 0.0014;
      if (!tappedTagId) {
        setActiveTag(null);
      }
    };

    const onPointerCancel = () => {
      isHovered = false;
      targetSpeedX = 0.0008;
      targetSpeedY = 0.0014;
    };

    canvas.addEventListener("pointermove", onPointerMove, { passive: true });
    canvas.addEventListener("pointerdown", onPointerDown, { passive: true });
    canvas.addEventListener("pointerleave", onPointerLeave);
    canvas.addEventListener("pointercancel", onPointerCancel);

    // Main render loop
    const render = () => {
      const currentDpr = Math.min(window.devicePixelRatio || 1, 2);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.scale(currentDpr, currentDpr);

      // Buttery smooth inertial easing
      if (!shouldReduceMotion) {
        speedX += (targetSpeedX - speedX) * 0.055;
        speedY += (targetSpeedY - speedY) * 0.055;
      } else {
        speedX = 0;
        speedY = 0;
      }

      // Rotate points in 3D
      const cosX = Math.cos(speedX);
      const sinX = Math.sin(speedX);
      const cosY = Math.cos(speedY);
      const sinY = Math.sin(speedY);

      for (let i = 0; i < n; i++) {
        const p = points[i];

        // Rotate Y (horizontal movement)
        const x1 = p.x * cosY - p.z * sinY;
        const z1 = p.z * cosY + p.x * sinY;

        // Rotate X (vertical movement)
        const y2 = p.y * cosX - z1 * sinX;
        const z2 = z1 * cosX + p.y * sinX;

        p.x = x1;
        p.y = y2;
        p.z = z2;
      }

      const centerX = width / 2;
      const centerY = height / 2;
      const isCompact = width < 520;
      const radiusX = isCompact ? Math.max(76, width * 0.34) : Math.min(width, height) * 0.38;
      const radiusY = isCompact ? height * 0.4 : Math.min(width, height) * 0.38;

      const fontSize = isCompact ? 11 : 12;
      const pillHeight = isCompact ? 24 : 26;
      const pillPad = isCompact ? 18 : 24;
      const gapX = isCompact ? 8 : 12;
      const gapY = isCompact ? 8 : 10;
      const marginX = isCompact ? 10 : 14;
      const marginY = isCompact ? 14 : 16;

      // Measure pills & compute raw 3D projections in stable point-index order
      const targetXs = new Array<number>(n);
      const targetYs = new Array<number>(n);
      const workXs = new Array<number>(n);
      const workYs = new Array<number>(n);
      const pillWidths = new Array<number>(n);
      const pillHeights = new Array<number>(n).fill(pillHeight);

      for (let i = 0; i < n; i++) {
        const p = points[i];
        ctx.font = `${p.tag.highlight ? "600" : "500"} ${fontSize}px 'Inter', -apple-system, BlinkMacSystemFont, sans-serif`;
        const textWidth = ctx.measureText(p.tag.name).width;
        const pw = textWidth + pillPad;
        pillWidths[i] = pw;

        const rawX = centerX + p.x * radiusX;
        const rawY = centerY + p.y * radiusY;
        targetXs[i] = rawX;
        targetYs[i] = rawY;
        workXs[i] = rawX;
        workYs[i] = rawY;
      }

      // 1) Resolve target positions with gentle spring-back + repulsion
      resolvePillCollisions(
        workXs,
        workYs,
        pillWidths,
        pillHeights,
        targetXs,
        targetYs,
        width,
        height,
        gapX,
        gapY,
        marginX,
        marginY,
        14,
        0.12
      );
      // 2) Guarantee zero residual overlap
      resolvePillCollisions(
        workXs,
        workYs,
        pillWidths,
        pillHeights,
        targetXs,
        targetYs,
        width,
        height,
        gapX,
        gapY,
        marginX,
        marginY,
        8,
        0
      );

      if (!hasInitializedLayout || shouldReduceMotion) {
        for (let i = 0; i < n; i++) {
          smoothXs[i] = workXs[i];
          smoothYs[i] = workYs[i];
        }
        hasInitializedLayout = true;
      } else {
        for (let i = 0; i < n; i++) {
          smoothXs[i] += (workXs[i] - smoothXs[i]) * 0.32;
          smoothYs[i] += (workYs[i] - smoothYs[i]) * 0.32;
        }
        // Keep interpolated frame strictly non-overlapping as pills glide
        resolvePillCollisions(
          smoothXs,
          smoothYs,
          pillWidths,
          pillHeights,
          workXs,
          workYs,
          width,
          height,
          gapX,
          gapY,
          marginX,
          marginY,
          6,
          0
        );
      }

      // Sort indices back-to-front (painter's algorithm)
      const sortedIndices = Array.from({ length: n }, (_, idx) => idx).sort(
        (a, b) => points[a].z - points[b].z
      );

      let hoveredTagFound: TechTag | null = null;
      const frameLayouts: PillLayout[] = [];

      for (let k = 0; k < sortedIndices.length; k++) {
        const idx = sortedIndices[k];
        const p = points[idx];
        const screenX = smoothXs[idx];
        const screenY = smoothYs[idx];
        const pillWidth = pillWidths[idx];

        frameLayouts.push({
          x: screenX,
          y: screenY,
          width: pillWidth,
          height: pillHeight,
          z: p.z,
          tag: p.tag,
        });

        // Depth from 0 (deepest back, z = -1) to 1 (frontmost, z = +1)
        const depth = (p.z + 1) / 2;
        // Smooth opacity falloff creates authentic 3D depth
        const alpha = Math.max(0.24, Math.min(1.0, 0.28 + depth * 0.72));

        const text = p.tag.name;
        ctx.font = `${p.tag.highlight ? "600" : "500"} ${fontSize}px 'Inter', -apple-system, BlinkMacSystemFont, sans-serif`;

        const isMouseOver =
          isHovered &&
          Math.abs(mouseX + width / 2 - screenX) < pillWidth / 2 &&
          Math.abs(mouseY + height / 2 - screenY) < pillHeight / 2 &&
          p.z > -0.15; // Only front/mid facing pills can be hovered

        const isActive = isMouseOver || tappedTagId === p.tag.id;

        if (isMouseOver) {
          hoveredTagFound = p.tag;
        }

        // Draw pill card in 3D
        ctx.save();
        ctx.translate(screenX, screenY);

        const pillRadius = pillHeight / 2;
        const left = -pillWidth / 2;
        const top = -pillHeight / 2;

        // Elegant subtle shadow for foreground pills
        if (depth > 0.45 || isActive) {
          ctx.shadowColor = isActive
            ? "rgba(14, 116, 144, 0.3)"
            : "rgba(15, 23, 42, 0.06)";
          ctx.shadowBlur = isActive ? 14 : 6;
          ctx.shadowOffsetY = 2;
        }

        // Pill background
        ctx.beginPath();
        ctx.roundRect(left, top, pillWidth, pillHeight, pillRadius);

        if (isActive) {
          ctx.fillStyle = "#FFFFFF";
          ctx.fill();
          ctx.shadowColor = "transparent";
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = "#0E7490";
          ctx.stroke();
        } else {
          ctx.fillStyle = `rgba(255, 255, 255, ${Math.max(0.88, alpha)})`;
          ctx.fill();
          ctx.shadowColor = "transparent";
          ctx.lineWidth = 1;
          ctx.strokeStyle = p.tag.highlight
            ? `rgba(14, 116, 144, ${Math.max(0.48, alpha)})`
            : `rgba(148, 163, 184, ${Math.max(0.45, alpha)})`;
          ctx.stroke();
        }

        // Pill dot indicator
        const dotOffset = isCompact ? 9 : 11;
        const textOffset = isCompact ? 15 : 18;
        ctx.beginPath();
        ctx.arc(left + dotOffset, 0, isCompact ? 2.2 : 2.5, 0, Math.PI * 2);
        ctx.fillStyle = isActive
          ? "#0E7490"
          : p.tag.highlight
          ? `rgba(14, 116, 144, ${alpha})`
          : `rgba(100, 116, 139, ${alpha})`;
        ctx.fill();

        // Pill text
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = isActive
          ? "#0E7490"
          : p.tag.highlight
          ? `rgba(14, 116, 144, ${Math.max(0.85, alpha)})`
          : `rgba(30, 41, 59, ${alpha})`;
        ctx.fillText(text, left + textOffset, 1);

        ctx.restore();
      }

      latestLayouts = frameLayouts;
      ctx.restore();

      if (isHovered) {
        tappedTagId = null;
        setActiveTag((prev) => (prev?.id === hoveredTagFound?.id ? prev : hoveredTagFound));
      }
      canvas.style.cursor = hoveredTagFound ? "pointer" : isHovered ? "grabbing" : "grab";

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
      resizeObserver.disconnect();
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerdown", onPointerDown);
      canvas.removeEventListener("pointerleave", onPointerLeave);
      canvas.removeEventListener("pointercancel", onPointerCancel);
    };
  }, [initialPoints, shouldReduceMotion]);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[460px] flex items-center justify-center select-none touch-pan-y overflow-hidden rounded-[var(--radius-lg)] border border-white/45 shadow-[0_14px_34px_-22px_rgba(15,23,42,0.18)] backdrop-blur-[2px]"
      style={{
        background: "color-mix(in srgb, var(--bg-page) 12%, transparent)",
        touchAction: "pan-y",
      }}
    >
      {/* Ultra-light ambient glow keeping the photo sharp behind the sphere */}
      <div
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, rgba(14, 116, 144, 0.12) 0%, transparent 65%)",
        }}
        aria-hidden="true"
      />

      {/* Top-left status badge: only appears when a domain is selected/hovered */}
      {activeTag && (
        <div className="absolute top-4 left-4 z-10 flex items-center gap-2 px-3 py-1.5 bg-white/95 backdrop-blur-xs border border-[var(--accent)]/40 rounded-[var(--radius-full)] text-xs font-[var(--font-mono)] shadow-xs animate-in fade-in duration-200">
          <span
            className="w-2 h-2 rounded-full bg-[var(--accent)] animate-pulse"
            aria-hidden="true"
          />
          <span className="text-[var(--text-secondary)]">Domain:</span>
          <span className="text-[var(--accent-dark)] font-semibold">
            {activeTag.name}
          </span>
          <span className="text-[var(--border)]">•</span>
          <span className="text-[var(--text-secondary)] text-[11px]">
            {activeTag.category}
          </span>
        </div>
      )}

      {/* 3D Canvas */}
      <canvas
        ref={canvasRef}
        aria-label="Interactive 3D Sphere of club technology domains and engineering stacks"
        className="relative z-0 touch-pan-y block"
        style={{ touchAction: "pan-y" }}
      />

      {/* Screen-reader accessible semantic list */}
      <ul className="sr-only">
        {tags.map((t) => (
          <li key={t.id}>{t.name} ({t.category})</li>
        ))}
      </ul>
    </div>
  );
}

export default TechSphere3D;
