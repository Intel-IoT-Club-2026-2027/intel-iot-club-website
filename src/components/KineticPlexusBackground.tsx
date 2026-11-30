"use client";

import { useEffect, useRef } from "react";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  baseRadius: number;
  radius: number;
  color: string;
  alpha: number;
  isSideNode?: boolean;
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

    // Mouse coordinates & tracking
    const mouse = {
      x: -1000,
      y: -1000,
      targetX: -1000,
      targetY: -1000,
      radius: 170,
      isActive: false,
      speed: 0,
      lastX: -1000,
      lastY: -1000,
      linkedNodesCount: 0,
    };

    const pulseWaves: PulseWave[] = [];

    // Particle settings
    const isMobile = window.innerWidth < 768;
    const particleCount = isMobile ? 40 : 85;
    const connectionDistance = isMobile ? 95 : 135;
    const particles: Particle[] = [];

    const palette = [
      "#0E7490", // Cyan accent
      "#0284C7", // Sky blue
      "#0369A1", // Slate cyan
      "#06B6D4", // Electric cyan
    ];

    const initParticles = () => {
      particles.length = 0;
      for (let i = 0; i < particleCount; i++) {
        // Bias some particles toward lateral sides so they float on the sides of central text
        const isSide = Math.random() < 0.45;
        let x: number;
        if (isSide) {
          x = Math.random() < 0.5
            ? Math.random() * (width * 0.22) // Left margin
            : width - Math.random() * (width * 0.22); // Right margin
        } else {
          x = Math.random() * width;
        }

        particles.push({
          x,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.75,
          vy: (Math.random() - 0.5) * 0.75,
          baseRadius: Math.random() * 2 + 1.5,
          radius: Math.random() * 2 + 1.5,
          color: palette[Math.floor(Math.random() * palette.length)],
          alpha: Math.random() * 0.5 + 0.45,
          isSideNode: isSide,
        });
      }
    };

    initParticles();

    // Resize handling
    const handleResize = () => {
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      initParticles();
    };

    window.addEventListener("resize", handleResize);

    // Mouse movement
    const handlePointerMove = (e: PointerEvent) => {
      mouse.targetX = e.clientX;
      mouse.targetY = e.clientY;
      mouse.isActive = true;

      // Calculate instantaneous mouse speed
      const dx = e.clientX - mouse.lastX;
      const dy = e.clientY - mouse.lastY;
      mouse.speed = Math.min(Math.hypot(dx, dy), 50);
      mouse.lastX = e.clientX;
      mouse.lastY = e.clientY;
    };

    const handlePointerLeave = () => {
      mouse.isActive = false;
      mouse.targetX = -1000;
      mouse.targetY = -1000;
    };

    // Click wave burst
    const handlePointerDown = (e: PointerEvent) => {
      pulseWaves.push({
        x: e.clientX,
        y: e.clientY,
        radius: 12,
        maxRadius: 220,
        alpha: 0.75,
      });

      // Kinetic repulsion blast
      for (const p of particles) {
        const dx = p.x - e.clientX;
        const dy = p.y - e.clientY;
        const dist = Math.hypot(dx, dy);
        if (dist < 220 && dist > 0) {
          const force = (220 - dist) / 220;
          p.vx += (dx / dist) * force * 7;
          p.vy += (dy / dist) * force * 7;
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

      // Smooth mouse interpolation (lerp)
      if (mouse.isActive) {
        mouse.x += (mouse.targetX - mouse.x) * 0.22;
        mouse.y += (mouse.targetY - mouse.y) * 0.22;
      }

      // Render pulse waves on click
      for (let i = pulseWaves.length - 1; i >= 0; i--) {
        const wave = pulseWaves[i];
        wave.radius += 5.5;
        wave.alpha *= 0.93;

        ctx.beginPath();
        ctx.arc(wave.x, wave.y, wave.radius, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(14, 116, 144, ${wave.alpha})`;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Secondary inner echo ring
        ctx.beginPath();
        ctx.arc(wave.x, wave.y, Math.max(0, wave.radius * 0.65), 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(6, 182, 212, ${wave.alpha * 0.5})`;
        ctx.lineWidth = 1;
        ctx.stroke();

        if (wave.alpha < 0.02 || wave.radius > wave.maxRadius) {
          pulseWaves.splice(i, 1);
        }
      }

      let connectedCount = 0;

      // Update and draw particles
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (!prefersReducedMotion) {
          p.x += p.vx;
          p.y += p.vy;

          p.vx *= 0.985;
          p.vy *= 0.985;

          // Cruising oscillation
          if (Math.abs(p.vx) < 0.2) p.vx += (Math.random() - 0.5) * 0.12;
          if (Math.abs(p.vy) < 0.2) p.vy += (Math.random() - 0.5) * 0.12;

          // Soft boundary wrap
          if (p.x < -20) p.x = width + 20;
          else if (p.x > width + 20) p.x = -20;
          if (p.y < -20) p.y = height + 20;
          else if (p.y > height + 20) p.y = -20;

          // Mouse proximity reaction (spider connections & physical evasion)
          if (mouse.isActive) {
            const dx = p.x - mouse.x;
            const dy = p.y - mouse.y;
            const dist = Math.hypot(dx, dy);

            if (dist < mouse.radius && dist > 0) {
              connectedCount++;
              const force = (mouse.radius - dist) / mouse.radius;
              p.x += (dx / dist) * force * 2.8;
              p.y += (dy / dist) * force * 2.8;

              // Glowing connector line from mouse to particle
              const lineAlpha = (1 - dist / mouse.radius) * 0.65;
              ctx.beginPath();
              ctx.moveTo(mouse.x, mouse.y);
              ctx.lineTo(p.x, p.y);
              ctx.strokeStyle = `rgba(14, 116, 144, ${lineAlpha})`;
              ctx.lineWidth = 1.4;
              ctx.stroke();

              // Node halo on proximity
              ctx.beginPath();
              ctx.arc(p.x, p.y, p.radius + 3 * force, 0, Math.PI * 2);
              ctx.fillStyle = `rgba(6, 182, 212, ${0.3 * force})`;
              ctx.fill();
            }
          }
        }

        // Draw particle node
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.globalAlpha = p.alpha;
        ctx.fill();
        ctx.globalAlpha = 1;

        // Connect adjacent particles within range
        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const dx = p.x - p2.x;
          const dy = p.y - p2.y;
          const dist = Math.hypot(dx, dy);

          if (dist < connectionDistance) {
            const alpha = (1 - dist / connectionDistance) * 0.35;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.strokeStyle = `rgba(14, 116, 144, ${alpha})`;
            ctx.lineWidth = 1.0;
            ctx.stroke();
          }
        }
      }

      mouse.linkedNodesCount = connectedCount;

      // Draw Cyber Telemetry HUD badge near mouse if active and on desktop
      if (mouse.isActive && !isMobile && mouse.x > 0 && mouse.y > 0) {
        const hudX = mouse.x + 22;
        const hudY = mouse.y - 36;
        const boxWidth = 148;
        const boxHeight = 44;

        // Prevent HUD from slipping off right or top edge
        const clampedX = Math.min(hudX, width - boxWidth - 16);
        const clampedY = Math.max(hudY, 16);

        // Glassmorphism HUD badge
        ctx.save();
        ctx.fillStyle = "rgba(15, 23, 42, 0.88)";
        ctx.strokeStyle = "rgba(14, 116, 144, 0.6)";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.roundRect(clampedX, clampedY, boxWidth, boxHeight, 6);
        ctx.fill();
        ctx.stroke();

        // Cyber corner accents
        ctx.fillStyle = "#06B6D4";
        ctx.fillRect(clampedX, clampedY, 4, 4);
        ctx.fillRect(clampedX + boxWidth - 4, clampedY + boxHeight - 4, 4, 4);

        // Telemetry header
        ctx.font = "bold 9px monospace";
        ctx.fillStyle = "#38BDF8";
        ctx.fillText("AIoT MESH TELEMETRY", clampedX + 8, clampedY + 14);

        // Status indicator dot
        ctx.beginPath();
        ctx.arc(clampedX + boxWidth - 12, clampedY + 11, 3, 0, Math.PI * 2);
        ctx.fillStyle = connectedCount > 0 ? "#10B981" : "#94A3B8";
        ctx.fill();

        // Node links count & coordinates
        ctx.font = "8.5px monospace";
        ctx.fillStyle = "#E2E8F0";
        ctx.fillText(
          `NODES: ${connectedCount} | ${Math.round(mouse.x)}, ${Math.round(mouse.y)}`,
          clampedX + 8,
          clampedY + 30
        );
        ctx.restore();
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
      className="fixed inset-0 pointer-events-none z-20 overflow-hidden select-none"
    >
      {/* Underlying subtle Cyber Dot-Matrix Grid */}
      <div
        className="absolute inset-0 opacity-[0.03] dark:opacity-[0.06]"
        style={{
          backgroundImage:
            "radial-gradient(#0E7490 1.2px, transparent 1.2px), radial-gradient(#0284C7 1.2px, transparent 1.2px)",
          backgroundSize: "28px 28px",
          backgroundPosition: "0 0, 14px 14px",
        }}
      />
      {/* Interactive HTML5 Plexus Canvas overlaying elements & margins */}
      <canvas ref={canvasRef} className="block w-full h-full" />
    </div>
  );
}
