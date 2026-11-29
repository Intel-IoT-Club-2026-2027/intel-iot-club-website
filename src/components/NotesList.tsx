"use client";

import { useState } from "react";
import Image from "next/image";
import { Camera } from "lucide-react";

export interface NoteItem {
  id?: string;
  slug: string;
  title: string;
  wing: "AI & Software" | "Physical AI" | "PR" | string;
  readingTime?: string;
  readTime?: string;
  date: string;
  author: string;
  abstract: string;
  tags: string[];
  image?: string | null;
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
          className="w-full rounded-[var(--radius-sm)] border border-[var(--border)] bg-white px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] shadow-xs transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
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
              className={`rounded-[var(--radius-sm)] px-3 py-1.5 text-xs font-[var(--font-mono)] transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] ${
                isActive
                  ? "bg-[var(--accent-light)] text-[var(--accent-dark)] border border-[var(--accent)] font-semibold"
                  : "bg-white text-[var(--text-secondary)] border border-[var(--border)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]"
              }`}
            >
              {wing}
            </button>
          );
        })}
      </div>

      {/* Results Count */}
      <p aria-live="polite" className="text-xs font-[var(--font-mono)] text-[var(--text-secondary)]">
        Showing {filteredNotes.length} of {items.length} notes
      </p>

      {/* Notes Feed */}
      {filteredNotes.length === 0 ? (
        <div className="py-12 text-center border border-[var(--border)] rounded-[var(--radius-md)] bg-[var(--bg-card)]">
          <p className="text-sm text-[var(--text-secondary)]">
            No engineering notes found matching your criteria.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredNotes.map((note) => {
            const timeToRead = note.readingTime ?? note.readTime;
            return (
              <article
                key={note.slug}
                className="hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 transition-transform duration-200 border border-[var(--border)] hover:border-[var(--accent)] bg-[var(--bg-card)] text-[var(--text-primary)] rounded-[var(--radius-md)] shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-hover)] p-6 flex flex-col justify-between"
              >
                <div>
                  {/* Image placeholder slot */}
                  <div className="relative w-full h-[200px] mb-5 rounded-[var(--radius-sm)] overflow-hidden bg-[linear-gradient(135deg,#F1F5F9,#E2E8F0)] flex items-center justify-center border border-[var(--border)]">
                    {note.image ? (
                      <Image
                        src={note.image}
                        alt={note.title}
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

                  {/* Metadata row */}
                  <div className="flex flex-wrap items-center gap-2 text-xs font-[var(--font-mono)] text-[var(--text-secondary)] mb-3">
                    <span className="bg-[var(--accent-light)] text-[var(--accent-dark)] rounded-[var(--radius-full)] px-2.5 py-0.5 font-medium">
                      {note.wing}
                    </span>
                    {timeToRead && (
                      <span>• {timeToRead}</span>
                    )}
                    <span>• {note.date}</span>
                  </div>

                  {/* Title */}
                  <h2 className="text-lg font-[var(--font-heading)] font-semibold text-[var(--text-primary)] leading-snug mb-3">
                    {note.title}
                  </h2>

                  {/* Abstract */}
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed mb-4">
                    {note.abstract}
                  </p>
                </div>

                <div>
                  <div className="text-xs font-[var(--font-mono)] text-[var(--text-secondary)] mb-3">
                    By {note.author}
                  </div>
                  {/* Tags */}
                  <div className="flex flex-wrap gap-1.5" aria-label="Tags">
                    {note.tags.map((tag) => (
                      <span
                        key={tag}
                        className="rounded-[var(--radius-sm)] bg-[#F1F5F9] border border-[var(--border)] px-2 py-0.5 text-[11px] font-[var(--font-mono)] text-[var(--text-secondary)]"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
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
