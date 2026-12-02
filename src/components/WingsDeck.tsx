"use client";

import React, { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { Button } from "@/src/components/Button";
import { useReducedMotion } from "@/src/hooks/useReducedMotion";

export interface HomeWingItem {
  id: string;
  title: string;
  tagline: string;
  image?: string;
  technologies?: string[];
}

interface WingsDeckProps {
  wings: HomeWingItem[];
}

export function WingsDeck({ wings }: WingsDeckProps) {
  const prefersReduced = useReducedMotion();
  const runwayRef = useRef<HTMLDivElement | null>(null);
  const stickyRef = useRef<HTMLDivElement | null>(null);

  const [scrollProgress, setScrollProgress] = useState(0);
  const [manualIndex, setManualIndex] = useState<number | null>(null);
  const lockScrollY = useRef<number | null>(null);

  const total = wings.length;
  const effectiveProgress = manualIndex !== null ? manualIndex : scrollProgress;

  const activeIndex = Math.max(0, Math.min(total - 1, Math.round(effectiveProgress)));

  useEffect(() => {
    if (total <= 1) return;

    let frameId = 0;

    const updateProgress = () => {
      frameId = 0;
      const runway = runwayRef.current;
      const sticky = stickyRef.current;
      if (!runway || !sticky) return;

      // Release manual click lock once the user scrolls intentionally
      if (lockScrollY.current !== null && Math.abs(window.scrollY - lockScrollY.current) > 40) {
        lockScrollY.current = null;
        setManualIndex(null);
      }

      const headerHeight =
        parseFloat(
          getComputedStyle(document.documentElement).getPropertyValue("--site-header-height")
        ) || 70;
      const rect = runway.getBoundingClientRect();
      const stickyHeight = sticky.offsetHeight;
      const totalTravel = Math.max(1, rect.height - stickyHeight);
      const topDwell = Math.min(180, totalTravel * 0.25);
      const activeTravel = Math.max(1, totalTravel - topDwell);

      // Hold wing 0 steady briefly after pinning at headerHeight so scrolling into #wings doesn't flip wings prematurely
      const raw = (-rect.top + headerHeight - topDwell) / activeTravel;
      const clamped = Math.max(0, Math.min(1, raw));
      setScrollProgress(clamped * (total - 1));
    };

    const onScroll = () => {
      if (!frameId) {
        frameId = requestAnimationFrame(updateProgress);
      }
    };

    updateProgress();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });

    return () => {
      if (frameId) cancelAnimationFrame(frameId);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [total]);

  const selectWing = (index: number) => {
    const clampedIndex = Math.max(0, Math.min(total - 1, index));
    if (prefersReduced) {
      lockScrollY.current = window.scrollY;
      setManualIndex(clampedIndex);
      return;
    }

    const runway = runwayRef.current;
    const sticky = stickyRef.current;
    if (!runway || !sticky || total <= 1) {
      lockScrollY.current = window.scrollY;
      setManualIndex(clampedIndex);
      return;
    }

    const headerHeight =
      parseFloat(
        getComputedStyle(document.documentElement).getPropertyValue("--site-header-height")
      ) || 70;
    const totalTravel = Math.max(1, runway.offsetHeight - sticky.offsetHeight);
    const topDwell = Math.min(180, totalTravel * 0.25);
    const activeTravel = Math.max(1, totalTravel - topDwell);
    const runwayDocTop = runway.getBoundingClientRect().top + window.scrollY;
    const targetY =
      runwayDocTop -
      headerHeight +
      (clampedIndex === 0 ? 0 : topDwell + (clampedIndex / (total - 1)) * activeTravel);

    lockScrollY.current = null;
    setManualIndex(null);
    window.scrollTo({
      top: Math.max(0, targetY),
      behavior: "smooth",
    });
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      selectWing(activeIndex - 1);
    } else if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      selectWing(activeIndex + 1);
    }
  };

  if (total === 0) return null;

  return (
    <div ref={runwayRef} className="wings-runway">
      <div
        ref={stickyRef}
        className="wings-sticky-panel mx-auto max-w-[var(--container-max)] px-5 py-6 sm:px-6 sm:py-8"
      >
        {/* Header sits directly with the pinned flashcards — no gap between title & cards */}
        <header className="mb-4">
          <h2 id="wings-heading" data-scroll-reveal="heading" className="text-3xl font-bold tracking-tight sm:text-4xl">
            <span>Club wings</span>
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted" data-scroll-reveal="intro">
            Explore the teams behind the club’s engineering work and community.
          </p>
        </header>

        {/* Right-to-Left Horizontal Expand & Compress Accordion Stage */}
        <div
          role="region"
          aria-roledescription="carousel"
          aria-label="Club wings interactive showcase"
          onKeyDown={handleKeyDown}
          className="wings-accordion-stage"
        >
          {wings.map((wing, index) => {
            const offset = index - effectiveProgress;
            const focus = Math.max(0, 1 - Math.abs(offset));
            const isExpanded = index === activeIndex;

            const cardVars = {
              "--wing-focus": focus.toFixed(3),
              "--wing-offset": offset.toFixed(3),
            } as CSSProperties;

            return (
              <article
                key={wing.id}
                style={{
                  ...cardVars,
                  background: isExpanded
                    ? "linear-gradient(145deg, #0E7490 0%, #155E75 55%, #0F172A 100%)"
                    : undefined,
                }}
                className={[
                  "wings-accordion-card overflow-hidden rounded-[24px] border",
                  isExpanded
                    ? "min-h-0 border-cyan-300/35 shadow-[0_18px_42px_-14px_rgba(14,116,144,0.34)]"
                    : "min-h-[48px] md:min-h-0 border-[var(--border)] bg-[var(--bg-card)] shadow-[var(--shadow-card)] hover:border-[var(--accent)]",
                ].join(" ")}
              >
                {isExpanded ? (
                  /* Expanded Showcase: Centered Animatic Text + Kinetic Wing Artwork Panel */
                  <div className="relative grid h-full w-full grid-cols-1 md:grid-cols-[minmax(0,1.12fr)_minmax(240px,0.88fr)] overflow-hidden">
                    {wing.image && (
                      <div aria-hidden="true" className="pointer-events-none absolute inset-0 opacity-[0.14]">
                        <Image
                          src={wing.image}
                          alt=""
                          fill
                          sizes="(max-width: 767px) 100vw, 60vw"
                          className="object-cover object-center blur-[2px] scale-110"
                        />
                      </div>
                    )}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 opacity-20"
                      style={{
                        backgroundImage:
                          "radial-gradient(rgba(248, 250, 252, 0.35) 1px, transparent 1px)",
                        backgroundSize: "22px 22px",
                      }}
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-20 left-1/3 h-44 w-64 -translate-x-1/2 rounded-full bg-cyan-300/20 blur-3xl"
                    />

                    {/* Left/Center Content Zone */}
                    <div className="relative z-10 flex flex-col items-center justify-between p-4 sm:p-8 text-center">
                      {/* Top Badge */}
                      <div>
                        <span className="inline-flex items-center gap-2 rounded-full border border-cyan-200/30 bg-white/10 px-3 py-0.5 sm:px-3.5 sm:py-1 text-[10px] sm:text-[11px] font-[var(--font-mono)] font-semibold uppercase tracking-widest text-cyan-100 backdrop-blur-sm">
                          <span className="h-1.5 w-1.5 rounded-full bg-cyan-300" />
                          <span>Club Wing {String(index + 1).padStart(2, "0")}</span>
                        </span>
                      </div>

                      {/* Centered Animatic Title, Tagline & Tech Chips */}
                      <div
                        className="mx-auto max-w-[38ch] space-y-2 sm:space-y-3 my-2.5 sm:my-4 transition-transform duration-300 motion-reduce:transition-none"
                        style={{
                          opacity: prefersReduced || manualIndex !== null ? 1 : Math.max(0.35, focus),
                          transform:
                            prefersReduced || manualIndex !== null
                              ? undefined
                              : `scale(${(0.94 + focus * 0.06).toFixed(3)})`,
                        }}
                      >
                        <h3
                          id={`home-wing-${wing.id}`}
                          className="font-[var(--font-heading)] text-2xl sm:text-[36px] font-extrabold tracking-tight leading-[1.1] !text-white"
                        >
                          {wing.title}
                        </h3>
                        <p className="mx-auto text-xs sm:text-[15px] leading-relaxed text-slate-100 line-clamp-2 sm:line-clamp-none">
                          {wing.tagline}
                        </p>

                        {wing.technologies && wing.technologies.length > 0 && (
                          <div className="flex flex-wrap items-center justify-center gap-1.5 pt-0.5 sm:pt-1">
                            {wing.technologies.slice(0, 4).map((tech) => (
                              <span
                                key={tech}
                                className="rounded-md border border-white/15 bg-white/10 px-2 py-0.5 sm:px-2.5 text-[10px] sm:text-[11px] font-[var(--font-mono)] text-cyan-100"
                              >
                                {tech}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Bottom Action & Counter */}
                      <div className="flex w-full flex-col items-center gap-1.5 sm:gap-2">
                        <Link
                          href={`/wings#${wing.id}`}
                          aria-labelledby={`home-wing-${wing.id}`}
                          className="group/link inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-[var(--font-mono)] font-semibold text-slate-900 shadow-sm hover:bg-cyan-50 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-200"
                        >
                          <span>Explore {wing.title}</span>
                          <ArrowUpRight
                            size={13}
                            aria-hidden="true"
                            className="transition-transform duration-200 group-hover/link:translate-x-0.5 group-hover/link:-translate-y-0.5"
                          />
                        </Link>

                        <span className="font-[var(--font-mono)] text-[11px] sm:text-xs tracking-widest text-cyan-200">
                          {String(index + 1).padStart(2, "0")} / {String(total).padStart(2, "0")}
                        </span>
                      </div>
                    </div>

                    {/* Right Kinetic Wing Image Window */}
                    {wing.image && (
                      <div className="relative z-10 flex items-center justify-center px-4 pb-4 md:py-6 md:pl-0 md:pr-7">
                        <div
                          className="relative w-full aspect-video overflow-hidden rounded-[14px] sm:rounded-[18px] border border-cyan-200/30 bg-[var(--bg-dark)] shadow-[0_18px_38px_-12px_rgba(8,145,178,0.45)] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                          style={{
                            transform:
                              prefersReduced || manualIndex !== null
                                ? undefined
                                : `translate3d(${(offset * 14).toFixed(1)}px, 0, 0) scale(${(0.95 + focus * 0.05).toFixed(3)})`,
                          }}
                        >
                          <Image
                            src={wing.image}
                            alt={`${wing.title} wing artwork`}
                            fill
                            sizes="(max-width: 767px) 100vw, 420px"
                            className="object-contain object-center transition-transform duration-700 ease-out"
                          />
                          <div
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-slate-950/55 via-transparent to-cyan-400/10"
                          />
                          <span className="pointer-events-none absolute bottom-3 right-3 rounded-full border border-white/20 bg-slate-950/75 px-2.5 py-0.5 text-[10px] font-[var(--font-mono)] uppercase tracking-wider text-cyan-100 backdrop-blur-sm">
                            {wing.title}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  /* Compressed Spine Card with Subtle Wing Artwork Tint */
                  <button
                    type="button"
                    onClick={() => selectWing(index)}
                    aria-label={`Show ${wing.title}`}
                    className="group relative flex h-full w-full cursor-pointer flex-row md:flex-col items-center justify-between overflow-hidden px-5 py-3.5 md:p-4 text-center transition-colors duration-200 hover:bg-[var(--bg-card-hover)] focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-accent"
                  >
                    {wing.image && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 opacity-[0.14] group-hover:opacity-25 transition-opacity duration-300"
                      >
                        <Image
                          src={wing.image}
                          alt=""
                          fill
                          sizes="120px"
                          className="object-cover object-center scale-110 transition-transform duration-500 group-hover:scale-100"
                        />
                        <div className="absolute inset-0 bg-[var(--bg-card)]/75" />
                      </div>
                    )}

                    <span className="relative z-10 font-[var(--font-mono)] text-xs font-bold text-[var(--accent-dark)]">
                      {String(index + 1).padStart(2, "0")}
                    </span>

                    <span className="relative z-10 font-[var(--font-heading)] text-sm font-bold tracking-tight text-[var(--text-primary)] md:[writing-mode:vertical-rl] md:rotate-180 select-none">
                      {wing.title}
                    </span>

                    <span className="relative z-10 inline-flex size-7 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--bg-card)]/90 text-[var(--text-secondary)] group-hover:border-[var(--accent)] group-hover:text-[var(--accent)] transition-colors">
                      <ArrowUpRight size={13} aria-hidden="true" />
                    </span>
                  </button>
                )}
              </article>
            );
          })}
        </div>

        {/* Bottom CTA sits tightly below the flashcards */}
        <div className="mt-4" data-scroll-reveal="intro">
          <Button href="/wings" variant="ghost" className="motion-reduce:transition-none">
            Explore all wings
          </Button>
        </div>
      </div>
    </div>
  );
}
