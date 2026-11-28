"use client";

import React, { useMemo, useSyncExternalStore } from "react";

export interface Milestone {
  id: string;
  label: string;
  description: string;
}

export interface ChecklistStage {
  number: number;
  title: string;
  milestones: Milestone[];
}

export const CHECKLIST_STAGES: ChecklistStage[] = [
  {
    number: 1,
    title: "Fundamentals and Initial Contribution",
    milestones: [
      {
        id: "stage-1-git-workflow",
        label: "Understanding the Git and GitHub workflow",
        description:
          "Master branching, commit hygiene, forks, and the pull request workflow used across all club repositories.",
      },
      {
        id: "stage-1-dev-environment",
        label: "Setting up the development environment",
        description:
          "Configure local toolchains, flashing utilities, linters, and repository dependencies.",
      },
      {
        id: "stage-1-first-issue",
        label: "Resolving the first assigned issue",
        description:
          "Tackle a starter issue, write tested code, and submit your initial pull request for review.",
      },
    ],
  },
  {
    number: 2,
    title: "Independent Contribution and Integration",
    milestones: [
      {
        id: "stage-2-feature-branch",
        label: "Taking ownership of a feature branch",
        description:
          "Implement, verify, and document an end-to-end feature branch independently from specification to merge.",
      },
      {
        id: "stage-2-pr-reviews",
        label: "Participating in pull request reviews",
        description:
          "Review peer code and hardware schematics with constructive, actionable feedback.",
      },
      {
        id: "stage-2-hw-sw-integration",
        label: "Integrating hardware and software components",
        description:
          "Bridge physical sensors, microcontrollers, and communication protocols with application backends.",
      },
    ],
  },
  {
    number: 3,
    title: "Architecture and Collaboration",
    milestones: [
      {
        id: "stage-3-system-architecture",
        label: "Designing system architecture",
        description:
          "Define subsystem contracts, database models, circuit pinouts, and network protocols.",
      },
      {
        id: "stage-3-mentoring",
        label: "Mentoring new trainees",
        description:
          "Onboard incoming trainees, assist with debugging, and share technical domain knowledge.",
      },
      {
        id: "stage-3-collaboration",
        label: "Collaborating with other wings or teams",
        description:
          "Coordinate cross-wing technical efforts between AI, Hardware, Embedded, and Web systems.",
      },
    ],
  },
  {
    number: 4,
    title: "Deployment and Handover",
    milestones: [
      {
        id: "stage-4-deployment",
        label: "Deploying the project to production",
        description:
          "Deploy live web services, firmware binaries, or edge models into active operational environments.",
      },
      {
        id: "stage-4-hardware-testing",
        label: "Performing hardware testing on campus",
        description:
          "Run field validation across campus to test power efficiency, RF range, and sensor reliability.",
      },
      {
        id: "stage-4-documentation-handover",
        label: "Completing documentation and project handover",
        description:
          "Finalize architecture documentation, wiring diagrams, and handover guides for project continuity.",
      },
    ],
  },
];

const STORAGE_KEY = "intel-iot-club:trainee-checklist:v1";

const ALL_MILESTONES = CHECKLIST_STAGES.flatMap((stage) => stage.milestones);
const TOTAL_MILESTONES = ALL_MILESTONES.length;
const VALID_MILESTONE_IDS = new Set(ALL_MILESTONES.map((m) => m.id));

const EMPTY_STATE: Record<string, boolean> = {};

let cachedRaw: string | null = null;
let cachedState: Record<string, boolean> = EMPTY_STATE;
const listeners = new Set<() => void>();

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function parseStored(raw: string | null): Record<string, boolean> {
  if (!raw) return EMPTY_STATE;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (
      typeof parsed === "object" &&
      parsed !== null &&
      !Array.isArray(parsed)
    ) {
      const validated: Record<string, boolean> = {};
      for (const [key, val] of Object.entries(parsed)) {
        if (VALID_MILESTONE_IDS.has(key) && typeof val === "boolean") {
          validated[key] = val;
        }
      }
      return validated;
    }
  } catch {
    // Corrupted JSON fallback
  }
  return EMPTY_STATE;
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      cachedRaw = event.newValue;
      cachedState = parseStored(cachedRaw);
      callback();
    }
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", handleStorage);
  };
}

function getSnapshot(): Record<string, boolean> {
  if (typeof window === "undefined") {
    return EMPTY_STATE;
  }
  try {
    const currentRaw = window.localStorage.getItem(STORAGE_KEY);
    if (currentRaw !== cachedRaw) {
      cachedRaw = currentRaw;
      cachedState = parseStored(currentRaw);
    }
  } catch {
    return cachedState;
  }
  return cachedState;
}

