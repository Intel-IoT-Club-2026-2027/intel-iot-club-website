"use client";

import React, { useState, useId, useSyncExternalStore } from "react";
import diagnosticData from "@/content/stage-diagnostics.json";
import programmeData from "@/content/programme.json";

interface DiagnosticOption {
  id: string;
  text: string;
}

interface DiagnosticQuestion {
  id: string;
  stage: number;
  stageTitle: string;
  topic: string;
  question: string;
  options: DiagnosticOption[];
  correctOptionId: string;
  explanation: string;
  commonPitfall: string;
  takeaway: string;
}

interface StoredDiagnostic {
  version: number;
  completedAt: string;
  overallScore: number;
  stageScores: Record<number, number>;
  strongestStage: number;
  focusStage: number;
}

const STORAGE_KEY = "trainee_diagnostic";
const QUESTIONS: DiagnosticQuestion[] = diagnosticData;
const STAGE_NUMBERS = [1, 2, 3, 4] as const;

// Read localStorage synchronously via useSyncExternalStore (SSR-safe, zero effect renders)
function subscribeToStorage(callback: () => void) {
  window.addEventListener("storage", callback);
  return () => window.removeEventListener("storage", callback);
}

function getStoredSnapshot(): string | null {
  try {
    return localStorage.getItem(STORAGE_KEY);
  } catch {
    return null;
  }
}

function getServerSnapshot(): null {
  return null;
}

