"use client";

import { useEffect, useRef } from "react";

interface Node {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  alpha: number;
  color: string;
}

interface PulseWave {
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

    // Mouse coordinates with smooth damping
    const mouse = {
      x: -1000,
      y: -1000,
      targetX: -1000,
      targetY: -1000,
      radius: 165,
      isActive: false,
    };

    const pulseWaves: PulseWave[] = [];

    // Balanced density: Clean, aesthetic, not cluttered
    const isMobile = window.innerWidth < 768;
    const nodeCount = isMobile ? 22 : 44;
    const connectionDistance = isMobile ? 90 : 120;
    const nodes: Node[] = [];

    const palette = [
      "rgba(14, 116, 144, ", // Dark cyan
      "rgba(2, 132, 199, ",  // Slate blue
      "rgba(6, 182, 212, ",  // Electric cyan
    ];

    const initNodes = () => {
      nodes.length = 0;
      for (let i = 0; i < nodeCount; i++) {
        // Distribute nicely across screen including margins
        nodes.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.55,
          vy: (Math.random() - 0.5) * 0.55,
          radius: Math.random() * 1.6 + 1.4,
          alpha: Math.random() * 0.4 + 0.35,
          color: palette[Math.floor(Math.random() * palette.length)],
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
      pulseWaves.push({
        x: e.clientX,
        y: e.clientY,
        radius: 10,
        maxRadius: 200,
        alpha: 0.6,
      });

      // Kinetic repulsion blast
      for (const node of nodes) {
        const dx = node.x - e.clientX;
        const dy = node.y - e.clientY;
        const dist = Math.hypot(dx, dy);
        if (dist < 200 && dist > 0) {
          const force = (200 - dist) / 200;
          node.vx += (dx / dist) * force * 5.5;
          node.vy += (dy / dist) * force * 5.5;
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
        mouse.x += (mouse.targetX - mouse.x) * 0.2;
        mouse.y += (mouse.targetY - mouse.y) * 0.2;

        // Soft cursor ambient glow
        const glow = ctx.createRadialGradient(
          mouse.x,
          mouse.y,
          0,
          mouse.x,
          mouse.y,
          mouse.radius * 1.3
        );
        glow.addColorStop(0, "rgba(14, 116, 144, 0.06)");
        glow.addColorStop(0.5, "rgba(2, 132, 199, 0.02)");
        glow.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(mouse.x, mouse.y, mouse.radius * 1.3, 0, Math.PI * 2);
        ctx.fill();
      }

      // Render pulse waves on click
      for (let i = pulseWaves.length - 1; i >= 0; i--) {
        const wave = pulseWaves[i];
        wave.radius += 5;
        wave.alpha *= 0.94;

        ctx.beginPath();
        ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(14, 116, 144, ${wave.alpha})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        if (wave.alpha < 0.02 || wave.radius > wave.maxRadius) {
          pulseWaves.splice(i, 1);
        }
      }

      // Update & Draw Nodes + Connective Beams
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];

        if (!prefersReducedMotion) {
          node.x += node.vx;
          node.y += node.vy;

          node.vx *= 0.99;
          node.vy *= 0.99;

          if (Math.abs(node.vx) < 0.15) node.vx += (Math.random() - 0.5) * 0.1;
          if (Math.abs(node.vy) < 0.15) node.vy += (Math.random() - 0.5) * 0.1;

          // Soft boundary wrap
          if (node.x < -10) node.x = width + 10;
          else if (node.x > width + 10) node.x = -10;
          if (node.y < -10) node.y = height + 10;
          else if (node.y > height + 10) node.y = -10;

          // Interactive connection & gentle evasion with mouse cursor
          if (mouse.isActive) {
            const dx = node.x - mouse.x;
            const dy = node.y - mouse.y;
            const dist = Math.hypot(dx, dy);

            if (dist < mouse.radius && dist > 0) {
              const force = (mouse.radius - dist) / mouse.radius;
              node.x += (dx / dist) * force * 2.2;
              node.y += (dy / dist) * force * 2.2;

              // Glowing ray from cursor to node
              const lineAlpha = (1 - dist / mouse.radius) * 0.45;
              ctx.beginPath();
              ctx.moveTo(mouse.x, mouse.y);
              ctx.lineTo(node.x, node.y);
              ctx.strokeStyle = `rgba(14, 116, 144, ${lineAlpha})`;
              ctx.lineWidth = 1.2;
              ctx.stroke();
            }
          }
        }

        // Draw node
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
        ctx.fillStyle = `${node.color}${node.alpha})`;
        ctx.fill();

        // Connect adjacent nodes
        for (let j = i + 1; j < nodes.length; j++) {
          const node2 = nodes[j];
          const dx = node.x - node2.x;
          const dy = node.y - node2.y;
          const dist = Math.hypot(dx, dy);

          if (dist < connectionDistance) {
            const alpha = (1 - dist / connectionDistance) * 0.22;
            ctx.beginPath();
            ctx.moveTo(node.x, node.y);
            ctx.lineTo(node2.x, node2.y);
            ctx.strokeStyle = `rgba(14, 116, 144, ${alpha})`;
            ctx.lineWidth = 0.85;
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
      className="fixed inset-0 pointer-events-none z-10 overflow-hidden select-none"
    >
      {/* Subtle blueprint dot grid */}
      <div
        className="absolute inset-0 opacity-[0.035] dark:opacity-[0.06]"
        style={{
          backgroundImage:
            "radial-gradient(#0E7490 1.2px, transparent 1.2px), radial-gradient(#0284C7 1.2px, transparent 1.2px)",
          backgroundSize: "32px 32px",
          backgroundPosition: "0 0, 16px 16px",
        }}
      />
      {/* Interactive Plexus Canvas */}
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}
