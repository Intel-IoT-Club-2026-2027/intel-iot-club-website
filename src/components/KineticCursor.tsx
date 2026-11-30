"use client";

import { useEffect, useState, useRef } from "react";

export function KineticCursor() {
  const [isVisible, setIsVisible] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isClicked, setIsClicked] = useState(false);

  const dotRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);

  const mousePos = useRef({ x: -100, y: -100 });
  const ringPos = useRef({ x: -100, y: -100 });

  useEffect(() => {
    // Only enable on desktop devices with fine pointer (mouse)
    if (typeof window === "undefined" || !window.matchMedia("(pointer: fine)").matches) {
      return;
    }

    const handlePointerMove = (e: PointerEvent) => {
      mousePos.current = { x: e.clientX, y: e.clientY };
      if (!isVisible) setIsVisible(true);

      // Instantly position the center precision dot
      if (dotRef.current) {
        dotRef.current.style.transform = `translate3d(${e.clientX}px, ${e.clientY}px, 0)`;
      }

      // Check if hovering interactive element
      const target = e.target as HTMLElement | null;
      if (target) {
        const interactive = target.closest("a, button, input, textarea, select, [role='button'], [tabindex='0'], .interactive-hover");
        setIsHovered(Boolean(interactive));
      }
    };

    const handlePointerDown = () => setIsClicked(true);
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
      ringPos.current.x += (mousePos.current.x - ringPos.current.x) * 0.18;
      ringPos.current.y += (mousePos.current.y - ringPos.current.y) * 0.18;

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
  }, [isVisible]);

  // Don't render on SSR
  if (typeof window !== "undefined" && !window.matchMedia("(pointer: fine)").matches) {
    return null;
  }

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-50 overflow-hidden transition-opacity duration-300 ${
        isVisible ? "opacity-100" : "opacity-0"
      }`}
    >
      {/* Outer kinetic reticle ring */}
      <div
        ref={ringRef}
        className="fixed top-0 left-0 -ml-4 -mt-4 w-8 h-8 pointer-events-none will-change-transform"
      >
        <div
          className={`w-full h-full rounded-full border border-[var(--accent)] transition-all duration-200 ease-out flex items-center justify-center ${
            isHovered
              ? "scale-150 bg-[var(--accent)]/15 border-[var(--accent)] ring-4 ring-[var(--accent)]/20"
              : isClicked
              ? "scale-90 bg-[var(--accent)]/30 border-[var(--accent)]"
              : "scale-100 bg-transparent opacity-70"
          }`}
        >
          {/* Subtle crosshair ticks for high-tech aesthetic */}
          <span className="w-1 h-[1px] bg-[var(--accent)] absolute -left-1 opacity-60" />
          <span className="w-1 h-[1px] bg-[var(--accent)] absolute -right-1 opacity-60" />
          <span className="h-1 w-[1px] bg-[var(--accent)] absolute -top-1 opacity-60" />
          <span className="h-1 w-[1px] bg-[var(--accent)] absolute -bottom-1 opacity-60" />
        </div>
      </div>

      {/* Center precision glowing dot */}
      <div
        ref={dotRef}
        className="fixed top-0 left-0 -ml-1 -mt-1 w-2 h-2 pointer-events-none will-change-transform"
      >
        <div
          className={`w-full h-full rounded-full bg-[var(--accent)] transition-transform duration-150 ${
            isHovered ? "scale-125" : isClicked ? "scale-75" : "scale-100"
          } shadow-[0_0_6px_var(--accent)]`}
        />
      </div>
    </div>
  );
}
