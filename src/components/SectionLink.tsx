"use client";

import Link from "next/link";
import type { MouseEvent, ReactNode } from "react";

interface SectionLinkProps {
  href: `/#${string}`;
  className?: string;
  children: ReactNode;
}

/** Smoothly scrolls to a homepage section even if the current URL already has that hash. */
export function SectionLink({ href, className, children }: SectionLinkProps) {
  const sectionId = href.slice(2);

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    if (window.location.pathname !== "/") return;

    const target = document.getElementById(sectionId);
    if (!target) return;

    event.preventDefault();
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reduceMotion ? "instant" : "smooth", block: "start" });

    if (window.location.hash !== `#${sectionId}`) {
      window.history.pushState(null, "", href);
    }

    target.focus({ preventScroll: true });
  };

  return (
    <Link href={href} onClick={handleClick} className={className}>
      {children}
    </Link>
  );
}
