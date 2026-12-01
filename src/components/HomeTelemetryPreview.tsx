"use client";

import { useState } from "react";
import dynamic from "next/dynamic";

const TelemetrySuite = dynamic(() => import("./HomepageTelemetrySuite"), {
  ssr: false,
  loading: () => <p role="status" className="text-sm text-muted">Loading the telemetry tools…</p>,
});

export function HomeTelemetryPreview() {
  const [open, setOpen] = useState(false);

  return (
    <details
      className="rounded-[var(--radius-panel)] border border-border bg-surface"
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="cursor-pointer rounded-[var(--radius-control)] px-4 py-4 text-sm font-semibold text-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
        Open telemetry demo
      </summary>
      {open && <div className="min-w-0 border-t border-border p-3 sm:p-5"><TelemetrySuite /></div>}
    </details>
  );
}
