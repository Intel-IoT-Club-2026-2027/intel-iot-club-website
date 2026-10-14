"use client";

import { useState, useMemo, useCallback } from "react";
import { RuleList, type RuleItem } from "@/src/components/RuleList";
import { ProjectFilter } from "@/src/components/ProjectFilter";
import { ProjectSearch } from "@/src/components/ProjectSearch";
import {
  ProjectDetailDrawer,
  type DetailProject,
} from "@/src/components/ProjectDetailDrawer";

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
  /** Full project specifications for detail drawer. */
  projects?: DetailProject[];
}

export function ProjectsContent({
  items,
  searchableData = [],
  projects = [],
}: ProjectsContentProps) {
  const [activeFilter, setActiveFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedProject, setSelectedProject] = useState<DetailProject | null>(
    null
  );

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

  const handleSelectProject = useCallback(
    (projectId: string) => {
      const found = projects.find((p) => p.id === projectId);
      if (found) {
        setSelectedProject(found);
      }
    },
    [projects]
  );

  const handleCloseDrawer = useCallback(() => {
    setSelectedProject(null);
  }, []);

  const itemsWithAction = useMemo(() => {
    return filteredItems.map((item) => ({
      ...item,
      actionLabel: item.actionLabel ?? "View specs",
      onAction: () => handleSelectProject(item.id),
    }));
  }, [filteredItems, handleSelectProject]);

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
        <RuleList
          items={itemsWithAction}
          onItemSelect={(item) => handleSelectProject(item.id)}
        />
      ) : trimmedQuery.length > 0 ? (
        <p className="text-muted text-sm py-8 border-y border-border">
          {`No projects matching "${trimmedQuery}" found.`}
        </p>
      ) : (
        <p className="text-muted text-sm py-8 border-y border-border">
          No {activeFilter} projects at the moment.
        </p>
      )}

      <ProjectDetailDrawer
        project={selectedProject}
        onClose={handleCloseDrawer}
      />
    </>
  );
}
