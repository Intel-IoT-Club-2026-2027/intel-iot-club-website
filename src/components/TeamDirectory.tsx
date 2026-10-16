"use client";

import { useState, useMemo, useId } from "react";
import { motion, useReducedMotion } from "framer-motion";

export type WingId = "ai-software" | "physical-ai" | "pr";

export interface TeamMember {
  id: string;
  name: string;
  wing: WingId;
  role: string;
  bio: string;
  summary?: string;
  description?: string;
  focus?: string;
  github?: string | null;
  linkedin?: string | null;
  keySkills: string[];
  avatar?: string | null;
  confirmed?: boolean;
  status?: string;
}

interface TeamDirectoryProps {
  members: TeamMember[];
}

type FilterOption = "all" | WingId;

interface TabConfig {
  id: FilterOption;
  label: string;
}

const TABS: TabConfig[] = [
  { id: "all", label: "All Wings" },
  { id: "ai-software", label: "AI & Software" },
  { id: "physical-ai", label: "Physical AI" },
  { id: "pr", label: "PR" },
];

function getWingLabel(wing: WingId): string {
  switch (wing) {
    case "ai-software":
      return "AI & Software";
    case "physical-ai":
      return "Physical AI";
    case "pr":
      return "PR";
  }
}

function getInitials(name: string): string {
  if (!name || name === "TBA") return "TBA";
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function TeamDirectory({ members }: TeamDirectoryProps) {
  const [activeWing, setActiveWing] = useState<FilterOption>("all");
  const tablistId = useId();
  const shouldReduceMotion = useReducedMotion();

  const counts = useMemo(() => {
    const acc: Record<FilterOption, number> = {
      all: members.length,
      "ai-software": 0,
      "physical-ai": 0,
      pr: 0,
    };
    for (const member of members) {
      if (member.wing in acc) {
        acc[member.wing] += 1;
      }
    }
    return acc;
  }, [members]);

  const filteredMembers = useMemo(() => {
    if (activeWing === "all") return members;
    return members.filter((member) => member.wing === activeWing);
  }, [members, activeWing]);

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    let nextIndex = index;
    if (e.key === "ArrowRight") {
      nextIndex = (index + 1) % TABS.length;
    } else if (e.key === "ArrowLeft") {
      nextIndex = (index - 1 + TABS.length) % TABS.length;
    } else if (e.key === "Home") {
      nextIndex = 0;
    } else if (e.key === "End") {
      nextIndex = TABS.length - 1;
    } else {
      return;
    }
    e.preventDefault();
    const nextTab = TABS[nextIndex];
    setActiveWing(nextTab.id);
    const el = document.getElementById(`${tablistId}-tab-${nextTab.id}`);
    el?.focus();
  };

  return (
    <div className="space-y-8">
      {/* Centered Wing Filter Tabs with Smooth Indicator Animation */}
      <div className="flex justify-center">
        <div
          role="tablist"
          aria-label="Filter team members by wing"
          className="inline-flex flex-wrap items-center justify-center gap-1.5 p-1 border border-border bg-surface rounded-[var(--radius-panel)]"
        >
          {TABS.map((tab, idx) => {
            const isSelected = activeWing === tab.id;
            const count = counts[tab.id];

            return (
              <button
                key={tab.id}
                id={`${tablistId}-tab-${tab.id}`}
                role="tab"
                type="button"
                aria-selected={isSelected}
                aria-controls={`${tablistId}-panel-${tab.id}`}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setActiveWing(tab.id)}
                onKeyDown={(e) => handleKeyDown(e, idx)}
                className={`relative inline-flex items-center gap-2 px-3 py-1.5 text-xs font-mono rounded-[var(--radius-control)] transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:translate-y-[1px] ${
                  isSelected
                    ? "text-ink font-medium"
                    : "text-muted hover:text-ink hover:bg-bg/40"
                }`}
              >
                {isSelected && (
                  <motion.div
                    layoutId={shouldReduceMotion ? undefined : `${tablistId}-active-tab`}
                    className="absolute inset-0 bg-accent-dim border border-accent/40 rounded-[var(--radius-control)] pointer-events-none"
                    transition={
                      shouldReduceMotion
                        ? { duration: 0 }
                        : {
                            type: "tween",
                            ease: [0.2, 0.7, 0.2, 1],
                            duration: 0.22,
                          }
                    }
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
                <span
                  className={`relative z-10 text-[11px] px-1.5 py-0.2 rounded-[var(--radius-control)] transition-colors duration-[var(--dur-fast)] ${
                    isSelected
                      ? "bg-surface text-ink border border-accent/40 font-semibold"
                      : "bg-bg text-muted border border-border"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Screen reader live region */}
      <p aria-live="polite" className="text-xs font-mono text-muted text-center">
        Showing {filteredMembers.length} of {members.length} members
      </p>

      {/* Member Cards Grid */}
      <div
        id={`${tablistId}-panel-${activeWing}`}
        role="tabpanel"
        aria-labelledby={`${tablistId}-tab-${activeWing}`}
        tabIndex={0}
        className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-[var(--radius-panel)]"
      >
        {filteredMembers.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredMembers.map((member) => (
              <article
                key={member.id}
                id={member.id}
                className="group border border-border bg-surface rounded-[var(--radius-panel)] p-6 flex flex-col justify-between transition-colors duration-[var(--dur-fast)] hover:border-accent/60"
              >
                <div>
                  {/* Card Header */}
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1.5">
                        <span className="text-xs font-mono text-muted">
                          {getWingLabel(member.wing)}
                        </span>
                      </div>
                      <h2 className="font-display text-ink text-xl font-normal leading-snug truncate">
                        {member.name}
                      </h2>
                      <div className="mt-2">
                        <span className="inline-block bg-accent-dim text-ink border border-accent/40 rounded-[var(--radius-control)] px-2 py-0.5 text-xs font-mono">
                          {member.role}
                        </span>
                      </div>
                    </div>

                    {/* Avatar Initials Circle */}
                    <div
                      className="w-11 h-11 rounded-full border border-border bg-bg flex items-center justify-center font-mono text-xs font-medium text-accent transition-all duration-[var(--dur-fast)] group-hover:border-accent group-hover:ring-1 group-hover:ring-accent/40 shrink-0 select-none overflow-hidden"
                      aria-hidden="true"
                    >
                      {member.avatar ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={member.avatar}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span>{getInitials(member.name)}</span>
                      )}
                    </div>
                  </div>

                  {/* Concise 2-line engineering bio */}
                  <p className="mt-4 text-muted text-sm font-body leading-relaxed line-clamp-2">
                    {member.bio}
                  </p>

                  {/* Key technology pills */}
                  <div className="mt-4 flex flex-wrap gap-1.5" aria-label="Key technologies">
                    {member.keySkills.map((skill) => (
                      <span
                        key={skill}
                        className="bg-surface border border-border text-muted text-xs font-mono px-2 py-0.5 rounded-[var(--radius-control)]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>

                {/* External Links / Status */}
                <div className="mt-6 pt-4 border-t border-border flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    {member.github && (
                      <a
                        href={member.github}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`GitHub profile for ${member.name}`}
                        className="inline-flex items-center gap-1.5 text-xs font-mono text-muted hover:text-accent border border-border hover:border-accent bg-bg/50 px-2.5 py-1 rounded-[var(--radius-control)] transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        <svg
                          className="w-3.5 h-3.5 fill-current shrink-0"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path
                            fillRule="evenodd"
                            clipRule="evenodd"
                            d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                          />
                        </svg>
                        <span>GitHub</span>
                      </a>
                    )}

                    {member.linkedin && (
                      <a
                        href={member.linkedin}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`LinkedIn profile for ${member.name}`}
                        className="inline-flex items-center gap-1.5 text-xs font-mono text-muted hover:text-accent border border-border hover:border-accent bg-bg/50 px-2.5 py-1 rounded-[var(--radius-control)] transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      >
                        <svg
                          className="w-3.5 h-3.5 fill-current shrink-0"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 8.76a1.62 1.62 0 1 0 0-3.24 1.62 1.62 0 0 0 0 3.24m1.39 9.74v-8.37H5.07v8.37h2.78z" />
                        </svg>
                        <span>LinkedIn</span>
                      </a>
                    )}
                  </div>

                  {member.status && (
                    <span className="text-xs font-mono text-muted">
                      {member.confirmed ? "Active" : "Upcoming cycle"}
                    </span>
                  )}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="text-muted text-sm py-12 text-center border border-border bg-surface rounded-[var(--radius-panel)]">
            No members in this wing at the moment.
          </p>
        )}
      </div>
    </div>
  );
}
