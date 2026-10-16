"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";

export interface HardwareItem {
  id: string;
  name: string;
  category: string;
  specs: Record<string, string>;
  protocols: string[];
  availability: "Available in Lab" | "In Deployment" | "In High Demand" | "Lab Use Only";
  projectsUsing: string[];
}

export interface ProjectReference {
  id: string;
  title: string;
}

interface LabInventoryGridProps {
  items: HardwareItem[];
  projects?: ProjectReference[];
  onRequestLoan?: (item: HardwareItem) => void;
}

export function LabInventoryGrid({
  items,
  projects = [],
  onRequestLoan,
}: LabInventoryGridProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Build a fast lookup map for project titles
  const projectTitleMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const proj of projects) {
      map.set(proj.id, proj.title);
    }
    return map;
  }, [projects]);

  // Derive categories from items
  const categories = useMemo(() => {
    const unique = Array.from(new Set(items.map((item) => item.category)));
    return ["All", ...unique];
  }, [items]);

  // Filter items based on active category and optional search term
  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      const matchesCategory =
        selectedCategory === "All" || item.category === selectedCategory;

      if (!matchesCategory) return false;

      if (!searchQuery.trim()) return true;

      const q = searchQuery.toLowerCase();
      const nameMatch = item.name.toLowerCase().includes(q);
      const protocolMatch = item.protocols.some((p) =>
        p.toLowerCase().includes(q)
      );
      const specMatch = Object.entries(item.specs).some(
        ([k, v]) =>
          k.toLowerCase().includes(q) || v.toLowerCase().includes(q)
      );
      return nameMatch || protocolMatch || specMatch;
    });
  }, [items, selectedCategory, searchQuery]);

  return (
    <section aria-label="Hardware inventory directory" className="w-full">
      {/* Workbench Filter Controls */}
      <div className="flex flex-col gap-4 mb-8 pb-6 border-b border-border">
        {/* Category selector pills */}
        <div className="flex flex-wrap items-center gap-2">
          {categories.map((category) => {
            const isSelected = selectedCategory === category;
            const count =
              category === "All"
                ? items.length
                : items.filter((it) => it.category === category).length;

            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                aria-pressed={isSelected}
                className={[
                  "text-xs font-mono px-3 py-1.5 rounded-[var(--radius-control)] border transition-colors duration-[var(--dur-fast)] cursor-pointer",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                  isSelected
                    ? "bg-surface text-ink border-accent font-medium"
                    : "bg-surface text-muted border-border hover:text-ink hover:border-muted",
                ].join(" ")}
              >
                <span>{category}</span>
                <span
                  className={[
                    "ml-1.5 text-[11px]",
                    isSelected ? "text-accent font-medium" : "text-muted",
                  ].join(" ")}
                >
                  ({count})
                </span>
              </button>
            );
          })}
        </div>

        {/* Workbench Search Input & Active Filter Summary */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative w-full sm:max-w-xs">
            <label htmlFor="hardware-search" className="sr-only">
              Search hardware specifications and protocols
            </label>
            <input
              id="hardware-search"
              type="search"
              placeholder="Filter by spec, bus, or name..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className={[
                "w-full bg-surface border border-border px-3 py-1.5 text-xs font-mono text-ink placeholder:text-muted rounded-[var(--radius-control)]",
                "focus:border-accent focus:outline-none transition-colors duration-[var(--dur-fast)]",
              ].join(" ")}
            />
          </div>

          <div className="text-xs font-mono text-muted flex items-center gap-2">
            <span>Showing:</span>
            <span className="text-ink">{filteredItems.length}</span>
            <span>of</span>
            <span className="text-ink">{items.length} units</span>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="text-accent underline decoration-transparent hover:decoration-accent underline-offset-2 ml-2 cursor-pointer"
              >
                Clear search
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Hardware Specification Grid */}
      {filteredItems.length === 0 ? (
        <div className="p-8 border border-dashed border-border rounded-[var(--radius-panel)] text-center bg-surface/30">
          <p className="text-sm font-mono text-muted">
            No hardware units matching the selected filter criteria.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("All");
              setSearchQuery("");
            }}
            className="mt-3 text-xs font-mono text-accent underline underline-offset-4 decoration-border hover:decoration-accent"
          >
            Reset all workbench filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredItems.map((item) => {
            const isAvailable = item.availability === "Available in Lab";
            const isHighDemand = item.availability === "In High Demand";
            const isLabOnly = item.availability === "Lab Use Only";

            return (
              <article
                key={item.id}
                id={item.id}
                className="flex flex-col justify-between bg-surface border border-border rounded-[var(--radius-panel)] p-6 hover:border-accent/40 transition-colors duration-[var(--dur-fast)]"
              >
                <div>
                  {/* Card Header: Category & Availability */}
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-mono text-muted">
                      {item.category}
                    </span>

                    <div
                      className={[
                        "inline-flex items-center gap-1.5 text-xs font-mono px-2 py-0.5 rounded-[var(--radius-control)] border",
                        isAvailable
                          isAvailable
                          ? "text-ink bg-accent-dim border-accent/40 font-medium"
                          : isHighDemand
                          ? "text-ink bg-surface border-border"
                          : isLabOnly
                          ? "text-muted bg-surface border-border"
                          : "text-muted bg-surface border-border",
                      ].join(" ")}
                    >
                      <span
                        className={[
                          "w-1.5 h-1.5 rounded-full",
                          isAvailable
                            ? "bg-accent"
                            : isHighDemand
                            ? "bg-ink"
                            : "bg-muted",
                        ].join(" ")}
                        aria-hidden="true"
                      />
                      <span>{item.availability}</span>
                    </div>
                  </div>

                  {/* Hardware Title */}
                  <h3 className="font-display text-xl text-ink mb-4">
                    {item.name}
                  </h3>

                  {/* Technical Specifications Workbench Table */}
                  <div className="border border-border rounded-[var(--radius-panel)] overflow-hidden bg-bg/40 mb-5">
                    <div className="divide-y divide-border">
                      {Object.entries(item.specs).map(([specKey, specVal]) => (
                        <div
                          key={specKey}
                          className="grid grid-cols-1 sm:grid-cols-12 px-3 py-2 text-xs"
                        >
                          <span className="sm:col-span-5 font-mono text-muted select-none">
                            {specKey}
                          </span>
                          <span className="sm:col-span-7 font-mono text-ink mt-0.5 sm:mt-0 break-words">
                            {specVal}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Footer Section: Protocol Chips & Project Usage */}
                <div className="pt-4 border-t border-border flex flex-col gap-3">
                  {/* Protocol / Bus Interface Tags */}
                  <div>
                    <span className="block text-[11px] font-mono text-muted uppercase tracking-wider mb-2 select-none">
                      Buses &amp; Protocols
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {item.protocols.map((protocol) => (
                        <span
                          key={protocol}
                          className="bg-bg border border-border text-ink text-xs font-mono px-2 py-0.5 rounded-[var(--radius-control)]"
                        >
                          {protocol}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* "Used in Projects" Direct Badge & Link */}
                  {item.projectsUsing && item.projectsUsing.length > 0 && (
                    <div className="mt-1 pt-3 border-t border-border/60">
                      <span className="block text-[11px] font-mono text-muted uppercase tracking-wider mb-1.5 select-none">
                        Active In Club Projects
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {item.projectsUsing.map((projectId) => {
                          const projectTitle =
                            projectTitleMap.get(projectId) || projectId;

                          return (
                            <Link
                              key={projectId}
                              href={`/projects#${projectId}`}
                              className={[
                                "inline-flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-[var(--radius-control)]",
                                "bg-surface border border-accent text-accent hover:border-accent",
                                "transition-colors duration-[var(--dur-fast)]",
                                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                              ].join(" ")}
                            >
                              <span className="text-[10px] text-muted">Project:</span>
                              <span className="underline decoration-transparent hover:decoration-accent">
                                {projectTitle}
                              </span>
                            </Link>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Equipment Loan Trigger Action */}
                  {onRequestLoan && (
                    <div className="mt-3 pt-3 border-t border-border flex items-center justify-between">
                      <span className="text-[11px] font-mono text-muted">
                        {isLabOnly ? "Workbench Reservation" : "Equipment Checkout"}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRequestLoan(item)}
                        className="px-3 py-1.5 text-xs font-mono text-ink bg-bg border border-border hover:border-accent hover:text-accent rounded-[var(--radius-control)] transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent cursor-pointer"
                      >
                        {isLabOnly
                          ? "Reserve Bench Slot"
                          : item.availability === "In Deployment"
                          ? "Request Waitlist"
                          : "Request Loan"}
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
