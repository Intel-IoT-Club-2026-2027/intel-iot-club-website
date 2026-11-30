"use client";

import React, { useState } from "react";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { Breadcrumbs } from "@/src/components/Breadcrumbs";
import EventCard, { type EventItem } from "@/src/components/EventCard";
import { StaggerContainer, StaggerItem } from "@/src/components/FadeIn";
import eventsData from "@/content/events.json";

export default function EventsPage() {
  const [activeTab, setActiveTab] = useState<"upcoming" | "concluded">("upcoming");

  const events = eventsData as EventItem[];
  const filteredEvents = events.filter((e) => e.status === activeTab);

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
              Explore upcoming interactive hackathons, hands-on IoT workshops, and guest lectures hosted by the Intel IoT Club at Amrita Coimbatore.
            </p>
          </div>
        </header>

        {/* Page Body */}
        <div className="mx-auto px-6 py-12 max-w-[var(--container-max)]">
          {/* Tabs */}
          <div
            className="inline-flex flex-wrap gap-1.5 p-1.5 mb-8 bg-[var(--bg-card)] border border-[var(--border)] rounded-[var(--radius-sm)] shadow-[var(--shadow-card)]"
            role="tablist"
            aria-label="Event filter tabs"
          >
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "upcoming"}
              onClick={() => setActiveTab("upcoming")}
              className={`px-3.5 py-1.5 text-xs font-semibold font-[var(--font-mono)] rounded-[var(--radius-sm)] transition-colors cursor-pointer focus-visible:outline-[var(--accent)] ${
                activeTab === "upcoming"
                  ? "bg-[var(--accent)] text-white"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]"
              }`}
            >
              Upcoming Events ({events.filter((e) => e.status === "upcoming").length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === "concluded"}
              onClick={() => setActiveTab("concluded")}
              className={`px-3.5 py-1.5 text-xs font-semibold font-[var(--font-mono)] rounded-[var(--radius-sm)] transition-colors cursor-pointer focus-visible:outline-[var(--accent)] ${
                activeTab === "concluded"
                  ? "bg-[var(--accent)] text-white"
                  : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]"
              }`}
            >
              Past Archive ({events.filter((e) => e.status === "concluded").length})
            </button>
          </div>

          {/* Grid or Empty State */}
          {filteredEvents.length > 0 ? (
            <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredEvents.map((event) => (
                <StaggerItem key={event.id}>
                  <EventCard event={event} />
                </StaggerItem>
              ))}
            </StaggerContainer>
          ) : (
            <div className="text-center py-16 bg-[var(--bg-card)] border border-dashed border-[var(--border)] rounded-[var(--radius-md)]">
              <p className="text-[var(--text-secondary)] font-[var(--font-mono)] text-sm">
                No {activeTab} events found at this time. Check back soon!
              </p>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </>
  );
}
