"use client";

import React, { useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { Camera } from "lucide-react";
import { EventRegistrationModal } from "./EventRegistrationModal";
import { AttendeeBadge } from "./AttendeeBadge";
import { DisclosurePanel } from "./DisclosurePanel";

export interface EventItem {
  id: string;
  title: string;
  tagline: string;
  category: "Hackathon" | "Workshop" | "Tech Talk";
  date: string;
  time: string;
  venue: string;
  status: "upcoming" | "concluded";
  wing: "AI & Software" | "Physical AI" | "PR";
  registrationUrl: string;
  image?: string | null;
  agenda?: { time: string; title: string }[];
  prerequisites?: string[];
}

export interface RsvpData {
  fullName: string;
  rollNo: string;
  email: string;
  wing: string;
  track: string;
  attendeeId: string;
  dietary?: string;
}

const STORAGE_KEY = "intel_iot_event_rsvps";
const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedRsvps: Record<string, RsvpData> = {};
const EMPTY_RSVPS: Record<string, RsvpData> = {};

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function parseRsvps(raw: string | null): Record<string, RsvpData> {
  if (!raw) return EMPTY_RSVPS;
  try {
    const parsed = JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null ? parsed : EMPTY_RSVPS;
  } catch {
    return EMPTY_RSVPS;
  }
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      cachedRaw = event.newValue;
      cachedRsvps = parseRsvps(cachedRaw);
      callback();
    }
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", handleStorage);
  };
}

function getSnapshot(): Record<string, RsvpData> {
  if (typeof window === "undefined") {
    return EMPTY_RSVPS;
  }
  try {
    const currentRaw = window.localStorage.getItem(STORAGE_KEY);
    if (currentRaw !== cachedRaw) {
      cachedRaw = currentRaw;
      cachedRsvps = parseRsvps(currentRaw);
    }
  } catch {
    return cachedRsvps;
  }
  return cachedRsvps;
}

function getServerSnapshot(): Record<string, RsvpData> {
  return EMPTY_RSVPS;
}

function persistRsvps(updated: Record<string, RsvpData>) {
  cachedRsvps = updated;
  try {
    cachedRaw = JSON.stringify(updated);
    window.localStorage.setItem(STORAGE_KEY, cachedRaw);
  } catch {
    // LocalStorage write error fallback
  }
  emitChange();
}

