"use client";

import React, { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * ScrollToTop — fixed button at the bottom-right corner.
 * Fades in when the user scrolls past 300 px, scrolls back to
 * the top on click. Uses only design-token Tailwind classes.
 */
export function ScrollToTop() {
  const [isVisible, setIsVisible] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    const handleScroll = () => {
      setIsVisible(window.scrollY > 300);

      const wordmark = document.querySelector("[data-footer-wordmark]");
      const offset = wordmark ? Math.max(0, window.innerHeight - wordmark.getBoundingClientRect().top) : 0;
      buttonRef.current?.style.setProperty("--footer-wordmark-offset", `${offset}px`);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    window.addEventListener("resize", handleScroll);

    // Check initial scroll position (e.g. if user refreshes mid-page)
    handleScroll();

    return () => {
      window.removeEventListener("scroll", handleScroll);
      window.removeEventListener("resize", handleScroll);
    };
  }, [pathname]);

  const scrollToTop = () => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? "instant" : "smooth" });
  };

  return (
    <button
      ref={buttonRef}
      type="button"
      aria-label="Scroll to top"
      onClick={scrollToTop}
      className={[
        /* positioning */
        "fixed bottom-[max(var(--space-6),calc(var(--footer-wordmark-offset,0px)+var(--space-2)))] right-6 z-50",
        /* size & shape */
        "flex items-center justify-center w-10 h-10",
        "rounded-[var(--radius-panel)]",
        /* colours from design tokens */
        "bg-surface border border-border text-accent",
        /* hover / active */
        "hover:bg-accent-dim hover:border-accent hover:text-ink",
        "active:translate-y-px",
        /* focus */
        "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
        /* transition & visibility */
        "transition-[opacity,translate,background-color,border-color,color] duration-[var(--dur-base)] motion-reduce:transition-none",
        isVisible
          ? "opacity-100 translate-y-0 pointer-events-auto"
          : "opacity-0 translate-y-2 pointer-events-none",
        /* cursor */
        "cursor-pointer",
      ].join(" ")}
    >
      {/* Upward arrow (chevron) */}
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 20 20"
        fill="currentColor"
        className="w-5 h-5"
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          d="M10 17a.75.75 0 0 1-.75-.75V5.612L5.29 9.573a.75.75 0 0 1-1.08-1.04l5.25-5.25a.75.75 0 0 1 1.08 0l5.25 5.25a.75.75 0 1 1-1.08 1.04l-3.96-3.961V16.25A.75.75 0 0 1 10 17Z"
          clipRule="evenodd"
        />
      </svg>
    </button>
  );
}
