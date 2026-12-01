"use client";

import { useState, useMemo, useId, useRef } from "react";
import { Play, Pause, LayoutGrid, SlidersHorizontal } from "lucide-react";
import { StaggerContainer, StaggerItem } from "@/src/components/FadeIn";

export type WingId = "ai-software" | "physical-ai" | "pr";

export interface TeamMember {
  id: string;
  name: string;
  wing: WingId;
  role: string;
  coHead?: string | null;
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
type ViewMode = "sliding" | "grid";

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

function getMemberOutline(member: TeamMember): { frame: string; badge: string; avatar: string; label: string } {
  if (member.confirmed === false) {
    return {
      frame: "border-2 border-dotted border-[var(--border-strong)] hover:border-[var(--text-secondary)]",
      badge: "bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-dotted border-[var(--border-strong)]",
      avatar: "border-2 border-dotted border-[var(--border-strong)]",
      label: "Pending",
    };
  }
  const roleLower = member.role.toLowerCase();
  if (roleLower.includes("president")) {
    return {
      frame: "border-2 border-solid border-[var(--text-primary)] shadow-[inset_0_0_0_3px_var(--bg-card),inset_0_0_0_4px_var(--accent-dark)]",
      badge: "bg-[var(--bg-surface)] text-[var(--text-primary)] border border-[var(--text-primary)]",
      avatar: "border-2 border-solid border-[var(--text-primary)]",
      label: "Executive",
    };
  }
  if (roleLower.includes("co-head")) {
    return {
      frame: "border-2 border-dashed border-[var(--text-secondary)]/65 hover:border-[var(--accent-dark)]",
      badge: "bg-[var(--bg-surface)] text-[var(--text-primary)] border border-dashed border-[var(--accent-dark)]",
      avatar: "border-2 border-dashed border-[var(--accent-dark)]",
      label: "Co-Head",
    };
  }
  return {
    frame: "border-2 border-solid border-[var(--accent-dark)]",
    badge: "bg-[var(--accent-light)]/60 text-[var(--accent-dark)] border border-solid border-[var(--accent-dark)]",
    avatar: "border-2 border-solid border-[var(--accent-dark)]",
    label: "Head",
  };
}

function MemberCard({ member, elementId }: { member: TeamMember; elementId?: string }) {
  const outline = getMemberOutline(member);
  return (
    <article
      id={elementId}
      className={`transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:scale-[1.03] hover:-translate-y-2 hover:shadow-[var(--shadow-hover)] motion-reduce:hover:transform-none group h-full bg-[var(--bg-card)] rounded-[var(--radius-lg)] shadow-[var(--shadow-card)] p-6 flex flex-col justify-between select-none ${outline.frame}`}
    >
      <div>
        {/* Header Row: Wing & Role Tier Outline Badge (No photo placeholder) */}
        <div className="flex items-center justify-between gap-3 mb-4">
          <span className="text-xs font-[var(--font-mono)] font-bold text-[var(--text-primary)] bg-[var(--bg-page)] border border-[var(--border)] px-2.5 py-1 rounded-[var(--radius-sm)]">
            {getWingLabel(member.wing)}
          </span>
          <span className={`text-[10px] font-[var(--font-mono)] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full ${outline.badge}`}>
            {outline.label}
          </span>
        </div>

        {/* Name (h4 Syne scale, kept as h2 for semantic heading order) */}
        <h2 className="font-[var(--font-heading)] text-[var(--text-primary)] text-[19px] leading-[28px] font-extrabold truncate group-hover:text-[var(--accent-text)] transition-colors duration-200">
          {member.name}
        </h2>

        {/* Role badge pill */}
        <div className="mt-2 flex items-center gap-2 flex-wrap">
          <span className="inline-block bg-[var(--accent-light)] text-[var(--accent-dark)] rounded-[var(--radius-full)] px-3 py-1 text-[12px] font-bold">
            {member.role}
          </span>
          {member.confirmed === false && (
            <span className="inline-block border border-[var(--border)] text-[var(--text-primary)] rounded-[var(--radius-full)] px-2.5 py-0.5 text-[11px] font-[var(--font-mono)] font-semibold">
              In appointment
            </span>
          )}
        </div>

        {/* Optional Co-Head display */}
        {member.coHead && (
          <div className="mt-2 text-xs font-semibold text-[var(--text-primary)] font-[var(--font-body)]">
            Co-Head: <span className="font-bold">{member.coHead}</span>
          </div>
        )}

        {/* Concise engineering bio */}
        <p className="mt-4 text-[var(--text-primary)] text-sm font-medium font-[var(--font-body)] leading-relaxed line-clamp-2">
          {member.bio || member.summary}
        </p>

        {/* Key technology pills */}
        <div className="mt-4 flex flex-wrap gap-1.5" aria-label="Key technologies">
          {member.keySkills.map((skill) => (
            <span
              key={skill}
              className="bg-[#F1F5F9] text-[var(--text-primary)] text-xs font-[var(--font-mono)] font-bold px-2.5 py-0.5 rounded-[var(--radius-sm)]"
            >
              {skill}
            </span>
          ))}
        </div>
      </div>

      {/* External Links / Status */}
      <div className="mt-6 pt-4 border-t border-[var(--border)] flex items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          {member.github && (
            <a
              href={member.github}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`GitHub profile for ${member.name}`}
              className="inline-flex items-center gap-1.5 text-xs font-[var(--font-mono)] text-[var(--text-secondary)] hover:text-[var(--accent)] border border-[var(--border)] hover:border-[var(--accent)] bg-[var(--bg-card)] px-2.5 py-1 rounded-[var(--radius-sm)] transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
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

          {member.linkedin ? (
            <a
              href={member.linkedin}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`LinkedIn profile for ${member.name}`}
              className="inline-flex items-center gap-1.5 text-xs font-[var(--font-mono)] text-[var(--text-secondary)] hover:text-[var(--accent)] border border-[var(--border)] hover:border-[var(--accent)] bg-[var(--bg-card)] px-2.5 py-1 rounded-[var(--radius-sm)] transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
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
          ) : (
            <button
              type="button"
              disabled
              title="LinkedIn URL will be connected soon"
              aria-label={`LinkedIn profile for ${member.name} (to be connected)`}
              className="inline-flex items-center gap-1.5 text-xs font-[var(--font-mono)] text-[var(--text-secondary)] border border-dashed border-[var(--border-strong)] bg-[var(--bg-page)] px-2.5 py-1 rounded-[var(--radius-sm)] opacity-75 cursor-not-allowed"
            >
              <svg
                className="w-3.5 h-3.5 fill-current shrink-0"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 8.76a1.62 1.62 0 1 0 0-3.24 1.62 1.62 0 0 0 0 3.24m1.39 9.74v-8.37H5.07v8.37h2.78z" />
              </svg>
              <span>LinkedIn</span>
            </button>
          )}
        </div>

