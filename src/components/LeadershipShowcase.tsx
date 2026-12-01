"use client";

import { useState } from "react";
import type { TeamMember, WingId } from "@/src/components/TeamDirectory";

type RoleFilter = "all" | "head" | "co-head";
type RoleTier = "president" | "head" | "co-head" | "pending";

function getRoleTier(member: TeamMember): RoleTier {
  if (member.confirmed === false) return "pending";
  const lower = member.role.toLowerCase();
  if (lower.includes("president")) return "president";
  if (lower.includes("co-head")) return "co-head";
  return "head";
}

function getWingTitle(wing: WingId): string {
  switch (wing) {
    case "ai-software":
      return "AI & Software Wing";
    case "physical-ai":
      return "Physical AI Wing";
    case "pr":
      return "PR Wing";
  }
}

function getOutlineMeta(tier: RoleTier) {
  switch (tier) {
    case "president":
      return {
        tierLabel: "Executive",
        outlineClass:
          "border-2 border-solid border-[var(--text-primary)] shadow-[inset_0_0_0_3px_var(--bg-card),inset_0_0_0_4px_var(--accent-dark)]",
        activeClass: "bg-[var(--bg-card)] ring-2 ring-[var(--accent)]/30 ring-offset-2 ring-offset-[var(--bg-surface)]",
        chipClass: "border border-[var(--text-primary)] text-[var(--text-primary)] bg-[var(--bg-surface)]",
        frameName: "Double hairline outline",
      };
    case "head":
      return {
        tierLabel: "Wing Head",
        outlineClass: "border-2 border-solid border-[var(--accent-dark)]",
        activeClass: "bg-[var(--bg-card)] shadow-[0_12px_28px_-14px_rgba(14,116,144,0.35)]",
        chipClass: "border border-solid border-[var(--accent-dark)] text-[var(--accent-dark)] bg-[var(--accent-light)]/60",
        frameName: "Solid cyan outline",
      };
    case "co-head":
      return {
        tierLabel: "Co-Head",
        outlineClass: "border-2 border-dashed border-[var(--text-secondary)]/65 hover:border-[var(--accent-dark)]",
        activeClass: "bg-[var(--bg-card)] border-[var(--accent-dark)] shadow-[0_12px_28px_-14px_rgba(15,23,42,0.22)]",
        chipClass: "border border-dashed border-[var(--accent-dark)] text-[var(--text-primary)] bg-[var(--bg-surface)]",
        frameName: "Dashed outline",
      };
    case "pending":
      return {
        tierLabel: "Pending",
        outlineClass: "border-2 border-dotted border-[var(--border-strong)]",
        activeClass: "bg-[var(--bg-card)] border-[var(--text-secondary)]",
        chipClass: "border border-dotted border-[var(--border-strong)] text-[var(--text-muted)] bg-[var(--bg-surface)]",
        frameName: "Dotted outline",
      };
  }
}

