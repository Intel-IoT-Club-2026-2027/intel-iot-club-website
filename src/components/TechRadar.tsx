"use client";

import React, { useState, useMemo, useEffect, useRef } from "react";
import techRadarData from "@/content/tech-radar.json";

export type RadarRing = "Adopt" | "Trial" | "Assess" | "Hold";

export type RadarQuadrant =
  | "Embedded Systems & Firmware"
  | "Cloud, APIs & Web Platforms"
  | "Artificial Intelligence & Edge Compute"
  | "Protocols & Networking";

export type WingOwner = "AI & Software" | "Physical AI" | "All";

export interface RadarResource {
  title: string;
  url: string;
}

export interface TechItem {
  name: string;
  ring: RadarRing;
  quadrant: RadarQuadrant;
  wing: WingOwner;
  summary: string;
  rationale: string;
  resources?: RadarResource[];
}

const ALL_RINGS: RadarRing[] = ["Adopt", "Trial", "Assess", "Hold"];

const ALL_QUADRANTS: RadarQuadrant[] = [
  "Embedded Systems & Firmware",
  "Cloud, APIs & Web Platforms",
  "Artificial Intelligence & Edge Compute",
  "Protocols & Networking",
];

const RING_CONFIG: Record<
  RadarRing,
  {
    label: string;
    description: string;
    dotClass: string;
    badgeClass: string;
  }
> = {
  Adopt: {
    label: "Adopt",
    description: "Firmly established core stacks in production and club hardware",
    dotClass: "bg-accent",
    badgeClass: "text-accent border-accent/40 bg-accent-dim/30",
  },
  Trial: {
    label: "Trial",
    description: "Actively piloted in production projects and test rigs",
    dotClass: "bg-ink",
    badgeClass: "text-ink border-border bg-surface",
  },
  Assess: {
    label: "Assess",
    description: "Explored in research prototypes and feasibility studies",
    dotClass: "bg-muted",
    badgeClass: "text-muted border-border bg-surface",
  },
  Hold: {
    label: "Hold",
    description: "Legacy or phased out in favor of modern alternatives",
    dotClass: "bg-muted/40",
    badgeClass: "text-muted/60 border-border/60 bg-surface/50 line-through decoration-border",
  },
};

