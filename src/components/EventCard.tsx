"use client";

import React, { useRef, useState } from "react";
import Image from "next/image";
import { Camera } from "lucide-react";
import EventGallery, { type EventGalleryImage } from "./EventGallery";
import { InteractiveImageFrame } from "./InteractiveImageFrame";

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

export default function EventCard({
  event,
  highlighted = false,
}: {
  event: EventItem;
  highlighted?: boolean;
}) {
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
    <div
      id={event.id}
      className={[
        "scroll-mt-24 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 transition-all motion-reduce:transition-none duration-200 border bg-[var(--bg-card)] text-[var(--text-primary)] rounded-2xl shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-hover)] p-5 sm:p-6 flex flex-col justify-between h-full",
        highlighted
          ? "border-[var(--accent-dark)] ring-2 ring-[var(--accent)]/30 ring-offset-2 ring-offset-[var(--bg-page)]"
          : "border-[var(--border)] hover:border-[var(--accent)]",
      ].join(" ")}
    >
      <div>
        {event.image && event.image !== failedImage ? (
          <div className="group/deck relative mb-6">
            {/* Stacked gallery layers peeking behind the cover card */}
            {event.gallery && event.gallery.length > 0 && (
              <>
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-tl-[26px] rounded-tr-[14px] rounded-br-[26px] rounded-bl-[14px] bg-slate-200/80 border border-[var(--border)] translate-y-2 translate-x-1.5 rotate-[2.5deg] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/deck:translate-y-3 group-hover/deck:translate-x-2.5 group-hover/deck:rotate-[4deg] motion-reduce:transform-none motion-reduce:transition-none"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-tl-[26px] rounded-tr-[14px] rounded-br-[26px] rounded-bl-[14px] overflow-hidden border border-[var(--border)] bg-slate-800 translate-y-1 -translate-x-1 -rotate-[1.8deg] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover/deck:translate-y-2 group-hover/deck:-translate-x-2 group-hover/deck:-rotate-[3.2deg] motion-reduce:transform-none motion-reduce:transition-none"
                >
                  <Image
                    src={event.gallery[0].src}
                    alt=""
                    fill
                    sizes="(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 33vw"
                    className="object-cover object-top opacity-80"
                  />
                </div>
              </>
            )}

            <EventGallery
              title={event.title}
              cover={{ src: event.image, alt: event.imageAlt ?? event.title }}
              gallery={event.gallery}
              headingRef={headingRef}
              triggerClassName="relative z-10 block w-full cursor-pointer text-left rounded-tl-[26px] rounded-tr-[14px] rounded-br-[26px] rounded-bl-[14px] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)]"
            >
              <InteractiveImageFrame
                className="w-full aspect-[16/10] bg-slate-900"
                overlay={
                  event.gallery && event.gallery.length > 0 ? (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute bottom-2.5 right-3 z-20 inline-flex items-center gap-1 rounded-full bg-slate-950/80 backdrop-blur-md border border-white/15 px-2.5 py-0.5 text-[11px] font-[var(--font-mono)] font-medium text-white shadow-sm transition-transform duration-200 group-hover/deck:scale-105"
                    >
                      +{event.gallery.length} photos
                    </span>
                  ) : undefined
                }
              >
                <Image
                  src={event.image}
                  alt={event.imageAlt ?? event.title}
                  fill
                  sizes="(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 33vw"
                  className="object-cover object-center"
                  onError={() => setFailedImage(event.image ?? undefined)}
                />
              </InteractiveImageFrame>
            </EventGallery>
          </div>
        ) : (
          <div className="relative w-full aspect-[16/10] mb-5 rounded-tl-[26px] rounded-tr-[14px] rounded-br-[26px] rounded-bl-[14px] overflow-hidden bg-[var(--bg-card-hover)] flex items-center justify-center border border-[var(--border)]">
            <Camera
              size={24}
              className="text-[var(--text-muted)]"
              aria-hidden="true"
            />
          </div>
        )}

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
