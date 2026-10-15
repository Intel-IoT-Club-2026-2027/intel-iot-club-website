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
          className="w-full rounded-md border border-border/40 bg-background/50 px-4 py-2.5 text-sm text-foreground placeholder:text-muted-foreground focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
        />
      </div>

      {/* Wing Filter Tabs */}
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter notes by wing">
        {WINGS.map((wing) => {
          const isActive = selectedWing === wing;
          return (
            <button
              key={wing}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setSelectedWing(wing)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground"
              }`}
            >
              {wing}
            </button>
          );
        })}
      </div>

      {/* Notes Feed */}
      {filteredNotes.length === 0 ? (
        <div className="py-12 text-center">
          <p className="text-sm text-muted-foreground">
            No engineering notes found matching your criteria.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-border/20 border-t border-border/20">
          {filteredNotes.map((note) => {
            const timeToRead = note.readingTime ?? note.readTime;
            return (
              <article key={note.slug} className="py-8 space-y-3">
                {/* Metadata row with subtle slash separators */}
                <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                  <span className="font-semibold text-primary uppercase tracking-wider">
                    {note.wing}
                  </span>
                  {timeToRead && (
                    <>
                      <span className="text-muted/60 font-mono" aria-hidden="true">
                        /
                      </span>
                      <span>{timeToRead}</span>
                    </>
                  )}
                  <span className="text-muted/60 font-mono" aria-hidden="true">
                    /
                  </span>
                  <span>{note.date}</span>
                  <span className="text-muted/60 font-mono" aria-hidden="true">
                    /
                  </span>
                  <span>By {note.author}</span>
                </div>

                {/* Title */}
                <h2 className="text-xl md:text-2xl font-bold tracking-tight text-foreground font-serif">
                  {note.title}
                </h2>

                {/* Abstract */}
                <p className="text-sm md:text-base text-muted-foreground leading-relaxed max-w-3xl">
                  {note.abstract}
                </p>

                {/* Tags */}
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {note.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded bg-muted/30 px-2 py-0.5 text-xs font-mono text-muted-foreground"
                    >
                      #{tag}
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