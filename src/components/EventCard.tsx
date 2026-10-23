"use client";

import React, { useState, useSyncExternalStore } from "react";
import { EventRegistrationModal } from "./EventRegistrationModal";
import { AttendeeBadge } from "./AttendeeBadge";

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
    <div className="border border-border bg-surface text-ink rounded-[var(--radius-panel)] p-6 flex flex-col justify-between transition-all">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="bg-accent-dim text-ink rounded-[var(--radius-control)] px-2 py-0.5 text-xs font-mono">
              {event.category}
            </span>
            <span className="text-xs font-mono text-muted">{event.wing}</span>
          </div>
          {isRegistered && (
            <span className="text-xs font-mono text-accent border border-accent/40 bg-accent-dim/40 px-2 py-0.5 rounded-[var(--radius-control)]">
              Registered
            </span>
          )}
        </div>

        <h3 className="text-xl font-bold mb-2">{event.title}</h3>
        <p className="text-sm text-muted mb-4">{event.tagline}</p>

        <div className="space-y-1 text-xs font-mono text-muted mb-4">
          <div>
            Date: {formattedDate} ({event.time})
          </div>
          <div>Location: {event.venue}</div>
        </div>

        {event.prerequisites && event.prerequisites.length > 0 && (
          <div className="mb-4">
            <span className="text-xs font-semibold block mb-1">Prerequisites:</span>
            <ul className="list-disc list-inside text-xs text-muted space-y-0.5">
              {event.prerequisites.map((req, idx) => (
                <li key={idx}>{req}</li>
              ))}
            </ul>
          </div>
        )}

        {event.agenda && event.agenda.length > 0 && (
          <div className="border-t border-border pt-3 mb-4">
            <button
              type="button"
              onClick={() => setIsAgendaOpen(!isAgendaOpen)}
              className="text-xs font-mono text-accent hover:underline w-full text-left cursor-pointer focus-visible:outline-accent"
              aria-expanded={isAgendaOpen}
            >
              {isAgendaOpen ? "Hide Agenda [Close]" : "View Schedule & Agenda [Open]"}
            </button>
            {isAgendaOpen && (
              <div className="mt-3 space-y-2 border-l-2 border-border pl-3">
                {event.agenda.map((item, idx) => (
                  <div key={idx} className="text-xs">
                    <span className="font-mono text-accent">{item.time}</span>
                    <span className="text-muted"> — {item.title}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* CTA Buttons */}
      <div className="pt-4 border-t border-border flex flex-col sm:flex-row gap-2 items-center justify-between">
        {event.status === "upcoming" ? (
          !isRegistered ? (
            <button
              type="button"
              onClick={() => setIsModalOpen(true)}
              className="w-full sm:w-auto text-center bg-accent text-bg font-semibold px-4 py-2 text-xs rounded-[var(--radius-control)] hover:opacity-90 transition-opacity cursor-pointer focus-visible:outline-accent"
            >
              Register for Event
            </button>
          ) : (
            <div className="flex gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => setIsBadgeOpen(true)}
                className="flex-1 sm:flex-none text-center bg-accent-dim text-ink border border-accent/40 font-semibold px-4 py-2 text-xs rounded-[var(--radius-control)] hover:bg-accent-dim/80 transition-colors cursor-pointer focus-visible:outline-accent"
              >
                View My Pass
              </button>
              <button
                type="button"
                onClick={handleCancelRsvp}
                className="text-xs font-mono px-3 py-2 border border-border bg-surface text-muted hover:text-ink hover:border-accent rounded-[var(--radius-control)] transition-colors cursor-pointer focus-visible:outline-accent"
              >
                Cancel
              </button>
            </div>
          )
        ) : (
          <button
            type="button"
            disabled
            className="w-full sm:w-auto text-center bg-surface border border-border text-muted cursor-not-allowed font-semibold px-4 py-2 text-xs rounded-[var(--radius-control)]"
          >
            Registration Closed
          </button>
        )}

        {event.status === "upcoming" && (
          <a
            href={googleCalendarUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-mono text-accent hover:underline focus-visible:outline-accent"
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
