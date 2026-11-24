"use client";

import { useEffect, useRef, useState } from "react";
import { ErrorBoundary } from "./ErrorBoundary";
import { CRASH_LOG_EVENT, OPEN_DIAGNOSTICS_EVENT, readCrashLogs, inspectClientStorage,
  clearClientStorageItem, type CrashTelemetryEntry } from "@/src/lib/crashTelemetry";
import "./diagnostics.css";

function SyntheticError() {
  const [crash, setCrash] = useState(false);
  if (crash) throw new Error("Synthetic workbench error for recovery testing");
  return <button type="button" onClick={() => setCrash(true)}>Trigger synthetic error</button>;
}

export function CrashTelemetryDrawer() {
  const dialog = useRef<HTMLDialogElement>(null);
  const previousFocus = useRef<HTMLElement | null>(null);
  const [logs, setLogs] = useState<CrashTelemetryEntry[]>([]);
  const [storage, setStorage] = useState<Record<string, string>>({});
  const [status, setStatus] = useState("");

  function refresh() {
    setLogs([...readCrashLogs()]);
    try { setStorage(inspectClientStorage()); }
    catch { setStorage({}); setStatus("Browser storage is unavailable."); }
  }

  useEffect(() => {
    const element = dialog.current;
    function open() {
      if (!element || element.open) return;
      previousFocus.current = document.activeElement as HTMLElement | null;
      refresh();
      element.showModal();
    }
    function keydown(event: KeyboardEvent) {
      if (event.ctrlKey && event.shiftKey && !event.altKey && !event.metaKey && event.key.toLowerCase() === "d") {
        event.preventDefault();
        event.stopImmediatePropagation();
        if (!event.repeat) { if (element?.open) element.close(); else open(); }
      } else if (element?.open && event.key === "Tab") {
        const controls = Array.from(element.querySelectorAll<HTMLElement>(
          'button:not([disabled]), summary, a[href], input, select, textarea, [tabindex="0"]'
        )).filter(control => control.getClientRects().length > 0);
        const first = controls[0];
        const last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault(); last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault(); first?.focus();
        }
      } else if (element?.open && event.key !== "Escape") {
        // Other global shortcuts must not navigate the page underneath this modal.
        event.stopPropagation();
      }
    }
    function update() { if (element?.open) refresh(); }
    window.addEventListener("keydown", keydown, true);
    window.addEventListener(OPEN_DIAGNOSTICS_EVENT, open);
    window.addEventListener(CRASH_LOG_EVENT, update);
    window.addEventListener("storage", update);
    return () => {
      window.removeEventListener("keydown", keydown, true);
      window.removeEventListener(OPEN_DIAGNOSTICS_EVENT, open);
      window.removeEventListener(CRASH_LOG_EVENT, update);
      window.removeEventListener("storage", update);
    };
  }, []);

  function clear(key: string) {
    try { clearClientStorageItem(key); refresh(); setStatus(`Cleared ${key}.`); }
    catch { setStatus(`Could not clear ${key}. Browser storage is unavailable.`); }
  }

  function download() {
    try {
      const bundle = { exportedAt: new Date().toISOString(), logs: readCrashLogs(), storage: inspectClientStorage() };
      const url = URL.createObjectURL(new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" }));
      const anchor = document.createElement("a");
      anchor.href = url; anchor.download = "intel-iot-diagnostics.json";
      anchor.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
      setStatus("Diagnostics exported.");
    } catch { setStatus("Could not export diagnostics. Browser storage or downloads are unavailable."); }
  }

  return <dialog ref={dialog} aria-labelledby="diagnostics-title" className="diagnostics diagnostics-drawer"
    onClose={() => previousFocus.current?.isConnected && previousFocus.current.focus()}>
    <div className="diagnostics-actions">
      <h2 id="diagnostics-title">Application diagnostics</h2>
      <button type="button" onClick={() => dialog.current?.close()} aria-label="Close diagnostics">Close</button>
    </div>
    <p>Local diagnostics for this browser tab. No logs are sent to a server.</p>
    <p>Exports include saved app data, which may contain personal information. Review before sharing.</p>
    <div className="diagnostics-actions">
      <button type="button" onClick={refresh}>Refresh diagnostics</button>
      <button type="button" onClick={download}>Export diagnostics (.json)</button>
    </div>
    <p role="status">{status}</p>
    <section aria-labelledby="crash-logs-title">
      <h3 id="crash-logs-title">Recent error logs</h3>
      {logs.length === 0 ? <p>No errors recorded in this session.</p> : <table>
        <caption>Latest {logs.length} errors (up to 20)</caption>
        <thead><tr><th scope="col">Time and route</th><th scope="col">Error and details</th></tr></thead>
        <tbody>{[...logs].reverse().map(log => <tr key={log.id}>
          <td><time dateTime={log.timestamp}>{log.timestamp}</time><br />{log.route}</td>
          <td><strong>{log.workbench}</strong><p>{log.errorMessage}</p>
            <details><summary>Diagnostic details</summary><pre className="font-mono">{JSON.stringify(log, null, 2)}</pre></details>
          </td>
        </tr>)}</tbody>
      </table>}
    </section>
    <section aria-labelledby="storage-inspector-title">
      <h3 id="storage-inspector-title">Client storage inspector</h3>
      <p>Clear removes the selected app data from this browser. Other storage is left intact.</p>
      {Object.entries(storage).length === 0 ? <p>No saved app data.</p> : Object.entries(storage).map(([key, value]) =>
        <div key={key} className="diagnostics-storage-item">
          <details><summary>{key}</summary><pre className="font-mono">{value}</pre></details>
          <button type="button" onClick={() => clear(key)} aria-label={`Clear ${key}`}>Clear item</button>
        </div>)}
    </section>
    {process.env.NODE_ENV === "development" && <section aria-label="Development recovery test">
      <h3>Development recovery test</h3>
      <ErrorBoundary workbenchName="Diagnostics test"><SyntheticError /></ErrorBoundary>
    </section>}
  </dialog>;
}
