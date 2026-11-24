"use client";

import React, {
  useState,
  useMemo,
  useId,
  useCallback,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import wingCompetenciesData from "@/content/wing-competencies.json";
import { WingIcon } from "@/src/components/WingIcon";

export interface CompetencyAxis {
  id: string;
  name: string;
  max: number;
}

export interface WingBenchmark {
  wingId: string;
  wingName: string;
  color: string;
  targetScores: Record<string, number>;
  primaryFocus: string;
}

export interface WingCompetenciesSchema {
  axes: CompetencyAxis[];
  wingBenchmarks: WingBenchmark[];
}

export type BenchmarkChoice = "ai-software" | "physical-ai" | "pr" | "all";

export interface SkillGap {
  axisId: string;
  axisName: string;
  userScore: number;
  targetScore: number;
  gap: number;
}

export interface WingFitResult {
  wing: WingBenchmark;
  distance: number;
  similarity: number;
}

const STORAGE_KEY = "iot_skill_profile";

const typedData = wingCompetenciesData as unknown as WingCompetenciesSchema;
const AXES = typedData.axes;
const BENCHMARKS = typedData.wingBenchmarks;

const COMPETENCY_AXIS_IDS = AXES.map((a) => a.id);

export const DEFAULT_SCORES: Record<string, number> = {
  "embedded-firmware": 1,
  "edge-ai-tinynml": 1,
  "wireless-protocols": 1,
  "pcb-hardware": 1,
  "cloud-backend": 1,
  "technical-writing": 1,
};

function extractScoresRecord(data: unknown): Record<string, unknown> | null {
  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return null;
  }
  const record = data as Record<string, unknown>;
  if (
    "scores" in record &&
    typeof record.scores === "object" &&
    record.scores !== null &&
    !Array.isArray(record.scores)
  ) {
    return record.scores as Record<string, unknown>;
  }
  return record;
}

/**
 * Validates that data is a record containing all six expected competency IDs
 * with integer scores between 1 and 5.
 */
export function isValidSkillProfile(data: unknown): data is Record<string, number> {
  const obj = extractScoresRecord(data);
  if (!obj) return false;

  return COMPETENCY_AXIS_IDS.every((id) => {
    const val = obj[id];
    return (
      typeof val === "number" &&
      Number.isInteger(val) &&
      val >= 1 &&
      val <= 5
    );
  });
}

/**
 * Parses and validates saved profile from localStorage string.
 * Falls back safely to default profile if missing or malformed.
 */
export function parseStoredProfile(raw: string | null): Record<string, number> {
  if (!raw) return DEFAULT_SCORES;
  try {
    const parsed: unknown = JSON.parse(raw);
    const obj = extractScoresRecord(parsed);
    if (obj) {
      const isValid = COMPETENCY_AXIS_IDS.every((id) => {
        const val = obj[id];
        return (
          typeof val === "number" &&
          Number.isInteger(val) &&
          val >= 1 &&
          val <= 5
        );
      });
      if (isValid) {
        const validated: Record<string, number> = {};
        for (const id of COMPETENCY_AXIS_IDS) {
          validated[id] = obj[id] as number;
        }
        return validated;
      }
    }
  } catch {
    // Malformed JSON fallback
  }
  return DEFAULT_SCORES;
}

/* -------------------------------------------------------------------------- */
/* Store Synchronization (SSR-Safe, multi-tab & multi-listener support)      */
/* -------------------------------------------------------------------------- */

let cachedScoresRaw: string | null = null;
let cachedScoresState: Record<string, number> = DEFAULT_SCORES;
const storeListeners = new Set<() => void>();

function notifyStoreChange() {
  for (const listener of storeListeners) {
    listener();
  }
}

function subscribeToSkillStore(callback: () => void) {
  storeListeners.add(callback);
  const handleStorageEvent = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      cachedScoresRaw = event.newValue;
      cachedScoresState = parseStoredProfile(cachedScoresRaw);
      callback();
    }
  };
  window.addEventListener("storage", handleStorageEvent);
  return () => {
    storeListeners.delete(callback);
    window.removeEventListener("storage", handleStorageEvent);
  };
}

