"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";

const NAV_LINKS = [
  { href: "/projects", label: "Projects" },
  { href: '/events', label: 'Events' },
  { href: "/wings", label: "Wings" },
  { href: "/lab", label: "Lab" },
  { href: "/programme", label: "Programme" },
  { href: "/team", label: "Team" },
  { href: "/join", label: "Join" },
] as const;

export function Header() {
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
      <div
        className="mx-auto flex items-center justify-between px-6 py-4 max-w-[var(--container-max)]"
      >
        {/* Logo */}
        <Link
          href="/"
          className={[
            "flex items-center",
            "hover:opacity-80 transition-opacity duration-[var(--dur-fast)]",
            "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent rounded-[var(--radius-control)]",
          ].join(" ")}
        >
          <Image
            src="/logo.jpeg"
            alt="Intel IoT Club Logo"
            width={120}
            height={40}
            className="h-10 w-auto"
            style={{ width: "auto" }}
            priority
          />
        </Link>

        {/* Desktop nav */}
        <nav aria-label="Primary navigation" className="hidden md:block">
          <ul role="list" className="flex items-center gap-x-8">
            {NAV_LINKS.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  className={[
                    "text-sm text-muted leading-none",
                    "underline decoration-transparent underline-offset-4 decoration-1",
                    "hover:text-ink hover:decoration-border",
                    "transition-all duration-[var(--dur-fast)]",
                    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent rounded-[var(--radius-control)]",
                  ].join(" ")}
                >
                  {label}
                </Link>
              </li>
            ))}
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
          className="md:hidden bg-surface border-t border-border"
        >
          <ul role="list" className="flex flex-col divide-y divide-border">
            {NAV_LINKS.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  onClick={() => setMenuOpen(false)}
                  className={[
                    "block px-6 py-4 text-base text-ink",
                    "hover:text-accent hover:bg-accent-dim",
                    "transition-colors duration-[var(--dur-fast)]",
                    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-accent",
                  ].join(" ")}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  );
}
