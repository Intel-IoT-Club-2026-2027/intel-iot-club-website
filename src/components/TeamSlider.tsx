"use client";

import { useRef, useState, useEffect, useCallback } from "react";
import Image from "next/image";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { TeamMember, WingId } from "@/src/components/TeamDirectory";

interface TeamSliderProps {
  members: TeamMember[];
}

function getWingLabel(wing: WingId): string {
  switch (wing) {
    case "ai-software":
      return "AI & Software";
    case "physical-ai":
      return "Physical AI";
    case "pr":
      return "PR & Outreach";
    default:
      return "Specialist Wing";
  }
}

export function TeamSlider({ members }: TeamSliderProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);

  const updateScrollState = useCallback(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 10);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 10);

    // Approximate active index from card width
    const cardWidth = el.firstElementChild
      ? (el.firstElementChild as HTMLElement).offsetWidth + 24
      : 340;
    const idx = Math.min(
      members.length - 1,
      Math.max(0, Math.round(scrollLeft / cardWidth))
    );
    setActiveIndex(idx);
  }, [members.length]);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    updateScrollState();
    el.addEventListener("scroll", updateScrollState, { passive: true });
    window.addEventListener("resize", updateScrollState);

    return () => {
      el.removeEventListener("scroll", updateScrollState);
      window.removeEventListener("resize", updateScrollState);
    };
  }, [updateScrollState]);

  // Smooth automatic right-to-left moving transition with pause-on-hover
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;

    let timer: NodeJS.Timeout;

    const startAutoplay = () => {
      timer = setInterval(() => {
        if (!el) return;
        const cardWidth = el.firstElementChild
          ? (el.firstElementChild as HTMLElement).offsetWidth + 24
          : 340;
        if (el.scrollLeft + el.clientWidth >= el.scrollWidth - 20) {
          el.scrollTo({ left: 0, behavior: "smooth" });
        } else {
          el.scrollBy({ left: cardWidth, behavior: "smooth" });
        }
      }, 3500);
    };

    const stopAutoplay = () => {
      clearInterval(timer);
    };

    startAutoplay();
    el.addEventListener("mouseenter", stopAutoplay);
    el.addEventListener("mouseleave", startAutoplay);
    el.addEventListener("focusin", stopAutoplay);
    el.addEventListener("focusout", startAutoplay);

    return () => {
      stopAutoplay();
      el.removeEventListener("mouseenter", stopAutoplay);
      el.removeEventListener("mouseleave", startAutoplay);
      el.removeEventListener("focusin", stopAutoplay);
      el.removeEventListener("focusout", startAutoplay);
    };
  }, []);

  const scrollByDirection = (direction: "left" | "right") => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const cardWidth = el.firstElementChild
      ? (el.firstElementChild as HTMLElement).offsetWidth + 24
      : 340;
    const amount = direction === "left" ? -cardWidth : cardWidth;
    el.scrollBy({ left: amount, behavior: "smooth" });
  };

  const scrollToIndex = (index: number) => {
    const el = scrollContainerRef.current;
    if (!el) return;

    const cards = el.querySelectorAll<HTMLElement>("[data-slider-card]");
    if (cards[index]) {
      cards[index].scrollIntoView({
        behavior: "smooth",
        inline: "start",
        block: "nearest",
      });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      scrollByDirection("left");
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      scrollByDirection("right");
    }
  };

  return (
    <div
      className="relative w-full"
      role="region"
      aria-roledescription="carousel"
      aria-label="Leadership Team Members"
      onKeyDown={handleKeyDown}
    >
      {/* Top Controls: Pagination Counter & Navigation Buttons */}
      <div className="flex items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-2">
          <span className="font-[var(--font-mono)] text-xs text-[var(--accent)] font-semibold tracking-wide">
            {String(activeIndex + 1).padStart(2, "0")}
          </span>
          <span className="font-[var(--font-mono)] text-xs text-[var(--text-secondary)]">
            / {String(members.length).padStart(2, "0")} members
          </span>
        </div>

        {/* Sliding Arrows Controls */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => scrollByDirection("left")}
            disabled={!canScrollLeft}
            aria-label="Previous team member"
            className="w-9 h-9 rounded-full border border-[var(--border)] bg-[var(--bg-card)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent)] hover:bg-[var(--bg-card-hover)] disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] cursor-pointer"
          >
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => scrollByDirection("right")}
            disabled={!canScrollRight}
            aria-label="Next team member"
            className="w-9 h-9 rounded-full border border-[var(--border)] bg-[var(--bg-card)] flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent)] hover:bg-[var(--bg-card-hover)] disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] cursor-pointer"
          >
            <ChevronRight size={18} aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Horizontal Sliding Cards Track */}
      <div
        ref={scrollContainerRef}
        tabIndex={0}
        aria-label="Team members slider track. Use arrow keys to navigate."
        className="flex gap-6 overflow-x-auto scroll-smooth snap-x snap-mandatory py-4 px-1 -mx-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] rounded-[var(--radius-md)] scrollbar-none"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {members.map((member) => {
          const isUnconfirmed = member.confirmed === false;
          return (
            <article
              key={member.id}
              data-slider-card
              className="snap-start shrink-0 w-[290px] sm:w-[320px] md:w-[340px] flex flex-col justify-between p-6 bg-[var(--bg-card)] border border-[var(--border)] rounded-[var(--radius-lg)] shadow-[var(--shadow-card)] transition-all duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] hover:scale-[1.03] hover:-translate-y-2 hover:border-[var(--accent)] hover:shadow-[var(--shadow-hover)] motion-reduce:hover:transform-none group select-none"
            >
              <div>
                {/* Header: Blank Avatar & Wing Label */}
                <div className="flex items-start justify-between gap-4 mb-5">
                  <div className="relative w-20 h-20 rounded-full border-2 border-[var(--accent-light)] bg-[var(--bg-card-hover)] overflow-hidden shrink-0 shadow-inner group-hover:border-[var(--accent)] transition-colors duration-300">
                    <Image
                      src={member.avatar || "/images/blank-avatar.svg"}
                      alt={`${member.name}'s profile avatar`}
                      width={80}
                      height={80}
                      className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-105 motion-reduce:group-hover:scale-100"
                    />
                  </div>

                  <span className="text-[11px] font-[var(--font-mono)] text-[var(--text-secondary)] bg-[var(--bg-page)] border border-[var(--border)] px-2.5 py-1 rounded-[var(--radius-sm)]">
                    {getWingLabel(member.wing)}
                  </span>
                </div>

                {/* Member Name */}
                <h3 className="font-[var(--font-heading)] text-[20px] font-bold text-[var(--text-primary)] leading-tight tracking-[-0.01em] group-hover:text-[var(--accent-text)] transition-colors duration-200">
                  {member.name}
                </h3>

                {/* Role Pill */}
                <div className="mt-2 flex items-center gap-2 flex-wrap">
                  <span className="inline-block bg-[var(--accent-light)] text-[var(--accent-dark)] rounded-[var(--radius-full)] px-3 py-0.5 text-xs font-medium">
                    {member.role}
                  </span>
                  {isUnconfirmed && (
                    <span className="inline-block border border-[var(--border)] text-[var(--text-muted)] rounded-[var(--radius-full)] px-2.5 py-0.5 text-[11px] font-[var(--font-mono)]">
                      In appointment
                    </span>
                  )}
                </div>

                {/* Bio / Description */}
                <p className="mt-4 text-sm font-[var(--font-body)] text-[var(--text-secondary)] leading-relaxed line-clamp-3">
                  {member.bio || member.summary || member.description}
                </p>

                {/* Key Skills Pills */}
                {member.keySkills && member.keySkills.length > 0 && (
                  <div className="mt-4 flex flex-wrap gap-1.5" aria-label="Key competencies">
                    {member.keySkills.slice(0, 3).map((skill) => (
                      <span
                        key={skill}
                        className="text-[11px] font-[var(--font-mono)] text-[var(--text-secondary)] bg-[var(--bg-card-hover)] border border-[var(--border)] rounded-[var(--radius-sm)] px-2 py-0.5"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Card Footer: Profile Link */}
              <div className="mt-6 pt-4 border-t border-[var(--border)] flex items-center justify-between text-xs">
                <span className="font-[var(--font-mono)] text-[var(--text-muted)] text-[11px]">
                  {member.focus ? member.focus.split(",")[0] : "Core leadership"}
                </span>
                <Link
                  href={`/team#${member.id}`}
                  className="font-semibold text-[var(--accent-text)] hover:text-[var(--accent-hover)] transition-colors duration-200 inline-flex items-center gap-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] rounded-[var(--radius-sm)]"
                >
                  Details →
                </Link>
              </div>
            </article>
          );
        })}
      </div>

      {/* Slider Pagination Dots */}
      <div className="flex items-center justify-center gap-2 mt-6">
        {members.map((member, idx) => (
          <button
            key={member.id}
            type="button"
            onClick={() => scrollToIndex(idx)}
            aria-label={`Go to slide ${idx + 1} (${member.name})`}
            className={`h-2 rounded-full transition-all duration-300 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${
              idx === activeIndex
                ? "w-7 bg-[var(--accent)]"
                : "w-2 bg-[var(--border-strong)] hover:bg-[var(--accent-light)]"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