function getSkillStoreSnapshot(): Record<string, number> {
  if (typeof window === "undefined") {
    return cachedScoresState;
  }
  try {
    const currentRaw = window.localStorage.getItem(STORAGE_KEY);
    if (currentRaw !== cachedScoresRaw) {
      cachedScoresRaw = currentRaw;
      cachedScoresState = parseStoredProfile(currentRaw);
    }
  } catch {
    return cachedScoresState;
  }
  return cachedScoresState;
}

function getServerSkillStoreSnapshot(): Record<string, number> {
  return DEFAULT_SCORES;
}

function setScoresInStorage(next: Record<string, number>) {
  cachedScoresState = next;
  try {
    const raw = JSON.stringify(next);
    cachedScoresRaw = raw;
    window.localStorage.setItem(STORAGE_KEY, raw);
  } catch {
    // LocalStorage quota or access error handled gracefully
  }
  notifyStoreChange();
}

function clearScoresInStorage() {
  cachedScoresState = DEFAULT_SCORES;
  cachedScoresRaw = null;
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Storage error
  }
  notifyStoreChange();
}

/**
 * Calculates Euclidean distance and normalized similarity percentage.
 * Maximum distance across 6 axes scored 1 to 5 is sqrt(96).
 */
export function calculateWingFit(
  userScores: Record<string, number>,
  benchmark: WingBenchmark,
  axes: CompetencyAxis[]
): { distance: number; similarity: number } {
  let sumSq = 0;
  for (const axis of axes) {
    const u = userScores[axis.id] ?? 1;
    const t = benchmark.targetScores[axis.id] ?? 1;
    sumSq += (u - t) ** 2;
  }
  const distance = Math.sqrt(sumSq);
  const maxDistance = Math.sqrt(96);
  const rawSimilarity = (1 - distance / maxDistance) * 100;
  const similarity = Math.min(100, Math.max(0, rawSimilarity));
  return { distance, similarity };
}

/**
 * Generates formatted text summary suitable for recruitment, interview,
 * or clipboard export.
 */
export function generateAssessmentSummary({
  axes,
  scores,
  bestWing,
  similarity,
  topGaps,
}: {
  axes: CompetencyAxis[];
  scores: Record<string, number>;
  bestWing: WingBenchmark;
  similarity: number;
  topGaps: SkillGap[];
}): string {
  const roundedSim = Math.round(similarity);
  const dateStr = new Date().toISOString().split("T")[0];

  let text = `INTEL IOT CLUB — SKILL SELF-ASSESSMENT REPORT\n`;
  text += `Date: ${dateStr}\n\n`;
  text += `--- COMPETENCY SCORES (1 - 5) ---\n`;
  for (const axis of axes) {
    const s = scores[axis.id] ?? 1;
    text += `- ${axis.name}: ${s} / 5\n`;
  }
  text += `\n--- WING BENCHMARK FIT ---\n`;
  text += `Best Matching Wing: ${bestWing.wingName}\n`;
  text += `Benchmark Similarity: ${roundedSim}% (Euclidean alignment)\n`;
  text += `Primary Focus: ${bestWing.primaryFocus}\n\n`;
  text += `--- SKILL GAP ANALYSIS ---\n`;
  if (topGaps.length === 0) {
    text += `No skill gaps: Current competencies meet or exceed all benchmark targets for ${bestWing.wingName}.\n`;
  } else {
    for (const gap of topGaps) {
      text += `- ${gap.axisName}: Target ${gap.targetScore}/5, Current ${gap.userScore}/5 (Gap: +${gap.gap})\n`;
    }
  }
  text += `\nRecommended Syllabus: /programme\n`;
  return text;
}

/* SVG Chart Geometry Constants */
const CHART_WIDTH = 540;
const CHART_HEIGHT = 440;
const CENTER_X = 270;
const CENTER_Y = 205;
const MAX_RADIUS = 125;
const NUM_AXES = 6;
const ANGLE_STEP = (Math.PI * 2) / NUM_AXES;

