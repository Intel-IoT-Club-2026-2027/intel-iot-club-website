"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useReducedMotion } from "@/src/hooks/useReducedMotion";

export interface HomeEventSlide {
  id: string;
  title: string;
  tagline: string;
  category: string;
  date: string;
  formattedDate: string;
  venue?: string;
  mode?: string;
  participants?: string;
  image: string;
  imageAlt: string;
  galleryCount: number;
}

interface EventsSlideshowProps {
  events: HomeEventSlide[];
}

const SLIDE_INTERVAL_MS = 2500;

export function EventsSlideshow({ events }: EventsSlideshowProps) {
  const prefersReduced = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [hasFocus, setHasFocus] = useState(false);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const total = events.length;
  const current = events[activeIndex] ?? events[0];
  const autoplayActive = !prefersReduced && !isPaused && !isHovered && !hasFocus && total > 1;

  useEffect(() => {
    if (!autoplayActive) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % total);
    }, SLIDE_INTERVAL_MS);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [autoplayActive, total, activeIndex]);

  if (!current) return null;

  const goPrev = () => setActiveIndex((prev) => (prev - 1 + total) % total);
  const goNext = () => setActiveIndex((prev) => (prev + 1) % total);

  return (
    <div
      className="space-y-3"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocusCapture={() => setHasFocus(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setHasFocus(false);
      }}
      role="region"
      aria-roledescription="carousel"
      aria-label="Events slideshow"
    >
      {/* Minimal Playback & Step Controls */}
      <div className="flex items-center justify-end gap-1.5">
        <button
          type="button"
          onClick={() => setIsPaused((p) => !p)}
          aria-label={isPaused ? "Resume slideshow" : "Pause slideshow"}
          className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent-dark)] hover:text-[var(--text-primary)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          {isPaused ? <Play size={13} aria-hidden="true" /> : <Pause size={13} aria-hidden="true" />}
        </button>
        <button
          type="button"
          onClick={goPrev}
          aria-label="Previous event"
          className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent-dark)] hover:text-[var(--text-primary)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <ChevronLeft size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={goNext}
          aria-label="Next event"
          className="inline-flex size-8 cursor-pointer items-center justify-center rounded-[8px] border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:border-[var(--accent-dark)] hover:text-[var(--text-primary)] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <ChevronRight size={15} aria-hidden="true" />
        </button>
      </div>

      {/* Main Clickable Slide Stage -> Continuous Crossfade & Glide (no DOM remount flicker) */}
      <Link
        href={`/events#${current.id}`}
        className="group relative block overflow-hidden rounded-[16px] border border-[var(--border-strong)] bg-[var(--bg-card)] shadow-[var(--shadow-card)] transition-all duration-300 hover:border-[var(--accent-dark)] hover:shadow-[var(--shadow-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        {/* Top segmented progress indicators across slides */}
        <div aria-hidden="true" className="flex gap-px bg-[var(--border)] h-[3px]">
          {events.map((item, idx) => (
            <span
              key={item.id}
              className={[
                "flex-1 transition-colors duration-500 ease-out",
                idx <= activeIndex ? "bg-[var(--accent-dark)]" : "bg-[var(--bg-surface)]",
              ].join(" ")}
            />
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          {/* Layered Event Photos: keep all decoded & crossfade smoothly over 750ms */}
          <div className="relative aspect-[16/10] w-full overflow-hidden bg-slate-900">
            {events.map((item, idx) => {
              const isCurrent = idx === activeIndex;
              const isBefore = (idx - activeIndex + total) % total > total / 2;
              return (
                <div
                  key={item.id}
                  aria-hidden={!isCurrent}
                  className={[
                    "absolute inset-0 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                    isCurrent
                      ? "z-10 opacity-100 scale-100 translate-x-0"
                      : isBefore
                        ? "z-0 opacity-0 scale-[1.03] -translate-x-4 pointer-events-none"
                        : "z-0 opacity-0 scale-[1.03] translate-x-4 pointer-events-none",
                  ].join(" ")}
                >
                  <Image
                    src={item.image}
                    alt={isCurrent ? item.imageAlt : ""}
                    fill
                    sizes="(max-width: 767px) 100vw, (max-width: 1152px) 55vw, 630px"
                    className="object-cover object-center transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03] motion-reduce:group-hover:scale-100"
                  />
                </div>
              );
            })}

            {current.galleryCount > 0 && (
              <span className="pointer-events-none absolute bottom-3 left-3 z-20 rounded-[6px] border border-white/20 bg-slate-950/80 px-2.5 py-0.5 font-[var(--font-mono)] text-[11px] text-white backdrop-blur-sm">
                +{current.galleryCount} photos
              </span>
            )}
          </div>

          {/* Layered Editorial Details Panel: stacked in place so height stays rock-solid while content cross-glides */}
          <div className="grid border-t md:border-t-0 md:border-l border-[var(--border)]">
            {events.map((item, idx) => {
              const isCurrent = idx === activeIndex;
              return (
                <div
                  key={item.id}
                  aria-hidden={!isCurrent}
                  className={[
                    "col-start-1 row-start-1 flex flex-col justify-between p-5 sm:p-6 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                    isCurrent
                      ? "opacity-100 translate-y-0 z-10"
                      : "opacity-0 translate-y-2 pointer-events-none z-0",
                  ].join(" ")}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs font-[var(--font-mono)] text-[var(--text-secondary)]">
                      <time dateTime={item.date}>{item.formattedDate}</time>
                      <span className="rounded-[5px] border border-[var(--border)] bg-[var(--bg-surface)] px-2 py-0.5 text-[11px] text-[var(--text-primary)]">
                        {item.category}
                      </span>
                    </div>

                    <h3 className="font-[var(--font-heading)] text-xl font-bold tracking-tight leading-snug text-[var(--text-primary)] group-hover:text-[var(--accent-dark)] transition-colors">
                      {item.title}
                    </h3>

                    <p className="text-sm leading-relaxed text-[var(--text-secondary)] line-clamp-3">
                      {item.tagline}
                    </p>
                  </div>

                  <div className="mt-5 pt-3 border-t border-[var(--border)] flex items-center justify-between gap-3 text-xs">
                    <span className="font-[var(--font-mono)] text-[var(--text-secondary)] truncate">
                      {[item.venue || item.mode, item.participants].filter(Boolean).join(" · ")}
                    </span>

                    <span className="inline-flex shrink-0 items-center gap-1 font-[var(--font-mono)] font-semibold text-[var(--accent-dark)]">
                      Open event
                      <ArrowUpRight
                        size={13}
                        aria-hidden="true"
                        className="transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                      />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Link>

      {/* Bottom Interactive Selector Strip */}
      <div
        role="group"
        aria-label="Choose event slide"
        className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))]"
      >
        {events.map((item, idx) => {
          const isSelected = idx === activeIndex;
          return (
            <button
              key={item.id}
              type="button"
              aria-pressed={isSelected}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") setActiveIndex(idx);
              }}
              onClick={() => setActiveIndex(idx)}
              className={[
                "group/tab flex cursor-pointer items-center gap-2.5 rounded-[10px] border p-2 text-left transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                isSelected
                  ? "border-[var(--accent-dark)] bg-[var(--bg-card)] shadow-xs"
                  : "border-[var(--border)] bg-[var(--bg-card)]/60 hover:border-[var(--border-strong)] hover:bg-[var(--bg-card)]",
              ].join(" ")}
            >
              <div className="relative w-12 aspect-[4/3] shrink-0 overflow-hidden rounded-[5px] bg-slate-200">
                <Image
                  src={item.image}
                  alt=""
                  aria-hidden="true"
                  fill
                  sizes="48px"
                  className="object-cover object-center"
                />
              </div>
              <div className="min-w-0 flex-1">
                <span className="block font-[var(--font-mono)] text-[10px] text-[var(--text-secondary)]">
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span
                  className={[
                    "block truncate text-xs font-medium transition-colors duration-200",
                    isSelected ? "text-[var(--accent-dark)]" : "text-[var(--text-primary)]",
                  ].join(" ")}
                >
                  {item.title.split("–")[0].split("(")[0].trim()}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
