"use client";

import { useState, useMemo } from "react";
import { RuleList, type RuleItem } from "@/src/components/RuleList";
import { ProjectFilter } from "@/src/components/ProjectFilter";

interface ProjectsContentProps {
  items: RuleItem[];
}

export function ProjectsContent({ items }: ProjectsContentProps) {
  const [activeFilter, setActiveFilter] = useState("all");

  const filterOptions = useMemo(() => {
    const predefined = ["all", "shipped", "active"];
    const otherStatuses = items
      .map((item) => item.status)
      .filter((s): s is string => typeof s === "string" && !predefined.includes(s));
    return [...predefined, ...Array.from(new Set(otherStatuses))];
  }, [items]);

  const filteredItems =
    activeFilter === "all"
      ? items
      : items.filter((item) => item.status === activeFilter);

  return (
    <>
      <ProjectFilter
        filters={filterOptions}
        activeFilter={activeFilter}
        onChange={setActiveFilter}
      />
      {filteredItems.length > 0 ? (
        <RuleList items={filteredItems} />
      ) : (
        <p className="text-muted text-sm py-8 border-y border-border">
          No {activeFilter} projects at the moment.
        </p>
      )}
    </>
  );
}