function getServerSnapshot(): Record<string, boolean> {
  return EMPTY_STATE;
}

function toggleMilestoneInStore(id: string) {
  const current = getSnapshot();
  const next: Record<string, boolean> = {
    ...current,
    [id]: !current[id],
  };
  cachedState = next;
  try {
    cachedRaw = JSON.stringify(next);
    window.localStorage.setItem(STORAGE_KEY, cachedRaw);
  } catch {
    // Handle storage quota or restriction
  }
  emitChange();
}

function resetMilestonesInStore() {
  cachedState = EMPTY_STATE;
  cachedRaw = null;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Handle storage errors
  }
  emitChange();
}

export function StageChecklist() {
  const completedMap = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot
  );

  const totalCompleted = useMemo(() => {
    return Object.values(completedMap).filter(Boolean).length;
  }, [completedMap]);

  const overallPercentage =
    TOTAL_MILESTONES > 0
      ? Math.round((totalCompleted / TOTAL_MILESTONES) * 100)
      : 0;

  return (
    <section
      aria-labelledby="checklist-heading"
      className="mt-16 pt-12 border-t border-border"
    >
      <div className="max-w-[var(--measure)] mb-8">
        <h2
          id="checklist-heading"
          className="font-display text-ink text-[length:var(--text-h2)] leading-tight mb-3"
        >
          Trainee Stage Checklist
        </h2>
        <p className="text-muted text-sm leading-relaxed">
          Track your milestone progression through each stage of the trainee
          programme. Mark items complete as you achieve them to monitor your
          journey from onboarding to shipping in production.
        </p>
      </div>

      {/* Overall Programme Progress */}
      <div className="bg-surface border border-border rounded-[var(--radius-panel)] p-5 mb-10">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
          <div>
            <span className="text-xs uppercase tracking-wider text-muted font-medium block">
              Overall Programme Progress
            </span>
            <p className="text-sm text-ink font-medium mt-0.5">
              Overall progress:{" "}
              <span className="text-accent font-semibold">
                {totalCompleted}
              </span>{" "}
              of {TOTAL_MILESTONES} milestones completed
            </p>
          </div>
          <div className="flex items-center gap-3">
            <span
              className="text-xs font-mono font-medium text-accent border border-accent/40 bg-accent-dim/40 px-2.5 py-1 rounded-[var(--radius-control)]"
              aria-label={`${overallPercentage}% of all milestones completed`}
            >
              {overallPercentage}% completed
            </span>
            {totalCompleted > 0 && (
              <button
                type="button"
                onClick={resetMilestonesInStore}
                className="text-xs text-muted hover:text-ink underline decoration-1 underline-offset-2 transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent cursor-pointer"
                aria-label="Reset all checklist milestone progress"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Accessible Progress Bar */}
        <div
          role="progressbar"
          aria-label="Overall programme progress"
          aria-valuenow={totalCompleted}
          aria-valuemin={0}
          aria-valuemax={TOTAL_MILESTONES}
          aria-valuetext={`Overall progress: ${totalCompleted} of ${TOTAL_MILESTONES} milestones completed (${overallPercentage}%)`}
          className="w-full bg-bg h-2 rounded-full overflow-hidden border border-border/80"
        >
          <div
            className="h-full bg-accent transition-all duration-[var(--dur-base)] ease-[var(--ease-out)] motion-reduce:transition-none"
            style={{ width: `${overallPercentage}%` }}
          />
        </div>
      </div>

      {/* Four Trainee Stages */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {CHECKLIST_STAGES.map((stage) => {
          const completedCount = stage.milestones.filter(
            (m) => completedMap[m.id]
          ).length;
          const isStageComplete =
            completedCount === stage.milestones.length;
          const isStageActive = completedCount > 0 || stage.number === 1;

          return (
            <div
              key={stage.number}
              className={[
                "bg-[var(--bg-card)] border rounded-[var(--radius-md)] shadow-[var(--shadow-card)] p-6 flex flex-col justify-between",
                "transition-all duration-200 hover:shadow-[var(--shadow-hover)]",
                isStageComplete
                  ? "border-[var(--accent)] border-l-[3px] border-l-[var(--accent)]"
                  : isStageActive
                  ? "border-[var(--border)] border-l-[3px] border-l-[var(--accent)]"
                  : "border-[var(--border)]",
              ].join(" ")}
            >
              <div>
                {/* Stage Header */}
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 pb-4 border-b border-border">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={[
                          "inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-medium leading-none border",
                          isStageComplete
                            ? "bg-accent text-bg border-accent"
                            : "bg-surface text-muted border-border",
                        ].join(" ")}
                        aria-hidden="true"
                      >
                        {stage.number}
                      </span>
                      <span className="text-xs uppercase tracking-wider text-muted font-medium">
                        Stage {stage.number}
                      </span>
                    </div>
                    <h3 className="text-base font-medium text-ink leading-snug">
                      {stage.title}
                    </h3>
                  </div>

                  {/* Stage Progress Count and Completion Indicator */}
                  <div className="flex flex-wrap items-center gap-2 sm:self-start shrink-0">
                    <span
                      className="text-xs text-muted border border-border px-2 py-0.5 rounded-[var(--radius-control)] font-mono"
                      aria-label={`Stage ${stage.number} progress: ${completedCount} of ${stage.milestones.length} milestones completed`}
                    >
                      {completedCount} of {stage.milestones.length} milestones
                      completed
                    </span>

                    {isStageComplete && (
                      <span
                        className="text-xs text-accent border border-accent/40 bg-accent-dim/40 px-2 py-0.5 rounded-[var(--radius-control)] inline-flex items-center gap-1 font-medium"
                        aria-label={`Stage ${stage.number} fully completed`}
                      >
                        <svg
                          className="w-3.5 h-3.5 text-accent shrink-0"
                          viewBox="0 0 16 16"
                          fill="currentColor"
                          aria-hidden="true"
                        >
                          <path d="M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z" />
                        </svg>
                        Completed
                      </span>
                    )}
                  </div>
                </div>

                {/* Stage Milestones List */}
                <ul
                  role="list"
                  aria-label={`Stage ${stage.number} milestones`}
                  className="mt-4 divide-y divide-border/60"
                >
                  {stage.milestones.map((milestone) => {
                    const isChecked = Boolean(completedMap[milestone.id]);

                    return (
                      <li key={milestone.id}>
                        <label
                          htmlFor={milestone.id}
                          className={[
                            "flex items-start gap-3.5 py-3.5 px-2 rounded-[var(--radius-control)]",
                            "cursor-pointer select-none",
                            "transition-colors duration-[var(--dur-fast)]",
                            "hover:bg-accent-dim/20",
                          ].join(" ")}
                        >
                          <input
                            type="checkbox"
                            id={milestone.id}
                            checked={isChecked}
                            aria-checked={isChecked}
                            onChange={() => toggleMilestoneInStore(milestone.id)}
                            className="sr-only peer"
                          />
                          <span
                            aria-hidden="true"
                            className={[
                              "mt-0.5 h-4 w-4 shrink-0 rounded-[4px] border flex items-center justify-center transition-colors duration-200",
                              "peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--accent)]",
                              isChecked
                                ? "bg-[var(--accent)] border-[var(--accent)] text-white"
                                : "bg-[var(--bg-card)] border-[var(--border-strong)] hover:border-[var(--accent)]",
                            ].join(" ")}
                          >
                            {isChecked && (
                              <svg
                                className="w-3 h-3"
                                viewBox="0 0 16 16"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              >
                                <polyline points="3.5 8.5 6.5 11.5 12.5 4.5" />
                              </svg>
                            )}
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-baseline justify-between gap-2">
                              <span
                                className={[
                                  "text-sm font-medium leading-snug transition-colors duration-[var(--dur-fast)]",
                                  isChecked
                                    ? "text-muted line-through"
                                    : "text-ink",
                                ].join(" ")}
                              >
                                {milestone.label}
                                <span className="sr-only">
                                  {isChecked
                                    ? " (completed)"
                                    : " (incomplete)"}
                                </span>
                              </span>
                              {isChecked && (
                                <span
                                  className="text-[10px] text-accent border border-accent/30 bg-accent-dim/30 px-1.5 py-0.2 rounded-[var(--radius-control)] shrink-0 font-medium"
                                  aria-hidden="true"
                                >
                                  Done
                                </span>
                              )}
                            </div>
                            <p
                              className={[
                                "text-xs leading-relaxed mt-1 transition-colors duration-[var(--dur-fast)]",
                                isChecked
                                  ? "text-muted/60 line-through"
                                  : "text-muted",
                              ].join(" ")}
                            >
                              {milestone.description}
                            </p>
                          </div>
                        </label>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
