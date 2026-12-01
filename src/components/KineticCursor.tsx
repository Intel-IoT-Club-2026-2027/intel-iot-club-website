"use client";

import { useEffect, useState, useRef, useSyncExternalStore } from "react";

const CURSOR_POS_STORAGE_KEY = "kinetic_cursor_pos";

function subscribe(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const mql = window.matchMedia("(any-pointer: fine)");
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getSnapshot() {
  return window.matchMedia("(any-pointer: fine)").matches;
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
  const hasFinePointer = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  const [isHovered, setIsHovered] = useState(false);
  const [isTextInput, setIsTextInput] = useState(false);
  const [isClicked, setIsClicked] = useState(false);
  const [ripples, setRipples] = useState<ClickRipple[]>([]);

  const layerRef = useRef<HTMLDivElement | null>(null);
  const coreRef = useRef<HTMLDivElement | null>(null);
  const reticleRef = useRef<HTMLDivElement | null>(null);

  const mousePos = useRef({ x: -100, y: -100 });
  const reticlePos = useRef({ x: -100, y: -100 });
  const rippleCounter = useRef(0);

  useEffect(() => {
    if (!hasFinePointer) return;

    const root = document.documentElement;
    root.classList.add("kinetic-cursor-active");

    const showLayer = () => {
      if (layerRef.current) {
        layerRef.current.style.opacity = "1";
      }
    };

    const hideLayer = () => {
      if (layerRef.current) {
        layerRef.current.style.opacity = "0";
      }
    };

    // Promote cursor overlay into the top layer so it stays above <dialog open> modals & backdrop
    const promoteTopLayer = () => {
      const layer = layerRef.current;
      if (!layer || typeof layer.showPopover !== "function") return;
      try {
        if (layer.matches(":popover-open")) {
          layer.hidePopover();
        }
        layer.showPopover();
      } catch {
        // Ignore if disconnected during unmount
      }
    };

    // Restore last pointer coordinates immediately after page refresh/reload
    try {
      const saved = sessionStorage.getItem(CURSOR_POS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as { x?: number; y?: number };
        if (typeof parsed.x === "number" && typeof parsed.y === "number") {
          mousePos.current = { x: parsed.x, y: parsed.y };
          reticlePos.current = { x: parsed.x, y: parsed.y };
          if (coreRef.current) {
            coreRef.current.style.transform = `translate3d(${parsed.x}px, ${parsed.y}px, 0)`;
          }
          if (reticleRef.current) {
            reticleRef.current.style.transform = `translate3d(${parsed.x}px, ${parsed.y}px, 0)`;
          }
          showLayer();
        }
      }
    } catch {
      // Ignore storage errors
    }

    promoteTopLayer();

    const updateFromCoords = (x: number, y: number, target: EventTarget | null) => {
      root.classList.add("kinetic-cursor-active");
      mousePos.current = { x, y };
      showLayer();

      if (coreRef.current) {
        coreRef.current.style.transform = `translate3d(${x}px, ${y}px, 0)`;
      }

      try {
        sessionStorage.setItem(CURSOR_POS_STORAGE_KEY, JSON.stringify({ x, y }));
      } catch {
        // Ignore storage errors
      }

      const el = target as HTMLElement | null;
      if (el && typeof el.closest === "function") {
        const textField = el.closest(
          "input:not([type='button']):not([type='submit']):not([type='checkbox']):not([type='radio']), textarea"
        );
        const interactive = el.closest(
          "a, button, select, [role='button'], [tabindex='0'], .interactive-hover"
        );
        setIsTextInput(Boolean(textField));
        setIsHovered(!textField && Boolean(interactive));
      } else {
        setIsTextInput(false);
        setIsHovered(false);
      }
    };

    // Re-promote cursor above newly opened <dialog> top-layer elements
    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === "attributes" && m.attributeName === "open") {
          requestAnimationFrame(promoteTopLayer);
        }
      }
    });
    observer.observe(document.body, {
      subtree: true,
      attributes: true,
      attributeFilter: ["open"],
    });

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") {
        hideLayer();
        root.classList.remove("kinetic-cursor-active");
        return;
      }
      updateFromCoords(e.clientX, e.clientY, e.target);
    };

    const handleMouseMove = (e: MouseEvent) => {
      updateFromCoords(e.clientX, e.clientY, e.target);
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (e.pointerType === "touch") return;
      updateFromCoords(e.clientX, e.clientY, e.target);
      setIsClicked(true);

      requestAnimationFrame(promoteTopLayer);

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

      setTimeout(() => {
        setRipples((prev) => prev.filter((r) => r.id !== newId));
      }, 600);
    };

    const handleContextMenu = (e: MouseEvent) => {
      updateFromCoords(e.clientX, e.clientY, e.target);
      requestAnimationFrame(promoteTopLayer);
    };

    const handlePointerUp = () => setIsClicked(false);
    const handlePointerLeave = () => hideLayer();
    const handlePointerEnter = (e: MouseEvent) => {
      if (e.clientX || e.clientY) {
        updateFromCoords(e.clientX, e.clientY, e.target);
      } else {
        showLayer();
      }
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("contextmenu", handleContextMenu);
    window.addEventListener("focus", promoteTopLayer);
    document.addEventListener("mouseleave", handlePointerLeave);
    document.addEventListener("mouseenter", handlePointerEnter);

    let animationFrameId: number;
    const animate = () => {
      reticlePos.current.x += (mousePos.current.x - reticlePos.current.x) * 0.2;
      reticlePos.current.y += (mousePos.current.y - reticlePos.current.y) * 0.2;

      if (reticleRef.current) {
        reticleRef.current.style.transform = `translate3d(${reticlePos.current.x}px, ${reticlePos.current.y}px, 0)`;
      }

      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      cancelAnimationFrame(animationFrameId);
      observer.disconnect();
      root.classList.remove("kinetic-cursor-active");
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("contextmenu", handleContextMenu);
      window.removeEventListener("focus", promoteTopLayer);
      document.removeEventListener("mouseleave", handlePointerLeave);
      document.removeEventListener("mouseenter", handlePointerEnter);
    };
  }, [hasFinePointer]);

  if (!hasFinePointer) {
    return null;
  }

  return (
    <div
      ref={layerRef}
      popover="manual"
      aria-hidden="true"
      style={{ opacity: 0 }}
      className="pointer-events-none fixed inset-0 z-[9999] m-0 h-full w-full max-h-none max-w-none overflow-hidden border-0 bg-transparent p-0 select-none transition-opacity duration-200"
    >
      {/* Click Pattern: Expanding Geometric Ripples & Precision Pulse */}
      {ripples.map((ripple) => (
        <div
          key={ripple.id}
          className="fixed pointer-events-none will-change-transform"
          style={{
            left: `${ripple.x}px`,
            top: `${ripple.y}px`,
          }}
        >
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
          <span
            className="absolute -translate-x-1/2 -translate-y-1/2 border border-[var(--accent)]/60 rotate-45 animate-ping"
            style={{
              width: ripple.interactive ? "24px" : "18px",
              height: ripple.interactive ? "24px" : "18px",
              animationDuration: "420ms",
              animationIterationCount: 1,
            }}
          />
        </div>
      ))}

      {/* Outer trailing Hexagon / Diamond Reticle */}
      <div
        ref={reticleRef}
        className="fixed top-0 left-0 -ml-4 -mt-4 w-8 h-8 pointer-events-none will-change-transform"
      >
        <div
          className={`w-full h-full transition-all duration-200 ease-out flex items-center justify-center ${
            isTextInput
              ? "scale-50 opacity-25 rotate-0"
              : isHovered
              ? "scale-135 rotate-[30deg] opacity-100"
              : isClicked
              ? "scale-75 rotate-[45deg] opacity-100"
              : "scale-100 rotate-0 opacity-85"
          }`}
        >
          <svg
            viewBox="0 0 36 36"
            className="w-full h-full overflow-visible"
            fill="none"
          >
            <polygon
              points="18,2 31.8,10 31.8,26 18,34 4.2,26 4.2,10"
              stroke="var(--accent)"
              strokeWidth={isHovered ? "1.6" : "1.25"}
              fill={
                isClicked
                  ? "rgba(14, 116, 144, 0.25)"
                  : isHovered
                  ? "rgba(14, 116, 144, 0.1)"
                  : "transparent"
              }
            />
            <polygon
              points="18,8 28,18 18,28 8,18"
              stroke="var(--accent)"
              strokeWidth="0.9"
              strokeOpacity={isHovered ? "0.85" : "0.45"}
            />
            {isHovered && (
              <>
                <circle cx="18" cy="2" r="1.5" fill="var(--accent)" />
                <circle cx="18" cy="34" r="1.5" fill="var(--accent)" />
              </>
            )}
          </svg>
        </div>
      </div>

      {/* Center precision core (morphs into thin text caret inside inputs) */}
      <div
        ref={coreRef}
        className="fixed top-0 left-0 -ml-1 -mt-1 w-2 h-2 pointer-events-none will-change-transform flex items-center justify-center"
      >
        <div
          className={`bg-[var(--accent)] transition-all duration-150 ${
            isTextInput
              ? "w-[2px] h-4 rotate-0 rounded-full"
              : isHovered
              ? "w-full h-full rotate-45 rounded-[1px] scale-125"
              : isClicked
              ? "w-full h-full rotate-45 rounded-[1px] scale-50"
              : "w-full h-full rotate-45 rounded-[1px] scale-100"
          } shadow-[0_0_6px_var(--accent)]`}
        />
      </div>
    </div>
  );
}
