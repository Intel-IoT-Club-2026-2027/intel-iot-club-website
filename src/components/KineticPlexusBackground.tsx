"use client";

import { useEffect, useRef } from "react";

interface EnergyNode {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  baseRadius: number;
  alpha: number;
  hue: number;
}

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  alpha: number;
}

export function KineticPlexusBackground() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    // Mouse position with smooth damping
    const mouse = {
      x: -1000,
      y: -1000,
      targetX: -1000,
      targetY: -1000,
      radius: 220,
      isActive: false,
    };

    const ripples: Ripple[] = [];

    // Refined, sparse particle count (clean & elegant, avoiding visual clutter)
    const isMobile = window.innerWidth < 768;
    const nodeCount = isMobile ? 16 : 28;
    const nodes: EnergyNode[] = [];

    const initNodes = () => {
      nodes.length = 0;
      for (let i = 0; i < nodeCount; i++) {
        nodes.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.45,
          vy: (Math.random() - 0.5) * 0.45,
          radius: Math.random() * 2 + 1.5,
          baseRadius: Math.random() * 2 + 1.5,
          alpha: Math.random() * 0.4 + 0.3,
          hue: Math.random() < 0.7 ? 190 : 205, // Cyan & Azure accents
        });
      }
    };

    initNodes();

    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      initNodes();
    };

    window.addEventListener("resize", handleResize);

    const handlePointerMove = (e: PointerEvent) => {
      mouse.targetX = e.clientX;
      mouse.targetY = e.clientY;
      mouse.isActive = true;
    };

    const handlePointerLeave = () => {
      mouse.isActive = false;
      mouse.targetX = -1000;
      mouse.targetY = -1000;
    };

    const handlePointerDown = (e: PointerEvent) => {
      ripples.push({
        x: e.clientX,
        y: e.clientY,
        radius: 10,
        maxRadius: 240,
        alpha: 0.65,
      });

      // Gentle radial wave pushing particles outward smoothly
      for (const node of nodes) {
        const dx = node.x - e.clientX;
        const dy = node.y - e.clientY;
        const dist = Math.hypot(dx, dy);
        if (dist < 240 && dist > 0) {
          const factor = (240 - dist) / 240;
          node.vx += (dx / dist) * factor * 4.5;
          node.vy += (dy / dist) * factor * 4.5;
        }
      }
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerleave", handlePointerLeave);
    window.addEventListener("pointerdown", handlePointerDown);

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Render loop
    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Smooth mouse interpolation
      if (mouse.isActive) {
        mouse.x += (mouse.targetX - mouse.x) * 0.16;
        mouse.y += (mouse.targetY - mouse.y) * 0.16;

        // 1. Sleek Ambient Spotlight (The high-end agency flashlight glow)
        const spotlight = ctx.createRadialGradient(
          mouse.x,
          mouse.y,
          0,
          mouse.x,
          mouse.y,
          mouse.radius * 1.6
        );
        spotlight.addColorStop(0, "rgba(14, 116, 144, 0.075)");
        spotlight.addColorStop(0.4, "rgba(2, 132, 199, 0.035)");
        spotlight.addColorStop(0.8, "rgba(6, 182, 212, 0.01)");
        spotlight.addColorStop(1, "rgba(255, 255, 255, 0)");

        ctx.fillStyle = spotlight;
        ctx.beginPath();
        ctx.arc(mouse.x, mouse.y, mouse.radius * 1.6, 0, Math.PI * 2);
        ctx.fill();

        // 2. Interactive Precision Radar Crosshair Ring near cursor
        ctx.beginPath();
        ctx.arc(mouse.x, mouse.y, 45, 0, Math.PI * 2);
        ctx.strokeStyle = "rgba(14, 116, 144, 0.18)";
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 6]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // 3. Render Sonar Pulse Waves on Click
      for (let i = ripples.length - 1; i >= 0; i--) {
        const ripple = ripples[i];
        ripple.radius += 5;
        ripple.alpha *= 0.94;

        ctx.beginPath();
        ctx.arc(ripple.x, ripple.y, ripple.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(14, 116, 144, ${ripple.alpha})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        if (ripple.alpha < 0.02 || ripple.radius > ripple.maxRadius) {
          ripples.splice(i, 1);
        }
      }

      // 4. Update & Render Elegant Floating Ambient Nodes
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];

        if (!prefersReducedMotion) {
          node.x += node.vx;
          node.y += node.vy;

          node.vx *= 0.99;
          node.vy *= 0.99;

          if (Math.abs(node.vx) < 0.12) node.vx += (Math.random() - 0.5) * 0.08;
          if (Math.abs(node.vy) < 0.12) node.vy += (Math.random() - 0.5) * 0.08;

          // Boundary bounce with soft wrap
          if (node.x < 0) {
            node.x = 0;
            node.vx *= -1;
          } else if (node.x > width) {
            node.x = width;
            node.vx *= -1;
          }
          if (node.y < 0) {
            node.y = 0;
            node.vy *= -1;
          } else if (node.y > height) {
            node.y = height;
            node.vy *= -1;
          }

          // Gentle evasion around cursor
          if (mouse.isActive) {
            const dx = node.x - mouse.x;
            const dy = node.y - mouse.y;
            const dist = Math.hypot(dx, dy);

            if (dist < mouse.radius && dist > 0) {
              const force = (mouse.radius - dist) / mouse.radius;
              node.x += (dx / dist) * force * 1.8;
              node.y += (dy / dist) * force * 1.8;

              // Subtle glowing thread to pointer
              const lineAlpha = (1 - dist / mouse.radius) * 0.35;
              ctx.beginPath();
              ctx.moveTo(mouse.x, mouse.y);
              ctx.lineTo(node.x, node.y);
              ctx.strokeStyle = `rgba(14, 116, 144, ${lineAlpha})`;
              ctx.lineWidth = 0.9;
              ctx.stroke();
            }
          }
        }

        // Draw soft glowing ambient node
        const glow = ctx.createRadialGradient(
          node.x,
          node.y,
          0,
          node.x,
          node.y,
          node.radius * 3.5
        );
        glow.addColorStop(0, `hsla(${node.hue}, 80%, 45%, ${node.alpha})`);
        glow.addColorStop(0.4, `hsla(${node.hue}, 80%, 55%, ${node.alpha * 0.4})`);
        glow.addColorStop(1, "transparent");

        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius * 3.5, 0, Math.PI * 2);
        ctx.fill();

        // Core bright center point
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius * 0.8, 0, Math.PI * 2);
        ctx.fillStyle = `hsla(${node.hue}, 90%, 65%, ${node.alpha + 0.3})`;
        ctx.fill();

        // Soft, selective link only between very close companion nodes
        for (let j = i + 1; j < nodes.length; j++) {
          const node2 = nodes[j];
          const dx = node.x - node2.x;
          const dy = node.y - node2.y;
          const dist = Math.hypot(dx, dy);

          if (dist < 110) {
            const linkAlpha = (1 - dist / 110) * 0.18;
            ctx.beginPath();
            ctx.moveTo(node.x, node.y);
            ctx.lineTo(node2.x, node2.y);
            ctx.strokeStyle = `rgba(14, 116, 144, ${linkAlpha})`;
            ctx.lineWidth = 0.7;
            ctx.stroke();
          }
        }
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerleave", handlePointerLeave);
      window.removeEventListener("pointerdown", handlePointerDown);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none z-0 overflow-hidden select-none"
    >
      {/* Precision Micro Blueprint Grid */}
      <div
        className="absolute inset-0 opacity-[0.032] dark:opacity-[0.06]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #0E7490 1px, transparent 1px), linear-gradient(to bottom, #0E7490 1px, transparent 1px)",
          backgroundSize: "40px 40px",
        }}
      />
      {/* Ambient Canvas */}
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}
