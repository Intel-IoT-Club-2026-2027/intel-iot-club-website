"use client";

import React, { useState, useId, useCallback, useSyncExternalStore } from "react";
import presetTeamsData from "@/content/hackathon-teams.json";

export type TechnicalWing = "AI & Software" | "Physical AI" | "PR";

export interface TeamMember {
  name: string;
  role: string;
  wing: TechnicalWing;
}

export interface TeamLead {
  name: string;
  rollNo: string;
  wing: TechnicalWing;
}

export interface HackathonTeam {
  id: string;
  teamName: string;
  eventId: string;
  eventTitle: string;
  lead: TeamLead;
  pitch: string;
  maxSize: number;
  members: TeamMember[];
  openRoles: string[];
  contactEmail: string;
  status: "recruiting" | "full";
}

export interface TeamApplication {
  id: string;
  teamId: string;
  applicantName: string;
  rollNo: string;
  wing: TechnicalWing;
  role: string;
  note: string;
  submittedAt: string;
}

type FilterRole =
  | "all"
  | "hardware"
  | "edge-ai"
  | "cloud-web"
  | "pr-pitch";

const FILTER_CONFIG: { id: FilterRole; label: string }[] = [
  { id: "all", label: "All Teams" },
  { id: "hardware", label: "Need Hardware / Embedded" },
  { id: "edge-ai", label: "Need Edge AI" },
  { id: "cloud-web", label: "Need Cloud / Web" },
  { id: "pr-pitch", label: "Need PR / Pitch" },
];

const PRESET_OPEN_ROLES: string[] = [
  "Embedded Hardware",
  "Edge AI / TinyML",
  "Cloud & Web UI",
  "Firmware Developer (FreeRTOS)",
  "PCB Layout Specialist",
  "Industrial 3D Design",
  "Mobile App Developer",
  "PR & Pitch Lead",
  "ROS2 Systems Engineer",
];

const HACKATHON_OPTIONS: { id: string; title: string }[] = [
  { id: "event-01", title: "Edge AI & TinyML 24-Hour Hackathon" },
  { id: "edge-ai-ros2-hackathon-2026", title: "Edge AI & ROS2 Autonomous Systems Hackathon 2026" },
  { id: "iot-mesh-sprint-2026", title: "IoT Distributed Systems 48-Hour Sprint" },
];

const STORAGE_TEAMS_KEY = "intel_iot_hackathon_teams";
const STORAGE_APPLICATIONS_KEY = "intel_iot_team_applications";

// External Store Listeners
const storeListeners = new Set<() => void>();

function emitStoreChange() {
  for (const listener of storeListeners) {
    listener();
  }
}

function subscribeToStore(callback: () => void) {
  storeListeners.add(callback);
  const handleStorage = (event: StorageEvent) => {
    if (
      event.key === STORAGE_TEAMS_KEY ||
      event.key === STORAGE_APPLICATIONS_KEY ||
      event.key === null
    ) {
      callback();
    }
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    storeListeners.delete(callback);
    window.removeEventListener("storage", handleStorage);
  };
}

// Teams Store
const PRESET_TEAMS = presetTeamsData as HackathonTeam[];
let cachedTeamsRaw: string | null = null;
let cachedTeams: HackathonTeam[] = PRESET_TEAMS;

function getTeamsSnapshot(): HackathonTeam[] {
  if (typeof window === "undefined") return PRESET_TEAMS;
  try {
    const raw = window.localStorage.getItem(STORAGE_TEAMS_KEY);
    if (raw !== cachedTeamsRaw) {
      cachedTeamsRaw = raw;
      if (!raw) {
        cachedTeams = PRESET_TEAMS;
      } else {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const storedMap = new Map<string, HackathonTeam>(parsed.map((t: HackathonTeam) => [t.id, t]));
          const combined: HackathonTeam[] = [...parsed];
          for (const preset of PRESET_TEAMS) {
            if (!storedMap.has(preset.id)) {
              combined.push(preset);
            }
          }
          cachedTeams = combined;
        } else {
          cachedTeams = PRESET_TEAMS;
        }
      }
    }
  } catch {
    return cachedTeams;
  }
  return cachedTeams;
}

function getTeamsServerSnapshot(): HackathonTeam[] {
  return PRESET_TEAMS;
}

function persistNewTeam(newTeam: HackathonTeam) {
  const current = getTeamsSnapshot();
  const updated = [newTeam, ...current.filter((t) => t.id !== newTeam.id)];
  cachedTeams = updated;
  try {
    cachedTeamsRaw = JSON.stringify(updated);
    window.localStorage.setItem(STORAGE_TEAMS_KEY, cachedTeamsRaw);
    window.dispatchEvent(new Event("storage"));
  } catch {
    // Storage write fallback
  }
  emitStoreChange();
}

// Applications Store
const EMPTY_APPS: TeamApplication[] = [];
let cachedAppsRaw: string | null = null;
let cachedApps: TeamApplication[] = EMPTY_APPS;

