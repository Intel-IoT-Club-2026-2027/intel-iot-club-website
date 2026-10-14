"use client";

import React, { useState, useMemo } from "react";

export interface NoteItem {
  id: string;
  slug: string;
  title: string;
  summary: string;
  abstract: string;
  wing: string;
  author: string;
  date: string;
  readTime: string;
  tags: string[];
}

interface NotesListProps {
  notes: NoteItem[];
}

const WINGS = ["All", "AI & Software", "Physical AI", "PR"] as const;

export function NotesList({ notes }: NotesListProps) {
  const [selectedWing, setSelectedWing] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const filteredNotes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return notes.filter((note) => {
      const matchesWing =
        selectedWing === "All" || note.wing.toLowerCase() === selectedWing.toLowerCase();

      if (!matchesWing) return false;
      if (!query) return true;

      const titleMatch = note.title.toLowerCase().includes(query);
      const abstractMatch = note.abstract.toLowerCase().includes(query);
      const summaryMatch = note.summary.toLowerCase().includes(query);
      const tagsMatch = note.tags.some((tag) => tag.toLowerCase().includes(query));

      return titleMatch || abstractMatch || summaryMatch || tagsMatch;
    });
  }, [notes, selectedWing, searchQuery]);

  return (
    <section className="mt-8 flex flex-col gap-y-8" aria-label="Engineering notes filter and list">
      {/* Controls: Search & Wing Tabs */}
      <div className="flex flex-col gap-y-6">
        {/* Search Input */}
        <div>
          <label htmlFor="notes-search" className="block text-xs uppercase tracking-wider text-muted font-medium mb-2">
            Search Notes & Teardowns
          </label>
          <input
            id="notes-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search titles, abstracts, or tags (e.g. TinyML, RFID, MOSFET)..."
            className="w-full px-4 py-2.5 rounded-[var(--radius-control)] bg-surface border border-border text-sm text-ink placeholder:text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent focus-visible:outline-offset-2 transition-colors duration-[var(--dur-fast)]"
          />
        </div>

        {/* Wing Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter by wing"
          className="flex flex-wrap gap-2 border-b border-border pb-3"
        >
          {WINGS.map((wing) => {
            const isActive = selectedWing === wing;
            return (
              <button
                key={wing}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => setSelectedWing(wing)}
                className={[
                  "px-3 py-1.5 text-xs rounded-[var(--radius-control)] border transition-colors duration-[var(--dur-fast)]",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                  isActive
                    ? "bg-ink text-surface border-ink font-medium"
                    : "bg-surface text-muted border-border hover:text-ink hover:border-ink/50",
                ].join(" ")}
              >
                {wing}
              </button>
            );
          })}
        </div>
      </div>

      {/* Notes List */}
      {filteredNotes.length === 0 ? (
        <div className="py-12 text-center border border-dashed border-border rounded-[var(--radius-panel)] bg-surface/50">
          <p className="text-sm text-muted">No engineering notes found matching your criteria.</p>
        </div>
      ) : (
        <ul role="list" className="flex flex-col divide-y divide-border border-y border-border">
          {filteredNotes.map((note) => (
            <li key={note.id} className="py-6 flex flex-col gap-y-3">
              {/* Meta row: Wing, Read Time, Date, Author */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted">
                <span className="font-mono uppercase tracking-wider text-accent">
                  {note.wing}
                </span>
                <span aria-hidden="true">&bull;</span>
                <span>{note.readTime}</span>
                <span aria-hidden="true">&bull;</span>
                <time dateTime={note.date}>
                  {new Date(note.date).toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })}
                </time>
                <span aria-hidden="true">&bull;</span>
                <span>By {note.author}</span>
              </div>

              {/* Title & Abstract */}
              <h2 className="text-xl md:text-2xl font-serif text-ink tracking-tight">
                {note.title}
              </h2>

              <p className="text-sm text-muted leading-relaxed max-w-[66ch]">
                {note.abstract}
              </p>

              {/* Tags */}
              <div className="flex flex-wrap gap-1.5 pt-1" aria-label="Topic tags">
                {note.tags.map((tag) => (
                  <span
                    key={tag}
                    className="font-mono text-xs px-2 py-0.5 rounded-[var(--radius-control)] bg-surface border border-border text-muted"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}