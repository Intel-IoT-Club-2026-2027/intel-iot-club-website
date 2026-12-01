"use client";

import { useEffect, useRef } from "react";

const wording = "Intel IoT";
const restWeight = 700;
const lightWeight = 200;
const heavyWeight = 900;
const response = 146;
const recovery = 150;

export function FooterWordmark({ fontClass }: { fontClass: string }) {
  const wordmark = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = wordmark.current;
    if (!root) return;
    const letters = [...root.querySelectorAll<HTMLElement>("[data-wordmark-letter]")];
    const weights = letters.map(() => restWeight);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let centers: number[] = [];
    let left = 0;
    let radius = 1;
    let pointer: number | null = null;
    let touch: number | null = null;
    let frame = 0;
    let previousTime = 0;

    function measure() {
      const bounds = root!.getBoundingClientRect();
      left = bounds.left;
      radius = Math.max(1, bounds.width * 0.27);
      centers = letters.map(letter => {
        const { left: start, width } = letter.getBoundingClientRect();
        return start - left + width / 2;
      });
    }

    function update(now: number) {
      const elapsed = previousTime ? now - previousTime : 1000 / 60;
      previousTime = now;
      const damping = 1 - Math.exp(-elapsed / (pointer === null ? recovery : response));
      let moving = false;
      letters.forEach((letter, i) => {
        const distance = pointer === null ? 0 : (centers[i] - pointer) / radius;
        const target = pointer === null ? restWeight
          : lightWeight + (heavyWeight - lightWeight) * Math.exp(-2 * distance ** 2);
        const delta = target - weights[i];
        if (Math.abs(delta) > 0.45) {
          weights[i] += delta * damping;
          moving = true;
        } else {
          weights[i] = target;
        }
        if (weights[i] === restWeight) letter.style.removeProperty("font-weight");
        else letter.style.fontWeight = weights[i].toFixed(1);
      });
      frame = moving ? requestAnimationFrame(update) : 0;
      if (!frame) previousTime = 0;
    }

    function play() {
      if (!frame) frame = requestAnimationFrame(update);
    }

    function follow(event: PointerEvent) {
      if (motion.matches || !event.isPrimary || (event.pointerType === "touch" && event.pointerId !== touch)) return;
      if (pointer === null) measure();
      pointer = event.clientX - left;
      play();
    }

    function release() {
      if (pointer === null) return;
      pointer = null;
      play();
    }

    function startTouch(event: PointerEvent) {
      if (event.pointerType !== "touch" || !event.isPrimary || motion.matches) return;
      touch = event.pointerId;
      follow(event);
    }

    function endTouch(event: PointerEvent) {
      if (event.pointerId !== touch) return;
      touch = null;
      release();
    }

    function reset() {
      cancelAnimationFrame(frame);
      frame = previousTime = 0;
      pointer = touch = null;
      weights.fill(restWeight);
      letters.forEach(letter => letter.style.removeProperty("font-weight"));
    }

    root.addEventListener("pointerenter", follow);
    root.addEventListener("pointermove", follow, { passive: true });
    root.addEventListener("pointerleave", release);
    root.addEventListener("pointerdown", startTouch, { passive: true });
    root.addEventListener("pointerup", endTouch);
    root.addEventListener("pointercancel", endTouch);
    window.addEventListener("blur", release);
    window.addEventListener("resize", measure);
    motion.addEventListener("change", reset);

    return () => {
      reset();
      root.removeEventListener("pointerenter", follow);
      root.removeEventListener("pointermove", follow);
      root.removeEventListener("pointerleave", release);
      root.removeEventListener("pointerdown", startTouch);
      root.removeEventListener("pointerup", endTouch);
      root.removeEventListener("pointercancel", endTouch);
      window.removeEventListener("blur", release);
      window.removeEventListener("resize", measure);
      motion.removeEventListener("change", reset);
    };
  }, []);

  return (
    <div ref={wordmark} data-footer-wordmark aria-hidden="true" className={fontClass}>
      <span>
        {[...wording].map((letter, i) => letter === " " ? letter
          : <span key={i} data-wordmark-letter>{letter}</span>)}
      </span>
    </div>
  );
}
