"use client";

import React, { useEffect, useState } from "react";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { Breadcrumbs } from "@/src/components/Breadcrumbs";
import EventCard, { type EventItem } from "@/src/components/EventCard";
import { StaggerContainer, StaggerItem } from "@/src/components/FadeIn";
import eventsData from "@/content/events.json";

const events = eventsData as EventItem[];
const eventFilters = [
  { status: "upcoming", label: "Upcoming events" },
  { status: "concluded", label: "Past archive" },
] as const;
const eventsByStatus = {
  upcoming: events.filter((event) => event.status === "upcoming"),
  concluded: events.filter((event) => event.status === "concluded"),
};

export default function EventsPage() {
  const [activeFilter, setActiveFilter] = useState<EventItem["status"]>(
    eventsByStatus.upcoming.length > 0 ? "upcoming" : "concluded",
  );
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const filteredEvents = eventsByStatus[activeFilter];

  useEffect(() => {
    const syncFromHash = () => {
      const hashId = decodeURIComponent(window.location.hash.replace(/^#/, ""));
      if (!hashId) return;
      const targetEvent = events.find((e) => e.id === hashId);
      if (!targetEvent) return;

      setActiveFilter(targetEvent.status);
      setHighlightedId(targetEvent.id);
      requestAnimationFrame(() => {
        document.getElementById(targetEvent.id)?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      });
    };

    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => window.removeEventListener("hashchange", syncFromHash);
  }, []);

  return (
    <>
      <Header />
      <main id="main" tabIndex={-1} className="bg-[var(--bg-page)]">
        {/* Page Header Block */}
        <header className="bg-[var(--bg-card)] border-b border-[var(--border)]">
          <div className="mx-auto px-6 pt-12 pb-8 max-w-[var(--container-max)]">
            <Breadcrumbs pathname="/events" />
            <div className="flex items-center gap-2 mb-3">
              <span className="font-[var(--font-mono)] text-xs text-[var(--accent)]">
                {String(events.length).padStart(2, "0")} events
              </span>
              <span className="font-[var(--font-mono)] text-xs text-[var(--text-secondary)]">
                / workshops &amp; hackathons
              </span>
            </div>

            <h1 className="font-[var(--font-heading)] font-extrabold text-[40px] sm:text-[56px] leading-[1.07] tracking-[-0.02em] text-[var(--text-primary)] mb-3">
              Technical events &amp; workshops
            </h1>

            <p className="font-[var(--font-body)] text-[18px] leading-[28px] text-[var(--text-secondary)] max-w-[var(--measure)]">
              Browse hackathons, hands-on IoT workshops, and talks hosted by the Intel IoT Club at Amrita Coimbatore.
            </p>
          </div>
        </header>

        {/* Page Body */}
        <div className="mx-auto px-6 py-12 max-w-[var(--container-max)]">
          <div
            className="inline-flex flex-wrap gap-1.5 p-1.5 mb-8 bg-[var(--bg-card)] border border-[var(--border)] rounded-[var(--radius-sm)] shadow-[var(--shadow-card)]"
            role="group"
            aria-label="Filter events"
          >
            {eventFilters.map(({ status, label }) => (
              <button
                key={status}
                type="button"
                aria-pressed={activeFilter === status}
                onClick={() => setActiveFilter(status)}
                className={`px-3.5 py-1.5 text-xs font-semibold font-[var(--font-mono)] rounded-[var(--radius-sm)] transition-colors motion-reduce:transition-none cursor-pointer focus-visible:outline-[var(--accent)] ${
                  activeFilter === status
                    ? "bg-[var(--accent)] text-white"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]"
                }`}
              >
                {label} ({eventsByStatus[status].length})
              </button>
            ))}
          </div>

          {/* Grid or Empty State */}
          {filteredEvents.length > 0 ? (
            <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredEvents.map((event) => (
                <StaggerItem key={event.id}>
                  <EventCard event={event} highlighted={highlightedId === event.id} />
                </StaggerItem>
              ))}
            </StaggerContainer>
          ) : (
            <div className="text-center py-16 bg-[var(--bg-card)] border border-dashed border-[var(--border)] rounded-[var(--radius-md)]">
              <p role="status" className="text-[var(--text-secondary)] font-[var(--font-mono)] text-sm">
                {activeFilter === "upcoming"
                  ? "No upcoming events are scheduled."
                  : "No past events are listed."}
              </p>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
