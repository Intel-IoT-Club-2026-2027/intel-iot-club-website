"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { Button } from "./Button";

const Simulator = dynamic(
  () => import("./InterruptSimulator").then(module => module.InterruptSimulator),
  {
    ssr: false,
    loading: () => (
      <p role="status" className="text-muted text-[length:var(--text-sm)]">
        Loading interrupt latency simulator…
      </p>
    ),
  },
);

/** Keep this below-the-fold instrument out of the lab's initial JS budget. */
export function InterruptSimulatorLoader() {
  const container = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);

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
    <div ref={container} className="min-w-0">
      {ready ? (
        <Simulator />
      ) : (
        <Button onClick={() => setReady(true)}>Load interrupt latency simulator</Button>
      )}
    </div>
  );
}