export function LeadershipShowcase({ members }: { members: TeamMember[] }) {
  const [filter, setFilter] = useState<RoleFilter>("all");
  const [selectedId, setSelectedId] = useState<string>(members[0]?.id ?? "");

  const filtered = members.filter((member) => {
    const tier = getRoleTier(member);
    if (filter === "head") return tier === "president" || tier === "head";
    if (filter === "co-head") return tier === "co-head" || tier === "pending";
    return true;
  });

  const activeMember =
    filtered.find((m) => m.id === selectedId) ?? filtered[0] ?? members[0];
  const activeIndex = members.findIndex((m) => m.id === activeMember?.id);
  const activeTier = activeMember ? getRoleTier(activeMember) : "head";
  const activeMeta = getOutlineMeta(activeTier);

  const counterpart =
    activeMember && activeTier !== "president"
      ? members.find(
          (m) =>
            m.id !== activeMember.id &&
            m.wing === activeMember.wing &&
            getRoleTier(m) !== "president"
        )
      : undefined;

  const filters: { id: RoleFilter; label: string; count: number }[] = [
    { id: "all", label: "All", count: members.length },
    {
      id: "head",
      label: "Heads",
      count: members.filter((m) => {
        const t = getRoleTier(m);
        return t === "president" || t === "head";
      }).length,
    },
    {
      id: "co-head",
      label: "Co-Heads",
      count: members.filter((m) => {
        const t = getRoleTier(m);
        return t === "co-head" || t === "pending";
      }).length,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Top Toolbar: Minimal Segmented Control + Outline Legend */}
      <div className="flex flex-col gap-3 border-b border-[var(--border)] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Filter club leadership roles"
          className="inline-flex items-center gap-1 rounded-[10px] border border-[var(--border)] bg-[var(--bg-card)] p-1 w-fit"
        >
          {filters.map((item) => {
            const isSelected = filter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setFilter(item.id)}
                className={[
                  "cursor-pointer rounded-[7px] px-3 py-1 text-xs font-[var(--font-mono)] transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                  isSelected
                    ? "bg-[var(--accent-dark)] !text-white font-medium"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)]",
                ].join(" ")}
              >
                {item.label} ({item.count})
              </button>
            );
          })}
        </div>

        {/* Geometric Outline Key */}
        <div
          aria-label="Outline legend"
          className="flex flex-wrap items-center gap-4 text-[11px] font-[var(--font-mono)] font-bold text-[var(--text-primary)]"
        >
          <span className="inline-flex items-center gap-2">
            <span className="inline-block h-3.5 w-5 rounded-[3px] border border-[var(--text-primary)] shadow-[inset_0_0_0_1.5px_var(--bg-surface),inset_0_0_0_2.5px_var(--accent-dark)]" />
            President
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="inline-block h-3.5 w-5 rounded-[3px] border-2 border-solid border-[var(--accent-dark)]" />
            Heads
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="inline-block h-3.5 w-5 rounded-[3px] border-2 border-dashed border-[var(--text-secondary)]/70" />
            Co-Heads
          </span>
        </div>
      </div>

      {/* Split Workspace: Interactive Roster Grid + Synchronized Detail Card */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:col-span-7">
          {filtered.map((member) => {
            const tier = getRoleTier(member);
            const meta = getOutlineMeta(tier);
            const isSelected = activeMember?.id === member.id;
            const globalIndex = members.findIndex((m) => m.id === member.id);
            const displayName = member.confirmed ? member.name : "Appointment pending";

            return (
              <li
                key={member.id}
                data-scroll-reveal="text"
                className={tier === "president" && filter === "all" ? "sm:col-span-2" : undefined}
              >
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedId(member.id)}
                  onMouseEnter={() => setSelectedId(member.id)}
                  onFocus={() => setSelectedId(member.id)}
                  className={[
                    "group relative flex w-full cursor-pointer flex-col justify-between rounded-[14px] bg-[var(--bg-card)] p-4 text-left",
                    "transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                    "hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                    meta.outlineClass,
                    isSelected ? meta.activeClass : "",
                  ].join(" ")}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <span className="block font-[var(--font-mono)] text-[11px] font-bold text-[var(--text-primary)]/80">
                        {String(globalIndex + 1).padStart(2, "0")} / {getWingTitle(member.wing)}
                      </span>
                      <h3 className="mt-1 font-[var(--font-heading)] text-lg font-extrabold tracking-tight text-[var(--text-primary)] truncate">
                        {displayName}
                      </h3>
                      <p className="mt-0.5 text-xs font-bold text-[var(--text-primary)]/85">
                        {member.role}
                      </p>
                    </div>

                    <span
                      className={[
                        "shrink-0 rounded-[6px] px-2 py-0.5 text-[10px] font-[var(--font-mono)] font-bold uppercase tracking-wider",
                        meta.chipClass,
                      ].join(" ")}
                    >
                      {meta.tierLabel}
                    </span>
                  </div>

                  {/* Subtle selection underline indicator */}
                  <div
                    aria-hidden="true"
                    className={[
                      "mt-3 h-px w-full origin-left bg-[var(--accent-dark)] transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
                      isSelected ? "scale-x-100 opacity-100" : "scale-x-0 opacity-0 group-hover:scale-x-50 group-hover:opacity-60",
                    ].join(" ")}
                  />
                </button>
              </li>
            );
          })}
        </ul>

        {/* Right Architectural Profile Dossier */}
        {activeMember && (
          <aside
            aria-label="Selected leader details"
            className="lg:col-span-5 lg:sticky lg:top-24"
          >
            <div
              key={activeMember.id}
              className={[
                "rounded-[16px] bg-[var(--bg-card)] p-6 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none animate-[section-text-in_280ms_cubic-bezier(0.22,1,0.36,1)]",
                activeMeta.outlineClass,
              ].join(" ")}
            >
              <div className="flex items-center justify-between gap-2 border-b border-[var(--border)] pb-3 text-[11px] font-[var(--font-mono)] font-bold text-[var(--text-primary)]">
                <span>POS {String(activeIndex + 1).padStart(2, "0")}</span>
                <span className={["rounded-[5px] px-2 py-0.5 font-bold uppercase tracking-wider", activeMeta.chipClass].join(" ")}>
                  {activeMeta.tierLabel}
                </span>
              </div>

              <div className="mt-4 space-y-1.5">
                <p className="font-[var(--font-mono)] text-xs font-bold text-[var(--accent-dark)]">
                  {getWingTitle(activeMember.wing)}
                </p>
                <p className="font-[var(--font-heading)] text-2xl font-extrabold tracking-tight text-[var(--text-primary)]">
                  {activeMember.confirmed ? activeMember.name : "Appointment pending"}
                </p>
                <p className="text-sm font-bold text-[var(--text-primary)]/90">
                  {activeMember.role}
                </p>
              </div>

              <p className="mt-4 text-sm font-semibold leading-relaxed text-[var(--text-primary)]">
                {activeMember.summary || activeMember.bio}
              </p>

              {activeMember.focus && (
                <div className="mt-4 border-t border-[var(--border)] pt-3">
                  <span className="block font-[var(--font-mono)] text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                    Primary Focus
                  </span>
                  <span className="mt-0.5 block text-sm font-bold text-[var(--text-primary)]">
                    {activeMember.focus}
                  </span>
                </div>
              )}

              {counterpart && (
                <div className="mt-3 border-t border-[var(--border)] pt-3 flex items-center justify-between gap-2 text-xs">
                  <span className="font-[var(--font-mono)] font-bold text-[var(--text-secondary)]">
                    Wing counterpart
                  </span>
                  <button
                    type="button"
                    onClick={() => setSelectedId(counterpart.id)}
                    className="cursor-pointer font-bold text-[var(--accent-dark)] underline underline-offset-4 hover:text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-sm"
                  >
                    {counterpart.confirmed ? counterpart.name : "Appointment pending"} ({getOutlineMeta(getRoleTier(counterpart)).tierLabel})
                  </button>
                </div>
              )}

              {activeMember.keySkills.length > 0 && (
                <div className="mt-4 border-t border-[var(--border)] pt-3">
                  <span className="block font-[var(--font-mono)] text-[10px] font-bold uppercase tracking-wider text-[var(--text-secondary)] mb-2">
                    Core Stack
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {activeMember.keySkills.map((skill) => (
                      <span
                        key={skill}
                        className="rounded-[5px] border border-[var(--border)] bg-[var(--bg-surface)] px-2.5 py-1 font-[var(--font-mono)] text-[11px] font-bold text-[var(--text-primary)]"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* LinkedIn Profile Slot (ready for URL connection in content/team.json) */}
              <div className="mt-4 border-t border-[var(--border)] pt-3 flex items-center justify-between gap-3">
                <span className="font-[var(--font-mono)] text-[11px] font-bold text-[var(--text-primary)]">
                  LinkedIn
                </span>
                {activeMember.linkedin ? (
                  <a
                    href={activeMember.linkedin}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`LinkedIn profile for ${activeMember.name}`}
                    className="inline-flex items-center gap-1.5 rounded-[6px] border border-[var(--accent-dark)] bg-[var(--bg-surface)] px-2.5 py-1 font-[var(--font-mono)] text-xs font-medium text-[var(--accent-dark)] hover:bg-[var(--accent-dark)] hover:text-white transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <svg className="h-3.5 w-3.5 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 8.76a1.62 1.62 0 1 0 0-3.24 1.62 1.62 0 0 0 0 3.24m1.39 9.74v-8.37H5.07v8.37h2.78z" />
                    </svg>
                    <span>LinkedIn Profile</span>
                  </a>
                ) : (
                  <button
                    type="button"
                    disabled
                    title="Connect LinkedIn profile URL in content/team.json"
                    aria-label={`LinkedIn profile for ${activeMember.confirmed ? activeMember.name : "this position"} (to be connected)`}
                    className="inline-flex items-center gap-1.5 rounded-[6px] border border-dashed border-[var(--border-strong)] bg-[var(--bg-surface)] px-2.5 py-1 font-[var(--font-mono)] text-xs text-[var(--text-secondary)] opacity-75 cursor-not-allowed"
                  >
                    <svg className="h-3.5 w-3.5 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.46 8.76a1.62 1.62 0 1 0 0-3.24 1.62 1.62 0 0 0 0 3.24m1.39 9.74v-8.37H5.07v8.37h2.78z" />
                    </svg>
                    <span>LinkedIn Profile</span>
                  </button>
                )}
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
