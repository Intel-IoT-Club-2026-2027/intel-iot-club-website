"use client";

import { useState, useMemo } from "react";
import { RuleList, type RuleItem } from "@/src/components/RuleList";
import { ProjectFilter } from "@/src/components/ProjectFilter";
import { ProjectSearch } from "@/src/components/ProjectSearch";

/** Raw project fields needed for full-text search. */
export interface SearchableProject {
  id: string;
  title: string;
  tagline: string;
  description: string;
  stack: string[];
}

interface ProjectsContentProps {
  items: RuleItem[];
  /** Raw project data used for searching across all fields including stack. */
  searchableData?: SearchableProject[];
}

export function ProjectsContent({ items, searchableData = [] }: ProjectsContentProps) {
  const [activeFilter, setActiveFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filterOptions = useMemo(() => {
    const predefined = ["all", "shipped", "active"];
    const otherStatuses = items
      .map((item) => item.status)
      .filter((s): s is string => typeof s === "string" && !predefined.includes(s));
    return [...predefined, ...Array.from(new Set(otherStatuses))];
  }, [items]);

  const filteredItems = useMemo(() => {
    let result = items;

    /* Status filter */
    if (activeFilter !== "all") {
      result = result.filter((item) => item.status === activeFilter);
    }

    /* Search filter */
    const query = searchQuery.trim().toLowerCase();
    if (query.length > 0) {
      result = result.filter((item) => {
        const raw = searchableData.find((p) => p.id === item.id);
        const haystack = [
          raw?.title ?? item.title,
          raw?.tagline ?? item.summary,
          raw?.description ?? (item.detail ?? ""),
          ...(raw?.stack ?? []),
        ]
          .join(" ")
          .toLowerCase();

        return haystack.includes(query);
      });
    }

    return result;
  }, [items, searchableData, activeFilter, searchQuery]);

  const trimmedQuery = searchQuery.trim();

  return (
    <>
      <ProjectSearch query={searchQuery} onChange={setSearchQuery} />

      <ProjectFilter
        filters={filterOptions}
        activeFilter={activeFilter}
        onChange={setActiveFilter}
      />

      <p
        aria-live="polite"
        className="text-muted text-xs mb-4"
      >
        Showing {filteredItems.length} of {items.length} projects
      </p>

      {filteredItems.length > 0 ? (
        <RuleList items={filteredItems} />
      ) : trimmedQuery.length > 0 ? (
        <p className="text-muted text-sm py-8 border-y border-border">
          {`No projects matching "${trimmedQuery}" found.`}
        </p>
      ) : (
        <p className="text-muted text-sm py-8 border-y border-border">
          No {activeFilter} projects at the moment.
        </p>
      )}
    </>
  );
}

