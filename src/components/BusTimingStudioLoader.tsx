"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { Button } from "./Button";

const Studio = dynamic(() => import("./BusTimingStudio").then(module => module.BusTimingStudio), {
  ssr: false,
  loading: () => <p role="status" className="text-muted text-[length:var(--text-sm)]">Loading bus timing controls…</p>,
});

/** Keep this below-the-fold instrument out of the lab's initial JS budget.
 * The button also works when IntersectionObserver is unavailable.
 */
export function BusTimingStudioLoader() {
  const container = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [requestedByUser, setRequestedByUser] = useState(false);

  useEffect(() => {
    if (!requestedByUser || !container.current) return;
    // An explicit load replaces its button: move focus into the loaded controls.
    // Automatic viewport loading must never move the visitor's focus.
    const focusControls = () => {
      const control = container.current?.querySelector<HTMLInputElement>('input[type="radio"]:checked');
      if (!control) return false;
      control.focus();
      return true;
    };
    if (focusControls()) return;
    const observer = new MutationObserver(() => { if (focusControls()) observer.disconnect(); });
    observer.observe(container.current, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [requestedByUser]);

  useEffect(() => {
    if (ready || !container.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setReady(true);
        observer.disconnect();
      }
    }, { rootMargin: "200px" });
    observer.observe(container.current);
    return () => observer.disconnect();
  }, [ready]);

  return (
    <div ref={container} className="min-w-0" onKeyDown={event => {
      if (event.code === "Space") event.stopPropagation();
    }}>
      {ready ? <Studio /> : <Button onClick={() => {
        setRequestedByUser(true);
        setReady(true);
      }}>Load bus timing studio</Button>}
    </div>
  );
}
