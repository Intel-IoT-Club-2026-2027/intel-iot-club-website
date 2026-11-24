"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useSearchParams } from "next/navigation";
import verificationSeed from "@/content/event-verification.json";
import eventsData from "@/content/events.json";

type VerificationRecord = {
  attendeeId: string;
  name: string;
  rollNo: string;
  email: string;
  eventTitle: string;
  category: string;
  track: string;
  wing: string;
  registeredAt: string;
  checkedIn: boolean;
  checkInTime: string | null;
};

type PassStatus = "idle" | "verified" | "checked-in" | "invalid";

type RsvpRecord = {
  attendeeId?: string;
  fullName?: string;
  rollNo?: string;
  email?: string;
  track?: string;
  wing?: string;
};

type BarcodeResult = { rawValue: string };
type BarcodeDetectorInstance = { detect(source: CanvasImageSource): Promise<BarcodeResult[]> };
type BarcodeDetectorCtor = new (options: { formats: string[] }) => BarcodeDetectorInstance;

const CHECKIN_KEY = "intel_iot_checkin_db";
const RSVP_KEY = "intel_iot_event_rsvps";
const seedRecords = verificationSeed as VerificationRecord[];

function readCheckins(): Record<string, string> {
  try {
    const parsed = JSON.parse(localStorage.getItem(CHECKIN_KEY) ?? "{}");
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed : {};
  } catch {
    return {};
  }
}

function parseRsvpRecords(raw: string): VerificationRecord[] {
  try {
    const parsed = JSON.parse(raw || "{}");
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return [];
    const events = eventsData as { id: string; title: string; category: string; wing: string }[];
    return Object.entries(parsed).flatMap(([eventId, value]) => {
      const rsvp = value as RsvpRecord;
      if (!rsvp?.attendeeId || !rsvp.fullName) return [];
      const event = events.find((item) => item.id === eventId);
      return [{
        attendeeId: rsvp.attendeeId,
        name: rsvp.fullName,
        rollNo: rsvp.rollNo ?? "",
        email: rsvp.email ?? "",
        eventTitle: event?.title ?? "Club event",
        category: event?.category ?? "Event",
        track: rsvp.track ?? "",
        wing: rsvp.wing ?? event?.wing ?? "",
        registeredAt: "",
        checkedIn: false,
        checkInTime: null,
      }];
    });
  } catch {
    return [];
  }
}

function buildManifest(checkinRaw: string, rsvpRaw: string): VerificationRecord[] {
  let checkins: Record<string, string> = {};
  try {
    const parsed = JSON.parse(checkinRaw || "{}");
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) checkins = parsed;
  } catch {
    // Ignore malformed persisted check-ins and use the seed manifest.
  }
  return [...seedRecords, ...parseRsvpRecords(rsvpRaw)].map((record) => {
    const checkInTime = checkins[record.attendeeId];
    return checkInTime
      ? { ...record, checkedIn: true, checkInTime }
      : { ...record, checkedIn: false, checkInTime: null };
  });
}

function subscribeToStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getManifestSnapshot() {
  return `${localStorage.getItem(CHECKIN_KEY) ?? ""}\u0000${localStorage.getItem(RSVP_KEY) ?? ""}`;
}

function getServerManifestSnapshot() {
  return "";
}