        {member.status && (
          <span className="text-xs font-[var(--font-mono)] text-[var(--text-secondary)]">
            {member.confirmed ? "Active" : "Upcoming cycle"}
          </span>
        )}
      </div>
    </article>
  );
}

export function TeamDirectory({ members }: TeamDirectoryProps) {
  const [activeWing, setActiveWing] = useState<FilterOption>("all");
  const [viewMode, setViewMode] = useState<ViewMode>("sliding");
  const [isPaused, setIsPaused] = useState(false);
  const tablistId = useId();
  const trackRef = useRef<HTMLDivElement>(null);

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

  // For seamless continuous right-to-left marquee, loop cards
  const marqueeCards = useMemo(() => {
    if (filteredMembers.length === 0) return [];
    // Repeat enough items so the loop never has an empty gap
    const multiplier = filteredMembers.length <= 3 ? 4 : 2;
    const repeated = [];
    for (let i = 0; i < multiplier; i++) {
      repeated.push(...filteredMembers);
    }
    return repeated;
  }, [filteredMembers]);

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
      {/* Centered Controls Row: Wing Filter Tabs + View Mode Toggles */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
        {/* Wing Filter Tabs */}
        <div
          role="tablist"
          aria-label="Filter team members by wing"
          className="inline-flex flex-wrap items-center justify-center gap-1.5 p-1.5 border border-[var(--border)] bg-[var(--bg-card)] rounded-[var(--radius-sm)] shadow-[var(--shadow-card)]"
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
                className={`relative inline-flex items-center gap-2 px-3.5 py-1.5 text-xs font-[var(--font-mono)] rounded-[var(--radius-sm)] transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] cursor-pointer ${
                  isSelected
                    ? "bg-[var(--accent)] text-white font-medium"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]"
                }`}
              >
                <span className="relative z-10">{tab.label}</span>
                <span
                  className={`relative z-10 text-[11px] px-1.5 py-0.2 rounded-[var(--radius-sm)] transition-colors duration-200 ${
                    isSelected
                      ? "bg-white/20 text-white font-semibold"
                      : "bg-[var(--bg-card-hover)] text-[var(--text-secondary)] border border-[var(--border)]"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* View Mode Toggle: Sliding Stream (Right to Left) vs Grid */}
        <div className="inline-flex items-center gap-1 p-1 border border-[var(--border)] bg-[var(--bg-card)] rounded-[var(--radius-sm)] shadow-[var(--shadow-card)]">
          <button
            type="button"
            onClick={() => setViewMode("sliding")}
            aria-pressed={viewMode === "sliding"}
            aria-label="View moving right-to-left sliding cards"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-[var(--font-mono)] rounded-[var(--radius-sm)] transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] cursor-pointer ${
              viewMode === "sliding"
                ? "bg-[var(--accent)] text-white font-medium"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]"
            }`}
          >
            <SlidersHorizontal size={14} aria-hidden="true" />
            <span>Sliding Stream</span>
          </button>

          <button
            type="button"
            onClick={() => setViewMode("grid")}
            aria-pressed={viewMode === "grid"}
            aria-label="View standard grid"
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-[var(--font-mono)] rounded-[var(--radius-sm)] transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] cursor-pointer ${
              viewMode === "grid"
                ? "bg-[var(--accent)] text-white font-medium"
                : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)]"
            }`}
          >
            <LayoutGrid size={14} aria-hidden="true" />
            <span>Grid</span>
          </button>

          {viewMode === "sliding" && (
            <button
              type="button"
              onClick={() => setIsPaused(!isPaused)}
              aria-label={isPaused ? "Play sliding animation" : "Pause sliding animation"}
              className="ml-1 p-1.5 rounded-[var(--radius-sm)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card-hover)] transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] cursor-pointer"
            >
              {isPaused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
            </button>
          )}
        </div>
      </div>

      {/* Screen reader live region & micro-instruction */}
      <div className="flex items-center justify-between text-xs font-[var(--font-mono)] text-[var(--text-secondary)] px-1">
        <p aria-live="polite">
          Showing {filteredMembers.length} of {members.length} members
        </p>
        {viewMode === "sliding" && (
          <p className="text-[11px] text-[var(--text-muted)] hidden sm:block">
            Point or hover over any card to pause and inspect credentials
          </p>
        )}
      </div>

      {/* Main Container */}
      <div
        id={`${tablistId}-panel-${activeWing}`}
        role="tabpanel"
        aria-labelledby={`${tablistId}-tab-${activeWing}`}
        tabIndex={0}
        className="focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-[var(--radius-md)] overflow-hidden"
      >
        {filteredMembers.length === 0 ? (
          <p className="text-[var(--text-secondary)] text-sm py-12 text-center border border-[var(--border)] bg-[var(--bg-card)] rounded-[var(--radius-md)]">
            No members in this wing at the moment.
          </p>
        ) : viewMode === "sliding" ? (
          /* Moving Right-to-Left Infinite Sliding Track */
          <div className="relative w-full overflow-hidden py-4 -my-2 group/track">
            {/* Left and Right edge fade masks */}
            <div
              className="pointer-events-none absolute left-0 top-0 bottom-0 w-8 sm:w-16 bg-gradient-to-r from-[var(--bg-page)] to-transparent z-10"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute right-0 top-0 bottom-0 w-8 sm:w-16 bg-gradient-to-l from-[var(--bg-page)] to-transparent z-10"
              aria-hidden="true"
            />

            <div
              ref={trackRef}
              className={`animate-slide-rtl flex gap-6 py-2 px-4 will-change-transform ${
                isPaused ? "[animation-play-state:paused]" : ""
              }`}
              style={{ animationDuration: `${Math.max(25, filteredMembers.length * 8)}s` }}
            >
              {marqueeCards.map((member, idx) => (
                <div
                  key={`${member.id}-marquee-${idx}`}
                  className="w-[300px] sm:w-[340px] shrink-0"
                >
                  <MemberCard
                    member={member}
                    elementId={idx < filteredMembers.length ? member.id : undefined}
                  />
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* Standard Responsive Grid */
          <StaggerContainer className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredMembers.map((member) => (
              <StaggerItem key={member.id}>
                <MemberCard member={member} elementId={member.id} />
              </StaggerItem>
            ))}
          </StaggerContainer>
        )}
      </div>
    </div>
  );
}
