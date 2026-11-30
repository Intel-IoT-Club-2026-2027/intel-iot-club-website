"use client";

import { ScrollProgressBar } from "./ScrollProgressBar";
import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export interface NavLinkItem {
  readonly href: string;
  readonly label: string;
}

interface HeaderNavigationProps {
  logoLink: React.ReactNode;
  navLinks: readonly NavLinkItem[];
}

export function HeaderNavigation({ logoLink, navLinks }: HeaderNavigationProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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
      className={[
        "sticky top-0 z-50 border-b border-[var(--border)] transition-all duration-200",
        scrolled
          ? "bg-white/90 backdrop-blur-[12px] shadow-[var(--shadow-card)]"
          : "bg-[var(--bg-card)]",
      ].join(" ")}
    >
      <ScrollProgressBar />
      <div className="mx-auto flex items-center justify-between px-6 py-3.5 max-w-[var(--container-max)]">
        {/* Logo */}
        {logoLink}

        {/* Desktop nav */}
        <nav aria-label="Primary navigation" className="hidden md:block">
          <ul role="list" className="flex items-center gap-x-7">
            {/* Command Palette Launcher */}
            <li>
              <button
                type="button"
                onClick={() => window.dispatchEvent(new CustomEvent("open-command-palette"))}
                className="inline-flex items-center gap-2 px-2.5 py-1 text-xs font-[var(--font-mono)] text-[var(--text-secondary)] bg-[var(--bg-page)] hover:bg-[var(--bg-card-hover)] border border-[var(--border)] hover:border-[var(--accent)] rounded-[var(--radius-sm)] transition-colors cursor-pointer shadow-2xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                aria-label="Open command palette"
              >
                <span className="text-[13px]">Search...</span>
                <kbd className="text-[10px] bg-white border border-[var(--border)] px-1 py-0.5 rounded-[2px] font-sans">⌘K</kbd>
              </button>
            </li>

            {navLinks.map(({ href, label }) => {
              const isJoin = href === "/join";
              const isActive =
                pathname === href || (href !== "/" && pathname?.startsWith(`${href}/`));

              if (isJoin) {
                return (
                  <li key={href}>
                    <Link
                      href={href}
                      className="inline-flex items-center justify-center bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-[14px] font-medium px-4 py-2 rounded-[var(--radius-sm)] transition-all duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                    >
                      {label}
                    </Link>
                  </li>
                );
              }

              return (
                <li key={href}>
                  <Link
                    href={href}
                    className={[
                      "relative inline-block py-1 text-[14px] font-medium leading-none transition-all duration-200",
                      "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] rounded-[var(--radius-sm)]",
                      "after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-[2px] after:w-full after:bg-[var(--accent)] after:origin-left after:transition-transform after:duration-200",
                      isActive
                        ? "text-[var(--text-primary)] after:scale-x-100"
                        : "text-[var(--text-secondary)] hover:text-[var(--accent)] after:scale-x-0 hover:after:scale-x-100",
                    ].join(" ")}
                  >
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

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
            "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-[var(--radius-sm)]",
          ].join(" ")}
        >
          <span
            className={[
              "block h-px w-full bg-[var(--text-primary)] transition-transform duration-200 origin-center",
              menuOpen ? "translate-y-[6px] rotate-45" : "",
            ].join(" ")}
          />
          <span
            className={[
              "block h-px w-full bg-[var(--text-primary)] transition-opacity duration-150",
              menuOpen ? "opacity-0" : "",
            ].join(" ")}
          />
          <span
            className={[
              "block h-px w-full bg-[var(--text-primary)] transition-transform duration-200 origin-center",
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
          className="md:hidden bg-[var(--bg-card)] border-t border-[var(--border)]"
        >
          <ul role="list" className="flex flex-col divide-y divide-[var(--border)]">
            {navLinks.map(({ href, label }) => {
              const isJoin = href === "/join";
              const isActive =
                pathname === href || (href !== "/" && pathname?.startsWith(`${href}/`));

              if (isJoin) {
                return (
                  <li key={href} className="p-4">
                    <Link
                      href={href}
                      className="block w-full text-center bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white text-sm font-medium px-4 py-2.5 rounded-[var(--radius-sm)] transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                    >
                      {label}
                    </Link>
                  </li>
                );
              }

              return (
                <li key={href}>
                  <Link
                    href={href}
                    className={[
                      "block px-6 py-3.5 text-[15px] font-medium transition-colors duration-200",
                      "focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[var(--accent)]",
                      isActive
                        ? "text-[var(--text-primary)] bg-[var(--bg-card-hover)] border-l-2 border-[var(--accent)]"
                        : "text-[var(--text-secondary)] hover:text-[var(--accent)] hover:bg-[var(--bg-card-hover)]",
                    ].join(" ")}
                  >
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </header>
  );
}
