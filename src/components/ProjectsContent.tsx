"use client";

import { useState, useMemo, useCallback } from "react";
import Image from "next/image";
import { Camera } from "lucide-react";
import { type RuleItem } from "@/src/components/RuleList";
import { DisclosurePanel } from "@/src/components/DisclosurePanel";
import { ProjectFilter } from "@/src/components/ProjectFilter";
import { ProjectSearch } from "@/src/components/ProjectSearch";
import {
  ProjectDetailDrawer,
  type DetailProject,
} from "@/src/components/ProjectDetailDrawer";
import { StaggerContainer, StaggerItem } from "@/src/components/FadeIn";

/** Raw project fields needed for full-text search. */
export interface SearchableProject {
  id: string;
  title: string;
  tagline: string;
  description: string;
  stack: string[];
  image?: string | null;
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
  const [openId, setOpenId] = useState<string | null>(null);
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
        className="text-[var(--text-secondary)] text-xs mb-4 font-[var(--font-mono)]"
      >
        Showing {filteredItems.length} of {items.length} projects
      </p>

      {filteredItems.length > 0 ? (
        <StaggerContainer className="space-y-4">
          {filteredItems.map((item) => {
            const raw = searchableData.find((p) => p.id === item.id);
            const isOpen = openId === item.id;
            const hasDetail = Boolean(item.detail);
            const isShipped = item.status === "shipped";
            const isActive = item.status === "active";

            const statusBadgeClass = isShipped
              ? "bg-[var(--accent-light)] text-[var(--accent-dark)]"
              : isActive
              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
              : "bg-[var(--bg-card-hover)] text-[var(--text-secondary)] border border-[var(--border)]";

            return (
              <StaggerItem key={item.id}>
                <article
                  id={item.id}
                  className="hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 transition-transform duration-200 bg-[var(--bg-card)] border border-[var(--border)] hover:border-[var(--accent)] rounded-[var(--radius-md)] shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-hover)] p-6"
                >
                  <div className="flex flex-col sm:flex-row gap-6 items-start">
                    {/* Left Image Placeholder Slot (160x120px) */}
                    <div className="relative w-full sm:w-[160px] h-[160px] sm:h-[120px] shrink-0 rounded-[var(--radius-sm)] overflow-hidden border border-[var(--border)] bg-[linear-gradient(135deg,#F1F5F9,#E2E8F0)] flex items-center justify-center">
                      {raw?.image ? (
                        <Image
                          src={raw.image}
                          alt={item.title}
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

                    {/* Right Project Content */}
                    <div className="flex-1 min-w-0 w-full">
                      <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
                        {hasDetail ? (
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            aria-controls={`detail-${item.id}`}
                            onClick={() =>
                              setOpenId((prev) => (prev === item.id ? null : item.id))
                            }
                            className="text-left font-[var(--font-heading)] text-[20px] leading-[28px] font-semibold text-[var(--text-primary)] hover:text-[var(--accent)] transition-colors duration-200 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-[var(--radius-sm)]"
                          >
                            {item.title}
                          </button>
                        ) : (
                          <h2 className="font-[var(--font-heading)] text-[20px] leading-[28px] font-semibold text-[var(--text-primary)]">
                            {item.title}
                          </h2>
                        )}

                        {item.status && (
                          <span
                            className={`text-xs font-medium px-3 py-1 rounded-[var(--radius-full)] ${statusBadgeClass}`}
                            aria-label={`Status: ${item.status}`}
                          >
                            {item.status}
                          </span>
                        )}
                      </div>

                      <p className="text-[15px] text-[var(--text-secondary)] leading-relaxed mb-4">
                        {item.summary}
                      </p>

                      {raw?.stack && raw.stack.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mb-4">
                          {raw.stack.map((tech) => (
                            <span
                              key={tech}
                              className="bg-[#F1F5F9] text-[var(--text-secondary)] text-xs font-[var(--font-mono)] px-2.5 py-0.5 rounded-[var(--radius-sm)]"
                            >
                              {tech}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="flex flex-wrap items-center gap-4 pt-3 border-t border-[var(--border)]">
                        {hasDetail && (
                          <button
                            type="button"
                            aria-expanded={isOpen}
                            aria-controls={`detail-${item.id}`}
                            onClick={() =>
                              setOpenId((prev) => (prev === item.id ? null : item.id))
                            }
                            className={[
                              "inline-flex items-center gap-1.5 text-xs font-[var(--font-mono)] px-3 py-1.5 rounded-[var(--radius-sm)] border",
                              "transition-all duration-200 cursor-pointer shadow-xs focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]",
                              isOpen
                                ? "border-[var(--accent)] text-[var(--accent-dark)] bg-[var(--accent)]/10 font-semibold ring-1 ring-[var(--accent)]/30"
                                : "border-[var(--border)] text-[var(--text-secondary)] bg-[var(--bg-page)] hover:border-[var(--accent)] hover:text-[var(--text-primary)]",
                            ].join(" ")}
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] shrink-0" aria-hidden="true" />
                            <span>{isOpen ? "Hide specifications" : "Explore architecture & specs"}</span>
                            <span
                              className="text-xs transition-transform duration-200 inline-block"
                              style={{ transform: isOpen ? "rotate(180deg)" : "rotate(0deg)" }}
                              aria-hidden="true"
                            >
                              ↓
                            </span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => handleSelectProject(item.id)}
                          className="text-xs font-medium text-[var(--accent)] hover:text-[var(--accent-hover)] underline decoration-1 underline-offset-2 hover:decoration-2 cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-[var(--radius-sm)]"
                        >
                          {item.actionLabel ?? "View full workbench"}
                        </button>

                        {item.href && (
                          <a
                            href={item.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--accent)] underline decoration-1 underline-offset-2 hover:decoration-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-[var(--radius-sm)]"
                          >
                            {item.hrefLabel ?? "GitHub"}
                          </a>
                        )}
                      </div>

                      {hasDetail && (
                        <DisclosurePanel id={`detail-${item.id}`} open={isOpen}>
                          <div className="mt-3 p-4 rounded-[var(--radius-sm)] border border-[var(--border)] border-l-2 border-l-[var(--accent)] bg-[var(--bg-page)]/80 shadow-xs">
                            <div className="flex items-center justify-between pb-1.5 mb-2 border-b border-[var(--border)] text-[11px] font-[var(--font-mono)]">
                              <span className="font-semibold uppercase tracking-wider text-[var(--accent-dark)]">
                                System Architecture &amp; Specification
                              </span>
                              <span className="text-[var(--text-secondary)]">
                                Verified Details
                              </span>
                            </div>
                            <p className="text-sm text-[var(--text-secondary)] leading-relaxed max-w-[var(--measure)]">
                              {item.detail}
                            </p>
                          </div>
                        </DisclosurePanel>
                      )}
                    </div>
                  </div>
                </article>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
      ) : trimmedQuery.length > 0 ? (
        <p className="text-[var(--text-secondary)] text-sm py-8 border-y border-[var(--border)]">
          {`No projects matching "${trimmedQuery}" found.`}
        </p>
      ) : (
        <p className="text-[var(--text-secondary)] text-sm py-8 border-y border-[var(--border)]">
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
