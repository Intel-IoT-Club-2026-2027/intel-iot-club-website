"use client";

import { ScrollProgressBar } from "./ScrollProgressBar";
import React, { useState, useEffect, useRef } from "react";

interface HeaderNavigationProps {
  logoLink: React.ReactNode;
  desktopNav: React.ReactNode;
  mobileLinks: React.ReactNode;
}

export function HeaderNavigation({ logoLink, desktopNav, mobileLinks }: HeaderNavigationProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        toggleRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  return (
    <header
      className="sticky top-0 z-50 bg-surface border-b border-border backdrop-blur-none"
    >
      <ScrollProgressBar />
      <div
        className="mx-auto flex items-center justify-between px-6 py-4 max-w-[var(--container-max)]"
      >
        {/* Logo */}
        {logoLink}

        {/* Desktop nav */}
        {desktopNav}

        {/* Mobile hamburger */}
        <button
          ref={toggleRef}
          type="button"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-nav"
          onClick={() => setMenuOpen((v) => !v)}
          className={[
            "md:hidden flex flex-col justify-center gap-[5px] w-8 h-8 p-1",
            "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-[var(--radius-control)]",
          ].join(" ")}
        >
          <span
            className={[
              "block h-px w-full bg-ink transition-transform duration-[var(--dur-base)] origin-center",
              menuOpen ? "translate-y-[6px] rotate-45" : "",
            ].join(" ")}
          />
          <span
            className={[
              "block h-px w-full bg-ink transition-opacity duration-[var(--dur-fast)]",
              menuOpen ? "opacity-0" : "",
            ].join(" ")}
          />
          <span
            className={[
              "block h-px w-full bg-ink transition-transform duration-[var(--dur-base)] origin-center",
              menuOpen ? "-translate-y-[6px] -rotate-45" : "",
            ].join(" ")}
          />
        </button>
      </div>

      {/* Mobile drawer */}
      {menuOpen && (
        <nav
          id="mobile-nav"
          aria-label="Mobile navigation"
          onClick={(event) => {
            if (event.target instanceof Element && event.target.closest("a[href]")) {
              setMenuOpen(false);
            }
          }}
          className="md:hidden bg-surface border-t border-border"
        >
          {mobileLinks}
        </nav>
      )}
    </header>
  );
}