export function TechRadar() {
  const items = techRadarData as unknown as TechItem[];
  const [selectedRing, setSelectedRing] = useState<RadarRing | "All">("All");
  const [selectedQuadrant, setSelectedQuadrant] = useState<RadarQuadrant | "All">("All");
  const [selectedTech, setSelectedTech] = useState<TechItem | null>(null);
  const detailPanelRef = useRef<HTMLDivElement>(null);

  // Keyboard shortcut listener to close inspection panel on Escape key
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape" && selectedTech) {
        setSelectedTech(null);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedTech]);

  // Scroll into view on mobile if needed when item selected
  const handleSelectTech = (tech: TechItem) => {
    if (selectedTech?.name === tech.name) {
      setSelectedTech(null);
    } else {
      setSelectedTech(tech);
      // Small timeout to allow panel render before smooth scroll on smaller screens
      setTimeout(() => {
        if (window.innerWidth < 1024 && detailPanelRef.current) {
          detailPanelRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      }, 50);
    }
  };

  // Filtered items based on ring & quadrant selection
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const ringMatches = selectedRing === "All" || item.ring === selectedRing;
      const quadrantMatches = selectedQuadrant === "All" || item.quadrant === selectedQuadrant;
      return ringMatches && quadrantMatches;
    });
  }, [items, selectedRing, selectedQuadrant]);

  // Counts per ring for filter pills
  const ringCounts = useMemo(() => {
    const counts: Record<string, number> = { All: items.length };
    for (const ring of ALL_RINGS) {
      counts[ring] = items.filter((item) => item.ring === ring).length;
    }
    return counts;
  }, [items]);

  // Group filtered items by quadrant for structured presentation
  const groupedByQuadrant = useMemo(() => {
    const grouped: Record<RadarQuadrant, TechItem[]> = {
      "Embedded Systems & Firmware": [],
      "Cloud, APIs & Web Platforms": [],
      "Artificial Intelligence & Edge Compute": [],
      "Protocols & Networking": [],
    };

    for (const item of filteredItems) {
      grouped[item.quadrant]?.push(item);
    }

    return grouped;
  }, [filteredItems]);

  const quadrantsToDisplay = selectedQuadrant === "All" ? ALL_QUADRANTS : [selectedQuadrant];

  return (
    <section
      id="tech-radar"
      aria-labelledby="tech-radar-title"
      className="py-16 lg:py-20 border-t border-border"
    >
      {/* Section Header */}
      <div className="flex flex-col lg:flex-row gap-x-14 gap-y-6 mb-12">
        <div className="w-full lg:w-[var(--label-col)] shrink-0">
          <div className="flex items-center gap-2 mb-3">
            <span className="font-mono text-xs text-accent">radar</span>
            <span className="font-mono text-xs text-muted">/ tech stack</span>
          </div>
          <h2
            id="tech-radar-title"
            className="font-display text-ink text-3xl lg:text-4xl leading-[1.15]"
          >
            Technology radar
          </h2>
        </div>

        <div className="flex-1 max-w-[var(--measure)]">
          <p className="text-muted text-[length:var(--text-body)] leading-[var(--leading-body)]">
            An interactive catalog of technical frameworks, hardware architectures, and
            communication protocols across our three wings. We evaluate stacks across four rings:
            adopt, trial, assess, and hold.
          </p>
        </div>
      </div>

      {/* Ring Filter Pills & Quadrant Navigation */}
      <div className="space-y-6 mb-10">
        {/* Quadrant Tabs */}
        <div>
          <div className="text-xs font-mono text-muted mb-2">Technical quadrant</div>
          <div
            role="tablist"
            aria-label="Filter by engineering quadrant"
            className="flex flex-wrap gap-2 border-b border-border pb-3"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedQuadrant === "All"}
              onClick={() => setSelectedQuadrant("All")}
              className={[
                "text-xs font-mono px-3 py-1.5 rounded-[var(--radius-control)] border transition-colors duration-[var(--dur-fast)] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                selectedQuadrant === "All"
                  ? "bg-accent text-bg border-accent font-medium"
                  : "bg-surface text-muted border-border hover:text-ink hover:border-accent/60",
              ].join(" ")}
            >
              All quadrants
            </button>
            {ALL_QUADRANTS.map((quadrant) => (
              <button
                key={quadrant}
                type="button"
                role="tab"
                aria-selected={selectedQuadrant === quadrant}
                onClick={() => setSelectedQuadrant(quadrant)}
                className={[
                  "text-xs font-mono px-3 py-1.5 rounded-[var(--radius-control)] border transition-colors duration-[var(--dur-fast)] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                  selectedQuadrant === quadrant
                    ? "bg-accent text-bg border-accent font-medium"
                    : "bg-surface text-muted border-border hover:text-ink hover:border-accent/60",
                ].join(" ")}
              >
                {quadrant}
              </button>
            ))}
          </div>
        </div>

        {/* Ring Filter Pills & Legend */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="text-xs font-mono text-muted mb-2">Adoption stage</div>
            <div
              role="group"
              aria-label="Filter by adoption ring"
              className="flex flex-wrap gap-2"
            >
              <button
                type="button"
                aria-pressed={selectedRing === "All"}
                onClick={() => setSelectedRing("All")}
                className={[
                  "inline-flex items-center gap-2 text-xs font-mono px-3 py-1.5 rounded-[var(--radius-control)] border transition-colors duration-[var(--dur-fast)] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                  selectedRing === "All"
                    ? "border-accent text-ink bg-surface"
                    : "border-border text-muted bg-surface/40 hover:text-ink hover:border-border",
                ].join(" ")}
              >
                <span>All rings</span>
                <span className="text-[10px] text-muted">({ringCounts.All})</span>
              </button>
              {ALL_RINGS.map((ring) => {
                const config = RING_CONFIG[ring];
                const isActive = selectedRing === ring;
                return (
                  <button
                    key={ring}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setSelectedRing(ring)}
                    className={[
                      "inline-flex items-center gap-2 text-xs font-mono px-3 py-1.5 rounded-[var(--radius-control)] border transition-colors duration-[var(--dur-fast)] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                      isActive
                        ? "border-accent text-ink bg-surface"
                        : "border-border text-muted bg-surface/40 hover:text-ink hover:border-border",
                    ].join(" ")}
                  >
                    <span
                      className={`w-2 h-2 rounded-full shrink-0 ${config.dotClass}`}
                      aria-hidden="true"
                    />
                    <span>{ring}</span>
                    <span className="text-[10px] text-muted">({ringCounts[ring] ?? 0})</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quick ring definition legend */}
          <div className="text-xs font-mono text-muted hidden xl:flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-accent" /> Adopt: Core
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-ink" /> Trial: Active pilot
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-muted" /> Assess: Research
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-muted/40" /> Hold: Phased out
            </span>
          </div>
        </div>
      </div>

      {/* Main Interactive Grid & Inline Inspection Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Quadrant Columns / Tech Chips Grid */}
        <div
          className={[
            selectedTech ? "lg:col-span-7" : "lg:col-span-12",
            "space-y-10 transition-all duration-[var(--dur-base)]",
          ].join(" ")}
        >
          {filteredItems.length === 0 ? (
            <div className="p-8 text-center border border-dashed border-border rounded-[var(--radius-panel)]">
              <p className="text-sm text-muted font-mono">
                No technologies found matching the selected filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedRing("All");
                  setSelectedQuadrant("All");
                }}
                className="mt-3 text-xs font-mono text-accent underline underline-offset-2 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              >
                Reset filters
              </button>
            </div>
          ) : (
            quadrantsToDisplay.map((quadrant) => {
              const itemsInQuadrant = groupedByQuadrant[quadrant] || [];
              if (itemsInQuadrant.length === 0) return null;

              return (
                <div key={quadrant} className="border-t border-border pt-6 first:border-t-0 first:pt-0">
                  <div className="flex items-center justify-between gap-4 mb-4">
                    <h3 className="text-sm font-mono text-ink tracking-tight">
                      {quadrant}
                    </h3>
                    <span className="text-xs font-mono text-muted">
                      {itemsInQuadrant.length} {itemsInQuadrant.length === 1 ? "stack" : "stacks"}
                    </span>
                  </div>

                  <div
                    className={[
                      "grid gap-2.5",
                      selectedTech
                        ? "grid-cols-1 sm:grid-cols-2"
                        : "grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4",
                    ].join(" ")}
                  >
                    {itemsInQuadrant.map((tech) => {
                      const ringConfig = RING_CONFIG[tech.ring];
                      const isSelected = selectedTech?.name === tech.name;

                      return (
                        <button
                          key={tech.name}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => handleSelectTech(tech)}
                          className={[
                            "group text-left p-3 rounded-[var(--radius-control)] border transition-all duration-[var(--dur-fast)] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                            isSelected
                              ? "bg-surface border-accent shadow-sm"
                              : "bg-surface/60 border-border hover:border-accent/60 hover:bg-surface",
                          ].join(" ")}
                        >
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <span
                              className={[
                                "font-medium text-sm leading-snug transition-colors duration-[var(--dur-fast)]",
                                isSelected ? "text-accent" : "text-ink group-hover:text-accent",
                              ].join(" ")}
                            >
                              {tech.name}
                            </span>
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 mt-1.5 ${ringConfig.dotClass}`}
                              title={`Ring: ${tech.ring}`}
                              aria-hidden="true"
                            />
                          </div>

                          <div className="flex items-center justify-between text-xs font-mono text-muted gap-2">
                            <span
                              className={`px-1.5 py-0.5 rounded-[var(--radius-control)] border text-[10px] ${ringConfig.badgeClass}`}
                            >
                              {tech.ring}
                            </span>
                            <span className="truncate text-[11px] text-muted/80">
                              {tech.wing}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Inline Inspection Panel */}
        {selectedTech && (
          <aside
            ref={detailPanelRef}
            aria-label={`Inspection details for ${selectedTech.name}`}
            className="lg:col-span-5 sticky top-24 bg-surface border border-border p-6 rounded-[var(--radius-panel)] transition-all duration-[var(--dur-base)]"
          >
            <div className="flex items-start justify-between gap-4 border-b border-border pb-4 mb-5">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span
                    className={`w-2 h-2 rounded-full ${RING_CONFIG[selectedTech.ring].dotClass}`}
                    aria-hidden="true"
                  />
                  <span className="font-mono text-xs text-accent">
                    {selectedTech.ring} ring
                  </span>
                  <span className="text-muted text-xs font-mono">/ {selectedTech.wing}</span>
                </div>
                <h3 className="font-display text-2xl text-ink leading-tight">
                  {selectedTech.name}
                </h3>
              </div>

              <button
                type="button"
                aria-label="Close inspection panel"
                onClick={() => setSelectedTech(null)}
                className="text-xs font-mono text-muted hover:text-ink px-2 py-1 border border-border rounded-[var(--radius-control)] hover:border-accent transition-colors duration-[var(--dur-fast)] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              >
                Close (Esc)
              </button>
            </div>

            <div className="space-y-5 text-sm">
              <div>
                <div className="text-xs font-mono text-muted mb-1">Quadrant</div>
                <div className="text-ink font-medium">{selectedTech.quadrant}</div>
              </div>

              <div>
                <div className="text-xs font-mono text-muted mb-1">Adoption status</div>
                <p className="text-xs text-muted leading-relaxed">
                  {RING_CONFIG[selectedTech.ring].description}.
                </p>
              </div>

              <div>
                <div className="text-xs font-mono text-muted mb-1">Overview</div>
                <p className="text-ink/90 leading-relaxed font-body">
                  {selectedTech.summary}
                </p>
              </div>

              <div>
                <div className="text-xs font-mono text-muted mb-1">Club rationale</div>
                <div className="p-3 bg-bg border border-border rounded-[var(--radius-control)]">
                  <p className="text-ink/90 text-xs leading-relaxed font-body">
                    {selectedTech.rationale}
                  </p>
                </div>
              </div>

              {selectedTech.resources && selectedTech.resources.length > 0 && (
                <div className="pt-2 border-t border-border">
                  <div className="text-xs font-mono text-muted mb-2">
                    Recommended learning resources
                  </div>
                  <ul className="space-y-2">
                    {selectedTech.resources.map((res) => (
                      <li key={res.url}>
                        <a
                          href={res.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-accent underline underline-offset-2 hover:decoration-2 transition-all duration-[var(--dur-fast)] inline-flex items-center gap-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                        >
                          <span>{res.title}</span>
                          <span className="font-mono text-[10px] text-muted">↗</span>
                        </a>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </aside>
        )}
      </div>
    </section>
  );
}