export default function EventCard({ event }: { event: EventItem }) {
  const [isAgendaOpen, setIsAgendaOpen] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isBadgeOpen, setIsBadgeOpen] = useState(false);

  const rsvps = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const rsvpData = rsvps[event.id] ?? null;
  const isRegistered = Boolean(rsvpData);

  const handleCancelRsvp = () => {
    const current = { ...getSnapshot() };
    delete current[event.id];
    persistRsvps(current);
  };

  const formattedDate = new Date(event.date).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const googleCalendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
    event.title
  )}&details=${encodeURIComponent(event.tagline)}&location=${encodeURIComponent(event.venue)}`;

  return (
    <div
      className="hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 transition-transform duration-200 border border-[var(--border)] hover:border-[var(--accent)] bg-[var(--bg-card)] text-[var(--text-primary)] rounded-[var(--radius-md)] shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-hover)] p-6 flex flex-col justify-between"
    >
      <div>
        {/* Image placeholder slot */}
        <div className="relative w-full h-[200px] mb-5 rounded-[var(--radius-sm)] overflow-hidden bg-[linear-gradient(135deg,#F1F5F9,#E2E8F0)] flex items-center justify-center border border-[var(--border)]">
          {event.image ? (
            <Image
              src={event.image}
              alt={event.title}
              fill
              className="object-cover"
            />
          ) : (
            <Camera
              size={24}
              className="text-[var(--text-muted)]"
              aria-hidden="true"
            />
          )}
        </div>

        <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="bg-[var(--accent-light)] text-[var(--accent-dark)] rounded-[var(--radius-full)] px-3 py-1 text-xs font-medium">
              {event.category}
            </span>
            <span className="text-xs font-[var(--font-mono)] text-[var(--text-secondary)]">
              {event.wing}
            </span>
          </div>
          {isRegistered && (
            <span className="text-xs font-medium text-[var(--accent-dark)] bg-[var(--accent-light)] px-2.5 py-0.5 rounded-[var(--radius-full)]">
              Registered
            </span>
          )}
        </div>

        <h2 className="font-[var(--font-heading)] text-[20px] leading-[28px] font-semibold text-[var(--text-primary)] mb-2">
          {event.title}
        </h2>
        <p className="text-sm text-[var(--text-secondary)] mb-4">
          {event.tagline}
        </p>

        <div className="space-y-1 text-xs font-[var(--font-mono)] text-[var(--text-secondary)] mb-4">
          <div>
            Date: {formattedDate} ({event.time})
          </div>
          <div>Location: {event.venue}</div>
        </div>

        {event.prerequisites && event.prerequisites.length > 0 && (
          <div className="mb-4">
            <span className="text-xs font-semibold text-[var(--text-primary)] block mb-1">
              Prerequisites:
            </span>
            <ul className="list-disc list-inside text-xs text-[var(--text-secondary)] space-y-0.5">
              {event.prerequisites.map((req, idx) => (
                <li key={idx}>{req}</li>
              ))}
            </ul>
          </div>
        )}

        {event.agenda && event.agenda.length > 0 && (
          <div className="border-t border-[var(--border)] pt-3 mb-4">
            <button
              type="button"
              onClick={() => setIsAgendaOpen(!isAgendaOpen)}
              aria-expanded={isAgendaOpen}
              aria-controls={`agenda-${event.id}`}
              className={[
                "inline-flex items-center gap-2 text-xs font-[var(--font-mono)] px-3 py-1.5 rounded-[var(--radius-sm)] border",
                "transition-all duration-200 cursor-pointer shadow-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]",
                isAgendaOpen
                  ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent-dark)] font-medium ring-1 ring-[var(--accent)]/30"
                  : "border-[var(--border)] bg-[var(--bg-page)] text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]",
              ].join(" ")}
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] shrink-0" aria-hidden="true" />
              <span>{isAgendaOpen ? "Hide schedule & agenda" : "View schedule & agenda"}</span>
              <span
                className="text-xs transition-transform duration-200 inline-block"
                style={{ transform: isAgendaOpen ? "rotate(180deg)" : "rotate(0deg)" }}
                aria-hidden="true"
              >
                ↓
              </span>
            </button>

            <DisclosurePanel id={`agenda-${event.id}`} open={isAgendaOpen}>
              <div className="mt-3 p-4 rounded-[var(--radius-sm)] border border-[var(--border)] border-l-2 border-l-[var(--accent)] bg-[var(--bg-page)]/80 shadow-xs space-y-2.5">
                <div className="flex items-center justify-between pb-1.5 border-b border-[var(--border)] text-[11px] font-[var(--font-mono)]">
                  <span className="font-semibold uppercase tracking-wider text-[var(--accent-dark)]">
                    Session Schedule
                  </span>
                  <span className="text-[var(--text-secondary)]">
                    {event.agenda.length} items
                  </span>
                </div>
                {event.agenda.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 text-xs">
                    <span className="font-[var(--font-mono)] text-[var(--accent-dark)] font-semibold shrink-0">
                      {item.time}
                    </span>
                    <span className="text-[var(--border)]" aria-hidden="true">—</span>
                    <span className="text-[var(--text-primary)] font-[var(--font-body)]">
                      {item.title}
                    </span>
                  </div>
                ))}
              </div>
            </DisclosurePanel>
          </div>
        )}
      </div>

      {/* CTA Buttons */}
      <div className="pt-4 border-t border-[var(--border)] flex flex-col sm:flex-row gap-2 items-center justify-between">
        {event.status === "upcoming" ? (
          !isRegistered ? (
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="w-full sm:w-auto text-center bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-semibold px-4 py-2 text-xs rounded-[var(--radius-sm)] transition-colors duration-200 cursor-pointer focus-visible:outline-[var(--accent)]"
            >
              Register for Event
            </button>
          ) : (
            <div className="flex gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setIsBadgeOpen(true)}
                className="flex-1 sm:flex-none text-center bg-[var(--accent-light)] text-[var(--accent-dark)] border border-[var(--accent)]/40 font-semibold px-4 py-2 text-xs rounded-[var(--radius-sm)] hover:opacity-90 transition-opacity cursor-pointer focus-visible:outline-[var(--accent)]"
              >
                View My Pass
              </button>
              <button
                type="button"
                onClick={handleCancelRsvp}
                className="text-xs font-[var(--font-mono)] px-3 py-2 border border-[var(--border)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent)] rounded-[var(--radius-sm)] transition-colors cursor-pointer focus-visible:outline-[var(--accent)]"
              >
                Cancel
              </button>
            </div>
          )
        ) : (
          <button
            type="button"
            disabled
            className="w-full sm:w-auto text-center bg-[var(--bg-card-hover)] border border-[var(--border)] text-[var(--text-muted)] cursor-not-allowed font-semibold px-4 py-2 text-xs rounded-[var(--radius-sm)]"
          >
            Registration Closed
          </button>
        )}

        {event.status === "upcoming" && (
          <a
            href={googleCalendarUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-[var(--font-mono)] text-[var(--accent)] hover:text-[var(--accent-hover)] hover:underline focus-visible:outline-[var(--accent)]"
          >
            + Add to Google Calendar
          </a>
        )}
      </div>

      <EventRegistrationModal
        event={{
          id: event.id,
          title: event.title,
          category: event.category,
          dateTime: `${formattedDate} (${event.time})`,
        }}
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onRegistered={() => {
          setIsModalOpen(false);
          emitChange();
        }}
      />

      {isBadgeOpen && rsvpData && (
        <AttendeeBadge
          eventTitle={event.title}
          category={event.category}
          dateTime={`${formattedDate} (${event.time})`}
          attendee={{
            name: rsvpData.fullName,
            rollNo: rsvpData.rollNo,
            email: rsvpData.email,
            wing: rsvpData.wing,
            track: rsvpData.track,
            attendeeId: rsvpData.attendeeId,
          }}
          onClose={() => setIsBadgeOpen(false)}
        />
      )}
    </div>
  );
}
