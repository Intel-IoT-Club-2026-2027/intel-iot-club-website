"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, Images, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { Button } from "./Button";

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
}

const iconButtonClass = "inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-[var(--radius-control)] border border-border text-ink hover:border-accent hover:text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";
const navigationButtonClass = "min-h-11 gap-1 px-3 motion-reduce:transition-none motion-reduce:active:translate-y-0 motion-reduce:active:scale-100";

export default function EventGallery({ title, cover, gallery = [], headingRef }: EventGalleryProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedSrc, setSelectedSrc] = useState<string>();
  const [failedSources, setFailedSources] = useState<ReadonlySet<string>>(() => new Set());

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
    dialogRef.current?.showModal();
    closeRef.current?.focus();
    setIsOpen(true);
  }

  function handleClose() {
    setIsOpen(false);
    (triggerRef.current ?? headingRef.current)?.focus();
  }

  function removeFailedImage(src: string) {
    setFailedSources((previous) => previous.has(src) ? previous : new Set(previous).add(src));
  }

  function move(offset: number) {
    const next = (currentIndex + offset + images.length) % images.length;
    setSelectedSrc(images[next].src);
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
    <div className="mb-4">
      {current && (
        <button
          ref={triggerRef}
          type="button"
          aria-haspopup="dialog"
          aria-label={`View Gallery (${images.length}) for ${title}`}
          onClick={openGallery}
          className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-[var(--radius-control)] border border-border px-3 text-sm font-semibold text-accent hover:border-accent hover:bg-accent-light focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <Images size={16} aria-hidden="true" />
          View Gallery ({images.length})
        </button>
      )}

      <dialog
        ref={dialogRef}
        aria-labelledby={titleId}
        onClose={handleClose}
        onKeyDown={handleKeyDown}
        className="m-auto max-h-[calc(100dvh_-_1.5rem)] w-[calc(100%_-_1.5rem)] max-w-5xl overflow-y-auto overscroll-contain rounded-[var(--radius-panel)] border border-border bg-surface p-3 text-ink shadow-[var(--shadow-strong)] backdrop:bg-[var(--bg-dark)]/70 sm:p-5"
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 id={titleId} className="min-w-0 text-base font-semibold [overflow-wrap:anywhere] sm:text-lg">
            {title}
          </h2>
          <button
            ref={closeRef}
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close gallery"
            className={iconButtonClass}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        {isOpen && current && (
          <>
            <figure>
              <div className="relative h-[min(55dvh,34rem)] overflow-hidden rounded-[var(--radius-control)] border border-border bg-card-hover">
                <Image
                  key={current.src}
                  src={current.src}
                  alt={current.alt}
                  fill
                  sizes="(min-width: 1048px) 980px, 90vw"
                  className="object-contain"
                  onError={() => removeFailedImage(current.src)}
                />
              </div>
              {current.caption && (
                <figcaption className="mt-2 text-center text-sm text-muted">{current.caption}</figcaption>
              )}
            </figure>
            <div className="my-3 flex flex-wrap items-center justify-center gap-2 sm:gap-4">
              {canBrowse && (
                <Button variant="ghost" onClick={() => move(-1)} className={navigationButtonClass}>
                  <ChevronLeft size={16} aria-hidden="true" />
                  Previous
                </Button>
              )}
              <p role="status" className="min-w-16 text-center text-xs font-medium text-muted">
                {currentIndex + 1} of {images.length}
              </p>
              {canBrowse && (
                <Button variant="ghost" onClick={() => move(1)} className={navigationButtonClass}>
                  Next
                  <ChevronRight size={16} aria-hidden="true" />
                </Button>
              )}
            </div>
            {canBrowse && (
              <div role="group" aria-label="Gallery thumbnails" className="flex flex-wrap justify-center gap-2">
                {images.map((image, index) => (
                  <button
                    key={image.src}
                    type="button"
                    aria-label={`Show image ${index + 1}. ${image.alt}`}
                    aria-pressed={image.src === current.src}
                    onClick={() => setSelectedSrc(image.src)}
                    className="relative size-12 cursor-pointer overflow-hidden rounded-[var(--radius-control)] border-2 border-border bg-card-hover hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent aria-pressed:border-accent sm:h-14 sm:w-20"
                  >
                    <Image
                      src={image.src}
                      alt=""
                      fill
                      sizes="(min-width: 640px) 76px, 44px"
                      loading="lazy"
                      className="object-contain"
                      onError={() => removeFailedImage(image.src)}
                    />
                  </button>
                ))}
              </div>
            )}
          </>
        )}
      </dialog>
    </div>
  );
}
