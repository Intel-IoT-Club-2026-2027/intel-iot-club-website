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
      radius: 155,
      isActive: false,
    };

    const pulseWaves: PulseWave[] = [];

    // Mild, balanced embedding density: clean and visible, neither crowded nor invisible
    const isMobile = window.innerWidth < 768;
    const nodeCount = isMobile ? 18 : 34;
    const connectionDistance = isMobile ? 95 : 125;
    const nodes: Node[] = [];

    const palette = [
      "rgba(14, 116, 144, ", // Cyan (primary brand accent)
      "rgba(2, 132, 199, ",  // Sky blue
      "rgba(13, 148, 136, ", // Teal
    ];

    const initNodes = () => {
      nodes.length = 0;
      for (let i = 0; i < nodeCount; i++) {
        nodes.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.45,
          vy: (Math.random() - 0.5) * 0.45,
          radius: Math.random() * 1.2 + 1.4, // 1.4px - 2.6px
          alpha: Math.random() * 0.2 + 0.38,  // Mild visibility: 0.38 - 0.58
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
      if (e.pointerType === "touch") return;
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
      // Mild shockwave ripple on click/tap without blocking touch scroll
      pulseWaves.push({
        x: e.clientX,
        y: e.clientY,
        radius: 12,
        maxRadius: 180,
        alpha: 0.5,
      });

      // Subtle kinetic dispersion
      for (const node of nodes) {
        const dx = node.x - e.clientX;
        const dy = node.y - e.clientY;
        const dist = Math.hypot(dx, dy);
        if (dist < 180 && dist > 0) {
          const force = (180 - dist) / 180;
          node.vx += (dx / dist) * force * 4.0;
          node.vy += (dy / dist) * force * 4.0;
        }
      }
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerleave", handlePointerLeave);
    window.addEventListener("pointerdown", handlePointerDown, { passive: true });

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Render loop
    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Smooth mouse interpolation
      if (mouse.isActive) {
        mouse.x += (mouse.targetX - mouse.x) * 0.2;
        mouse.y += (mouse.targetY - mouse.y) * 0.2;

        // Mild ambient spotlight around mouse cursor
        const glow = ctx.createRadialGradient(
          mouse.x,
          mouse.y,
          0,
          mouse.x,
          mouse.y,
          mouse.radius * 1.2
        );
        glow.addColorStop(0, "rgba(14, 116, 144, 0.05)");
        glow.addColorStop(0.5, "rgba(2, 132, 199, 0.015)");
        glow.addColorStop(1, "rgba(255, 255, 255, 0)");
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(mouse.x, mouse.y, mouse.radius * 1.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Render expanding pulse waves from clicks
      for (let i = pulseWaves.length - 1; i >= 0; i--) {
        const wave = pulseWaves[i];
        wave.radius += 4.5;
        wave.alpha *= 0.94;

        ctx.beginPath();
        ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(14, 116, 144, ${wave.alpha})`;
        ctx.lineWidth = 1.2;
        ctx.stroke();

        if (wave.alpha < 0.015 || wave.radius > wave.maxRadius) {
          pulseWaves.splice(i, 1);
        }
      }

      // Update & Draw Nodes + Connective Beams
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];

        if (!prefersReducedMotion) {
          node.x += node.vx;
          node.y += node.vy;

          // Natural damping to keep gentle drift
          node.vx *= 0.99;
          node.vy *= 0.99;

          if (Math.abs(node.vx) < 0.12) node.vx += (Math.random() - 0.5) * 0.08;
          if (Math.abs(node.vy) < 0.12) node.vy += (Math.random() - 0.5) * 0.08;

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
              node.x += (dx / dist) * force * 1.8;
              node.y += (dy / dist) * force * 1.8;

              // Glowing ray from cursor to node
              const lineAlpha = (1 - dist / mouse.radius) * 0.35;
              ctx.beginPath();
              ctx.moveTo(mouse.x, mouse.y);
              ctx.lineTo(node.x, node.y);
              ctx.strokeStyle = `rgba(14, 116, 144, ${lineAlpha})`;
              ctx.lineWidth = 1.0;
              ctx.stroke();
            }
          }
        }

        // Draw node
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.radius, 0, Math.PI * 2);
        ctx.fillStyle = `${node.color}${node.alpha})`;
        ctx.fill();

        // Connect adjacent nodes with mild clustering beams
        for (let j = i + 1; j < nodes.length; j++) {
          const node2 = nodes[j];
          const dx = node.x - node2.x;
          const dy = node.y - node2.y;
          const dist = Math.hypot(dx, dy);

          if (dist < connectionDistance) {
            const alpha = (1 - dist / connectionDistance) * 0.18; // Mild, clear, aesthetic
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
      className="fixed inset-0 pointer-events-none touch-pan-y z-10 overflow-hidden select-none"
      style={{ touchAction: "pan-y" }}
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
      <canvas
        ref={canvasRef}
        className="block w-full h-full touch-pan-y"
        style={{ touchAction: "pan-y" }}
      />
    </div>
  );
}
