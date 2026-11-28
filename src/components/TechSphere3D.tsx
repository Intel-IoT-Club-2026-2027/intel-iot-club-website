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
  const [isInteracting, setIsInteracting] = useState(false);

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
    const focalLength = sphereRadius * 2.2;

    // Mouse velocity & rotational physics
    let mouseX = 0;
    let mouseY = 0;
    let targetSpeedX = 0.002;
    let targetSpeedY = 0.003;
    let speedX = 0.002;
    let speedY = 0.003;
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
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left - width / 2;
      const y = e.clientY - rect.top - height / 2;
      mouseX = x;
      mouseY = y;
      isHovered = true;
      setIsInteracting(true);

      // Rotate in the direction of the mouse vector
      targetSpeedY = (x / width) * 0.025;
      targetSpeedX = -(y / height) * 0.025;
    };

    const onPointerLeave = () => {
      isHovered = false;
      setIsInteracting(false);
      targetSpeedX = 0.0015;
      targetSpeedY = 0.0025;
      setActiveTag(null);
    };

    canvas.addEventListener("pointermove", onPointerMove);
    canvas.addEventListener("pointerleave", onPointerLeave);

    // Main render loop
    const render = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.save();
      ctx.scale(dpr, dpr);

      // Easing speed changes
      if (!shouldReduceMotion) {
        speedX += (targetSpeedX - speedX) * 0.08;
        speedY += (targetSpeedY - speedY) * 0.08;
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

        // Perspective projection
        const scale = focalLength / (focalLength + p.z * sphereRadius);
        const screenX = centerX + p.x * sphereRadius * scale;
        const screenY = centerY + p.y * sphereRadius * scale;

        // Normalized depth from 0 (farthest) to 1 (closest)
        const depth = (p.z + 1) / 2;
        const alpha = Math.max(0.18, Math.min(1, 0.2 + depth * 0.8));
        const fontSize = Math.max(10, Math.floor(11.5 * scale));

        // Check cursor hit test
        const text = p.tag.name;
        ctx.font = `${p.tag.highlight ? "600" : "500"} ${fontSize}px 'Inter', -apple-system, BlinkMacSystemFont, sans-serif`;
        const textMetrics = ctx.measureText(text);
        const textWidth = textMetrics.width;
        const pillWidth = textWidth + 24;
        const pillHeight = fontSize + 14;

        const isMouseOver =
          isHovered &&
          Math.abs(mouseX + width / 2 - screenX) < pillWidth / 2 &&
          Math.abs(mouseY + height / 2 - screenY) < pillHeight / 2 &&
          p.z > 0; // Only front-facing pills can be hovered

        if (isMouseOver) {
          hoveredTagFound = p.tag;
        }

        // Draw pill card in 3D
        ctx.save();
        ctx.translate(screenX, screenY);

        const pillRadius = pillHeight / 2;
        const left = -pillWidth / 2;
        const top = -pillHeight / 2;

        // Pill shadow
        if (depth > 0.4) {
          ctx.shadowColor = isMouseOver
            ? "rgba(14, 116, 144, 0.35)"
            : "rgba(15, 23, 42, 0.08)";
          ctx.shadowBlur = isMouseOver ? 16 : 8 * scale;
          ctx.shadowOffsetY = 3 * scale;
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
          // Pure white card with depth alpha
          ctx.fillStyle = `rgba(255, 255, 255, ${Math.max(0.7, alpha)})`;
          ctx.fill();
          ctx.shadowColor = "transparent";
          ctx.lineWidth = 1;
          ctx.strokeStyle = p.tag.highlight
            ? `rgba(14, 116, 144, ${Math.max(0.4, alpha)})`
            : `rgba(226, 232, 240, ${alpha})`;
          ctx.stroke();
        }

        // Pill dot indicator
        const dotRadius = Math.max(2, 3 * scale);
        ctx.beginPath();
        ctx.arc(left + 12, 0, dotRadius, 0, Math.PI * 2);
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
      canvas.style.cursor = hoveredTagFound ? "pointer" : isInteracting ? "grabbing" : "grab";

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
      resizeObserver.disconnect();
      canvas.removeEventListener("pointermove", onPointerMove);
      canvas.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [initialPoints, shouldReduceMotion]);

  return (
    <div
      ref={containerRef}
      className="relative w-full h-[460px] flex items-center justify-center select-none overflow-hidden rounded-[var(--radius-lg)] bg-[var(--bg-page)] border border-[var(--border)] shadow-[var(--shadow-card)]"
    >
      {/* Background radial highlight */}
      <div
        className="pointer-events-none absolute inset-0 opacity-40"
        style={{
          background:
            "radial-gradient(circle at 50% 50%, rgba(14, 116, 144, 0.12) 0%, transparent 65%)",
        }}
        aria-hidden="true"
      />

      {/* Floating status pill indicator */}
      <div className="absolute top-4 left-4 z-10 flex items-center gap-2 px-3 py-1 bg-white/90 backdrop-blur-xs border border-[var(--border)] rounded-[var(--radius-full)] text-xs font-[var(--font-mono)] shadow-xs">
        <span
          className="w-2 h-2 rounded-full bg-[var(--accent)] animate-pulse"
          aria-hidden="true"
        />
        <span className="text-[var(--text-secondary)]">
          {activeTag ? (
            <span className="text-[var(--accent-dark)] font-semibold">
              Selected: {activeTag.name}
            </span>
          ) : (
            "Interactive 3D Sphere • Move cursor to spin"
          )}
        </span>
      </div>

      {/* Active tag category badge */}
      {activeTag && (
        <div className="absolute bottom-4 right-4 z-10 px-3 py-1 bg-white/90 backdrop-blur-xs border border-[var(--accent)]/30 rounded-[var(--radius-full)] text-xs font-[var(--font-mono)] text-[var(--accent-dark)] shadow-xs">
          Category: <span className="font-semibold">{activeTag.category}</span>
        </div>
      )}

      {/* 3D Canvas */}
      <canvas
        ref={canvasRef}
        aria-label="Interactive 3D Sphere of club technology domains and engineering stacks"
        className="relative z-0 touch-none block"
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