function getAppsSnapshot(): TeamApplication[] {
  if (typeof window === "undefined") return EMPTY_APPS;
  try {
    const raw = window.localStorage.getItem(STORAGE_APPLICATIONS_KEY);
    if (raw !== cachedAppsRaw) {
      cachedAppsRaw = raw;
      if (!raw) {
        cachedApps = EMPTY_APPS;
      } else {
        const parsed = JSON.parse(raw);
        cachedApps = Array.isArray(parsed) ? parsed : EMPTY_APPS;
      }
    }
  } catch {
    return cachedApps;
  }
  return cachedApps;
}

function getAppsServerSnapshot(): TeamApplication[] {
  return EMPTY_APPS;
}

function persistNewApplication(newApp: TeamApplication) {
  const current = getAppsSnapshot();
  const updated = [...current, newApp];
  cachedApps = updated;
  try {
    cachedAppsRaw = JSON.stringify(updated);
    window.localStorage.setItem(STORAGE_APPLICATIONS_KEY, cachedAppsRaw);
    window.dispatchEvent(new Event("storage"));
  } catch {
    // Storage write fallback
  }
  emitStoreChange();
}

function matchesRoleFilter(openRoles: string[], filter: FilterRole): boolean {
  if (filter === "all") return true;
  if (!openRoles || openRoles.length === 0) return false;

  const joined = openRoles.join(" ").toLowerCase();

  switch (filter) {
    case "hardware":
      return (
        joined.includes("hardware") ||
        joined.includes("embedded") ||
        joined.includes("pcb") ||
        joined.includes("firmware") ||
        joined.includes("rf") ||
        joined.includes("freertos") ||
        joined.includes("circuit") ||
        joined.includes("sensor")
      );
    case "edge-ai":
      return (
        joined.includes("ai") ||
        joined.includes("tinyml") ||
        joined.includes("edge") ||
        joined.includes("ml") ||
        joined.includes("quantization") ||
        joined.includes("vision") ||
        joined.includes("neural")
      );
    case "cloud-web":
      return (
        joined.includes("cloud") ||
        joined.includes("web") ||
        joined.includes("telemetry") ||
        joined.includes("backend") ||
        joined.includes("frontend") ||
        joined.includes("mobile") ||
        joined.includes("app") ||
        joined.includes("ui") ||
        joined.includes("fullstack")
      );
    case "pr-pitch":
      return (
        joined.includes("pr") ||
        joined.includes("pitch") ||
        joined.includes("design") ||
        joined.includes("3d") ||
        joined.includes("lead") ||
        joined.includes("product") ||
        joined.includes("evangelist")
      );
    default:
      return true;
  }
}

