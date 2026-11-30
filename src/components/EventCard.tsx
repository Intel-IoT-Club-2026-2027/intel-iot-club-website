"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Camera } from "lucide-react";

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

export default function EventCard({ event }: { event: EventItem }) {
  const [isAgendaOpen, setIsAgendaOpen] = useState(false);

  const formattedDate = new Date(event.date).toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  const googleCalendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
    event.title
  )}&details=${encodeURIComponent(event.tagline)}&location=${encodeURIComponent(event.venue)}`;

  const hasValidRegistrationLink =
    Boolean(event.registrationUrl) && event.registrationUrl.startsWith("http");

  return (
    <div className="hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 transition-all duration-200 border border-[var(--border)] hover:border-[var(--accent)] bg-[var(--bg-card)] text-[var(--text-primary)] rounded-[var(--radius-md)] shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-hover)] p-6 flex flex-col justify-between h-full">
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
              className="inline-flex items-center gap-1.5 text-xs font-[var(--font-mono)] px-2.5 py-1 rounded-[var(--radius-sm)] border border-[var(--border)] bg-[var(--bg-page)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent)] transition-all duration-200 cursor-pointer focus-visible:outline-[var(--accent)]"
              aria-expanded={isAgendaOpen}
            >
              <span className="text-[var(--accent)] font-bold">
                {isAgendaOpen ? "−" : "+"}
              </span>
              <span>{isAgendaOpen ? "Hide Schedule" : "View Schedule & Agenda"}</span>
            </button>
            <div className="disclosure-panel" data-open={isAgendaOpen}>
              <div className="min-h-0 overflow-hidden">
                <div className="mt-3 space-y-2 border-l-2 border-[var(--accent)] pl-3 py-1">
                  {event.agenda.map((item, idx) => (
                    <div key={idx} className="text-xs">
                      <span className="font-[var(--font-mono)] text-[var(--accent)]">
                        {item.time}
                      </span>
                      <span className="text-[var(--text-secondary)]">
                        {" "}— {item.title}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* CTA Buttons */}
      <div className="pt-4 border-t border-[var(--border)] flex flex-col sm:flex-row gap-2 items-center justify-between">
        {event.status === "upcoming" ? (
          hasValidRegistrationLink ? (
            <a
              href={event.registrationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto text-center bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-white font-semibold px-4 py-2 text-xs rounded-[var(--radius-sm)] transition-colors duration-200 focus-visible:outline-[var(--accent)]"
            >
              Register for Event
            </a>
          ) : (
            <button
              type="button"
              disabled
              className="w-full sm:w-auto text-center bg-[var(--bg-card-hover)] border border-[var(--border)] text-[var(--text-secondary)] cursor-not-allowed font-semibold px-4 py-2 text-xs rounded-[var(--radius-sm)]"
            >
              Registration Opening Soon
            </button>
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
    </div>
  );
}