function getAxisCoordinates(
  axisIndex: number,
  score: number,
  maxScore = 5,
  radius = MAX_RADIUS,
  cx = CENTER_X,
  cy = CENTER_Y
) {
  // Start at 12 o'clock (-Math.PI / 2) and proceed clockwise
  const angle = -Math.PI / 2 + axisIndex * ANGLE_STEP;
  const clampedScore = Math.max(1, Math.min(maxScore, score));
  const r = (clampedScore / maxScore) * radius;
  const x = cx + r * Math.cos(angle);
  const y = cy + r * Math.sin(angle);
  return { x, y, angle };
}

const BENCHMARK_SELECTOR_OPTIONS: { id: BenchmarkChoice; label: string }[] = [
  { id: "ai-software", label: "AI & Software" },
  { id: "physical-ai", label: "Physical AI" },
  { id: "pr", label: "PR" },
  { id: "all", label: "All Wings" },
];

export function WingCompetencyRadar() {
  const baseId = useId();

  // Self-assessment scores synchronized with localStorage and SSR-safe
  const scores = useSyncExternalStore(
    subscribeToSkillStore,
    getSkillStoreSnapshot,
    getServerSkillStoreSnapshot
  );

  // Active benchmark overlay choice
  const [selectedBenchmark, setSelectedBenchmark] =
    useState<BenchmarkChoice>("all");

  // User feedback notification state
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // Sync score updates to localStorage and store listeners
  const updateScore = useCallback(
    (axisId: string, rawVal: number) => {
      const clampedVal = Math.max(1, Math.min(5, Math.round(rawVal)));
      const next = { ...scores, [axisId]: clampedVal };
      setScoresInStorage(next);
    },
    [scores]
  );

  // Reset assessment back to default scores
  const resetScores = useCallback(() => {
    clearScoresInStorage();
    setFeedbackMessage("Self-assessment scores reset to default baseline (1/5).");
    setTimeout(() => setFeedbackMessage(null), 4000);
  }, []);

  // Compute fit for all wings
  const wingFitResults: WingFitResult[] = useMemo(() => {
    return BENCHMARKS.map((bench) => {
      const { distance, similarity } = calculateWingFit(scores, bench, AXES);
      return { wing: bench, distance, similarity };
    });
  }, [scores]);

  // Determine best matching wing with deterministic tie-breaking based on JSON order
  const bestMatchResult: WingFitResult = useMemo(() => {
    let best = wingFitResults[0];
    let highestSim = -1;

    for (const res of wingFitResults) {
      if (res.similarity > highestSim + 1e-9) {
        highestSim = res.similarity;
        best = res;
      }
    }
    return best;
  }, [wingFitResults]);

  // Skill-gap analysis: top 2 improvement opportunities (target - user > 0)
  const topSkillGaps: SkillGap[] = useMemo(() => {
    const gaps: SkillGap[] = [];
    const targetScores = bestMatchResult.wing.targetScores;

    for (const axis of AXES) {
      const userVal = scores[axis.id] ?? 1;
      const targetVal = targetScores[axis.id] ?? 1;
      const diff = targetVal - userVal;
      if (diff > 0) {
        gaps.push({
          axisId: axis.id,
          axisName: axis.name,
          userScore: userVal,
          targetScore: targetVal,
          gap: diff,
        });
      }
    }

    // Rank descending by gap size, preserving axis order for ties
    gaps.sort((a, b) => b.gap - a.gap);
    return gaps.slice(0, 2);
  }, [scores, bestMatchResult]);

  // Determine which benchmark polygons to display
  const benchmarksToRender = useMemo(() => {
    if (selectedBenchmark === "all") {
      return BENCHMARKS;
    }
    return BENCHMARKS.filter((b) => b.wingId === selectedBenchmark);
  }, [selectedBenchmark]);

  // Handle Copy Skill Profile
  const handleCopyProfile = async () => {
    const summary = generateAssessmentSummary({
      axes: AXES,
      scores,
      bestWing: bestMatchResult.wing,
      similarity: bestMatchResult.similarity,
      topGaps: topSkillGaps,
    });

    try {
      if (
        typeof navigator !== "undefined" &&
        navigator.clipboard &&
        typeof navigator.clipboard.writeText === "function"
      ) {
        await navigator.clipboard.writeText(summary);
        setFeedbackMessage("Skill profile copied to clipboard.");
      } else {
        throw new Error("Clipboard API unavailable");
      }
    } catch {
      setFeedbackMessage(
        "Notice: Clipboard access was restricted. Use Export Summary to download your report."
      );
    }

    setTimeout(() => {
      setFeedbackMessage(null);
    }, 4500);
  };

  // Handle Export Summary (.txt download)
  const handleExportSummary = () => {
    const summary = generateAssessmentSummary({
      axes: AXES,
      scores,
      bestWing: bestMatchResult.wing,
      similarity: bestMatchResult.similarity,
      topGaps: topSkillGaps,
    });

    try {
      const blob = new Blob([summary], { type: "text/plain;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `intel-iot-competency-summary-${bestMatchResult.wing.wingId}.txt`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      setFeedbackMessage("Assessment summary exported.");
    } catch {
      setFeedbackMessage(
        "Notice: Browser export restricted. Please try copying the profile instead."
      );
    }

    setTimeout(() => {
      setFeedbackMessage(null);
    }, 4500);
  };

  // SVG Polygon Points
  const userPolygonPoints = useMemo(() => {
    return AXES.map((axis, i) => {
      const val = scores[axis.id] ?? 1;
      const { x, y } = getAxisCoordinates(i, val);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(" ");
  }, [scores]);

  const benchmarkPolygons = useMemo(() => {
    return benchmarksToRender.map((bench) => {
      const points = AXES.map((axis, i) => {
        const val = bench.targetScores[axis.id] ?? 1;
        const { x, y } = getAxisCoordinates(i, val);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      }).join(" ");

      const vertices = AXES.map((axis, i) => {
        const val = bench.targetScores[axis.id] ?? 1;
        return getAxisCoordinates(i, val);
      });

      return { bench, points, vertices };
    });
  }, [benchmarksToRender]);

  return (
    <section
      id="competency-radar"
      aria-labelledby={`${baseId}-section-title`}
      className="py-16 lg:py-20 border-t border-border"
    >
      {/* Editorial Header Section */}
      <div className="flex flex-col lg:flex-row gap-x-14 gap-y-6 mb-10">
        <div className="w-full lg:w-[var(--label-col)] shrink-0">
          <div className="flex items-center gap-2 mb-3">
            <span className="font-mono text-xs text-accent">assessment</span>
            <span className="font-mono text-xs text-muted">/ competency radar</span>
          </div>
          <h2
            id={`${baseId}-section-title`}
            className="font-display text-ink text-3xl lg:text-4xl leading-[1.15]"
          >
            Wing competency radar
          </h2>
        </div>

        <div className="flex-1 max-w-[var(--measure)]">
          <p className="text-muted text-[length:var(--text-body)] leading-[var(--leading-body)]">
            Evaluate your engineering proficiency across six core club disciplines.
            Adjust the self-assessment sliders below to compare your competency profile
            against target benchmarks for AI &amp; Software, Physical AI, and PR wings,
            and discover your optimal curriculum starting stage on the trainee programme.
          </p>
        </div>
      </div>

      {/* Benchmark Selector & Reset Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 mb-8 border-b border-border">
        <div>
          <div className="text-xs font-mono text-muted mb-2">
            Wing benchmark overlay
          </div>
          <div
            role="radiogroup"
            aria-label="Select wing benchmark overlay"
            className="flex flex-wrap gap-2"
          >
            {BENCHMARK_SELECTOR_OPTIONS.map((opt) => {
              const isSelected = selectedBenchmark === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  onClick={() => setSelectedBenchmark(opt.id)}
                  className={[
                    "text-xs font-mono px-3 py-1.5 rounded-[var(--radius-control)] border transition-colors duration-[var(--dur-fast)] cursor-pointer select-none",
                    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                    isSelected
                      ? "bg-accent text-bg border-accent font-medium"
                      : "bg-surface text-muted border-border hover:text-ink hover:border-accent/60",
                  ].join(" ")}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Action Controls: Copy, Export, Reset */}
        <div className="flex flex-wrap items-center gap-2.5 sm:self-end">
          <button
            type="button"
            onClick={handleCopyProfile}
            className="inline-flex items-center gap-1.5 text-xs font-mono px-3 py-1.5 rounded-[var(--radius-control)] border border-border bg-surface text-ink hover:border-accent transition-colors duration-[var(--dur-fast)] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            aria-label="Copy skill profile to clipboard"
          >
            <svg
              className="w-3.5 h-3.5 text-accent shrink-0"
              viewBox="0 0 16 16"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M0 6.75C0 5.784.784 5 1.75 5h1.5a.75.75 0 0 1 0 1.5h-1.5a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-1.5a.75.75 0 0 1 1.5 0v1.5A1.75 1.75 0 0 1 9.25 16h-7.5A1.75 1.75 0 0 1 0 14.25Z" />
              <path d="M5 1.75C5 .784 5.784 0 6.75 0h7.5C15.216 0 16 .784 16 1.75v7.5A1.75 1.75 0 0 1 14.25 11h-7.5A1.75 1.75 0 0 1 5 9.25Zm1.75-.25a.25.25 0 0 0-.25.25v7.5c0 .138.112.25.25.25h7.5a.25.25 0 0 0 .25-.25v-7.5a.25.25 0 0 0-.25-.25Z" />
            </svg>
            <span>Copy Skill Profile</span>
          </button>

          <button
            type="button"
            onClick={handleExportSummary}
            className="inline-flex items-center gap-1.5 text-xs font-mono px-3 py-1.5 rounded-[var(--radius-control)] border border-border bg-surface text-ink hover:border-accent transition-colors duration-[var(--dur-fast)] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            aria-label="Export assessment summary as file"
          >
            <svg
              className="w-3.5 h-3.5 text-accent shrink-0"
              viewBox="0 0 16 16"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M2.75 14A1.75 1.75 0 0 1 1 12.25v-2.5a.75.75 0 0 1 1.5 0v2.5c0 .138.112.25.25.25h10.5a.25.25 0 0 0 .25-.25v-2.5a.75.75 0 0 1 1.5 0v2.5A1.75 1.75 0 0 1 13.25 14Z" />
              <path d="M7.25 7.689V2a.75.75 0 0 1 1.5 0v5.689l1.97-1.969a.749.749 0 1 1 1.06 1.06l-3.25 3.25a.749.749 0 0 1-1.06 0L4.22 6.78a.749.749 0 1 1 1.06-1.06l1.97 1.969Z" />
            </svg>
            <span>Export Summary</span>
          </button>

          <button
            type="button"
            onClick={resetScores}
            className="text-xs font-mono text-muted hover:text-ink px-2.5 py-1.5 rounded-[var(--radius-control)] border border-border bg-surface/40 hover:border-accent transition-colors duration-[var(--dur-fast)] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            aria-label="Reset all self-assessment scores to 1"
          >
            Reset
          </button>
        </div>
      </div>

      {/* Feedback Banner */}
      {feedbackMessage && (
        <div
          role="status"
          aria-live="polite"
          className="mb-8 p-3 bg-surface border border-accent/40 rounded-[var(--radius-panel)] text-xs text-ink flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <svg
              className="w-4 h-4 text-accent shrink-0"
              viewBox="0 0 16 16"
              fill="currentColor"
              aria-hidden="true"
            >
              <path d="M8 16A8 8 0 1 0 8 0a8 8 0 0 0 0 16Zm3.78-9.72-4.25 4.25a.75.75 0 0 1-1.06 0L4.22 8.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L7.5 9.44l3.72-3.72a.75.75 0 0 1 1.06 1.06Z" />
            </svg>
            <span>{feedbackMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedbackMessage(null)}
            className="text-muted hover:text-ink text-xs underline cursor-pointer"
            aria-label="Dismiss notification"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Main Grid: Radar Chart + Controls & Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Interactive Radar Chart Card */}
        <div className="lg:col-span-6 bg-surface border border-border rounded-[var(--radius-panel)] p-4 sm:p-6 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4 pb-3 border-b border-border">
            <span className="text-xs font-mono uppercase tracking-wider text-muted">
              Six-axis competency radar
            </span>
            <span className="text-xs font-mono text-accent shrink-0">
              Normalized Euclidean Metric
            </span>
          </div>

          {/* SVG Radar Chart */}
          <div className="w-full flex justify-center py-2 overflow-hidden">
            <svg
              viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
              width="100%"
              height="auto"
              className="w-full max-w-[500px] h-auto select-none overflow-visible"
              role="img"
              aria-label="Six-axis competency radar chart displaying user self-assessment and wing benchmarks"
            >
              {/* Concentric Grid Rings (Levels 1 to 5) */}
              {[1, 2, 3, 4, 5].map((lvl) => {
                const ringPoints = AXES.map((_, i) => {
                  const { x, y } = getAxisCoordinates(i, lvl);
                  return `${x.toFixed(1)},${y.toFixed(1)}`;
                }).join(" ");

                return (
                  <polygon
                    key={`ring-${lvl}`}
                    points={ringPoints}
                    fill="none"
                    stroke="var(--border)"
                    strokeWidth={lvl === 5 ? 1.5 : 1}
                    strokeDasharray={lvl < 5 ? "3 3" : undefined}
                    opacity={lvl === 5 ? 0.9 : 0.6}
                  />
                );
              })}

              {/* Radial Spoke Lines */}
              {AXES.map((axis, i) => {
                const { x, y } = getAxisCoordinates(i, 5);
                return (
                  <line
                    key={`spoke-${axis.id}`}
                    x1={CENTER_X}
                    y1={CENTER_Y}
                    x2={x}
                    y2={y}
                    stroke="var(--border)"
                    strokeWidth="1"
                    strokeOpacity="0.8"
                  />
                );
              })}

              {/* Level numbers along top spoke for scale clarity */}
              {[1, 2, 3, 4, 5].map((lvl) => {
                const { y } = getAxisCoordinates(0, lvl);
                return (
                  <text
                    key={`level-label-${lvl}`}
                    x={CENTER_X + 7}
                    y={y + 3}
                    className="fill-muted text-[10px] font-mono select-none"
                    textAnchor="start"
                  >
                    {lvl}
                  </text>
                );
              })}

              {/* Benchmark Polygons */}
              {benchmarkPolygons.map(({ bench, points, vertices }) => (
                <g key={`benchmark-poly-${bench.wingId}`}>
                  <polygon
                    points={points}
                    fill={bench.color}
                    fillOpacity="0.08"
                    stroke={bench.color}
                    strokeWidth="1.75"
                    strokeDasharray="5 4"
                    strokeLinejoin="round"
                  />
                  {vertices.map((v, idx) => (
                    <circle
                      key={`bench-${bench.wingId}-v-${idx}`}
                      cx={v.x}
                      cy={v.y}
                      r={3}
                      fill={bench.color}
                      stroke="var(--surface)"
                      strokeWidth="1"
                    />
                  ))}
                </g>
              ))}

              {/* User Assessment Polygon */}
              <polygon
                points={userPolygonPoints}
                fill="var(--accent-dim)"
                fillOpacity="0.35"
                stroke="var(--accent)"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />

              {/* User Assessment Vertices */}
              {AXES.map((axis, i) => {
                const val = scores[axis.id] ?? 1;
                const { x, y } = getAxisCoordinates(i, val);
                return (
                  <circle
                    key={`user-vertex-${axis.id}`}
                    cx={x}
                    cy={y}
                    r={4}
                    fill="var(--accent)"
                    stroke="var(--bg)"
                    strokeWidth="1.5"
                  />
                );
              })}

              {/* Axis Labels Positioned Radially Around Spoke Extremes */}
              {AXES.map((axis, i) => {
                const userVal = scores[axis.id] ?? 1;

                // Position label based on axis quadrant
                let labelX = CENTER_X;
                let labelY = CENTER_Y;
                let textAnchor: "middle" | "start" | "end" = "middle";

                if (i === 0) {
                  // Top
                  labelX = CENTER_X;
                  labelY = CENTER_Y - (MAX_RADIUS + 22);
                  textAnchor = "middle";
                } else if (i === 1) {
                  // Top Right
                  const { x, y } = getAxisCoordinates(i, 5);
                  labelX = x + 16;
                  labelY = y - 4;
                  textAnchor = "start";
                } else if (i === 2) {
                  // Bottom Right
                  const { x, y } = getAxisCoordinates(i, 5);
                  labelX = x + 16;
                  labelY = y + 10;
                  textAnchor = "start";
                } else if (i === 3) {
                  // Bottom
                  labelX = CENTER_X;
                  labelY = CENTER_Y + (MAX_RADIUS + 24);
                  textAnchor = "middle";
                } else if (i === 4) {
                  // Bottom Left
                  const { x, y } = getAxisCoordinates(i, 5);
                  labelX = x - 16;
                  labelY = y + 10;
                  textAnchor = "end";
                } else if (i === 5) {
                  // Top Left
                  const { x, y } = getAxisCoordinates(i, 5);
                  labelX = x - 16;
                  labelY = y - 4;
                  textAnchor = "end";
                }

                return (
                  <text
                    key={`axis-label-${axis.id}`}
                    x={labelX}
                    y={labelY}
                    textAnchor={textAnchor}
                    className="select-none font-mono"
                  >
                    <tspan
                      x={labelX}
                      dy="0"
                      className="text-[11px] font-medium fill-ink"
                    >
                      {axis.name}
                    </tspan>
                    <tspan
                      x={labelX}
                      dy="14"
                      className="text-[10px] fill-accent font-semibold"
                    >
                      {userVal} / 5
                    </tspan>
                  </text>
                );
              })}
            </svg>
          </div>

          {/* Chart Legend */}
          <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-3 text-xs font-mono text-muted">
            <div className="flex items-center gap-2">
              <span className="w-4 h-1 bg-accent rounded-full shrink-0" />
              <span className="text-ink font-medium">Your profile</span>
            </div>

            <div className="flex flex-wrap items-center gap-4">
              {BENCHMARKS.map((bench) => {
                const isRendered =
                  selectedBenchmark === "all" ||
                  selectedBenchmark === bench.wingId;
                if (!isRendered) return null;

                return (
                  <div
                    key={`legend-${bench.wingId}`}
                    className="flex items-center gap-2"
                  >
                    <span
                      className="w-4 border-t-2 border-dashed shrink-0"
                      style={{ borderColor: bench.color }}
                    />
                    <span className="text-muted">{bench.wingName}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Column: Sliders & Recommendations */}
        <div className="lg:col-span-6 space-y-6">
          {/* Sliders Card */}
          <div className="bg-surface border border-border rounded-[var(--radius-panel)] p-4 sm:p-6 pr-10 sm:pr-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 mb-5 border-b border-border">
              <div>
                <h3 className="text-sm font-medium text-ink">
                  Proficiency self-assessment
                </h3>
                <p className="text-xs text-muted mt-0.5">
                  Set integer scores from 1 (Novice) to 5 (Club Lead).
                </p>
              </div>
              <span className="text-xs font-mono text-accent shrink-0 self-start sm:self-auto">
                6 disciplines
              </span>
            </div>

            {/* Exactly 6 Proficiency Sliders */}
            <div className="space-y-4">
              {AXES.map((axis) => {
                const currentScore = scores[axis.id] ?? 1;
                const sliderId = `${baseId}-slider-${axis.id}`;

                return (
                  <div key={axis.id} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <label
                        htmlFor={sliderId}
                        className="text-ink font-medium select-none cursor-pointer"
                      >
                        {axis.name}
                      </label>
                      <div className="flex items-center gap-1.5 font-mono">
                        <span className="text-accent font-semibold">
                          {currentScore}
                        </span>
                        <span className="text-muted">/ 5</span>
                      </div>
                    </div>

                    <div className="relative flex items-center">
                      <input
                        type="range"
                        id={sliderId}
                        min="1"
                        max="5"
                        step="1"
                        value={currentScore}
                        onChange={(e) =>
                          updateScore(axis.id, parseInt(e.target.value, 10))
                        }
                        aria-label={`${axis.name} proficiency score`}
                        aria-valuemin={1}
                        aria-valuemax={5}
                        aria-valuenow={currentScore}
                        className="w-full h-2 bg-bg border border-border rounded-[var(--radius-control)] accent-[var(--accent)] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                      />
                    </div>

                    {/* Scale tick guide */}
                    <div className="flex justify-between text-[10px] font-mono text-muted/60 px-1 select-none">
                      <span>1</span>
                      <span>2</span>
                      <span>3</span>
                      <span>4</span>
                      <span>5</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Wing Fit & Recommendations Card */}
          <div className="bg-surface border border-border rounded-[var(--radius-panel)] p-4 sm:p-6 pr-10 sm:pr-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-border">
              <div>
                <span className="text-xs font-mono uppercase tracking-wider text-muted block mb-1">
                  Algorithmic fit recommendation
                </span>
                <h3 className="font-display text-xl text-ink leading-tight">
                  Best match: {bestMatchResult.wing.wingName}
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <span
                  className="inline-flex items-center gap-1.5 text-xs font-mono font-medium text-accent border border-accent/40 bg-accent-dim/40 px-3 py-1 rounded-[var(--radius-control)]"
                  aria-label={`Match similarity: ${Math.round(bestMatchResult.similarity)}% Alignment`}
                >
                  <WingIcon
                    id={bestMatchResult.wing.wingId}
                    className="w-3.5 h-3.5 text-accent"
                  />
                  <span>{Math.round(bestMatchResult.similarity)}% Alignment</span>
                </span>
              </div>
            </div>

            {/* Wing Primary Focus */}
            <div>
              <div className="text-xs font-mono text-muted mb-1">
                Wing primary focus
              </div>
              <p className="text-xs text-ink/90 leading-relaxed font-body">
                {bestMatchResult.wing.primaryFocus}
              </p>
            </div>

            {/* Comparative Alignment Breakdown */}
            <div>
              <div className="text-xs font-mono text-muted mb-2">
                Comparative alignment across wings
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {wingFitResults.map((result) => {
                  const isTop = result.wing.wingId === bestMatchResult.wing.wingId;
                  const rounded = Math.round(result.similarity);

                  return (
                    <div
                      key={`fit-${result.wing.wingId}`}
                      className={[
                        "p-2.5 rounded-[var(--radius-control)] border transition-colors",
                        isTop
                          ? "border-accent bg-accent-dim/20"
                          : "border-border bg-bg/50",
                      ].join(" ")}
                    >
                      <div className="text-xs font-medium text-ink truncate mb-1">
                        {result.wing.wingName}
                      </div>
                      <div className="flex items-center justify-between text-xs font-mono">
                        <span className="text-muted text-[11px]">Match</span>
                        <span
                          className={isTop ? "text-accent font-semibold" : "text-muted"}
                        >
                          {rounded}%
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Skill Gap Analysis */}
            <div className="pt-2 border-t border-border">
              <div className="text-xs font-mono text-muted mb-2">
                Skill gap analysis (Top improvement priorities)
              </div>

              {topSkillGaps.length === 0 ? (
                <div className="p-3 bg-bg border border-border rounded-[var(--radius-control)] text-xs text-muted">
                  No skill gaps identified. Your current self-assessment meets or
                  exceeds all benchmark targets for {bestMatchResult.wing.wingName}!
                </div>
              ) : (
                <div className="space-y-2">
                  {topSkillGaps.map((gap) => (
                    <div
                      key={`gap-${gap.axisId}`}
                      className="p-3 bg-bg border border-border rounded-[var(--radius-control)] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <div className="text-xs font-medium text-ink">
                          {gap.axisName}
                        </div>
                        <div className="text-[11px] text-muted font-mono mt-0.5">
                          Current score: {gap.userScore}/5 · Target score:{" "}
                          {gap.targetScore}/5
                        </div>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-xs font-mono text-accent bg-surface border border-accent/40 px-2 py-0.5 rounded-[var(--radius-control)] font-medium">
                          +{gap.gap} level gap
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Syllabus Navigation Link */}
            <div className="pt-3 border-t border-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <span className="text-xs text-muted">
                Bridge identified gaps with structured coursework:
              </span>
              <Link
                href="/programme"
                className="inline-flex items-center gap-1.5 text-xs font-mono text-accent underline underline-offset-2 hover:decoration-2 transition-all duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent shrink-0"
              >
                <span>View syllabus on /programme</span>
                <span aria-hidden="true" className="font-mono text-[10px]">
                  ↗
                </span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
