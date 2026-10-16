"use client";

import { useState } from "react";

export interface NoteItem {
  slug: string;
  title: string;
  wing: "AI & Software" | "Physical AI" | "PR" | string;
  readingTime?: string;
  readTime?: string;
  date: string;
  author: string;
  abstract: string;
  tags: string[];
}

export type Note = NoteItem;

export interface NotesListProps {
  notes?: NoteItem[];
  initialNotes?: NoteItem[];
}

const WINGS = ["All", "AI & Software", "Physical AI", "PR"] as const;

export function NotesList({ notes, initialNotes }: NotesListProps) {
  const items = notes ?? initialNotes ?? [];
  const [search, setSearch] = useState("");
  const [selectedWing, setSelectedWing] = useState<string>("All");

  const filteredNotes = items.filter((note) => {
    const query = search.toLowerCase().trim();
    const matchesSearch =
      query === "" ||
      note.title.toLowerCase().includes(query) ||
      note.abstract.toLowerCase().includes(query) ||
      note.tags.some((tag) => tag.toLowerCase().includes(query));

    const matchesWing =
      selectedWing === "All" || note.wing === selectedWing;

    return matchesSearch && matchesWing;
  });

  return (
    <div className="space-y-8">
      {/* Search Input */}
      <div>
        <label htmlFor="search-notes" className="sr-only">
          Search engineering notes
        </label>
        <input
          id="search-notes"
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search titles, abstracts, or tags (e.g. TinyML, RFID, MOSFET)..."
          className="w-full rounded-[var(--radius-control)] border border-border bg-surface px-4 py-2.5 text-sm text-ink placeholder:text-muted focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        />
      </div>

      {/* Wing Filter Controls */}
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter notes by wing">
        {WINGS.map((wing) => {
          const isActive = selectedWing === wing;
          return (
            <button
              key={wing}
              type="button"
              aria-pressed={isActive}
              onClick={() => setSelectedWing(wing)}
              className={`rounded-[var(--radius-control)] px-3 py-1.5 text-xs font-mono transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                isActive
                  ? "bg-accent-dim text-accent border border-accent/40 font-medium"
                  : "bg-surface text-muted border border-border hover:text-ink hover:border-border"
              }`}
            >
              {wing}
            </button>
          );
        })}
      </div>

      {/* Results Count */}
      <p aria-live="polite" className="text-xs font-mono text-muted">
        Showing {filteredNotes.length} of {items.length} notes
      </p>

      {/* Notes Feed */}
      {filteredNotes.length === 0 ? (
        <div className="py-12 text-center border-y border-border">
          <p className="text-sm text-muted">
            No engineering notes found matching your criteria.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-border border-y border-border">
          {filteredNotes.map((note) => {
            const timeToRead = note.readingTime ?? note.readTime;
            return (
              <article key={note.slug} className="py-8 space-y-3">
                {/* Metadata row with subtle slash separators */}
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-muted">
                  <span className="text-accent font-medium">
                    {note.wing}
                  </span>
                  {timeToRead && (
                    <>
                      <span className="text-border" aria-hidden="true">
                        /
                      </span>
                      <span>{timeToRead}</span>
                    </>
                  )}
                  <span className="text-border" aria-hidden="true">
                    /
                  </span>
                  <span>{note.date}</span>
                  <span className="text-border" aria-hidden="true">
                    /
                  </span>
                  <span>By {note.author}</span>
                </div>

                {/* Title */}
                <h2 className="text-xl md:text-2xl font-display text-ink font-normal leading-snug">
                  {note.title}
                </h2>

                {/* Abstract */}
                <p className="text-sm md:text-base text-muted leading-relaxed max-w-[var(--measure)]">
                  {note.abstract}
                </p>

                {/* Tags */}
                <div className="flex flex-wrap gap-1.5 pt-1" aria-label="Tags">
                  {note.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-[var(--radius-control)] bg-surface border border-border px-2 py-0.5 text-xs font-mono text-muted"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default NotesList;