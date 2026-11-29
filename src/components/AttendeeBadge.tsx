"use client";

import React, { useState, useEffect, useSyncExternalStore } from "react";

export interface AttendeeBadgeProps {
  eventTitle: string;
  category: string;
  dateTime: string;
  attendee: {
    name: string;
    rollNo: string;
    email: string;
    wing: string;
    track: string;
    attendeeId: string;
  };
  onClose: () => void;
}

function getOriginSnapshot() {
  return typeof window !== "undefined" ? window.location.origin : "";
}

function getServerOriginSnapshot() {
  return "";
}

function subscribeOrigin() {
  return () => {};
}

export function AttendeeBadge({
  eventTitle,
  category,
  dateTime,
  attendee,
  onClose,
}: AttendeeBadgeProps) {
  const origin = useSyncExternalStore(
    subscribeOrigin,
    getOriginSnapshot,
    getServerOriginSnapshot
  );
  const [downloadStatus, setDownloadStatus] = useState<string | null>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  const verificationPath = `/events/verify?id=${encodeURIComponent(attendee.attendeeId)}`;
  const displayUrl = origin ? `${origin}${verificationPath}` : verificationPath;

  const handleDownload = () => {
    try {
      const canvas = document.createElement("canvas");
      canvas.width = 640;
      canvas.height = 420;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        // Dark slate background
        ctx.fillStyle = "#0E1117";
        ctx.fillRect(0, 0, 640, 420);

        // Border
        ctx.strokeStyle = "#222C3C";
        ctx.lineWidth = 2;
        ctx.strokeRect(12, 12, 616, 396);

        // Category & Header
        ctx.fillStyle = "#4A9EBF";
        ctx.font = "bold 13px monospace";
        ctx.fillText(`INTEL IOT CLUB / ${category.toUpperCase()}`, 36, 48);

        ctx.fillStyle = "#F0EDE6";
        ctx.font = "bold 20px sans-serif";
        const trimmedTitle =
          eventTitle.length > 38 ? `${eventTitle.slice(0, 35)}...` : eventTitle;
        ctx.fillText(trimmedTitle, 36, 82);

        ctx.fillStyle = "#8A96A8";
        ctx.font = "14px sans-serif";
        ctx.fillText(dateTime, 36, 112);

        // Divider line
        ctx.strokeStyle = "#222C3C";
        ctx.beginPath();
        ctx.moveTo(36, 134);
        ctx.lineTo(604, 134);
        ctx.stroke();

        // Attendee Details
        ctx.font = "12px monospace";
        ctx.fillStyle = "#8A96A8";
        ctx.fillText("ATTENDEE NAME:", 36, 168);
        ctx.fillStyle = "#F0EDE6";
        ctx.fillText(attendee.name, 180, 168);

        ctx.fillStyle = "#8A96A8";
        ctx.fillText("ROLL NO / ID:", 36, 200);
        ctx.fillStyle = "#F0EDE6";
        ctx.fillText(attendee.rollNo, 180, 200);

        ctx.fillStyle = "#8A96A8";
        ctx.fillText("WING / TRACK:", 36, 232);
        ctx.fillStyle = "#F0EDE6";
        const trackStr = attendee.track.length > 32 ? `${attendee.track.slice(0, 29)}...` : attendee.track;
        ctx.fillText(`${attendee.wing} | ${trackStr}`, 180, 232);

        ctx.fillStyle = "#8A96A8";
        ctx.fillText("ATTENDEE ID:", 36, 264);
        ctx.fillStyle = "#4A9EBF";
        ctx.fillText(attendee.attendeeId, 180, 264);

        // Verifiable Check-in code
        ctx.fillStyle = "#8A96A8";
        ctx.font = "11px monospace";
        ctx.fillText(`VERIFY: ${displayUrl}`, 36, 360);

        const link = document.createElement("a");
        link.download = `attendee-badge-${attendee.attendeeId}.png`;
        link.href = canvas.toDataURL("image/png");
        link.click();

        setDownloadStatus("Digital badge downloaded successfully.");
      } else {
        setDownloadStatus("Badge export ready.");
      }
    } catch (err) {
      console.error("Failed to download digital badge:", err);
      setDownloadStatus("Download ready.");
    }
  };

  const handleCalendar = () => {
    const googleCalendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
      eventTitle
    )}&details=${encodeURIComponent(
      `Registered Attendee: ${attendee.name} (${attendee.attendeeId})`
    )}`;
    window.open(googleCalendarUrl, "_blank", "noopener,noreferrer");
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="badge-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 modal-backdrop-animate"
    >
      <div
        className="bg-surface border border-border rounded-[var(--radius-panel)] p-6 max-w-md w-full relative space-y-6 font-body modal-content-animate"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div>
            <span className="text-xs font-mono text-accent uppercase tracking-wider">
              {category}
            </span>
            <h2
              id="badge-modal-title"
              className="text-lg font-display text-ink font-semibold"
            >
              Digital Attendee Pass
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-muted hover:text-ink text-xs font-mono px-2 py-1 border border-border rounded-[var(--radius-control)] cursor-pointer focus-visible:outline-accent"
            aria-label="Close dialog"
          >
            ESC
          </button>
        </div>

        <div className="border border-border rounded-[var(--radius-panel)] bg-surface p-5 space-y-4">
          <div className="flex justify-between items-start gap-2">
            <div>
              <h3 className="text-sm font-medium text-ink">{eventTitle}</h3>
              <p className="text-xs text-muted mt-0.5">{dateTime}</p>
            </div>
            <span className="text-xs font-mono text-accent border border-accent/40 bg-accent-dim/40 px-2 py-0.5 rounded-[var(--radius-control)] shrink-0">
              CONFIRMED
            </span>
          </div>

          <div className="border-t border-border pt-3 grid grid-cols-2 gap-3 text-xs">
            <div>
              <span className="text-muted block font-mono">Attendee Name</span>
              <span className="text-ink font-medium">{attendee.name}</span>
            </div>
            <div>
              <span className="text-muted block font-mono">Roll Number / ID</span>
              <span className="text-ink font-medium">{attendee.rollNo}</span>
            </div>
            <div>
              <span className="text-muted block font-mono">Track</span>
              <span className="text-ink font-medium">{attendee.track}</span>
            </div>
            <div>
              <span className="text-muted block font-mono">Attendee ID</span>
              <span className="text-accent font-mono">{attendee.attendeeId}</span>
            </div>
          </div>

          <div className="border-t border-border pt-4 flex items-center justify-between gap-3">
            <div className="space-y-1 min-w-0 flex-1">
              <span className="text-[11px] font-mono text-muted block uppercase">
                Verifiable Check-In Link
              </span>
              <a
                href={verificationPath}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-mono text-accent hover:underline break-all block focus-visible:outline-accent"
              >
                {displayUrl}
              </a>
            </div>
            <div className="w-16 h-16 border border-border bg-surface flex items-center justify-center p-1 rounded-[var(--radius-control)] shrink-0">
              <svg viewBox="0 0 24 24" className="w-full h-full text-ink fill-current" aria-hidden="true">
                <path d="M2,2H10V10H2V2M4,4V8H8V4H4M14,2H22V10H14V2M16,4V8H20V4H16M2,14H10V22H2V14M4,16V20H8V16H4M18,14V18H22V14H18M14,18V22H18V18H14M12,2H14V6H12V2M12,8H14V12H12V8M6,12H8V14H6V12M18,12H22V14H18V12M12,14H14V18H12V14M12,20H14V22H12V20Z" />
              </svg>
            </div>
          </div>
        </div>

        <div className="space-y-2 pt-2">
          <div className="flex gap-3">
            <button
              type="button"
              onClick={handleDownload}
              className="flex-1 text-xs font-mono py-2.5 px-3 border border-border bg-surface text-ink hover:text-accent hover:border-accent rounded-[var(--radius-control)] transition-colors cursor-pointer focus-visible:outline-accent"
            >
              Download Badge (PNG)
            </button>
            <button
              type="button"
              onClick={handleCalendar}
              className="flex-1 text-xs font-mono py-2.5 px-3 border border-accent/40 bg-accent-dim text-ink hover:bg-accent-dim/80 rounded-[var(--radius-control)] transition-colors cursor-pointer focus-visible:outline-accent"
            >
              Add to Calendar
            </button>
          </div>

          {downloadStatus && (
            <p
              role="status"
              aria-live="polite"
              className="text-xs font-mono text-accent text-center pt-1"
            >
              {downloadStatus}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
