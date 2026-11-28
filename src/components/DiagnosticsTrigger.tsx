"use client";
import { OPEN_DIAGNOSTICS_EVENT } from "@/src/lib/crashTelemetry";

export function DiagnosticsTrigger() {
  return <button type="button" aria-haspopup="dialog" aria-keyshortcuts="Control+Shift+D"
    className="text-xs text-slate-400 hover:text-[var(--accent)] focus-visible:outline-2 focus-visible:outline-accent mb-2"
    onClick={() => window.dispatchEvent(new Event(OPEN_DIAGNOSTICS_EVENT))}>Diagnostics</button>;
}