function formatCheckInTime(value: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  const pad = (part: number) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function getBarcodeDetector(): BarcodeDetectorInstance | null {
  const detector = (window as Window & { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector;
  if (!detector) return null;
  try {
    return new detector({ formats: ["qr_code"] });
  } catch {
    return null;
  }
}

function extractPassId(value: string): string | null {
  const candidate = value.trim();
  try {
    const id = new URL(candidate).searchParams.get("id");
    if (id) return id;
  } catch {
    // A raw pass ID is not a URL.
  }
  return /^TOT-2026-[A-Z]+-[A-Z0-9]+$/i.test(candidate) ? candidate : null;
}

export function EventCheckinScanner() {
  const searchParams = useSearchParams();
  const manifestSnapshot = useSyncExternalStore(
    subscribeToStorage,
    getManifestSnapshot,
    getServerManifestSnapshot,
  );
  const [checkinRaw, rsvpRaw] = manifestSnapshot.split("\u0000");
  const manifest = useMemo(() => buildManifest(checkinRaw, rsvpRaw), [checkinRaw, rsvpRaw]);

  const urlId = searchParams?.get("id") ?? "";
  const [manualQuery, setManualQuery] = useState("");
  const [manualOverride, setManualOverride] = useState(false);
  const inputValue = manualOverride ? manualQuery : urlId || manualQuery;
  const activeId = inputValue.trim().toUpperCase();
  const selected = useMemo(
    () => (activeId ? manifest.find((item) => item.attendeeId.toUpperCase() === activeId) ?? null : null),
    [activeId, manifest],
  );
  const status: PassStatus = !activeId
    ? "idle"
    : selected
      ? (selected.checkedIn ? "checked-in" : "verified")
      : "invalid";

  const [scannerMessage, setScannerMessage] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const selectPass = useCallback((rawId: string) => {
    setManualOverride(true);
    setManualQuery(rawId.trim().toUpperCase());
  }, []);

  const stopCamera = useCallback(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((track) => track.stop());
    streamRef.current = null;
    if (videoRef.current) videoRef.current.srcObject = null;
    setCameraActive(false);
  }, []);

  useEffect(() => () => stopCamera(), [stopCamera]);

  const startCamera = async () => {
    const detector = getBarcodeDetector();
    if (!detector || !navigator.mediaDevices?.getUserMedia) {
      setScannerMessage("QR decoding is unavailable in this browser. Enter the pass ID manually.");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      streamRef.current = stream;
      setCameraActive(true);
      setScannerMessage(null);
      const video = videoRef.current;
      if (video) {
        video.srcObject = stream;
        await video.play();
      }
      timerRef.current = setInterval(async () => {
        const preview = videoRef.current;
        if (!preview || preview.readyState < 2) return;
        const codes = await detector.detect(preview);
        for (const code of codes) {
          const id = extractPassId(code.rawValue);
          if (id) {
            selectPass(id);
            stopCamera();
            break;
          }
        }
      }, 500);
    } catch {
      setScannerMessage("Camera access was denied. Enter the pass ID manually.");
      stopCamera();
    }
  };

  const scanImage = async (file: File | undefined) => {
    if (!file) return;
    const detector = getBarcodeDetector();
    if (!detector) {
      setScannerMessage("QR decoding is unavailable in this browser. Enter the pass ID manually.");
      return;
    }
    try {
      const bitmap = await createImageBitmap(file);
      const codes = await detector.detect(bitmap);
      bitmap.close();
      const id = codes.map((code) => extractPassId(code.rawValue)).find(Boolean);
      if (id) {
        selectPass(id);
        setScannerMessage(null);
      } else {
        setScannerMessage("No valid pass QR code was found in that image.");
      }
    } catch {
      setScannerMessage("That image could not be scanned. Enter the pass ID manually.");
    }
  };

  const confirmCheckIn = () => {
    if (!selected || status !== "verified") return;
    const checkInTime = new Date().toISOString();
    try {
      const checkins = readCheckins();
      checkins[selected.attendeeId] = checkInTime;
      localStorage.setItem(CHECKIN_KEY, JSON.stringify(checkins));
      window.dispatchEvent(new Event("storage"));
    } catch {
      setScannerMessage("Check-in could not be saved on this device. Storage access may be blocked.");
    }
  };

  const stats = useMemo(() => {
    const checkedIn = manifest.filter((item) => item.checkedIn).length;
    return { total: manifest.length, checkedIn, pending: manifest.length - checkedIn };
  }, [manifest]);

  return (
    <section
      id="event-checkin-scanner"
      aria-labelledby="event-checkin-heading"
      className="border border-border rounded-[var(--radius-panel)] bg-surface p-5 sm:p-8"
    >
      <h2 id="event-checkin-heading" className="font-display text-ink text-2xl sm:text-3xl font-normal">
        Check-in verification desk
      </h2>
      <p className="text-muted text-sm mt-2 max-w-[var(--measure)]">
        Verify a digital attendee pass from its URL, its printed ID, or a scanned QR code.
      </p>

      <dl className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6 pb-6 border-b border-border">
        <div className="border border-border rounded-[var(--radius-control)] px-4 py-3">
          <dt className="font-mono text-xs uppercase tracking-wider text-muted">Total Registered</dt>
          <dd data-testid="stat-total" className="font-display text-2xl text-ink">{stats.total}</dd>
        </div>
        <div className="border border-border rounded-[var(--radius-control)] px-4 py-3">
          <dt className="font-mono text-xs uppercase tracking-wider text-muted">Checked In</dt>
          <dd data-testid="stat-checked-in" className="font-display text-2xl text-status-safe">{stats.checkedIn}</dd>
        </div>
        <div className="border border-border rounded-[var(--radius-control)] px-4 py-3">
          <dt className="font-mono text-xs uppercase tracking-wider text-muted">Pending</dt>
          <dd data-testid="stat-pending" className="font-display text-2xl text-accent">{stats.pending}</dd>
        </div>
      </dl>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-6">
        <div>
          <form onSubmit={(event) => { event.preventDefault(); selectPass(manualQuery); }}>
            <label htmlFor="pass-id" className="block font-mono text-xs uppercase tracking-wider text-muted mb-2">
              Attendee pass ID
            </label>
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                id="pass-id"
                name="pass-id"
                type="text"
                inputMode="text"
                autoComplete="off"
                spellCheck={false}
                placeholder="TOT-2026-HACK-1042"
                value={inputValue}
                onChange={(event) => {
                  setManualOverride(true);
                  setManualQuery(event.target.value);
                }}
                className="font-mono text-sm min-w-0 flex-1 bg-bg border border-border rounded-[var(--radius-control)] px-3 py-2 text-ink placeholder:text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
              />
              <button
                type="submit"
                className="shrink-0 font-mono text-xs uppercase tracking-wider bg-accent-dim border border-accent text-ink rounded-[var(--radius-control)] px-4 py-2 hover:bg-accent hover:text-bg transition-colors duration-[var(--dur-fast)] motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                Verify Pass
              </button>
            </div>
          </form>

          <div className="mt-6 pt-6 border-t border-border">
            <h3 className="font-mono text-xs uppercase tracking-wider text-muted mb-3">Scan a pass</h3>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={cameraActive ? stopCamera : startCamera}
                className="font-mono text-xs uppercase tracking-wider bg-bg border border-border text-ink rounded-[var(--radius-control)] px-4 py-2 hover:border-accent hover:text-accent transition-colors duration-[var(--dur-fast)] motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                {cameraActive ? "Stop camera scanner" : "Start camera scanner"}
              </button>
              <label
                htmlFor="pass-image"
                className="font-mono text-xs uppercase tracking-wider bg-bg border border-border text-ink rounded-[var(--radius-control)] px-4 py-2 hover:border-accent hover:text-accent transition-colors duration-[var(--dur-fast)] motion-reduce:transition-none focus-within:outline focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent cursor-pointer"
              >
                Upload pass image
                <input
                  id="pass-image"
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(event) => { void scanImage(event.target.files?.[0]); }}
                />
              </label>
            </div>
            <video
              ref={videoRef}
              aria-label="Camera preview for QR pass scanning"
              autoPlay
              playsInline
              muted
              hidden={!cameraActive}
              className="w-full max-w-sm mt-4 border border-border rounded-[var(--radius-control)]"
            />
            {scannerMessage && <p className="font-mono text-xs text-status-warning mt-3">{scannerMessage}</p>}
          </div>
        </div>

        <div role="status" aria-live="polite" aria-atomic="true" className="border border-border rounded-[var(--radius-control)] bg-bg p-5">
          {status === "idle" && (
            <p className="font-mono text-sm text-muted">
              Enter a pass ID, open a pass verification URL, or scan a QR code to see attendee details.
            </p>
          )}

          {status === "invalid" && (
            <div className="flex items-start gap-3">
              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-5 h-5 shrink-0 text-status-danger mt-0.5">
                <circle cx="12" cy="12" r="9" /><path d="M12 7v6" /><path d="M12 17h.01" />
              </svg>
              <div>
                <p className="font-mono text-xs uppercase tracking-wider text-status-danger">INVALID: Attendee ID Not Found in Event Manifest</p>
                <p className="text-sm text-muted mt-2">Check the ID against the registration manifest and try again.</p>
              </div>
            </div>
          )}

          {selected && status !== "invalid" && (
            <div>
              <div className="flex items-center gap-2">
                {status === "checked-in" ? (
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-5 h-5 shrink-0 text-accent transition-transform duration-[var(--dur-base)] motion-reduce:transition-none">
                    <circle cx="12" cy="12" r="9" /><polyline points="8,12 11,15 16,9" />
                  </svg>
                ) : (
                  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="w-5 h-5 shrink-0 text-status-safe">
                    <circle cx="12" cy="12" r="9" /><polyline points="8,12 11,15 16,9" />
                  </svg>
                )}
                <p className="font-mono text-xs uppercase tracking-wider text-status-safe">
                  {status === "checked-in" ? "Checked in" : "Verified"}
                </p>
              </div>

              <h3 className="font-display text-xl text-ink mt-3">{selected.name}</h3>
              <p className="font-mono text-xs text-muted">{selected.rollNo}</p>

              <dl className="mt-4 space-y-2 text-sm">
                <div><dt className="font-mono text-xs uppercase tracking-wider text-muted">Event</dt><dd className="text-ink">{selected.eventTitle}</dd></div>
                <div><dt className="font-mono text-xs uppercase tracking-wider text-muted">Track</dt><dd className="text-ink">{selected.track || "General entry"}</dd></div>
                <div><dt className="font-mono text-xs uppercase tracking-wider text-muted">Wing</dt><dd className="text-ink">{selected.wing || "Club-wide"}</dd></div>
                <div><dt className="font-mono text-xs uppercase tracking-wider text-muted">Pass ID</dt><dd className="font-mono text-ink">{selected.attendeeId}</dd></div>
              </dl>

              <p className={`font-mono text-xs mt-5 ${status === "checked-in" ? "text-accent" : "text-status-safe"}`}>
                {status === "checked-in"
                  ? `ALREADY CHECKED IN (Timestamp: ${formatCheckInTime(selected.checkInTime)})`
                  : "VERIFIED: Ready for Check-in"}
              </p>

              {status === "verified" && (
                <button
                  type="button"
                  onClick={confirmCheckIn}
                  className="mt-5 w-full sm:w-auto font-mono text-xs uppercase tracking-wider bg-accent-dim border border-accent text-ink rounded-[var(--radius-control)] px-4 py-2 hover:bg-accent hover:text-bg transition-colors duration-[var(--dur-fast)] motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  Confirm Check-In &amp; Issue Badge
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