export function StageDiagnosticQuiz() {
  const baseId = useId();
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [activeStageFilter, setActiveStageFilter] = useState<number>(1);
  const [isSubmitted, setIsSubmitted] = useState<boolean>(false);
  const [storageStatusMessage, setStorageStatusMessage] = useState<string>("");

  const rawStorage = useSyncExternalStore(
    subscribeToStorage,
    getStoredSnapshot,
    getServerSnapshot
  );

  let persistedSummary: StoredDiagnostic | null = null;
  if (rawStorage) {
    try {
      const parsed = JSON.parse(rawStorage);
      if (parsed && typeof parsed.overallScore === "number" && parsed.stageScores) {
        persistedSummary = parsed;
      }
    } catch {
      persistedSummary = null;
    }
  }

  const handleSelectOption = (questionId: string, optionId: string) => {
    if (isSubmitted) return;
    setSelectedAnswers((prev) => ({
      ...prev,
      [questionId]: optionId,
    }));
  };

  const stageQuestions = QUESTIONS.filter((q) => q.stage === activeStageFilter);

  const calculateScores = () => {
    const stageScores: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
    const stageTotals: Record<number, number> = { 1: 0, 2: 0, 3: 0, 4: 0 };
    let totalCorrect = 0;

    QUESTIONS.forEach((q) => {
      stageTotals[q.stage] = (stageTotals[q.stage] || 0) + 1;
      if (selectedAnswers[q.id] === q.correctOptionId) {
        stageScores[q.stage] = (stageScores[q.stage] || 0) + 1;
        totalCorrect += 1;
      }
    });

    const stagePercentages: Record<number, number> = {};
    STAGE_NUMBERS.forEach((s) => {
      const total = stageTotals[s] || 0;
      stagePercentages[s] = total > 0 ? Math.round((stageScores[s] / total) * 100) : 0;
    });

    const overallPercentage =
      QUESTIONS.length > 0 ? Math.round((totalCorrect / QUESTIONS.length) * 100) : 0;

    let strongestStage = 1;
    let focusStage = 1;
    let maxScore = -1;
    let minScore = 101;

    STAGE_NUMBERS.forEach((s) => {
      const score = stagePercentages[s];
      if (score > maxScore) {
        maxScore = score;
        strongestStage = s;
      }
      if (score < minScore) {
        minScore = score;
        focusStage = s;
      }
    });

    return {
      overallPercentage,
      stagePercentages,
      strongestStage,
      focusStage,
      totalCorrect,
    };
  };

  const scores = calculateScores();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitted(true);

    const summaryPayload: StoredDiagnostic = {
      version: 1,
      completedAt: new Date().toISOString(),
      overallScore: scores.overallPercentage,
      stageScores: scores.stagePercentages,
      strongestStage: scores.strongestStage,
      focusStage: scores.focusStage,
    };

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(summaryPayload));
      setStorageStatusMessage("Result saved locally.");
    } catch {
      setStorageStatusMessage("Notice: Local storage unavailable; result not saved across sessions.");
    }

    const heading = document.getElementById(`${baseId}-results-heading`);
    heading?.scrollIntoView({ behavior: "smooth" });
  };

  const handleRetake = () => {
    setSelectedAnswers({});
    setIsSubmitted(false);
    setStorageStatusMessage("");
    setActiveStageFilter(1);
    const top = document.getElementById(`${baseId}-heading`);
    top?.scrollIntoView({ behavior: "smooth" });
  };

  const handlePrint = () => {
    window.print();
  };

  const totalAnswered = Object.keys(selectedAnswers).length;
  const focusStageInfo = programmeData.find((p) => p.stage === scores.focusStage);
  const strongestStageInfo = programmeData.find((p) => p.stage === scores.strongestStage);

  return (
    <section
      id="readiness-quiz"
      aria-labelledby={`${baseId}-heading`}
      className="mt-16 pt-16 border-t border-border"
    >
      <div className="mb-8">
        <h2
          id={`${baseId}-heading`}
          className="font-display text-ink text-[length:var(--text-h2)] leading-tight mb-3"
        >
          Stage diagnostic & readiness evaluation
        </h2>
        <p className="text-muted text-[length:var(--text-body)] leading-[var(--leading-body)] max-w-[var(--measure)]">
          Assess your conceptual knowledge and firmware debugging readiness across all four stages.
          Evaluates register operations, bus integrity, RTOS concurrency, and system deployment.
        </p>

        {persistedSummary && !isSubmitted && (
          <div className="mt-4 p-4 border border-border rounded-[var(--radius-panel)] bg-surface text-sm flex flex-wrap items-center justify-between gap-4">
            <div>
              <span className="text-ink font-medium">Previous diagnostic result:</span>{" "}
              <span className="text-accent font-semibold">{persistedSummary.overallScore}% overall</span>{" "}
              <span className="text-muted">
                ({new Date(persistedSummary.completedAt).toLocaleDateString()})
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsSubmitted(true)}
              className="text-xs text-accent underline cursor-pointer hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            >
              View previous summary
            </button>
          </div>
        )}
      </div>

      {isSubmitted ? (
        <div className="space-y-8">
          <div
            id={`${baseId}-results-heading`}
            tabIndex={-1}
            className="border border-border rounded-[var(--radius-panel)] p-6 bg-surface/40 print:bg-transparent print:border-black"
          >
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-6 mb-6">
              <div>
                <span className="text-xs uppercase tracking-wider text-muted font-mono block mb-1">
                  Readiness scorecard
                </span>
                <h3 className="font-display text-ink text-2xl">
                  Diagnostic score: {scores.overallPercentage}%
                </h3>
                <p className="text-xs text-muted mt-1">
                  Completed: {new Date().toLocaleString()} / {scores.totalCorrect} of {QUESTIONS.length} questions correct
                </p>
                {storageStatusMessage && (
                  <p className="text-xs text-muted mt-1 print:hidden">{storageStatusMessage}</p>
                )}
              </div>

              <div className="flex items-center gap-3 print:hidden">
                <button
                  type="button"
                  onClick={handlePrint}
                  className="px-4 py-2 text-sm font-medium border border-border rounded-[var(--radius-control)] bg-surface text-ink hover:border-accent cursor-pointer transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                >
                  Print / export readiness summary
                </button>
                <button
                  type="button"
                  onClick={handleRetake}
                  className="px-4 py-2 text-sm font-medium border border-border rounded-[var(--radius-control)] bg-transparent text-muted hover:text-ink cursor-pointer transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                >
                  Retake diagnostic
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
              {STAGE_NUMBERS.map((stageNum) => {
                const score = scores.stagePercentages[stageNum];
                return (
                  <div
                    key={stageNum}
                    className="border border-border rounded-[var(--radius-panel)] p-4 bg-surface"
                  >
                    <span className="text-xs text-muted font-mono block mb-1">Stage {stageNum}</span>
                    <span className="font-display text-ink text-2xl block mb-2">{score}%</span>
                    <div className="w-full bg-border h-1.5 rounded-full overflow-hidden">
                      <div
                        className="bg-accent h-full transition-all duration-300"
                        style={{ width: `${score}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="border border-border rounded-[var(--radius-panel)] p-6 bg-surface mb-6">
              <h4 className="font-display text-ink text-lg mb-3">Action plan & roadmap alignment</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
                <div>
                  <span className="text-xs uppercase tracking-wider text-muted font-mono block mb-1">
                    Strongest domain
                  </span>
                  <p className="text-ink font-medium mb-1">
                    Stage {scores.strongestStage}: {strongestStageInfo?.title || "Foundations"}
                  </p>
                  <p className="text-muted leading-relaxed">
                    Demonstrates solid grasp of the core concepts in this section. You are ready to mentor peers and tackle deliverable milestones:{" "}
                    <span className="text-ink font-medium">{strongestStageInfo?.deliverable}</span>.
                  </p>
                </div>
                <div>
                  <span className="text-xs uppercase tracking-wider text-muted font-mono block mb-1">
                    Primary focus area
                  </span>
                  <p className="text-ink font-medium mb-1">
                    Stage {scores.focusStage}: {focusStageInfo?.title || "Advanced"}
                  </p>
                  <p className="text-muted leading-relaxed">
                    Focus revision on topics in this stage before starting the milestone:{" "}
                    <span className="text-ink font-medium">{focusStageInfo?.deliverable}</span>. Review the detailed explanations below.
                  </p>
                </div>
              </div>
              <p className="text-xs text-muted border-t border-border pt-4 mt-4">
                <em>Engineering Note:</em> This diagnostic estimates conceptual and debugging fundamentals. Hands-on firmware execution, lab validation, and practical hardware builds remain the definitive measures of club readiness.
              </p>
            </div>
          </div>

          <div className="space-y-6">
            <h3 className="font-display text-ink text-xl">Detailed technical review</h3>
            <div className="space-y-6">
              {QUESTIONS.map((q, idx) => {
                const userSelected = selectedAnswers[q.id];
                const isCorrect = userSelected === q.correctOptionId;
                return (
                  <div
                    key={q.id}
                    className="border border-border rounded-[var(--radius-panel)] p-6 bg-surface/30 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                      <span className="text-xs font-mono text-muted">
                        Question {idx + 1} / Stage {q.stage} / {q.topic}
                      </span>
                      <span
                        className={[
                          "text-xs px-2 py-0.5 rounded-[var(--radius-control)] font-medium",
                          isCorrect
                            ? "bg-accent/10 text-accent border border-accent/30"
                            : "bg-surface text-muted border border-border",
                        ].join(" ")}
                      >
                        {isCorrect ? "Correct" : userSelected ? "Incorrect" : "Unanswered"}
                      </span>
                    </div>

                    <p className="text-ink font-medium text-sm leading-relaxed">{q.question}</p>

                    <div className="space-y-2">
                      {q.options.map((opt) => {
                        const isChosen = userSelected === opt.id;
                        const isTarget = q.correctOptionId === opt.id;
                        return (
                          <div
                            key={opt.id}
                            className={[
                              "p-3 rounded-[var(--radius-control)] text-xs border transition-colors",
                              isTarget
                                ? "border-accent bg-accent/5 text-ink font-medium"
                                : isChosen
                                ? "border-border bg-surface text-muted line-through"
                                : "border-border/40 text-muted bg-transparent",
                            ].join(" ")}
                          >
                            <span className="font-mono mr-2">[{opt.id}]</span>
                            {opt.text}
                            {isTarget && (
                              <span className="ml-2 text-accent font-semibold">(Correct answer)</span>
                            )}
                            {isChosen && !isTarget && (
                              <span className="ml-2 text-muted">(Your choice)</span>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    <div className="space-y-2 pt-2 border-t border-border text-xs">
                      <p className="text-ink leading-relaxed">
                        <strong className="text-accent">Explanation:</strong> {q.explanation}
                      </p>
                      <p className="text-muted leading-relaxed">
                        <strong className="text-ink">Common firmware pitfall:</strong> {q.commonPitfall}
                      </p>
                      <p className="text-muted leading-relaxed">
                        <strong className="text-ink">Key takeaway:</strong> {q.takeaway}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
            <div
              role="tablist"
              aria-label="Diagnostic stages"
              className="flex flex-wrap gap-2"
            >
              {STAGE_NUMBERS.map((s) => (
                <button
                  key={s}
                  type="button"
                  role="tab"
                  aria-selected={activeStageFilter === s}
                  onClick={() => setActiveStageFilter(s)}
                  className={[
                    "px-4 py-2 text-xs font-medium rounded-[var(--radius-control)] cursor-pointer transition-colors border",
                    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent",
                    activeStageFilter === s
                      ? "bg-surface text-accent border-border"
                      : "bg-transparent text-muted hover:text-ink border-transparent",
                  ].join(" ")}
                >
                  Stage {s} Questions
                </button>
              ))}
            </div>

            <div className="text-xs font-mono text-muted">
              Answered: {totalAnswered} / {QUESTIONS.length}
            </div>
          </div>

          <div className="space-y-6">
            {stageQuestions.map((q, idx) => (
              <fieldset
                key={q.id}
                className="border border-border rounded-[var(--radius-panel)] p-6 bg-surface/20"
              >
                <legend className="text-xs font-mono text-muted px-2 uppercase tracking-wider">
                  Stage {q.stage} / Question {idx + 1} ({q.topic})
                </legend>
                <p className="text-ink text-sm font-medium mb-4 leading-relaxed mt-2">
                  {q.question}
                </p>

                <div className="space-y-2">
                  {q.options.map((opt) => {
                    const isChecked = selectedAnswers[q.id] === opt.id;
                    const inputId = `${baseId}-${q.id}-${opt.id}`;
                    return (
                      <label
                        key={opt.id}
                        htmlFor={inputId}
                        className={[
                          "flex items-start gap-3 p-3 rounded-[var(--radius-control)] border text-xs cursor-pointer transition-colors",
                          "focus-within:outline focus-within:outline-2 focus-within:outline-accent",
                          isChecked
                            ? "border-accent bg-surface text-ink font-medium"
                            : "border-border text-muted hover:text-ink hover:border-border",
                        ].join(" ")}
                      >
                        <input
                          id={inputId}
                          type="radio"
                          name={`question-${q.id}`}
                          value={opt.id}
                          checked={isChecked}
                          onChange={() => handleSelectOption(q.id, opt.id)}
                          className="mt-0.5 accent-accent"
                        />
                        <span className="leading-relaxed">
                          <span className="font-mono mr-1">[{opt.id}]</span>
                          {opt.text}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 pt-6 border-t border-border">
            <div className="flex gap-2">
              {activeStageFilter > 1 && (
                <button
                  type="button"
                  onClick={() => setActiveStageFilter((prev) => prev - 1)}
                  className="px-4 py-2 text-xs font-medium border border-border rounded-[var(--radius-control)] text-muted hover:text-ink cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                >
                  ← Stage {activeStageFilter - 1}
                </button>
              )}
              {activeStageFilter < 4 && (
                <button
                  type="button"
                  onClick={() => setActiveStageFilter((prev) => prev + 1)}
                  className="px-4 py-2 text-xs font-medium border border-border rounded-[var(--radius-control)] text-muted hover:text-ink cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
                >
                  Stage {activeStageFilter + 1} →
                </button>
              )}
            </div>

            <button
              type="submit"
              className="px-6 py-2.5 text-sm font-medium rounded-[var(--radius-control)] bg-accent text-bg hover:opacity-90 cursor-pointer transition-opacity focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
            >
              Submit & evaluate readiness ({totalAnswered}/{QUESTIONS.length} answered)
            </button>
          </div>
        </form>
      )}
    </section>
  );
}