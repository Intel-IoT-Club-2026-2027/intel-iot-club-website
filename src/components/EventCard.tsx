"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import { Camera } from "lucide-react";
import EventGallery, { type EventGalleryImage } from "./EventGallery";

export interface EventItem {
  id: string;
  title: string;
  tagline: string;
  category: "Hackathon" | "Workshop" | "Tech Talk";
  date: string;
  time?: string;
  venue?: string;
  mode?: string;
  resourcePeople?: string[];
  participants?: string;
  status: "upcoming" | "concluded";
  wing?: "AI & Software" | "Physical AI" | "PR";
  registrationUrl: string;
  image?: string | null;
  imageAlt?: string;
  gallery?: EventGalleryImage[];
  agenda?: { time: string; title: string }[];
  prerequisites?: string[];
}

export default function EventCard({ event }: { event: EventItem }) {
  const [isAgendaOpen, setIsAgendaOpen] = useState(false);
  const [failedImage, setFailedImage] = useState<string>();
  const headingRef = useRef<HTMLHeadingElement>(null);

  const formattedDate = new Date(event.date).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  });
  const details = [
    { label: "Time", value: event.time },
    { label: "Venue", value: event.venue },
    { label: "Mode", value: event.mode },
    {
      label: event.resourcePeople?.length === 1 ? "Resource person" : "Resource people",
      value: event.resourcePeople?.join(", "),
    },
    { label: "Participants", value: event.participants },
  ];

  const googleCalendarUrl = `https://calendar.google.com/calendar/render?action=TEMPLATE&text=${encodeURIComponent(
    event.title
  )}&details=${encodeURIComponent(event.tagline)}&location=${encodeURIComponent(event.venue ?? "")}`;

  const hasValidRegistrationLink =
    Boolean(event.registrationUrl) && event.registrationUrl.startsWith("http");

  return (
    <div className="hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 transition-all motion-reduce:transition-none duration-200 border border-[var(--border)] hover:border-[var(--accent)] bg-[var(--bg-card)] text-[var(--text-primary)] rounded-[var(--radius-md)] shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-hover)] p-6 flex flex-col justify-between h-full">
      <div>
        <div className="relative w-full aspect-video mb-5 rounded-[var(--radius-sm)] overflow-hidden bg-[var(--bg-card-hover)] flex items-center justify-center border border-[var(--border)]">
          {event.image && event.image !== failedImage ? (
            <Image
              src={event.image}
              alt={event.imageAlt ?? event.title}
              fill
              sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
              className="object-contain"
              onError={() => setFailedImage(event.image ?? undefined)}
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
            {event.wing && (
              <span className="text-xs font-[var(--font-mono)] text-[var(--text-secondary)]">
                {event.wing}
              </span>
            )}
          </div>
        </div>

        <h2 ref={headingRef} tabIndex={-1} className="font-[var(--font-heading)] text-[20px] leading-[28px] font-semibold text-[var(--text-primary)] mb-2">
          {event.title}
        </h2>
        <p className="text-sm text-[var(--text-secondary)] mb-4">
          {event.tagline}
        </p>

        <dl className="space-y-1.5 text-sm text-[var(--text-secondary)] mb-4">
          <div>
            <dt className="inline font-semibold">Date</dt>{" "}
            <dd className="inline"><time dateTime={event.date}>{formattedDate}</time></dd>
          </div>
          {details.map(({ label, value }) => value && (
            <div key={label}>
              <dt className="inline font-semibold">{label}</dt>{" "}
              <dd className="inline">{value}</dd>
            </div>
          ))}
        </dl>

        <EventGallery
          title={event.title}
          cover={event.image && event.image !== failedImage
            ? { src: event.image, alt: event.imageAlt ?? event.title }
            : undefined}
          gallery={event.gallery}
          headingRef={headingRef}
        />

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
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[var(--text-secondary)]">
            <span className="font-semibold text-[var(--text-primary)]">Concluded</span>
            <span>Registration closed</span>
          </p>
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
