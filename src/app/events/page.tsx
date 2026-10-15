'use client';

import React, { useState } from 'react';
import EventCard, { EventItem } from '../../components/EventCard';
import eventsData from '../../../content/events.json';

export default function EventsPage() {
  const [activeTab, setActiveTab] = useState<'upcoming' | 'concluded'>('upcoming');

  const events = eventsData as EventItem[];
  const filteredEvents = events.filter((e) => e.status === activeTab);

  return (
    <main id="main" tabIndex={-1} className="max-w-6xl mx-auto px-4 py-12">
      <div className="mb-8 text-center sm:text-left">
        <h1 className="text-3xl font-bold mb-2">Technical Events & Workshops</h1>
        <p className="text-[var(--ink-muted)] max-w-2xl">
          Explore upcoming interactive hackathons, hands-on IoT workshops, and guest lectures hosted by the Intel IoT Club.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-[var(--border)] mb-8 gap-6">
        <button
          onClick={() => setActiveTab('upcoming')}
          className={`pb-3 text-sm font-semibold font-mono border-b-2 transition-colors ${
            activeTab === 'upcoming'
              ? 'border-[var(--accent)] text-[var(--accent)]'
              : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]'
          }`}
        >
          Upcoming Events ({events.filter((e) => e.status === 'upcoming').length})
        </button>
        <button
          onClick={() => setActiveTab('concluded')}
          className={`pb-3 text-sm font-semibold font-mono border-b-2 transition-colors ${
            activeTab === 'concluded'
              ? 'border-[var(--accent)] text-[var(--accent)]'
              : 'border-transparent text-[var(--ink-muted)] hover:text-[var(--ink)]'
          }`}
        >
          Past Archive ({events.filter((e) => e.status === 'concluded').length})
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
        <div className="text-center py-16 border border-dashed border-[var(--border)] rounded-[var(--radius-card)]">
          <p className="text-[var(--ink-muted)] font-mono text-sm">
            No {activeTab} events found at this time. Check back soon!
          </p>
        </div>
      )}
    </main>
  );
}