export function TeamFormationBoard() {
  const isClient = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );

  const teams = useSyncExternalStore(subscribeToStore, getTeamsSnapshot, getTeamsServerSnapshot);
  const applications = useSyncExternalStore(subscribeToStore, getAppsSnapshot, getAppsServerSnapshot);

  const [selectedFilter, setSelectedFilter] = useState<FilterRole>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");

  // Modals state
  const [joiningTeam, setJoiningTeam] = useState<HackathonTeam | null>(null);
  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState<boolean>(false);
  const [notification, setNotification] = useState<{ type: "success" | "info"; message: string } | null>(null);

  // Check if current user has already applied to a team
  const hasUserApplied = useCallback(
    (teamId: string): boolean => {
      return isClient && applications.some((app) => app.teamId === teamId);
    },
    [applications, isClient]
  );

  // Submit join application
  const handleJoinSubmit = (appData: Omit<TeamApplication, "id" | "submittedAt">) => {
    const newApp: TeamApplication = {
      ...appData,
      id: `app-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      submittedAt: new Date().toISOString(),
    };

    persistNewApplication(newApp);

    setJoiningTeam(null);
    setNotification({
      type: "success",
      message: `Join pitch submitted to ${joiningTeam?.teamName}! Team lead will review your application.`,
    });

    setTimeout(() => {
      setNotification(null);
    }, 6000);
  };

  // Register new team
  const handleCreateTeam = (newTeamData: Omit<HackathonTeam, "id" | "status">) => {
    const newTeam: HackathonTeam = {
      ...newTeamData,
      id: `team-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      status: newTeamData.members.length >= newTeamData.maxSize ? "full" : "recruiting",
    };

    persistNewTeam(newTeam);

    setIsRegisterModalOpen(false);
    setNotification({
      type: "success",
      message: `Team "${newTeam.teamName}" registered successfully! Open roles are now live on the board.`,
    });

    setTimeout(() => {
      setNotification(null);
    }, 6000);
  };

  // Filtered teams list
  const filteredTeams = teams.filter((team) => {
    // Role filter
    const matchesRole = matchesRoleFilter(team.openRoles, selectedFilter);
    if (!matchesRole) return false;

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchName = team.teamName.toLowerCase().includes(q);
      const matchPitch = team.pitch.toLowerCase().includes(q);
      const matchEvent = team.eventTitle.toLowerCase().includes(q);
      const matchRole = team.openRoles.some((r) => r.toLowerCase().includes(q));
      const matchMember = team.members.some(
        (m) => m.name.toLowerCase().includes(q) || m.role.toLowerCase().includes(q)
      );
      return matchName || matchPitch || matchEvent || matchRole || matchMember;
    }

    return true;
  });

  return (
    <div className="w-full" data-hydrated={isClient ? "true" : "false"}>
      {/* Header & Pitch action */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2 mb-2">
            <span className="font-mono text-xs text-accent">06 matchmaking</span>
            <span className="font-mono text-xs text-muted">/ hackathon team formation board</span>
          </div>
          <h2 className="font-display text-ink text-2xl sm:text-3xl font-semibold leading-tight mb-2">
            Hackathon team formation &amp; skill matchmaking
          </h2>
          <p className="text-muted text-sm max-w-2xl leading-relaxed">
            Discover active squads for 24h &amp; 48h hackathons, connect with cross-wing teammates
            (AI, Hardware, PR), or register your own squad and recruit complementary talent.
          </p>
        </div>

        <div className="flex-shrink-0">
          <button
            type="button"
            onClick={() => setIsRegisterModalOpen(true)}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-accent text-bg font-semibold px-4 py-2.5 text-xs rounded-[var(--radius-control)] hover:opacity-90 transition-opacity cursor-pointer focus-visible:outline-accent"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Register New Squad
          </button>
        </div>
      </div>

      {/* Notification Toast */}
      {notification && (
        <div
          role="status"
          aria-live="polite"
          className="mb-6 p-3.5 bg-surface border border-accent/40 rounded-[var(--radius-panel)] flex items-start justify-between gap-3 text-xs font-mono text-ink animate-fadeIn"
        >
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-accent inline-block flex-shrink-0" />
            <span>{notification.message}</span>
          </div>
          <button
            type="button"
            onClick={() => setNotification(null)}
            className="text-muted hover:text-ink text-xs cursor-pointer focus-visible:outline-accent"
            aria-label="Dismiss notification"
          >
            [close]
          </button>
        </div>
      )}

      {/* Filters & Search Row */}
      <div className="space-y-4 mb-8">
        {/* Role Pills */}
        <div
          className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none"
          role="tablist"
          aria-label="Filter teams by needed role"
        >
          {FILTER_CONFIG.map((f) => {
            const isSelected = selectedFilter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedFilter(f.id)}
                className={`whitespace-nowrap px-3 py-1.5 text-xs font-mono rounded-[var(--radius-control)] border transition-colors cursor-pointer focus-visible:outline-accent ${
                  isSelected
                    ? "bg-accent text-bg border-accent font-semibold"
                    : "bg-surface text-muted border-border hover:text-ink hover:border-muted/50"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>

        {/* Search bar & quick stats */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by team, pitch, role, or member name..."
              className="w-full bg-surface border border-border rounded-[var(--radius-control)] pl-8 pr-3 py-1.5 text-xs text-ink placeholder:text-muted focus-visible:outline-accent font-body"
              aria-label="Search teams"
            />
            <svg
              className="w-3.5 h-3.5 text-muted absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
              />
            </svg>
          </div>

          <div className="flex items-center gap-3 text-xs font-mono text-muted">
            <span>
              Showing <strong className="text-ink">{filteredTeams.length}</strong> of {teams.length} teams
            </span>
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="text-accent hover:underline cursor-pointer focus-visible:outline-accent"
              >
                Clear search
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Teams Grid */}
      {filteredTeams.length > 0 ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {filteredTeams.map((team) => {
            const spotsLeft = Math.max(0, team.maxSize - team.members.length);
            const isFull = team.status === "full" || spotsLeft === 0;
            const applied = hasUserApplied(team.id);

            return (
              <div
                key={team.id}
                className="bg-surface border border-border rounded-[var(--radius-panel)] p-5 sm:p-6 flex flex-col justify-between transition-colors hover:border-border/80"
              >
                <div>
                  {/* Card Header: Title & Badges */}
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-mono px-2 py-0.5 rounded-[var(--radius-control)] bg-bg border border-border text-muted">
                          {team.eventTitle}
                        </span>
                      </div>
                      <h3 className="text-lg font-bold text-ink leading-snug">
                        {team.teamName}
                      </h3>
                    </div>

                    {/* Recruitment Status Badge */}
                    <div className="flex-shrink-0">
                      {isFull ? (
                        <span className="inline-flex items-center text-xs font-mono text-muted border border-border bg-bg px-2.5 py-1 rounded-[var(--radius-control)]">
                          <span className="w-1.5 h-1.5 rounded-full bg-muted mr-1.5" aria-hidden="true" />
                          Team Full ({team.maxSize}/{team.maxSize})
                        </span>
                      ) : (
                        <span className="inline-flex items-center text-xs font-mono text-status-safe border border-status-safe/30 bg-status-safe/10 px-2.5 py-1 rounded-[var(--radius-control)] font-medium">
                          <span className="w-1.5 h-1.5 rounded-full bg-status-safe mr-1.5 animate-pulse" aria-hidden="true" />
                          Recruiting ({spotsLeft} {spotsLeft === 1 ? "spot" : "spots"} left)
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Project Elevator Pitch */}
                  <div className="mb-5 bg-bg/40 border-l-2 border-accent/40 pl-3 py-1.5 rounded-r-[var(--radius-control)]">
                    <p className="text-xs sm:text-sm text-ink leading-relaxed font-body">
                      &ldquo;{team.pitch}&rdquo;
                    </p>
                  </div>

                  {/* Current Team Roster */}
                  <div className="mb-5 space-y-2">
                    <div className="flex items-center justify-between text-xs font-mono text-muted">
                      <span>Squad Roster ({team.members.length}/{team.maxSize})</span>
                      <span>Lead: {team.lead.name}</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {team.members.map((member, idx) => (
                        <div
                          key={idx}
                          className="flex items-center gap-2.5 p-2 rounded-[var(--radius-control)] bg-bg border border-border/80 text-xs"
                        >
                          <div className="w-6 h-6 rounded-full bg-surface border border-border flex items-center justify-center font-mono text-[10px] text-accent font-bold flex-shrink-0">
                            {member.name
                              .split(" ")
                              .map((n) => n[0])
                              .join("")
                              .slice(0, 2)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-ink font-medium truncate">{member.name}</div>
                            <div className="text-muted text-[11px] truncate flex items-center gap-1">
                              <span>{member.role}</span>
                              <span className="text-border">/</span>
                              <span className="text-accent font-mono text-[10px]">{member.wing}</span>
                            </div>
                          </div>
                        </div>
                      ))}

                      {/* Empty spot placeholders */}
                      {Array.from({ length: spotsLeft }).map((_, idx) => (
                        <div
                          key={`empty-${idx}`}
                          className="flex items-center gap-2.5 p-2 rounded-[var(--radius-control)] border border-dashed border-border/80 text-xs text-muted bg-bg/40"
                        >
                          <div className="w-6 h-6 rounded-full border border-dashed border-border/80 flex items-center justify-center font-mono text-[10px] text-muted flex-shrink-0">
                            +
                          </div>
                          <div className="font-mono text-[11px] italic">
                            Vacant Spot #{team.members.length + idx + 1}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Open Roles Needed */}
                  <div className="mb-5 space-y-2">
                    <span className="text-xs font-mono text-muted block">
                      Open Roles Needed:
                    </span>
                    {team.openRoles && team.openRoles.length > 0 ? (
                      <div className="flex flex-wrap gap-1.5">
                        {team.openRoles.map((role, idx) => (
                          <span
                            key={idx}
                            className="border border-accent/40 bg-accent-dim text-ink text-xs font-mono px-2.5 py-1 rounded-[var(--radius-control)] inline-flex items-center gap-1.5"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-accent" aria-hidden="true" />
                            {role}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-muted font-mono italic">
                        All technical roles fulfilled. Squad is complete.
                      </p>
                    )}
                  </div>
                </div>

                {/* Card Action / Footer */}
                <div className="pt-4 border-t border-border flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
                  <div className="text-xs font-mono text-muted flex items-center gap-1.5 truncate">
                    <svg
                      className="w-3.5 h-3.5 text-accent flex-shrink-0"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
                      />
                    </svg>
                    <span className="truncate">{team.contactEmail}</span>
                  </div>

                  <div className="flex-shrink-0">
                    {applied ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-mono border border-accent/50 bg-accent-dim/50 text-accent px-3 py-1.5 rounded-[var(--radius-control)]">
                        <svg
                          className="w-3.5 h-3.5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          viewBox="0 0 24 24"
                          aria-hidden="true"
                        >
                          <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                        </svg>
                        Request Pending
                      </span>
                    ) : isFull ? (
                      <button
                        type="button"
                        disabled
                        className="w-full sm:w-auto text-xs font-mono border border-border bg-bg text-muted px-3.5 py-1.5 rounded-[var(--radius-control)] cursor-not-allowed"
                      >
                        Team Full
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setJoiningTeam(team)}
                        className="w-full sm:w-auto text-xs font-semibold bg-accent text-bg px-4 py-2 rounded-[var(--radius-control)] hover:opacity-90 transition-opacity cursor-pointer focus-visible:outline-accent"
                      >
                        Request to Join
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Empty Filter State */
        <div className="text-center py-16 px-4 border border-dashed border-border rounded-[var(--radius-panel)] bg-surface/40">
          <svg
            className="w-8 h-8 text-muted mx-auto mb-3"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.199l-4.24-4.24m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
            />
          </svg>
          <h3 className="font-display text-ink text-base font-semibold mb-1">
            No matching hackathon teams found
          </h3>
          <p className="text-muted text-xs max-w-sm mx-auto mb-4 font-body">
            No squads currently matching role filter &ldquo;
            {FILTER_CONFIG.find((f) => f.id === selectedFilter)?.label}&rdquo;
            {searchQuery ? ` or query "${searchQuery}"` : ""}. Try adjusting your filters or register a new squad.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                setSelectedFilter("all");
                setSearchQuery("");
              }}
              className="text-xs font-mono px-3 py-1.5 border border-border text-ink hover:border-accent rounded-[var(--radius-control)] transition-colors cursor-pointer focus-visible:outline-accent"
            >
              Reset Filters
            </button>
            <button
              type="button"
              onClick={() => setIsRegisterModalOpen(true)}
              className="text-xs font-semibold bg-accent text-bg px-3.5 py-1.5 rounded-[var(--radius-control)] hover:opacity-90 transition-opacity cursor-pointer focus-visible:outline-accent"
            >
              Register New Squad
            </button>
          </div>
        </div>
      )}

      {/* Modal 1: Request to Join Modal */}
      {joiningTeam && (
        <RequestToJoinModal
          team={joiningTeam}
          isOpen={Boolean(joiningTeam)}
          onClose={() => setJoiningTeam(null)}
          onSubmit={handleJoinSubmit}
        />
      )}

      {/* Modal 2: Register New Team Modal */}
      {isRegisterModalOpen && (
        <RegisterTeamModal
          isOpen={isRegisterModalOpen}
          onClose={() => setIsRegisterModalOpen(false)}
          onSubmit={handleCreateTeam}
        />
      )}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Modal: Request to Join Team                                                */
/* -------------------------------------------------------------------------- */

interface RequestToJoinModalProps {
  team: HackathonTeam;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (app: Omit<TeamApplication, "id" | "submittedAt">) => void;
}

function RequestToJoinModal({ team, isOpen, onClose, onSubmit }: RequestToJoinModalProps) {
  const titleId = useId();
  const [applicantName, setApplicantName] = useState<string>("");
  const [rollNo, setRollNo] = useState<string>("");
  const [wing, setWing] = useState<TechnicalWing>("AI & Software");
  const [role, setRole] = useState<string>(team.openRoles[0] || "General Contributor");
  const [note, setNote] = useState<string>("");
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  // Escape key handler
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    },
    [onClose]
  );

  React.useEffect(() => {
    if (!isOpen) return;
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: { [key: string]: string } = {};

    if (!applicantName.trim()) newErrors.applicantName = "Full name is required.";
    if (!rollNo.trim()) newErrors.rollNo = "Roll number is required.";
    if (!role.trim()) newErrors.role = "Please select a target role.";
    if (!note.trim() || note.trim().length < 15) {
      newErrors.note = "Please provide at least a short 15-character note or pitch.";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onSubmit({
      teamId: team.id,
      applicantName: applicantName.trim(),
      rollNo: rollNo.trim().toUpperCase(),
      wing,
      role,
      note: note.trim(),
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="bg-surface border border-border rounded-[var(--radius-panel)] p-6 max-w-lg w-full relative space-y-5 font-body max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-border pb-4">
          <div>
            <span className="text-xs font-mono text-accent">Skill Matchmaking Application</span>
            <h3 id={titleId} className="text-xl font-display text-ink font-semibold mt-0.5">
              Join {team.teamName}
            </h3>
            <p className="text-xs text-muted mt-1">{team.eventTitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-muted hover:text-ink text-xs font-mono px-2 py-1 border border-border rounded-[var(--radius-control)] cursor-pointer focus-visible:outline-accent"
            aria-label="Close modal dialog"
          >
            ESC
          </button>
        </div>

        {/* Squad Elevator Pitch Reminder */}
        <div className="bg-bg border border-border rounded-[var(--radius-control)] p-3 text-xs">
          <span className="text-muted font-mono block mb-1">Squad Pitch:</span>
          <p className="text-ink leading-relaxed">&ldquo;{team.pitch}&rdquo;</p>
        </div>

        {/* Application Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Applicant Name */}
          <div>
            <label htmlFor="join-name" className="block text-xs font-mono text-muted mb-1">
              Your Full Name <span className="text-accent">*</span>
            </label>
            <input
              id="join-name"
              type="text"
              value={applicantName}
              onChange={(e) => {
                setApplicantName(e.target.value);
                if (errors.applicantName) setErrors({ ...errors, applicantName: "" });
              }}
              placeholder="e.g. Sujai Karthick"
              className="w-full bg-surface border border-border rounded-[var(--radius-control)] px-3 py-2 text-sm text-ink focus-visible:outline-accent font-body"
            />
            {errors.applicantName && (
              <span role="alert" className="text-xs text-accent mt-1 block font-mono">
                {errors.applicantName}
              </span>
            )}
          </div>

          {/* Roll Number & Wing */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="join-roll" className="block text-xs font-mono text-muted mb-1">
                Roll Number / ID <span className="text-accent">*</span>
              </label>
              <input
                id="join-roll"
                type="text"
                value={rollNo}
                onChange={(e) => {
                  setRollNo(e.target.value);
                  if (errors.rollNo) setErrors({ ...errors, rollNo: "" });
                }}
                placeholder="e.g. 26BCSE120"
                className="w-full bg-surface border border-border rounded-[var(--radius-control)] px-3 py-2 text-sm text-ink focus-visible:outline-accent font-mono uppercase"
              />
              {errors.rollNo && (
                <span role="alert" className="text-xs text-accent mt-1 block font-mono">
                  {errors.rollNo}
                </span>
              )}
            </div>

            <div>
              <label htmlFor="join-wing" className="block text-xs font-mono text-muted mb-1">
                Technical Wing <span className="text-accent">*</span>
              </label>
              <select
                id="join-wing"
                value={wing}
                onChange={(e) => setWing(e.target.value as TechnicalWing)}
                className="w-full bg-surface border border-border rounded-[var(--radius-control)] px-3 py-2 text-sm text-ink focus-visible:outline-accent font-body"
              >
                <option value="AI & Software">AI &amp; Software</option>
                <option value="Physical AI">Physical AI</option>
                <option value="PR">PR</option>
              </select>
            </div>
          </div>

          {/* Role selection from team open roles */}
          <div>
            <label htmlFor="join-role" className="block text-xs font-mono text-muted mb-1">
              Open Role You Are Applying For <span className="text-accent">*</span>
            </label>
            <select
              id="join-role"
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                if (errors.role) setErrors({ ...errors, role: "" });
              }}
              className="w-full bg-surface border border-border rounded-[var(--radius-control)] px-3 py-2 text-sm text-ink focus-visible:outline-accent font-body"
            >
              {team.openRoles.map((r, idx) => (
                <option key={idx} value={r}>
                  {r}
                </option>
              ))}
              <option value="Other Specialist">Other Technical Role (Specify in note)</option>
            </select>
            {errors.role && (
              <span role="alert" className="text-xs text-accent mt-1 block font-mono">
                {errors.role}
              </span>
            )}
          </div>

          {/* Pitch Note */}
          <div>
            <label htmlFor="join-note" className="block text-xs font-mono text-muted mb-1">
              Short Pitch / Note to Squad Lead <span className="text-accent">*</span>
            </label>
            <textarea
              id="join-note"
              rows={3}
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
                if (errors.note) setErrors({ ...errors, note: "" });
              }}
              placeholder="Tell the squad lead why you are a great match for this role and what relevant projects or tools you have worked with..."
              className="w-full bg-surface border border-border rounded-[var(--radius-control)] px-3 py-2 text-xs text-ink focus-visible:outline-accent font-body resize-none"
            />
            {errors.note && (
              <span role="alert" className="text-xs text-accent mt-1 block font-mono">
                {errors.note}
              </span>
            )}
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="text-xs font-mono px-4 py-2 border border-border bg-surface text-muted hover:text-ink rounded-[var(--radius-control)] transition-colors cursor-pointer focus-visible:outline-accent"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="text-xs font-semibold bg-accent text-bg px-4 py-2 rounded-[var(--radius-control)] hover:opacity-90 transition-opacity cursor-pointer focus-visible:outline-accent"
            >
              Send Join Request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Modal: Register New Hackathon Team                                         */
/* -------------------------------------------------------------------------- */

interface RegisterTeamModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (team: Omit<HackathonTeam, "id" | "status">) => void;
}

function RegisterTeamModal({ isOpen, onClose, onSubmit }: RegisterTeamModalProps) {
  const titleId = useId();
  const [teamName, setTeamName] = useState<string>("");
  const [eventId, setEventId] = useState<string>(HACKATHON_OPTIONS[0].id);
  const [pitch, setPitch] = useState<string>("");
  const [selectedRoles, setSelectedRoles] = useState<string[]>([
    "Embedded Hardware",
    "Cloud & Web UI",
  ]);
  const [customRoleInput, setCustomRoleInput] = useState<string>("");

  // Lead Info
  const [leadName, setLeadName] = useState<string>("");
  const [leadRollNo, setLeadRollNo] = useState<string>("");
  const [leadWing, setLeadWing] = useState<TechnicalWing>("Physical AI");
  const [leadRole, setLeadRole] = useState<string>("Embedded Hardware Lead");
  const [contactEmail, setContactEmail] = useState<string>("");

  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  // Escape key handler
  const handleKeyDown = useCallback(
    (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    },
    [onClose]
  );

  React.useEffect(() => {
    if (!isOpen) return;
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, handleKeyDown]);

  if (!isOpen) return null;

  const togglePresetRole = (role: string) => {
    if (selectedRoles.includes(role)) {
      setSelectedRoles(selectedRoles.filter((r) => r !== role));
    } else {
      if (selectedRoles.length >= 3) {
        setErrors({ ...errors, roles: "Maximum 3 open roles allowed (squad cap is 4 members including lead)." });
        return;
      }
      setSelectedRoles([...selectedRoles, role]);
      if (errors.roles) setErrors({ ...errors, roles: "" });
    }
  };

  const handleAddCustomRole = () => {
    const trimmed = customRoleInput.trim();
    if (!trimmed) return;
    if (selectedRoles.includes(trimmed)) {
      setCustomRoleInput("");
      return;
    }
    if (selectedRoles.length >= 3) {
      setErrors({ ...errors, roles: "Maximum 3 open roles allowed (squad cap is 4 members including lead)." });
      return;
    }
    setSelectedRoles([...selectedRoles, trimmed]);
    setCustomRoleInput("");
    if (errors.roles) setErrors({ ...errors, roles: "" });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: { [key: string]: string } = {};

    if (!teamName.trim()) newErrors.teamName = "Team name is required.";
    if (!pitch.trim() || pitch.trim().length < 20) {
      newErrors.pitch = "Project elevator pitch must be at least 20 characters.";
    }
    if (selectedRoles.length === 0) {
      newErrors.roles = "Select at least 1 open technical role needed for your squad.";
    }
    if (!leadName.trim()) newErrors.leadName = "Team lead name is required.";
    if (!leadRollNo.trim()) newErrors.leadRollNo = "Lead roll number is required.";
    if (!contactEmail.trim() || !contactEmail.includes("@")) {
      newErrors.contactEmail = "Valid contact email is required.";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    const event = HACKATHON_OPTIONS.find((h) => h.id === eventId) || HACKATHON_OPTIONS[0];

    onSubmit({
      teamName: teamName.trim(),
      eventId: event.id,
      eventTitle: event.title,
      lead: {
        name: leadName.trim(),
        rollNo: leadRollNo.trim().toUpperCase(),
        wing: leadWing,
      },
      pitch: pitch.trim(),
      maxSize: 4,
      members: [
        {
          name: leadName.trim(),
          role: leadRole.trim() || "Team Lead",
          wing: leadWing,
        },
      ],
      openRoles: selectedRoles,
      contactEmail: contactEmail.trim().toLowerCase(),
    });
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="bg-surface border border-border rounded-[var(--radius-panel)] p-6 max-w-xl w-full relative space-y-5 font-body max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between border-b border-border pb-4">
          <div>
            <span className="text-xs font-mono text-accent">Hackathon Registration</span>
            <h3 id={titleId} className="text-xl font-display text-ink font-semibold mt-0.5">
              Register New Squad
            </h3>
            <p className="text-xs text-muted mt-1">
              Form your hackathon squad, post your project pitch, and list open roles for recruitment.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-muted hover:text-ink text-xs font-mono px-2 py-1 border border-border rounded-[var(--radius-control)] cursor-pointer focus-visible:outline-accent"
            aria-label="Close dialog"
          >
            ESC
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Team Name & Hackathon Selection */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="reg-team-name" className="block text-xs font-mono text-muted mb-1">
                Squad / Team Name <span className="text-accent">*</span>
              </label>
              <input
                id="reg-team-name"
                type="text"
                value={teamName}
                onChange={(e) => {
                  setTeamName(e.target.value);
                  if (errors.teamName) setErrors({ ...errors, teamName: "" });
                }}
                placeholder="e.g. AeroTelemetry"
                className="w-full bg-surface border border-border rounded-[var(--radius-control)] px-3 py-2 text-sm text-ink focus-visible:outline-accent font-body"
              />
              {errors.teamName && (
                <span role="alert" className="text-xs text-accent mt-1 block font-mono">
                  {errors.teamName}
                </span>
              )}
            </div>

            <div>
              <label htmlFor="reg-event" className="block text-xs font-mono text-muted mb-1">
                Hackathon Event <span className="text-accent">*</span>
              </label>
              <select
                id="reg-event"
                value={eventId}
                onChange={(e) => setEventId(e.target.value)}
                className="w-full bg-surface border border-border rounded-[var(--radius-control)] px-3 py-2 text-sm text-ink focus-visible:outline-accent font-body"
              >
                {HACKATHON_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Elevator Pitch */}
          <div>
            <label htmlFor="reg-pitch" className="block text-xs font-mono text-muted mb-1">
              1-Sentence Project Elevator Pitch <span className="text-accent">*</span>
            </label>
            <textarea
              id="reg-pitch"
              rows={2}
              value={pitch}
              onChange={(e) => {
                setPitch(e.target.value);
                if (errors.pitch) setErrors({ ...errors, pitch: "" });
              }}
              placeholder="e.g. Real-time smart vibration monitor for industrial motors using ESP32-S3 and TinyML autoencoder anomalies."
              className="w-full bg-surface border border-border rounded-[var(--radius-control)] px-3 py-2 text-xs text-ink focus-visible:outline-accent font-body resize-none"
            />
            {errors.pitch && (
              <span role="alert" className="text-xs text-accent mt-1 block font-mono">
                {errors.pitch}
              </span>
            )}
          </div>

          {/* Open Roles Needed (Multi-select) */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="block text-xs font-mono text-muted">
                Open Roles Needed <span className="text-accent">*</span> (Max 3 spots)
              </label>
              <span className="text-[11px] font-mono text-muted">
                {selectedRoles.length}/3 roles selected
              </span>
            </div>

            <div className="flex flex-wrap gap-1.5 mb-2">
              {PRESET_OPEN_ROLES.map((role) => {
                const isSelected = selectedRoles.includes(role);
                return (
                  <button
                    key={role}
                    type="button"
                    onClick={() => togglePresetRole(role)}
                    className={`text-xs font-mono px-2.5 py-1 rounded-[var(--radius-control)] border transition-colors cursor-pointer focus-visible:outline-accent ${
                      isSelected
                        ? "bg-accent-dim text-ink border-accent font-semibold"
                        : "bg-surface text-muted border-border hover:text-ink hover:border-muted/50"
                    }`}
                  >
                    {isSelected ? (
                      <svg
                        className="w-3.5 h-3.5 inline mr-1 text-accent"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        aria-hidden="true"
                      >
                        <polyline points="20 6 9 17 4 12" />
                      </svg>
                    ) : (
                      <span className="font-mono text-xs mr-1">+</span>
                    )}
                    {role}
                  </button>
                );
              })}
            </div>

            {/* Custom role input */}
            <div className="flex gap-2">
              <input
                type="text"
                value={customRoleInput}
                onChange={(e) => setCustomRoleInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddCustomRole();
                  }
                }}
                placeholder="Or type a custom role title..."
                aria-label="Custom role title"
                className="flex-1 bg-surface border border-border rounded-[var(--radius-control)] px-3 py-1.5 text-xs text-ink placeholder:text-muted focus-visible:outline-accent font-body"
              />
              <button
                type="button"
                onClick={handleAddCustomRole}
                className="text-xs font-mono px-3 py-1.5 border border-border bg-bg text-ink hover:border-accent rounded-[var(--radius-control)] transition-colors cursor-pointer focus-visible:outline-accent"
              >
                Add Role
              </button>
            </div>

            {errors.roles && (
              <span role="alert" className="text-xs text-accent mt-1 block font-mono">
                {errors.roles}
              </span>
            )}
          </div>

          {/* Team Lead Credentials */}
          <div className="border-t border-border pt-4 space-y-3">
            <span className="text-xs font-mono text-accent block">
              Squad Lead Information (First Member)
            </span>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="reg-lead-name" className="block text-xs font-mono text-muted mb-1">
                  Lead Full Name <span className="text-accent">*</span>
                </label>
                <input
                  id="reg-lead-name"
                  type="text"
                  value={leadName}
                  onChange={(e) => {
                    setLeadName(e.target.value);
                    if (errors.leadName) setErrors({ ...errors, leadName: "" });
                  }}
                  placeholder="e.g. Kiruthika M"
                  className="w-full bg-surface border border-border rounded-[var(--radius-control)] px-3 py-2 text-sm text-ink focus-visible:outline-accent font-body"
                />
                {errors.leadName && (
                  <span role="alert" className="text-xs text-accent mt-1 block font-mono">
                    {errors.leadName}
                  </span>
                )}
              </div>

              <div>
                <label htmlFor="reg-lead-roll" className="block text-xs font-mono text-muted mb-1">
                  Lead Roll Number <span className="text-accent">*</span>
                </label>
                <input
                  id="reg-lead-roll"
                  type="text"
                  value={leadRollNo}
                  onChange={(e) => {
                    setLeadRollNo(e.target.value);
                    if (errors.leadRollNo) setErrors({ ...errors, leadRollNo: "" });
                  }}
                  placeholder="e.g. 26BCSE101"
                  className="w-full bg-surface border border-border rounded-[var(--radius-control)] px-3 py-2 text-sm text-ink focus-visible:outline-accent font-mono uppercase"
                />
                {errors.leadRollNo && (
                  <span role="alert" className="text-xs text-accent mt-1 block font-mono">
                    {errors.leadRollNo}
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="reg-lead-wing" className="block text-xs font-mono text-muted mb-1">
                  Lead Wing <span className="text-accent">*</span>
                </label>
                <select
                  id="reg-lead-wing"
                  value={leadWing}
                  onChange={(e) => setLeadWing(e.target.value as TechnicalWing)}
                  className="w-full bg-surface border border-border rounded-[var(--radius-control)] px-3 py-2 text-sm text-ink focus-visible:outline-accent font-body"
                >
                  <option value="Physical AI">Physical AI</option>
                  <option value="AI & Software">AI &amp; Software</option>
                  <option value="PR">PR</option>
                </select>
              </div>

              <div>
                <label htmlFor="reg-lead-role" className="block text-xs font-mono text-muted mb-1">
                  Lead Role Title
                </label>
                <input
                  id="reg-lead-role"
                  type="text"
                  value={leadRole}
                  onChange={(e) => setLeadRole(e.target.value)}
                  placeholder="e.g. Hardware Lead"
                  className="w-full bg-surface border border-border rounded-[var(--radius-control)] px-3 py-2 text-sm text-ink focus-visible:outline-accent font-body"
                />
              </div>

              <div>
                <label htmlFor="reg-email" className="block text-xs font-mono text-muted mb-1">
                  Contact Email <span className="text-accent">*</span>
                </label>
                <input
                  id="reg-email"
                  type="email"
                  value={contactEmail}
                  onChange={(e) => {
                    setContactEmail(e.target.value);
                    if (errors.contactEmail) setErrors({ ...errors, contactEmail: "" });
                  }}
                  placeholder="lead@amrita.edu"
                  className="w-full bg-surface border border-border rounded-[var(--radius-control)] px-3 py-2 text-sm text-ink focus-visible:outline-accent font-body"
                />
                {errors.contactEmail && (
                  <span role="alert" className="text-xs text-accent mt-1 block font-mono">
                    {errors.contactEmail}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="text-xs font-mono px-4 py-2 border border-border bg-surface text-muted hover:text-ink rounded-[var(--radius-control)] transition-colors cursor-pointer focus-visible:outline-accent"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="text-xs font-semibold bg-accent text-bg px-4 py-2 rounded-[var(--radius-control)] hover:opacity-90 transition-opacity cursor-pointer focus-visible:outline-accent"
            >
              Register Squad &amp; Publish Pitch
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default TeamFormationBoard;
