"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import SiliconBurst from "./SiliconBurst";

const copy = "We are a student-led engineering team at Amrita Vishwa Vidyapeetham exploring the intersection of artificial intelligence, backend systems, and physical computing.";
const glyphs = "01<>/[]{}*+=:abcdef23456789";
const burstAt = 700;
const decodeAt = 1000;
const decodeDuration = 1950;
let enteredThisDocument = false;

type Phase = "ready" | "charging" | "bursting" | "done";

export function HeroEntrance({ heading, actions, interactive, enabled }: {
  heading: ReactNode;
  actions: ReactNode;
  interactive: boolean;
  enabled: boolean;
}) {
  const [phase, setPhase] = useState<Phase>(() => enabled && !enteredThisDocument ? "ready" : "done");
  const decoded = useRef<HTMLSpanElement>(null);
  const scrambled = useRef<HTMLSpanElement>(null);
  const overlay = useRef<HTMLSpanElement>(null);
  const currentPhase = useRef(phase);

  useEffect(() => {
    if (currentPhase.current === "done") return;
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let started: number | undefined;
    let lastSample = -1;

    function advance(next: Phase) {
      currentPhase.current = next;
      setPhase(next);
    }
    function finish() {
      cancelAnimationFrame(frame);
      enteredThisDocument = true;
      overlay.current?.removeAttribute("data-visible");
      advance("done");
    }
    function tick(now: number) {
      if (started === undefined) {
        if (preference.matches || document.hidden || (location.hash && location.hash !== "#home")) {
          finish();
          return;
        }
        enteredThisDocument = true;
        started = now;
        advance("charging");
      }
      const elapsed = now - started;
      if (elapsed >= burstAt && currentPhase.current === "charging") advance("bursting");
      if (elapsed >= 3500) {
        finish();
        return;
      }
      if (elapsed < decodeAt + decodeDuration) {
        const sample = Math.max(0, Math.floor((elapsed - decodeAt) / 62));
        if (sample !== lastSample && decoded.current && scrambled.current) {
          lastSample = sample;
          const count = Math.floor(copy.length * Math.max(0, elapsed - decodeAt) / decodeDuration);
          decoded.current.textContent = copy.slice(0, count);
          scrambled.current.textContent = copy.slice(count).replace(/\S/g, (_, i: number) =>
            glyphs[(i * 13 + sample * 7) % glyphs.length]);
          overlay.current?.setAttribute("data-visible", "");
        }
      } else {
        overlay.current?.removeAttribute("data-visible");
      }
      frame = requestAnimationFrame(tick);
    }
    function onPreference() { if (preference.matches) finish(); }
    function onVisibility() { if (document.hidden) finish(); }
    frame = requestAnimationFrame(tick);
    preference.addEventListener("change", onPreference);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      cancelAnimationFrame(frame);
      preference.removeEventListener("change", onPreference);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <div className="home-hero__inner" data-startup={phase} data-startup-enabled={enabled || undefined}>
      {heading}
      <div className="home-hero__details">
        <p className="home-hero__description">
          <span className="home-hero__copy">{copy}</span>
          <span className="home-hero__decode" aria-hidden="true" ref={overlay}>
            <span ref={decoded} /><i className="home-hero__cursor" /><span ref={scrambled} />
          </span>
        </p>
        {actions}
      </div>
      <SiliconBurst interactive={interactive || enabled} charging={phase === "charging"} />
    </div>
  );
}
