"use client";

import React, {
  useId,
  useMemo,
  useState,
  useSyncExternalStore,
  useCallback,
  useRef,
} from "react";
import {
  PROGRAMME_STAGES,
  CLUB_WINGS,
  TRAINEE_PROGRESS_STORAGE_KEY,
  CAPSTONE_SUBMISSION_STORAGE_KEY,
  calculateProgress,
  validateGitHubUrl,
  generateMarkdownRecord,
  parseStoredProgress,
  parseStoredSubmission,
  CAPSTONE_CHECKLIST_LABELS,
  type CapstoneSubmissionRecord,
  type CapstoneVerificationChecklist,
  type ClubWing,
} from "@/src/data/programmeMilestones";

/* -------------------------------------------------------------------------- */
/* Store Synchronization (SSR-Safe, multi-tab and multi-listener support)    */
/* -------------------------------------------------------------------------- */

let cachedProgressRaw: string | null = null;
let cachedProgressState: Record<string, boolean> = {};

let cachedSubmissionRaw: string | null = null;
let cachedSubmissionState: CapstoneSubmissionRecord | null = null;

const storeListeners = new Set<() => void>();

function notifyStoreChange() {
  for (const listener of storeListeners) {
    listener();
  }
}

function subscribeToStores(callback: () => void) {
  storeListeners.add(callback);

  const handleStorageEvent = (e: StorageEvent) => {
    if (
      e.key === TRAINEE_PROGRESS_STORAGE_KEY ||
      e.key === CAPSTONE_SUBMISSION_STORAGE_KEY
    ) {
      if (e.key === TRAINEE_PROGRESS_STORAGE_KEY) {
        cachedProgressRaw = e.newValue;
        cachedProgressState = parseStoredProgress(e.newValue);
      }
      if (e.key === CAPSTONE_SUBMISSION_STORAGE_KEY) {
        cachedSubmissionRaw = e.newValue;
        cachedSubmissionState = parseStoredSubmission(e.newValue);
      }
      callback();
    }
  };

  window.addEventListener("storage", handleStorageEvent);
  return () => {
    storeListeners.delete(callback);
    window.removeEventListener("storage", handleStorageEvent);
  };
}

function getProgressSnapshot(): Record<string, boolean> {
  if (typeof window === "undefined") {
    return cachedProgressState;
  }
  try {
    const raw = window.localStorage.getItem(TRAINEE_PROGRESS_STORAGE_KEY);
    if (raw !== cachedProgressRaw) {
      cachedProgressRaw = raw;
      cachedProgressState = parseStoredProgress(raw);
    }
  } catch {
    return cachedProgressState;
  }
  return cachedProgressState;
}

function getSubmissionSnapshot(): CapstoneSubmissionRecord | null {
  if (typeof window === "undefined") {
    return cachedSubmissionState;
  }
  try {
    const raw = window.localStorage.getItem(CAPSTONE_SUBMISSION_STORAGE_KEY);
    if (raw !== cachedSubmissionRaw) {
      cachedSubmissionRaw = raw;
      cachedSubmissionState = parseStoredSubmission(raw);
    }
  } catch {
    return cachedSubmissionState;
  }
  return cachedSubmissionState;
}

function getServerProgressSnapshot(): Record<string, boolean> {
  return {};
}

function getServerSubmissionSnapshot(): null {
  return null;
}

function setProgressInStorage(next: Record<string, boolean>) {
  cachedProgressState = next;
  try {
    const raw = JSON.stringify(next);
    cachedProgressRaw = raw;
    window.localStorage.setItem(TRAINEE_PROGRESS_STORAGE_KEY, raw);
  } catch {
    // LocalStorage quota or access error handled gracefully
  }
  notifyStoreChange();
}

function setSubmissionInStorage(submission: CapstoneSubmissionRecord) {
  cachedSubmissionState = submission;
  try {
    const raw = JSON.stringify(submission);
    cachedSubmissionRaw = raw;
    window.localStorage.setItem(CAPSTONE_SUBMISSION_STORAGE_KEY, raw);
  } catch {
    // LocalStorage quota or access error handled gracefully
  }
  notifyStoreChange();
}

