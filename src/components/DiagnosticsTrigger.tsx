"use client";
import { OPEN_DIAGNOSTICS_EVENT } from "@/src/lib/crashTelemetry";

export function DiagnosticsTrigger() {
  return <button type="button" aria-haspopup="dialog" aria-keyshortcuts="Control+Shift+D"
    className="text-xs text-muted hover:text-accent focus-visible:outline-2 focus-visible:outline-accent"
    onClick={() => window.dispatchEvent(new Event(OPEN_DIAGNOSTICS_EVENT))}>Diagnostics</button>;
}
