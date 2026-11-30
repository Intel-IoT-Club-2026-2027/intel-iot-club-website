"use client";

import { useEffect, useState } from "react";
import { WingIcon } from "@/src/components/WingIcon";

interface WingNavProps {
  wings: {
    id: string;
    name: string;
  }[];
}

export function WingNav({ wings }: WingNavProps) {
  const [activeWing, setActiveWing] = useState<string>(wings[0]?.id || "");

  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY + 180;
      for (let i = wings.length - 1; i >= 0; i--) {
        const el = document.getElementById(wings[i].id);
        if (el && el.offsetTop <= scrollPosition) {
          setActiveWing(wings[i].id);
          break;
        }
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, [wings]);

  const scrollToWing = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    e.preventDefault();
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      setActiveWing(id);
      window.history.pushState(null, "", `#${id}`);
    }
  };

  return (
    <nav aria-label="Jump to wing" className="mt-8 flex flex-wrap gap-2.5">
      {wings.map((wing, i) => {
        const isActive = activeWing === wing.id;
        return (
          <a
            key={wing.id}
            href={`#${wing.id}`}
            onClick={(e) => scrollToWing(e, wing.id)}
            className={`inline-flex items-center gap-2 text-xs font-[var(--font-mono)] px-3.5 py-1.5 rounded-[var(--radius-sm)] border transition-all duration-200 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
              isActive
                ? "bg-[var(--accent)] text-white border-[var(--accent)] shadow-sm font-medium -translate-y-0.5"
                : "text-[var(--text-secondary)] bg-[var(--bg-page)] border-[var(--border)] hover:text-[var(--text-primary)] hover:border-[var(--accent)] hover:bg-[var(--bg-card-hover)]"
            }`}
          >
            <WingIcon
              id={wing.id}
              className={`w-3.5 h-3.5 ${isActive ? "text-white" : "text-[var(--accent)]"}`}
            />
            <span className={isActive ? "text-white font-bold" : "text-[var(--accent)] font-semibold"}>
              {`0${i + 1}`}
            </span>
            <span>{wing.name}</span>
          </a>
        );
      })}
    </nav>
  );
}