function clearAllProgressInStorage() {
  cachedProgressState = {};
  cachedProgressRaw = null;
  cachedSubmissionState = null;
  cachedSubmissionRaw = null;
  try {
    window.localStorage.removeItem(TRAINEE_PROGRESS_STORAGE_KEY);
    window.localStorage.removeItem(CAPSTONE_SUBMISSION_STORAGE_KEY);
  } catch {
    // Storage error
  }
  notifyStoreChange();
}

/* -------------------------------------------------------------------------- */
/* Capstone Submission Form Subcomponent (Idiomatic React 19 State)           */
/* -------------------------------------------------------------------------- */

interface CapstoneFormProps {
  baseId: string;
  initialRecord: CapstoneSubmissionRecord | null;
  onSave: (record: CapstoneSubmissionRecord) => void;
  onCancel?: () => void;
}

function CapstoneSubmissionForm({
  baseId,
  initialRecord,
  onSave,
  onCancel,
}: CapstoneFormProps) {
  const [traineeName, setTraineeName] = useState(
    initialRecord?.traineeName ?? ""
  );
  const [rollNumber, setRollNumber] = useState(
    initialRecord?.rollNumber ?? ""
  );
  const [projectTitle, setProjectTitle] = useState(
    initialRecord?.projectTitle ?? ""
  );
  const [wing, setWing] = useState<ClubWing>(
    initialRecord && CLUB_WINGS.includes(initialRecord.wing as ClubWing)
      ? (initialRecord.wing as ClubWing)
      : CLUB_WINGS[0]
  );
  const [githubUrl, setGithubUrl] = useState(initialRecord?.githubUrl ?? "");
  const [checklist, setChecklist] = useState<CapstoneVerificationChecklist>(
    initialRecord?.checklist ?? {
      schematics: false,
      firmware: false,
      powerBOM: false,
    }
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    const trimmedName = traineeName.trim();
    const trimmedRoll = rollNumber.trim();
    const trimmedTitle = projectTitle.trim();
    const trimmedUrl = githubUrl.trim();

    if (!trimmedName) {
      newErrors.traineeName = "Trainee name is required.";
    }
    if (!trimmedRoll) {
      newErrors.rollNumber = "Roll number is required.";
    }
    if (!trimmedTitle) {
      newErrors.projectTitle = "Project title is required.";
    }
    if (!trimmedUrl) {
      newErrors.githubUrl = "GitHub repository URL is required.";
    } else if (!validateGitHubUrl(trimmedUrl)) {
      newErrors.githubUrl =
        "Must be a valid GitHub repo URL (e.g., https://github.com/organization/project).";
    }

    if (!checklist.schematics || !checklist.firmware || !checklist.powerBOM) {
      newErrors.checklist =
        "All three verification items must be confirmed before capstone submission.";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    onSave({
      traineeName: trimmedName,
      rollNumber: trimmedRoll,
      projectTitle: trimmedTitle,
      wing,
      githubUrl: trimmedUrl,
      checklist,
      submittedAt: new Date().toISOString(),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Trainee Name */}
        <div>
          <label
            htmlFor={`${baseId}-trainee-name`}
            className="block text-xs font-medium text-ink mb-1.5"
          >
            Trainee Name <span className="text-accent">*</span>
          </label>
          <input
            id={`${baseId}-trainee-name`}
            type="text"
            required
            value={traineeName}
            onChange={(e) => setTraineeName(e.target.value)}
            placeholder="e.g. Ragini V S"
            className="w-full px-3 py-2 text-xs rounded-[var(--radius-control)] border border-border bg-bg text-ink placeholder:text-muted/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          />
          {errors.traineeName && (
            <p className="text-[11px] text-accent mt-1">{errors.traineeName}</p>
          )}
        </div>

        {/* Roll Number */}
        <div>
          <label
            htmlFor={`${baseId}-roll-number`}
            className="block text-xs font-medium text-ink mb-1.5"
          >
            Roll Number <span className="text-accent">*</span>
          </label>
          <input
            id={`${baseId}-roll-number`}
            type="text"
            required
            value={rollNumber}
            onChange={(e) => setRollNumber(e.target.value)}
            placeholder="e.g. CB.EN.U4CCE25133"
            className="w-full px-3 py-2 text-xs rounded-[var(--radius-control)] border border-border bg-bg text-ink placeholder:text-muted/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          />
          {errors.rollNumber && (
            <p className="text-[11px] text-accent mt-1">{errors.rollNumber}</p>
          )}
        </div>

        {/* Project Title */}
        <div>
          <label
            htmlFor={`${baseId}-project-title`}
            className="block text-xs font-medium text-ink mb-1.5"
          >
            Project Title <span className="text-accent">*</span>
          </label>
          <input
            id={`${baseId}-project-title`}
            type="text"
            required
            value={projectTitle}
            onChange={(e) => setProjectTitle(e.target.value)}
            placeholder="e.g. Edge ML Acoustic Anomaly Detector"
            className="w-full px-3 py-2 text-xs rounded-[var(--radius-control)] border border-border bg-bg text-ink placeholder:text-muted/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          />
          {errors.projectTitle && (
            <p className="text-[11px] text-accent mt-1">{errors.projectTitle}</p>
          )}
        </div>

        {/* Selected Wing */}
        <div>
          <label
            htmlFor={`${baseId}-wing-select`}
            className="block text-xs font-medium text-ink mb-1.5"
          >
            Selected Wing <span className="text-accent">*</span>
          </label>
          <select
            id={`${baseId}-wing-select`}
            value={wing}
            onChange={(e) => setWing(e.target.value as ClubWing)}
            className="w-full px-3 py-2 text-xs rounded-[var(--radius-control)] border border-border bg-bg text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            {CLUB_WINGS.map((w) => (
              <option key={w} value={w} className="bg-surface text-ink">
                {w}
              </option>
            ))}
          </select>
        </div>

        {/* GitHub Repository URL */}
        <div className="md:col-span-2">
          <label
            htmlFor={`${baseId}-github-url`}
            className="block text-xs font-medium text-ink mb-1.5"
          >
            GitHub Repository URL <span className="text-accent">*</span>
          </label>
          <input
            id={`${baseId}-github-url`}
            type="url"
            required
            value={githubUrl}
            onChange={(e) => setGithubUrl(e.target.value)}
            placeholder="https://github.com/organization/project"
            className="w-full px-3 py-2 text-xs font-mono rounded-[var(--radius-control)] border border-border bg-bg text-ink placeholder:text-muted/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          />
          <p className="text-[11px] text-muted mt-1">
            Must match format: <code>https://github.com/owner/repository</code>
          </p>
          {errors.githubUrl && (
            <p className="text-[11px] text-accent mt-1">{errors.githubUrl}</p>
          )}
        </div>
      </div>

      {/* Capstone Verification Checklist */}
      <fieldset className="border border-border rounded-[var(--radius-panel)] p-4 bg-surface/50">
        <legend className="text-xs font-mono uppercase tracking-wider text-muted px-1">
          Capstone Verification Checklist (Required)
        </legend>
        <p className="text-xs text-muted mb-3">
          Ensure all repository artifacts are present and verifiable before submission.
        </p>

        <div className="space-y-3">
          {/* Schematics */}
          <label
            htmlFor={`${baseId}-check-schematics`}
            className="flex items-start gap-3 text-xs text-ink cursor-pointer select-none"
          >
            <input
              type="checkbox"
              id={`${baseId}-check-schematics`}
              checked={checklist.schematics}
              onChange={(e) =>
                setChecklist((prev) => ({
                  ...prev,
                  schematics: e.target.checked,
                }))
              }
              className="mt-0.5 h-4 w-4 shrink-0 rounded-[var(--radius-control)] border-border bg-bg text-accent accent-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            />
            <span>{CAPSTONE_CHECKLIST_LABELS.schematics}</span>
          </label>

          {/* Firmware */}
          <label
            htmlFor={`${baseId}-check-firmware`}
            className="flex items-start gap-3 text-xs text-ink cursor-pointer select-none"
          >
            <input
              type="checkbox"
              id={`${baseId}-check-firmware`}
              checked={checklist.firmware}
              onChange={(e) =>
                setChecklist((prev) => ({
                  ...prev,
                  firmware: e.target.checked,
                }))
              }
              className="mt-0.5 h-4 w-4 shrink-0 rounded-[var(--radius-control)] border-border bg-bg text-accent accent-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            />
            <span>{CAPSTONE_CHECKLIST_LABELS.firmware}</span>
          </label>

          {/* Power Budget & BOM */}
          <label
            htmlFor={`${baseId}-check-power`}
            className="flex items-start gap-3 text-xs text-ink cursor-pointer select-none"
          >
            <input
              type="checkbox"
              id={`${baseId}-check-power`}
              checked={checklist.powerBOM}
              onChange={(e) =>
                setChecklist((prev) => ({
                  ...prev,
                  powerBOM: e.target.checked,
                }))
              }
              className="mt-0.5 h-4 w-4 shrink-0 rounded-[var(--radius-control)] border-border bg-bg text-accent accent-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            />
            <span>{CAPSTONE_CHECKLIST_LABELS.powerBOM}</span>
          </label>
        </div>

        {errors.checklist && (
          <p className="text-[11px] text-accent mt-3">{errors.checklist}</p>
        )}
      </fieldset>

      {/* Submit button row */}
      <div className="flex flex-wrap items-center gap-4 pt-2">
        <button
          type="submit"
          className="px-5 py-2.5 text-xs font-medium rounded-[var(--radius-control)] bg-accent text-bg hover:opacity-90 cursor-pointer transition-opacity focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
        >
          Submit Capstone for Mentor Evaluation
        </button>

        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-xs font-medium border border-border rounded-[var(--radius-control)] bg-transparent text-muted hover:text-ink cursor-pointer transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            Cancel Edit
          </button>
        )}
      </div>
    </form>
  );
}

