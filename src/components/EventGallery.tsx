"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, MoveHorizontal, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode, type RefObject } from "react";
import { useReducedMotion } from "@/src/hooks/useReducedMotion";

export interface EventGalleryImage {
  src: string;
  alt: string;
  caption?: string;
}

interface EventGalleryProps {
  title: string;
  cover?: EventGalleryImage;
  gallery?: EventGalleryImage[];
  headingRef: RefObject<HTMLHeadingElement | null>;
  children?: ReactNode;
  triggerClassName?: string;
}

const iconButtonClass =
  "inline-flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/10 text-white hover:border-[var(--accent)] hover:bg-[var(--accent)] transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400";

const stackArrowClass =
  "inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/20 bg-slate-950/70 backdrop-blur-md text-white shadow-lg hover:border-cyan-400 hover:bg-[var(--accent)] hover:scale-105 active:scale-95 transition-all duration-200 motion-reduce:transition-none motion-reduce:transform-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400";

function getStackOffset(index: number, activeIndex: number, total: number): number {
  if (total <= 1) return 0;
  if (total === 2) {
    return index === activeIndex ? 0 : 1;
  }
  let offset = index - activeIndex;
  const half = Math.floor(total / 2);
  if (offset > half) offset -= total;
  if (offset < -half) offset += total;
  return offset;
}

