"use client";

import { useEffect, useState, useRef, useSyncExternalStore } from "react";

function subscribe(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const mql = window.matchMedia("(pointer: fine)");
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getSnapshot() {
  return window.matchMedia("(pointer: fine)").matches;
}

function getServerSnapshot() {
  return false;
}

interface ClickRipple {
  id: number;
  x: number;
  y: number;
  interactive: boolean;
}

export function KineticCursor() {
  // Use React's useSyncExternalStore for hydration-safe external browser check
  const hasFinePointer = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const [isVisible, setIsVisible] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isClicked, setIsClicked] = useState(false);
  const [ripples, setRipples] = useState<ClickRipple[]>([]);

  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);

  const mousePos = useRef({ x: -100, y: -100 });
  const ringPos = useRef({ x: -100, y: -100 });
  const rippleCounter = useRef(0);

  useEffect(() => {
    if (!hasFinePointer) return;

    const handlePointerMove = (e: PointerEvent) => {
      mousePos.current = { x: e.clientX, y: e.clientY };
      if (!isVisible) setIsVisible(true);

      // Instantly position the center precision dot
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      }

      // Check if hovering an interactive element
      const target = e.target as HTMLElement | null;
      if (target) {
        const interactive = target.closest(
          "a, button, input, textarea, select, [role='button'], [tabindex='0'], .interactive-hover"
        );
        setIsHovered(Boolean(interactive));
      }
    };

    const handlePointerDown = (e: PointerEvent) => {
      setIsClicked(true);

      // Trigger high-tech click pattern ripple
      const target = e.target as HTMLElement | null;
      const isInteractive = Boolean(
        target?.closest("a, button, input, textarea, select, [role='button'], [tabindex='0']")
      );

      const newId = ++rippleCounter.current;
      const newRipple: ClickRipple = {
        id: newId,
        x: e.clientX,
        y: e.clientY,
        interactive: isInteractive,
      };

      setRipples((prev) => [...prev.slice(-6), newRipple]);

      // Auto-remove ripple after animation ends (600ms)
      setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== newId));
      }, 600);
    };

    const handlePointerUp = () => setIsClicked(false);
    const handlePointerLeave = () => setIsVisible(false);
    const handlePointerEnter = () => setIsVisible(true);

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointerup", handlePointerUp);
    document.addEventListener("mouseleave", handlePointerLeave);
    document.addEventListener("mouseenter", handlePointerEnter);

    // Smooth physics trailing animation loop for the outer ring
    let animationFrameId: number;
    const animate = () => {
      // Linear interpolation (lerp) for smooth trailing spring feel
      ringPos.current.x += (mousePos.current.x - ringPos.current.x) * 0.2;
      ringPos.current.y += (mousePos.current.y - ringPos.current.y) * 0.2;

      if (ringRef.current) {
        ringRef.current.style.transform = `translate3d(${ringPos.current.x}px, ${ringPos.current.y}px, 0)`;
      }

      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerup", handlePointerUp);
      document.removeEventListener("mouseleave", handlePointerLeave);
      document.removeEventListener("mouseenter", handlePointerEnter);
    };
  }, [hasFinePointer, isVisible]);

  // Return null if device doesn't have fine pointer (touchscreen/mobile or during SSR)
  if (!hasFinePointer) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-50 overflow-hidden select-none transition-opacity duration-300 ${
        isVisible ? "opacity-100" : "opacity-0"
      }`}
    >
      {/* Click Pattern: Expanding Shockwave Ripples & Geometric Burst */}
      {ripples.map((ripple) => (
        <div
          key={ripple.id}
          className="fixed pointer-events-none will-change-transform"
          style={{
            left: `${ripple.x}px`,
            top: `${ripple.y}px`,
          }}
        >
          {/* Primary expanding ring wave */}
          <span
            className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-[var(--accent)] animate-ping"
            style={{
              width: ripple.interactive ? "48px" : "36px",
              height: ripple.interactive ? "48px" : "36px",
              animationDuration: "500ms",
              animationIterationCount: 1,
              borderColor: ripple.interactive ? "var(--accent)" : "rgba(14, 116, 144, 0.6)",
            }}
          />

          {/* Secondary radar micro-wave */}
          <span
            className="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-[var(--accent)]/40"
            style={{
              width: "24px",
              height: "24px",
              animation: "ping 400ms cubic-bezier(0, 0, 0.2, 1) 1",
            }}
          />

          {/* 4 Micro-sparks radiating along the diagonals on click */}
          <span
            className="absolute -translate-x-1/2 -translate-y-1/2 w-1 h-1 rounded-full bg-[var(--accent)]"
            style={{
              transform: "translate(-12px, -12px)",
              opacity: 0.7,
              transition: "transform 400ms ease-out, opacity 400ms ease-out",
            }}
          />
          <span
            className="absolute -translate-x-1/2 -translate-y-1/2 w-1 h-1 rounded-full bg-[var(--accent)]"
            style={{
              transform: "translate(12px, -12px)",
              opacity: 0.7,
              transition: "transform 400ms ease-out, opacity 400ms ease-out",
            }}
          />
          <span
            className="absolute -translate-x-1/2 -translate-y-1/2 w-1 h-1 rounded-full bg-[var(--accent)]"
            style={{
              transform: "translate(-12px, 12px)",
              opacity: 0.7,
              transition: "transform 400ms ease-out, opacity 400ms ease-out",
            }}
          />
          <span
            className="absolute -translate-x-1/2 -translate-y-1/2 w-1 h-1 rounded-full bg-[var(--accent)]"
            style={{
              transform: "translate(12px, 12px)",
              opacity: 0.7,
              transition: "transform 400ms ease-out, opacity 400ms ease-out",
            }}
          />
        </div>
      ))}

      {/* Outer kinetic reticle ring */}
      <div
        ref={ringRef}
        className="fixed top-0 left-0 -ml-4 -mt-4 w-8 h-8 pointer-events-none will-change-transform"
      >
        <div
          className={`w-full h-full rounded-full border transition-all duration-200 ease-out flex items-center justify-center ${
            isHovered
              ? "scale-140 bg-[var(--accent)]/15 border-[var(--accent)] ring-4 ring-[var(--accent)]/20"
              : isClicked
              ? "scale-75 bg-[var(--accent)]/35 border-[var(--accent)] rotate-45"
              : "scale-100 bg-transparent border-[var(--accent)]/80 opacity-80"
          }`}
        >
          {/* Subtle crosshair ticks for clean technical precision aesthetic */}
          <span className="w-1.5 h-[1px] bg-[var(--accent)] absolute -left-1 opacity-70" />
          <span className="w-1.5 h-[1px] bg-[var(--accent)] absolute -right-1 opacity-70" />
          <span className="h-1.5 w-[1px] bg-[var(--accent)] absolute -top-1 opacity-70" />
          <span className="h-1.5 w-[1px] bg-[var(--accent)] absolute -bottom-1 opacity-70" />
        </div>
      </div>

      {/* Center precision glowing dot */}
      <div
        ref={dotRef}
        className="fixed top-0 left-0 -ml-1 -mt-1 w-2 h-2 pointer-events-none will-change-transform"
      >
        <div
          className={`w-full h-full rounded-full bg-[var(--accent)] transition-transform duration-150 ${
            isHovered ? "scale-125" : isClicked ? "scale-50" : "scale-100"
          } shadow-[0_0_6px_var(--accent)]`}
        />
      </div>
    </div>
  );
}
