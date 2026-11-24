"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { Breadcrumbs } from "@/src/components/Breadcrumbs";
import EventCard, { type EventItem } from "@/src/components/EventCard";
import { TeamFormationBoard } from "@/src/components/TeamFormationBoard";
import eventsData from "@/content/events.json";

export default function EventsPage() {
  const [activeTab, setActiveTab] = useState<"upcoming" | "concluded">("upcoming");

  const events = eventsData as EventItem[];
  const filteredEvents = events.filter((e) => e.status === activeTab);

  return (
    <>
      <Header />
      <main id="main" tabIndex={-1}>
        <div className="mx-auto px-6 pt-16 pb-24 max-w-[var(--container-max)]">
          <Breadcrumbs pathname="/events" />
          <Link
            href="/events/verify"
            className="inline-block font-mono text-xs text-accent hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-[var(--radius-control)] mb-6"
          >
            Organizer check-in portal →
          </Link>
          <div className="flex items-center gap-2 mb-3">
            <span className="font-mono text-xs text-accent">05 events</span>
            <span className="font-mono text-xs text-muted">/ workshops &amp; hackathons</span>
          </div>

          <h1 className="font-display text-ink leading-tight mb-4 text-[length:var(--text-h1)]">
            Technical events &amp; workshops
          </h1>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
            <p className="text-muted text-[length:var(--text-body)] leading-[var(--leading-body)] max-w-[var(--measure)]">
              Explore upcoming interactive hackathons, hands-on IoT workshops, and guest lectures hosted by the Intel IoT Club at Amrita Coimbatore.
            </p>
            <a
              href="#hackathon-squads"
              className="text-xs font-mono text-accent hover:underline focus-visible:outline-accent inline-flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto"
            >
              <span>Hackathon Team Formation ↓</span>
            </a>
          </div>

          {/* Tabs */}
          <div className="flex border-b border-border mb-8 gap-6" role="tablist" aria-label="Event filter tabs">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "upcoming"}
              onClick={() => setActiveTab("upcoming")}
              className={`pb-3 text-xs font-semibold font-mono border-b-2 transition-colors cursor-pointer focus-visible:outline-accent ${
                activeTab === "upcoming"
                  ? "border-accent text-accent"
                  : "border-transparent text-muted hover:text-ink"
              }`}
            >
              Upcoming Events ({events.filter((e) => e.status === "upcoming").length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "concluded"}
              onClick={() => setActiveTab("concluded")}
              className={`pb-3 text-xs font-semibold font-mono border-b-2 transition-colors cursor-pointer focus-visible:outline-accent ${
                activeTab === "concluded"
                  ? "border-accent text-accent"
                  : "border-transparent text-muted hover:text-ink"
              }`}
            >
              Past Archive ({events.filter((e) => e.status === "concluded").length})
            </button>
          </div>

          {/* Grid or Empty State */}
          {filteredEvents.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredEvents.map((event) => (
                <EventCard key={event.id} event={event} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16 border border-dashed border-border rounded-[var(--radius-panel)]">
              <p className="text-muted font-mono text-sm">
                No {activeTab} events found at this time. Check back soon!
              </p>
            </div>
          )}

          {/* Dedicated Section for Hackathon Team Formation Board */}
          <section
            id="hackathon-squads"
            aria-label="Hackathon team formation and matchmaking"
            className="mt-20 pt-16 border-t border-border"
          >
            <TeamFormationBoard />
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}