/* -------------------------------------------------------------------------- */
/* Main Component                                                             */
/* -------------------------------------------------------------------------- */

export function TraineeProgressDashboard() {
  const baseId = useId();

  // Progress and submission state synchronized with localStorage
  const completedMap = useSyncExternalStore(
    subscribeToStores,
    getProgressSnapshot,
    getServerProgressSnapshot
  );

  const submissionRecord = useSyncExternalStore(
    subscribeToStores,
    getSubmissionSnapshot,
    getServerSubmissionSnapshot
  );

  // Active navigation tab
  const [activeStageId, setActiveStageId] = useState<string>("stage-01");

  // Reset dialog state
  const [isResetDialogOpen, setIsResetDialogOpen] = useState<boolean>(false);
  const resetCancelButtonRef = useRef<HTMLButtonElement | null>(null);

  // Feedback notifications
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // Capstone edit state
  const [isEditingExistingSubmission, setIsEditingExistingSubmission] =
    useState<boolean>(false);

  // Derived progress statistics
  const progress = useMemo(() => {
    return calculateProgress(completedMap);
  }, [completedMap]);

  // Handle milestone toggle
  const handleToggleMilestone = useCallback(
    (milestoneId: string) => {
      const next = {
        ...completedMap,
        [milestoneId]: !completedMap[milestoneId],
      };
      setProgressInStorage(next);
    },
    [completedMap]
  );

  // Keyboard navigation for stage tabs
  const handleTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    let nextIndex = index;
    if (e.key === "ArrowRight") {
      nextIndex = (index + 1) % PROGRAMME_STAGES.length;
    } else if (e.key === "ArrowLeft") {
      nextIndex =
        (index - 1 + PROGRAMME_STAGES.length) % PROGRAMME_STAGES.length;
    } else if (e.key === "Home") {
      nextIndex = 0;
    } else if (e.key === "End") {
      nextIndex = PROGRAMME_STAGES.length - 1;
    } else {
      return;
    }

    e.preventDefault();
    const nextStage = PROGRAMME_STAGES[nextIndex];
    if (nextStage) {
      setActiveStageId(nextStage.id);
      const targetTab = document.getElementById(
        `${baseId}-tab-${nextStage.id}`
      );
      targetTab?.focus();
    }
  };

  // Export Training Record handler
  const handleExportRecord = async () => {
    const markdown = generateMarkdownRecord({
      completedMap,
      submission: submissionRecord,
    });

    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        await navigator.clipboard.writeText(markdown);
        setFeedbackMessage(
          "Training record copied to clipboard as Markdown (.md)."
        );
      } else {
        throw new Error("Clipboard API unavailable");
      }
    } catch {
      // Fallback: file download
      try {
        const blob = new Blob([markdown], { type: "text/markdown;charset=utf-8" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "intel-iot-trainee-record.md";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        setFeedbackMessage("Training record downloaded as Markdown (.md).");
      } catch {
        setFeedbackMessage(
          "Notice: Export completed, but automated clipboard and download were restricted."
        );
      }
    }

    setTimeout(() => {
      setFeedbackMessage(null);
    }, 5000);
  };

  // Reset Progress Handlers
  const handleOpenResetDialog = () => {
    setIsResetDialogOpen(true);
  };

  const handleCancelReset = () => {
    setIsResetDialogOpen(false);
  };

  const handleConfirmReset = () => {
    clearAllProgressInStorage();
    setIsResetDialogOpen(false);
    setIsEditingExistingSubmission(false);
    setFeedbackMessage("All trainee progress and submission records have been reset.");
    setTimeout(() => {
      setFeedbackMessage(null);
    }, 4000);
  };

  // Save Capstone Submission
  const handleSaveCapstoneSubmission = (record: CapstoneSubmissionRecord) => {
    setSubmissionInStorage(record);
    setIsEditingExistingSubmission(false);
    setFeedbackMessage(
      "Capstone Project submitted for mentor evaluation and saved to local storage."
    );
    setTimeout(() => {
      setFeedbackMessage(null);
    }, 6000);
  };

  const activeStage =
    PROGRAMME_STAGES.find((s) => s.id === activeStageId) || PROGRAMME_STAGES[0];
  const activeStageCalc = progress.stages.find(
    (s) => s.stageId === activeStage.id
  );

  return (
    <section
      id="trainee-progress-tracker"
      aria-labelledby={`${baseId}-dashboard-heading`}
      className="mt-16 pt-16 border-t border-border"
    >
      {/* Header section */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-8">
        <div>
          <span className="text-xs uppercase tracking-wider text-muted font-mono block mb-1">
            Curriculum Tracking & Evaluation
          </span>
          <h2
            id={`${baseId}-dashboard-heading`}
            className="font-display text-ink text-[length:var(--text-h2)] leading-tight mb-3"
          >
            Trainee milestone tracker & capstone dashboard
          </h2>
          <p className="text-muted text-[length:var(--text-body)] leading-[var(--leading-body)] max-w-[var(--measure)]">
            Check off technical deliverables across each stage of the syllabus,
            monitor verified competencies, and submit your capstone engineering
            deliverables for mentor sign-off.
          </p>
        </div>

        {/* Global actions: Export & Reset */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={handleExportRecord}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-border rounded-[var(--radius-control)] bg-surface text-ink hover:border-accent cursor-pointer transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            aria-label="Export trainee record as Markdown"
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
            Export Trainee Record (.md)
          </button>

          {(progress.completedMilestones > 0 || submissionRecord !== null) && (
            <button
              type="button"
              onClick={handleOpenResetDialog}
              className="px-3 py-2 text-xs font-medium border border-border rounded-[var(--radius-control)] bg-transparent text-muted hover:text-ink cursor-pointer transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              aria-label="Reset all trainee milestone progress"
            >
              Reset Progress
            </button>
          )}
        </div>
      </div>

      {/* Temporary feedback banner */}
      {feedbackMessage && (
        <div
          role="status"
          aria-live="polite"
          className="p-3.5 mb-6 border border-accent/40 bg-accent-dim/20 rounded-[var(--radius-panel)] text-xs text-ink flex items-center justify-between gap-3"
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
            aria-label="Dismiss message"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Dynamic Overall Progress Gauge */}
      <div className="bg-surface border border-border rounded-[var(--radius-panel)] p-5 mb-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-3">
          <div>
            <span className="text-xs uppercase tracking-wider text-muted font-mono block">
              Syllabus Completion Gauge
            </span>
            <p className="text-sm text-ink font-medium mt-0.5">
              Overall syllabus progress:{" "}
              <span className="text-accent font-semibold">
                {progress.completedMilestones}
              </span>{" "}
              of {progress.totalMilestones} Milestones completed
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span
              className="text-xs font-mono font-medium text-accent border border-accent/40 bg-accent-dim/40 px-2.5 py-1 rounded-[var(--radius-control)]"
              aria-label={`${progress.percentage}% completed (${progress.completedMilestones} of ${progress.totalMilestones} Milestones)`}
            >
              {progress.percentage}% completed ({progress.completedMilestones} of{" "}
              {progress.totalMilestones} Milestones)
            </span>
          </div>
        </div>

        {/* Accessible Progress Bar */}
        <div
          role="progressbar"
          aria-label="Overall syllabus completion percentage"
          aria-valuenow={progress.completedMilestones}
          aria-valuemin={0}
          aria-valuemax={progress.totalMilestones}
          aria-valuetext={`${progress.percentage}% completed (${progress.completedMilestones} of ${progress.totalMilestones} Milestones)`}
          className="w-full bg-bg h-2.5 rounded-full overflow-hidden border border-border/80"
        >
          <div
            className="h-full bg-accent transition-all duration-[var(--dur-base)] ease-[var(--ease-out)] motion-reduce:transition-none"
            style={{ width: `${progress.percentage}%` }}
          />
        </div>
      </div>

      {/* Stage Navigation Tabs with Readiness Badges */}
      <div
        role="tablist"
        aria-label="Programme stages navigation"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6"
      >
        {PROGRAMME_STAGES.map((stage, idx) => {
          const isSelected = activeStageId === stage.id;
          const stageCalc = progress.stages.find((s) => s.stageId === stage.id);
          const status = stageCalc?.status ?? "Pending";
          const percentage = stageCalc?.percentage ?? 0;
          const completed = stageCalc?.completedMilestones ?? 0;
          const total = stageCalc?.totalMilestones ?? stage.milestones.length;

          return (
            <button
              key={stage.id}
              id={`${baseId}-tab-${stage.id}`}
              role="tab"
              type="button"
              aria-selected={isSelected}
              aria-controls={`${baseId}-panel-${stage.id}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => setActiveStageId(stage.id)}
              onKeyDown={(e) => handleTabKeyDown(e, idx)}
              className={[
                "p-4 text-left rounded-[var(--radius-panel)] border transition-all cursor-pointer select-none",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                isSelected
                  ? "bg-surface border-accent shadow-xs"
                  : "bg-surface/40 border-border hover:border-border/80 hover:bg-surface/70",
              ].join(" ")}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <span className="text-xs font-mono text-muted uppercase tracking-wider">
                  Stage 0{stage.number}
                </span>

                {/* Per-stage status badge */}
                {status === "Stage Verified" && (
                  <span
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-accent border border-accent/40 bg-accent-dim/40 px-2 py-0.5 rounded-[var(--radius-control)]"
                    aria-label={`Stage 0${stage.number} status: Stage Verified`}
                  >
                    <svg
                      className="w-3 h-3 text-accent shrink-0"
                      viewBox="0 0 16 16"
                      fill="currentColor"
                      aria-hidden="true"
                    >
                      <path d="M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z" />
                    </svg>
                    Stage Verified
                  </span>
                )}

                {status === "In Progress" && (
                  <span
                    className="text-[11px] font-medium text-accent border border-accent/30 bg-accent-dim/20 px-2 py-0.5 rounded-[var(--radius-control)]"
                    aria-label={`Stage 0${stage.number} status: In Progress (${percentage}%)`}
                  >
                    In Progress
                  </span>
                )}

                {status === "Pending" && (
                  <span
                    className="text-[11px] text-muted border border-border bg-bg px-2 py-0.5 rounded-[var(--radius-control)]"
                    aria-label={`Stage 0${stage.number} status: Pending`}
                  >
                    Pending
                  </span>
                )}
              </div>

              <h3 className="text-sm font-medium text-ink leading-snug mb-2 line-clamp-1">
                {stage.title.replace(/^Stage \d+:\s*/, "")}
              </h3>

              <div className="flex items-center justify-between text-xs text-muted font-mono pt-2 border-t border-border/60">
                <span>
                  {completed}/{total} verified
                </span>
                <span>{percentage}%</span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Stage Panel */}
      <div
        id={`${baseId}-panel-${activeStage.id}`}
        role="tabpanel"
        tabIndex={0}
        aria-labelledby={`${baseId}-tab-${activeStage.id}`}
        className="focus-visible:outline-none"
      >
        <div className="border border-border rounded-[var(--radius-panel)] p-6 bg-surface/30 mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 mb-4 border-b border-border">
            <div>
              <span className="text-xs uppercase tracking-wider text-muted font-mono block">
                {activeStage.curriculumDomain}
              </span>
              <h3 className="font-display text-ink text-xl mt-0.5">
                {activeStage.title}
              </h3>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-muted border border-border px-2.5 py-1 rounded-[var(--radius-control)] bg-surface">
                {activeStageCalc?.completedMilestones} of{" "}
                {activeStage.milestones.length} milestones complete (
                {activeStageCalc?.percentage}%)
              </span>
            </div>
          </div>

          {/* Milestone checklist */}
          <ul
            role="list"
            aria-label={`${activeStage.title} milestones`}
            className="divide-y divide-border/60"
          >
            {activeStage.milestones.map((milestone) => {
              const isChecked = Boolean(completedMap[milestone.id]);
              const inputId = `${baseId}-check-${milestone.id}`;

              return (
                <li key={milestone.id}>
                  <label
                    htmlFor={inputId}
                    className={[
                      "flex items-start gap-4 py-4 px-3 rounded-[var(--radius-control)] cursor-pointer select-none",
                      "transition-colors duration-[var(--dur-fast)]",
                      "hover:bg-accent-dim/20",
                    ].join(" ")}
                  >
                    <input
                      type="checkbox"
                      id={inputId}
                      checked={isChecked}
                      aria-checked={isChecked}
                      onChange={() => handleToggleMilestone(milestone.id)}
                      className="mt-1 h-4 w-4 shrink-0 rounded-[var(--radius-control)] border-border bg-bg text-accent accent-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent cursor-pointer"
                    />

                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <span
                          className={[
                            "text-sm font-medium leading-snug transition-colors",
                            isChecked ? "text-muted line-through" : "text-ink",
                          ].join(" ")}
                        >
                          {milestone.title}
                          <span className="sr-only">
                            {isChecked ? " (completed)" : " (pending)"}
                          </span>
                        </span>

                        {isChecked && (
                          <span
                            className="inline-flex items-center gap-1 text-[10px] text-accent border border-accent/40 bg-accent-dim/30 px-1.5 py-0.5 rounded-[var(--radius-control)] font-medium shrink-0"
                            aria-hidden="true"
                          >
                            <svg
                              className="w-3 h-3 text-accent shrink-0"
                              viewBox="0 0 16 16"
                              fill="currentColor"
                            >
                              <path d="M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z" />
                            </svg>
                            Verified
                          </span>
                        )}
                      </div>

                      <p
                        className={[
                          "text-xs leading-relaxed mt-1 transition-colors",
                          isChecked ? "text-muted/60" : "text-muted",
                        ].join(" ")}
                      >
                        <strong className="text-ink/80 font-medium mr-1">
                          Evaluation requirement:
                        </strong>
                        {milestone.requirement}
                      </p>
                    </div>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>

        {/* Capstone Project Submission Section (Displayed when Stage 4 is active) */}
        {activeStage.id === "stage-04" && (
          <div
            id={`${baseId}-capstone-panel`}
            className="border border-border rounded-[var(--radius-panel)] p-6 bg-surface/40 mb-8"
          >
            <div className="border-b border-border pb-4 mb-6">
              <span className="text-xs uppercase tracking-wider text-muted font-mono block mb-1">
                Stage 04 Final Deliverable
              </span>
              <h3 className="font-display text-ink text-xl">
                Capstone project submission form
              </h3>
              <p className="text-xs text-muted mt-1 leading-relaxed max-w-[var(--measure)]">
                When Stage 4 is reached, submit your verified repository link,
                reproducible schematics, CI firmware build status, and power
                budget for club mentor evaluation.
              </p>
            </div>

            {/* If record already submitted and not in edit mode: display summary */}
            {submissionRecord && !isEditingExistingSubmission ? (
              <div className="space-y-4">
                <div className="p-4 border border-accent/40 bg-accent-dim/20 rounded-[var(--radius-panel)] text-xs text-ink space-y-2">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="font-medium text-accent inline-flex items-center gap-1.5 text-sm">
                      <svg
                        className="w-4 h-4 text-accent shrink-0"
                        viewBox="0 0 16 16"
                        fill="currentColor"
                        aria-hidden="true"
                      >
                        <path d="M13.78 4.22a.75.75 0 0 1 0 1.06l-7.25 7.25a.75.75 0 0 1-1.06 0L2.22 9.28a.751.751 0 0 1 .018-1.042.751.751 0 0 1 1.042-.018L6 10.94l6.72-6.72a.75.75 0 0 1 1.06 0Z" />
                      </svg>
                      Capstone Submitted for Mentor Evaluation
                    </span>
                    <span className="text-muted font-mono">
                      {new Date(submissionRecord.submittedAt).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-muted">
                    <div>
                      <strong className="text-ink">Trainee:</strong>{" "}
                      {submissionRecord.traineeName} ({submissionRecord.rollNumber})
                    </div>
                    <div>
                      <strong className="text-ink">Wing:</strong>{" "}
                      {submissionRecord.wing}
                    </div>
                    <div className="sm:col-span-2">
                      <strong className="text-ink">Project Title:</strong>{" "}
                      {submissionRecord.projectTitle}
                    </div>
                    <div className="sm:col-span-2">
                      <strong className="text-ink">GitHub Repository:</strong>{" "}
                      <a
                        href={submissionRecord.githubUrl}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="text-accent underline hover:text-ink font-mono break-all focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                      >
                        {submissionRecord.githubUrl}
                      </a>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-border/80">
                    <span className="font-medium text-ink block mb-1">
                      Verified Deliverables:
                    </span>
                    <ul className="list-disc pl-4 space-y-1 text-muted">
                      {submissionRecord.checklist.schematics && (
                        <li>{CAPSTONE_CHECKLIST_LABELS.schematics}</li>
                      )}
                      {submissionRecord.checklist.firmware && (
                        <li>{CAPSTONE_CHECKLIST_LABELS.firmware}</li>
                      )}
                      {submissionRecord.checklist.powerBOM && (
                        <li>{CAPSTONE_CHECKLIST_LABELS.powerBOM}</li>
                      )}
                    </ul>
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => setIsEditingExistingSubmission(true)}
                    className="px-4 py-2 text-xs font-medium border border-border rounded-[var(--radius-control)] bg-surface text-ink hover:border-accent cursor-pointer transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                  >
                    Edit Submission Record
                  </button>
                </div>
              </div>
            ) : (
              /* Capstone Submission Form */
              <CapstoneSubmissionForm
                key={submissionRecord?.submittedAt ?? "new"}
                baseId={baseId}
                initialRecord={isEditingExistingSubmission ? submissionRecord : null}
                onSave={handleSaveCapstoneSubmission}
                onCancel={
                  isEditingExistingSubmission
                    ? () => setIsEditingExistingSubmission(false)
                    : undefined
                }
              />
            )}
          </div>
        )}
      </div>

      {/* Reset Confirmation Dialog Modal */}
      {isResetDialogOpen && (
        <div
          role="presentation"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-bg/80 backdrop-blur-xs"
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby={`${baseId}-reset-dialog-title`}
            aria-describedby={`${baseId}-reset-dialog-desc`}
            className="w-full max-w-md bg-surface border border-border rounded-[var(--radius-panel)] p-6 shadow-xl space-y-4"
          >
            <h4
              id={`${baseId}-reset-dialog-title`}
              className="font-display text-ink text-lg"
            >
              Reset trainee milestone progress?
            </h4>
            <p
              id={`${baseId}-reset-dialog-desc`}
              className="text-xs text-muted leading-relaxed"
            >
              This action will reset all your checked milestones across all stages
              and clear your saved capstone project submission record from this
              browser. This action cannot be undone.
            </p>

            <div className="flex items-center justify-end gap-3 pt-3 border-t border-border">
              <button
                ref={resetCancelButtonRef}
                type="button"
                onClick={handleCancelReset}
                className="px-4 py-2 text-xs font-medium border border-border rounded-[var(--radius-control)] bg-transparent text-muted hover:text-ink cursor-pointer transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReset}
                className="px-4 py-2 text-xs font-medium border border-accent/40 rounded-[var(--radius-control)] bg-accent text-bg hover:opacity-90 cursor-pointer transition-opacity focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
              >
                Confirm Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
