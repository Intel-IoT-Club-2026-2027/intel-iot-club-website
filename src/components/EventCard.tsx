'use client';

import React, { useState } from 'react';

export interface EventItem {
  id: string;
  title: string;
  tagline: string;
  category: 'Hackathon' | 'Workshop' | 'Tech Talk';
  date: string;
  time: string;
  venue: string;
  status: 'upcoming' | 'concluded';
  wing: 'AI & Software' | 'Physical AI' | 'PR';
  registrationUrl: string;
  agenda?: { time: string; title: string }[];
  prerequisites?: string[];
}

export default function EventCard({ event }: { event: EventItem }) {
  const [isAgendaOpen, setIsAgendaOpen] = useState(false);

  const formattedDate = new Date(event.date).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  // Calendar Link Generator (Google Calendar)
  const googleCalendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
    event.title
  )}&details=${encodeURIComponent(event.tagline)}&location=${encodeURIComponent(
    event.venue
  )}`;

  return (
    <div className="border border-border bg-surface text-ink rounded-[var(--radius-panel)] p-6 flex flex-col justify-between transition-all">
      <div>
        {/* Category & Wing Badges */}
        <div className="flex items-center justify-between gap-2 mb-3 flex-wrap">
          <span className="bg-surface text-accent border border-border rounded-[var(--radius-control)] px-2 py-0.5 text-xs font-mono">
            {event.category}
          </span>
          <span className="text-xs font-mono text-muted">
            {event.wing}
          </span>
        </div>

        {/* Title & Tagline */}
        <h3 className="text-xl font-bold mb-2">{event.title}</h3>
        <p className="text-sm text-muted mb-4">{event.tagline}</p>

        {/* Date, Time & Venue */}
        <div className="space-y-1 text-xs font-mono text-muted mb-4">
          <div className="flex items-center gap-1.5">
            <span>Date: {formattedDate} ({event.time})</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span>Location: {event.venue}</span>
          </div>
        </div>

        {/* Prerequisites */}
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

        {/* Expandable Agenda Accordion */}
        {event.agenda && event.agenda.length > 0 && (
          <div className="border-t border-border pt-3 mb-4">
            <button
              onClick={() => setIsAgendaOpen(!isAgendaOpen)}
              className="text-xs font-mono text-[var(--accent)] hover:underline flex items-center justify-between w-full text-left"
              aria-expanded={isAgendaOpen}
            >
              <span>{isAgendaOpen ? 'Hide Agenda [Close]' : 'View Schedule & Agenda [Open]'}</span>
            </button>

            {isAgendaOpen && (
              <div className="mt-3 space-y-2 border-l-2 border-border pl-3">
                {event.agenda.map((item, idx) => (
                  <div key={idx} className="text-xs">
                    <span className="font-mono text-[var(--accent)]">{item.time}</span>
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
        {event.status === 'upcoming' && event.registrationUrl ? (
          <a
            href={event.registrationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto text-center bg-[var(--accent)] text-[var(--bg)] font-semibold px-4 py-2 text-xs rounded-[var(--radius-control)] hover:opacity-90 transition-opacity"
          >
            Register for Event
          </a>
        ) : (
          <button
            disabled
            className="w-full sm:w-auto text-center bg-border text-muted cursor-not-allowed font-semibold px-4 py-2 text-xs rounded-[var(--radius-control)]"
          >
            Registration Closed
          </button>
        )}

        {event.status === 'upcoming' && (
          <a
            href={googleCalendarUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-xs font-mono text-[var(--accent)] hover:underline"
          >
            + Add to Google Calendar
          </a>
        )}
      </div>
    </div>
  );
}