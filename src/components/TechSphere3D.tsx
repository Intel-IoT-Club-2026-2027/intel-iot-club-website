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

    let sphereRadius = Math.min(width, height) * 0.38;

    // Mouse velocity & rotational physics
    let mouseX = 0;
    let mouseY = 0;
    let targetSpeedX = 0.0012;
    let targetSpeedY = 0.0018;
    let speedX = 0.0012;
    let speedY = 0.0018;
    let isHovered = false;

    const handleResize = () => {
      if (!container || !canvas) return;
      width = container.clientWidth || 500;
      height = container.clientHeight || 460;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      sphereRadius = Math.min(width, height) * 0.38;
    };

    window.addEventListener("resize", handleResize);
    const resizeObserver = new ResizeObserver(() => {
      handleResize();
    });
    resizeObserver.observe(container);

    const onPointerMove = (e: PointerEvent) => {
      // Never prevent default or hijack vertical touch swipes on mobile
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

    const onPointerLeave = () => {
      isHovered = false;
      targetSpeedX = 0.0008;
      targetSpeedY = 0.0014;
      setActiveTag(null);
    };

    const onPointerCancel = () => {
      isHovered = false;
      targetSpeedX = 0.0008;
      targetSpeedY = 0.0014;
    };

    canvas.addEventListener("pointermove", onPointerMove, { passive: true });
    canvas.addEventListener("pointerleave", onPointerLeave);
    canvas.addEventListener("pointercancel", onPointerCancel);

    // Main render loop
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.scale(dpr, dpr);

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

      for (let i = 0; i < points.length; i++) {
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

      // Sort points from back to front (painter's algorithm)
      const sorted = [...points].sort((a, b) => a.z - b.z);

      const centerX = width / 2;
      const centerY = height / 2;

      let hoveredTagFound: TechTag | null = null;

      for (let i = 0; i < sorted.length; i++) {
        const p = sorted[i];

        // Smooth 3D projection without distracting size expansion/shrinking
        // Elements maintain consistent typography and pill size
        const screenX = centerX + p.x * sphereRadius;
        const screenY = centerY + p.y * sphereRadius;

        // Depth from 0 (deepest back, z = -1) to 1 (frontmost, z = +1)
        const depth = (p.z + 1) / 2;
        // Smooth opacity falloff creates authentic 3D depth
        const alpha = Math.max(0.24, Math.min(1.0, 0.28 + depth * 0.72));

        // Uniform readable typography - no jarring size jumping
        const fontSize = 12;
        const text = p.tag.name;
        ctx.font = `${p.tag.highlight ? "600" : "500"} ${fontSize}px 'Inter', -apple-system, BlinkMacSystemFont, sans-serif`;
        const textMetrics = ctx.measureText(text);
        const textWidth = textMetrics.width;
        const pillWidth = textWidth + 24;
        const pillHeight = 26;

        const isMouseOver =
          isHovered &&
          Math.abs(mouseX + width / 2 - screenX) < pillWidth / 2 &&
          Math.abs(mouseY + height / 2 - screenY) < pillHeight / 2 &&
          p.z > -0.15; // Only front/mid facing pills can be hovered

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
        if (depth > 0.45) {
          ctx.shadowColor = isMouseOver
            ? "rgba(14, 116, 144, 0.3)"
            : "rgba(15, 23, 42, 0.06)";
          ctx.shadowBlur = isMouseOver ? 14 : 6;
          ctx.shadowOffsetY = 2;
        }

        // Pill background
        ctx.beginPath();
        ctx.roundRect(left, top, pillWidth, pillHeight, pillRadius);

        if (isMouseOver) {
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
        ctx.beginPath();
        ctx.arc(left + 11, 0, 2.5, 0, Math.PI * 2);
        ctx.fillStyle = isMouseOver
          ? "#0E7490"
          : p.tag.highlight
          ? `rgba(14, 116, 144, ${alpha})`
          : `rgba(100, 116, 139, ${alpha})`;
        ctx.fill();

        // Pill text
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.fillStyle = isMouseOver
          ? "#0E7490"
          : p.tag.highlight
          ? `rgba(14, 116, 144, ${Math.max(0.85, alpha)})`
          : `rgba(30, 41, 59, ${alpha})`;
        ctx.fillText(text, left + 18, 1);

        ctx.restore();
      }

      ctx.restore();

      setActiveTag((prev) => (prev?.id === hoveredTagFound?.id ? prev : hoveredTagFound));
      canvas.style.cursor = hoveredTagFound ? "pointer" : isHovered ? "grabbing" : "grab";

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
      resizeObserver.disconnect();
      canvas.removeEventListener("pointermove", onPointerMove);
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
