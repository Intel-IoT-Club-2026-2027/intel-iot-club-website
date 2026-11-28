"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import Image from "next/image";
import { motion, useReducedMotion } from "framer-motion";
import { Camera } from "lucide-react";

export interface HardwareItem {
  id: string;
  name: string;
  category: string;
  image?: string | null;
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
  const shouldReduceMotion = useReducedMotion();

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
      <div className="flex flex-col gap-4 mb-8 pb-6 border-b border-[var(--border)]">
        {/* Category selector pills */}
        <div className="flex flex-wrap items-center gap-2 p-1.5 bg-[var(--bg-card)] border border-[var(--border)] rounded-[var(--radius-sm)]">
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
                  "text-xs font-[var(--font-mono)] px-3 py-1.5 rounded-[var(--radius-sm)] transition-colors duration-200 cursor-pointer",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]",
                  isSelected
                    ? "bg-[var(--accent)] text-white font-medium"
                    : "bg-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]",
                ].join(" ")}
              >
                <span>{category}</span>
                <span
                  className={[
                    "ml-1.5 text-[11px]",
                    isSelected ? "text-white/90 font-medium" : "text-[var(--text-muted)]",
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
                "w-full bg-[var(--bg-card)] border border-[var(--border)] px-3 py-1.5 text-xs font-[var(--font-mono)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] rounded-[var(--radius-sm)]",
                "focus:border-[var(--accent)] focus:outline-none transition-colors duration-200",
              ].join(" ")}
            />
          </div>

          <div className="text-xs font-[var(--font-mono)] text-[var(--text-secondary)] flex items-center gap-2">
            <span>Showing:</span>
            <span className="text-[var(--text-primary)] font-medium">{filteredItems.length}</span>
            <span>of</span>
            <span className="text-[var(--text-primary)] font-medium">{items.length} units</span>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="text-[var(--accent)] underline decoration-transparent hover:decoration-[var(--accent)] underline-offset-2 ml-2 cursor-pointer"
              >
                Clear search
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Hardware Specification Grid */}
      {filteredItems.length === 0 ? (
        <div className="p-8 border border-dashed border-[var(--border)] rounded-[var(--radius-md)] text-center bg-[var(--bg-card)]">
          <p className="text-sm font-[var(--font-mono)] text-[var(--text-secondary)]">
            No hardware units matching the selected filter criteria.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory("All");
              setSearchQuery("");
            }}
            className="mt-3 text-xs font-[var(--font-mono)] text-[var(--accent)] underline underline-offset-4 cursor-pointer"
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

            // Status badge styling: Available/In Stock = green, Limited/High Demand = amber, Out/Deployment = red
            const badgeStyle = isAvailable
              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
              : isHighDemand
              ? "bg-amber-50 text-amber-700 border-amber-200"
              : isLabOnly
              ? "bg-slate-100 text-[var(--text-secondary)] border-[var(--border)]"
              : "bg-red-50 text-red-700 border-red-200";

            const dotStyle = isAvailable
              ? "bg-emerald-500"
              : isHighDemand
              ? "bg-amber-500"
              : isLabOnly
              ? "bg-slate-400"
              : "bg-red-500";

            return (
              <motion.article
                key={item.id}
                id={item.id}
                whileHover={shouldReduceMotion ? undefined : { y: -2 }}
                transition={{ duration: 0.2 }}
                className="flex flex-col justify-between bg-[var(--bg-card)] border border-[var(--border)] hover:border-[var(--accent)] rounded-[var(--radius-md)] shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-hover)] p-6 transition-[var(--transition)]"
              >
                <div>
                  {/* Card Top: Square 120x120px Image Placeholder + Title + Status */}
                  <div className="flex flex-col sm:flex-row gap-5 mb-5">
                    <div className="relative w-[120px] h-[120px] shrink-0 rounded-[var(--radius-sm)] overflow-hidden border border-[var(--border)] bg-[linear-gradient(135deg,#F1F5F9,#E2E8F0)] flex items-center justify-center">
                      {item.image ? (
                        <Image
                          src={item.image}
                          alt={item.name}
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

                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <span className="text-xs font-[var(--font-mono)] text-[var(--text-secondary)]">
                          {item.category}
                        </span>

                        <div
                          className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-0.5 rounded-[var(--radius-full)] border ${badgeStyle}`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${dotStyle}`}
                            aria-hidden="true"
                          />
                          <span>{item.availability}</span>
                        </div>
                      </div>

                      <h3 className="font-[var(--font-heading)] text-[20px] leading-[28px] font-semibold text-[var(--text-primary)]">
                        {item.name}
                      </h3>
                    </div>
                  </div>

                  {/* Technical Specifications Workbench Table */}
                  <div className="border border-[var(--border)] rounded-[var(--radius-sm)] overflow-hidden bg-[var(--bg-page)] mb-5">
                    <div className="divide-y divide-[var(--border)]">
                      {Object.entries(item.specs).map(([specKey, specVal]) => (
                        <div
                          key={specKey}
                          className="grid grid-cols-1 sm:grid-cols-12 px-3 py-2 text-xs"
                        >
                          <span className="sm:col-span-5 font-[var(--font-mono)] text-[var(--text-secondary)] select-none">
                            {specKey}
                          </span>
                          <span className="sm:col-span-7 font-[var(--font-mono)] text-[var(--text-primary)] mt-0.5 sm:mt-0 break-words">
                            {specVal}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Footer Section: Protocol Chips & Project Usage */}
                <div className="pt-4 border-t border-[var(--border)] flex flex-col gap-3">
                  {/* Protocol / Bus Interface Tags */}
                  <div>
                    <span className="block text-[11px] font-[var(--font-mono)] text-[var(--text-secondary)] uppercase tracking-wider mb-2 select-none">
                      Buses &amp; Protocols
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {item.protocols.map((protocol) => (
                        <span
                          key={protocol}
                          className="bg-[#F1F5F9] text-[var(--text-secondary)] text-xs font-[var(--font-mono)] px-2.5 py-0.5 rounded-[var(--radius-sm)]"
                        >
                          {protocol}
                        </span>
                      ))}
                    </div>
                  </div>

                  {/* "Used in Projects" Direct Badge & Link */}
                  {item.projectsUsing && item.projectsUsing.length > 0 && (
                    <div className="mt-1 pt-3 border-t border-[var(--border)]">
                      <span className="block text-[11px] font-[var(--font-mono)] text-[var(--text-secondary)] uppercase tracking-wider mb-1.5 select-none">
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
                                "inline-flex items-center gap-1.5 text-xs font-[var(--font-mono)] px-2.5 py-1 rounded-[var(--radius-sm)]",
                                "bg-[var(--accent-light)]/50 border border-[var(--accent)]/40 text-[var(--accent-dark)] hover:border-[var(--accent)]",
                                "transition-colors duration-200",
                                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]",
                              ].join(" ")}
                            >
                              <span className="text-[10px] text-[var(--text-secondary)]">Project:</span>
                              <span className="underline decoration-transparent hover:decoration-[var(--accent)]">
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
                    <div className="mt-3 pt-3 border-t border-[var(--border)] flex items-center justify-between">
                      <span className="text-[11px] font-[var(--font-mono)] text-[var(--text-secondary)]">
                        {isLabOnly ? "Workbench Reservation" : "Equipment Checkout"}
                      </span>
                      <button
                        type="button"
                        onClick={() => onRequestLoan(item)}
                        className="px-3.5 py-1.5 text-xs font-medium text-[var(--text-primary)] bg-[var(--bg-card)] border border-[var(--border)] hover:border-[var(--accent)] hover:text-[var(--accent)] rounded-[var(--radius-sm)] transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] cursor-pointer"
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
              </motion.article>
            );
          })}
        </div>
      )}
    </section>
  );
}