export default function EventGallery({
  title,
  cover,
  gallery = [],
  headingRef,
  children,
  triggerClassName = "",
}: EventGalleryProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const prefersReduced = useReducedMotion();

  const [isOpen, setIsOpen] = useState(false);
  const [selectedSrc, setSelectedSrc] = useState<string>();
  const [failedSources, setFailedSources] = useState<ReadonlySet<string>>(() => new Set());

  // Pointer drag state for tactile slide-to-switch gestures on the top card
  const dragStartX = useRef<number | null>(null);
  const [dragOffset, setDragOffset] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const uniqueImages = new Map<string, EventGalleryImage>();
  for (const image of cover ? [cover, ...gallery] : gallery) {
    if (image.src && !failedSources.has(image.src) && !uniqueImages.has(image.src)) {
      uniqueImages.set(image.src, image);
    }
  }
  const images = [...uniqueImages.values()];
  const currentIndex = Math.max(0, images.findIndex((image) => image.src === selectedSrc));
  const current = images[currentIndex];
  const canBrowse = images.length > 1;

  useEffect(() => {
    if (!isOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const dialog = dialogRef.current;
    if (!current) {
      dialog?.close();
    } else if (!dialog?.contains(document.activeElement)) {
      closeRef.current?.focus();
    }
  }, [isOpen, current, canBrowse]);

  function openGallery() {
    setSelectedSrc(undefined);
    setDragOffset(0);
    setIsDragging(false);
    dialogRef.current?.showModal();
    closeRef.current?.focus();
    setIsOpen(true);
  }

  function handleClose() {
    setIsOpen(false);
    setDragOffset(0);
    setIsDragging(false);
    (triggerRef.current ?? headingRef.current)?.focus();
  }

  function removeFailedImage(src: string) {
    setFailedSources((previous) => (previous.has(src) ? previous : new Set(previous).add(src)));
  }

  function move(offset: number) {
    if (images.length <= 1) return;
    const next = (currentIndex + offset + images.length) % images.length;
    setSelectedSrc(images[next].src);
  }

  function handleCardPointerDown(e: PointerEvent<HTMLDivElement>) {
    if (!canBrowse) return;
    dragStartX.current = e.clientX;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function handleCardPointerMove(e: PointerEvent<HTMLDivElement>) {
    if (!isDragging || dragStartX.current === null) return;
    const delta = e.clientX - dragStartX.current;
    setDragOffset(Math.max(-160, Math.min(160, delta)));
  }

  function handleCardPointerEnd() {
    if (!isDragging) return;
    if (dragOffset <= -55) {
      move(1);
    } else if (dragOffset >= 55) {
      move(-1);
    }
    dragStartX.current = null;
    setIsDragging(false);
    setDragOffset(0);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDialogElement>) {
    if (canBrowse && (event.key === "ArrowLeft" || event.key === "ArrowRight")) {
      event.preventDefault();
      move(event.key === "ArrowLeft" ? -1 : 1);
    }
    if (event.key === "Tab") {
      const buttons = event.currentTarget.querySelectorAll("button");
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  if (!current && !isOpen) return null;

  return (
    <>
      {current && children && (
        <button
          ref={triggerRef}
          type="button"
          aria-haspopup="dialog"
          aria-label={`Open gallery (${images.length} photos) for ${title}`}
          onClick={openGallery}
          className={triggerClassName}
        >
          {children}
        </button>
      )}

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClose={handleClose}
        onKeyDown={handleKeyDown}
        className="m-auto max-h-[calc(100dvh_-_1.5rem)] w-[calc(100%_-_1.5rem)] max-w-5xl overflow-y-auto overscroll-contain rounded-[24px] border border-white/15 bg-slate-950/95 backdrop-blur-xl p-4 text-white shadow-[0_28px_70px_-15px_rgba(0,0,0,0.85)] backdrop:bg-slate-950/80 backdrop:backdrop-blur-sm sm:p-6"
      >
        {/* Header Bar */}
        <div className="mb-4 flex items-center justify-between gap-3 border-b border-white/10 pb-3">
          <h2 id={titleId} className="min-w-0 text-base font-semibold !text-white [overflow-wrap:anywhere] sm:text-lg">
            {title}
          </h2>

          <div className="flex items-center gap-3 shrink-0">
            <p role="status" className="text-xs font-[var(--font-mono)] text-slate-300 bg-white/10 px-2.5 py-1 rounded-full">
              {String(currentIndex + 1).padStart(2, "0")} / {String(images.length).padStart(2, "0")}
            </p>
            <button
              ref={closeRef}
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close gallery"
              className={iconButtonClass}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </div>

        {isOpen && current && (
          <>
            {/* Interactive 3D Layered Photo Stack Stage */}
            <div className="relative mx-auto w-full max-w-4xl aspect-[4/3] sm:aspect-[16/10] flex items-center justify-center overflow-hidden select-none">
              {images.map((image, index) => {
                const offset = getStackOffset(index, currentIndex, images.length);
                const absOffset = Math.abs(offset);
                // Render center card and up to 2 layered stack cards on each side
                if (absOffset > 2) return null;

                const isFront = offset === 0;
                const zIndex = 30 - absOffset * 10;
                const translateXPercent = offset * 15;
                const dragDelta = isFront ? dragOffset : 0;
                const translateY = absOffset * 10;
                const scale = 1 - absOffset * 0.085;
                const rotate = offset * 3.5 + (isFront ? dragOffset * 0.035 : 0);
                const opacity = isFront ? 1 : absOffset === 1 ? 0.78 : 0.45;

                return (
                  <div
                    key={image.src}
                    onClick={() => {
                      if (!isFront && Math.abs(dragOffset) < 10) {
                        setSelectedSrc(image.src);
                      }
                    }}
                    onPointerDown={isFront ? handleCardPointerDown : undefined}
                    onPointerMove={isFront ? handleCardPointerMove : undefined}
                    onPointerUp={isFront ? handleCardPointerEnd : undefined}
                    onPointerCancel={isFront ? handleCardPointerEnd : undefined}
                    className={[
                      "absolute w-[84%] sm:w-[76%] md:w-[70%] aspect-[4/3] sm:aspect-[16/10] overflow-hidden bg-slate-900",
                      "rounded-tl-[28px] rounded-tr-[14px] rounded-br-[28px] rounded-bl-[14px]",
                      "border shadow-[0_24px_48px_-12px_rgba(0,0,0,0.75)]",
                      isFront
                        ? "border-cyan-400/50 cursor-grab active:cursor-grabbing ring-1 ring-white/15"
                        : "border-white/15 cursor-pointer hover:brightness-110",
                      isDragging || prefersReduced
                        ? "transition-none"
                        : "transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]",
                    ].join(" ")}
                    style={{
                      zIndex,
                      opacity,
                      transform: `translate3d(calc(${translateXPercent}% + ${dragDelta}px), ${translateY}px, 0) scale(${scale}) rotate(${rotate}deg)`,
                      touchAction: isFront ? "pan-y" : "auto",
                    }}
                  >
                    {/* Ambient blurred color backdrop (eliminates empty edge bars behind portrait posters) */}
                    <Image
                      src={image.src}
                      alt=""
                      fill
                      aria-hidden="true"
                      sizes="(max-width: 640px) 84vw, (max-width: 1024px) 76vw, 680px"
                      className="object-cover object-center scale-115 blur-2xl opacity-45 brightness-75 pointer-events-none"
                    />

                    {/* Crisp dark glass sheen */}
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-slate-950/40 pointer-events-none"
                    />

                    {/* Foreground sharp image */}
                    <Image
                      src={image.src}
                      alt={isFront ? image.alt : ""}
                      fill
                      sizes="(max-width: 640px) 84vw, (max-width: 1024px) 76vw, 720px"
                      priority={isFront}
                      draggable={false}
                      className="object-contain object-center p-1.5 sm:p-2 pointer-events-none drop-shadow-[0_12px_24px_rgba(0,0,0,0.5)]"
                      onError={() => removeFailedImage(image.src)}
                    />
                  </div>
                );
              })}

              {/* Floating Side Navigation Chevrons */}
              {canBrowse && (
                <>
                  <button
                    type="button"
                    onClick={() => move(-1)}
                    aria-label="Previous image"
                    className={`${stackArrowClass} absolute left-2 sm:left-4 z-40`}
                  >
                    <ChevronLeft size={20} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => move(1)}
                    aria-label="Next image"
                    className={`${stackArrowClass} absolute right-2 sm:right-4 z-40`}
                  >
                    <ChevronRight size={20} aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            {/* Caption & Swipe Hint */}
            <div className="mt-2 mb-3 text-center space-y-1 min-h-[2rem]">
              <p className="mx-auto text-sm text-slate-100 font-medium">
                {current.caption ?? current.alt}
              </p>
              {canBrowse && (
                <p className="inline-flex items-center justify-center gap-1.5 text-[11px] font-[var(--font-mono)] text-slate-400">
                  <MoveHorizontal size={12} aria-hidden="true" />
                  <span>Slide card, click stacked photos, or use arrow keys</span>
                </p>
              )}
            </div>

            {/* Interactive Sliding Deck Thumbnails */}
            {canBrowse && (
              <div
                role="group"
                aria-label="Gallery thumbnails"
                className="flex flex-wrap justify-center gap-2.5 pt-2 border-t border-white/10"
              >
                {images.map((image, index) => {
                  const active = image.src === current.src;
                  return (
                    <button
                      key={image.src}
                      type="button"
                      aria-label={`Show image ${index + 1}. ${image.alt}`}
                      aria-pressed={active}
                      onClick={() => setSelectedSrc(image.src)}
                      className={[
                        "group relative w-14 sm:w-20 aspect-[4/3] bg-slate-900 cursor-pointer overflow-hidden",
                        "rounded-tl-[12px] rounded-tr-[6px] rounded-br-[12px] rounded-bl-[6px] hover:rounded-lg",
                        "border-2 transition-all duration-300 motion-reduce:transition-none motion-reduce:transform-none",
                        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-400",
                        active
                          ? "border-cyan-400 scale-110 ring-2 ring-cyan-400/30 shadow-md z-10"
                          : "border-white/15 opacity-65 hover:opacity-100 hover:border-white/50 hover:-translate-y-0.5",
                      ].join(" ")}
                    >
                      <Image
                        src={image.src}
                        alt=""
                        fill
                        sizes="(max-width: 640px) 56px, 80px"
                        loading="lazy"
                        className="object-contain object-center p-0.5 transition-transform duration-300 ease-out group-hover:scale-105 motion-reduce:transform-none"
                        onError={() => removeFailedImage(image.src)}
                      />
                    </button>
                  );
                })}
              </div>
            )}
          </>
        )}
      </dialog>
    </>
  );
}
