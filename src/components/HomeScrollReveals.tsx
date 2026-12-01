"use client";

import { useEffect } from "react";

export function HomeScrollReveals() {
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const targets = [...document.querySelectorAll<HTMLElement>(".home-story [data-scroll-reveal]")];
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (entry.intersectionRatio < 0.15) continue;
        entry.target.setAttribute("data-revealed", "");
        observer.unobserve(entry.target);
      }
    }, { rootMargin: "-70px 0px 0px", threshold: 0.15 });

    function syncPreference() {
      observer.disconnect();
      if (motion.matches) return;
      targets.filter(target => !target.hasAttribute("data-revealed")).forEach(target => observer.observe(target));
    }

    syncPreference();
    motion.addEventListener("change", syncPreference);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", syncPreference);
    };
  }, []);

  return null;
}
