"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

function subscribe(callback: () => void) {
  window.addEventListener("online", callback);
  window.addEventListener("offline", callback);
  return () => {
    window.removeEventListener("online", callback);
    window.removeEventListener("offline", callback);
  };
}

function getSnapshot() {
  return navigator.onLine;
}

function getServerSnapshot() {
  return true;
}

/**
 * OfflineIndicator
 * Subscribes to browser online/offline status via useSyncExternalStore.
 * Displays an accessible, non-intrusive floating status banner complying with tokens.css.
 */
export function OfflineIndicator() {
  const isOnline = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const [restored, setRestored] = useState(false);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | null = null;

    const handleOnline = () => {
      setRestored(true);
      timer = setTimeout(() => {
        setRestored(false);
      }, 3200);
    };

    window.addEventListener("online", handleOnline);

    return () => {
      window.removeEventListener("online", handleOnline);
      if (timer) clearTimeout(timer);
    };
  }, []);

  const isOffline = !isOnline;

  if (!isOffline && !restored) {
    return null;
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 max-w-sm pointer-events-auto transition-opacity duration-base motion-reduce:transition-none"
    >
      {isOffline && (
        <div className="flex items-start gap-3 p-3.5 bg-surface border border-border rounded-[var(--radius-panel)] shadow-sm text-ink">
          {/* Signal offline SVG icon */}
          <svg
            className="w-4 h-4 text-accent shrink-0 mt-0.5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <line x1="1" y1="1" x2="23" y2="23" />
            <path d="M16.72 11.06A10.94 10.94 0 0 1 19 12.55" />
            <path d="M5 12.55a10.94 10.94 0 0 1 5.17-2.39" />
            <path d="M10.71 5.05A16 16 0 0 1 22.58 9" />
            <path d="M1.42 9a15.91 15.91 0 0 1 4.7-2.88" />
            <path d="M8.53 16.11a6 6 0 0 1 6.95 0" />
            <line x1="12" y1="20" x2="12.01" y2="20" />
          </svg>
          <div className="flex-1 text-xs">
            <span className="font-medium text-ink block mb-0.5">
              Offline mode active
            </span>
            <span className="text-muted leading-relaxed block">
              Cached documentation, pinouts, and lab references are available.
            </span>
          </div>
        </div>
      )}

      {!isOffline && restored && (
        <div className="flex items-center gap-2.5 px-3 py-2 bg-surface border border-border rounded-[var(--radius-control)] text-xs text-ink">
          {/* Checkmark SVG */}
          <svg
            className="w-3.5 h-3.5 text-accent shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <span className="font-mono text-ink">
            Connection restored — back online
          </span>
        </div>
      )}
    </div>
  );
}
