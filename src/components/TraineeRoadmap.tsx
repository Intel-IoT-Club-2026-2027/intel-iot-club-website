"use client";

import React, { useState, useId } from "react";
import programmeData from "@/content/programme.json";

interface StageData {
  stage: number;
  title: string;
  duration: string;
  topics: string[];
  deliverable: string;
}

const STAGES: StageData[] = programmeData;

export function TraineeRoadmap() {
  const [activeStageIndex, setActiveStageIndex] = useState(0);
  const baseId = useId();

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    let nextIndex = index;
    if (e.key === "ArrowRight") {
      nextIndex = (index + 1) % STAGES.length;
    } else if (e.key === "ArrowLeft") {
      nextIndex = (index - 1 + STAGES.length) % STAGES.length;
    } else if (e.key === "Home") {
      nextIndex = 0;
    } else if (e.key === "End") {
      nextIndex = STAGES.length - 1;
    } else {
      return;
    }

    e.preventDefault();
    setActiveStageIndex(nextIndex);
    const targetTab = document.getElementById(`${baseId}-tab-${nextIndex}`);
    targetTab?.focus();
  };

  const currentStage = STAGES[activeStageIndex];

  return (
    <section aria-labelledby={`${baseId}-heading`} className="mt-16 pt-16 border-t border-border">
      <div className="mb-8">
        <h2
          id={`${baseId}-heading`}
          className="font-display text-ink text-[length:var(--text-h2)] leading-tight mb-3"
        >
          Syllabus & roadmap
        </h2>
        <p className="text-muted text-[length:var(--text-body)] leading-[var(--leading-body)] max-w-[var(--measure)]">
          Progression through technical domains, hands-on tasks, and practical milestones.
        </p>
      </div>

      {/* Accessible Tab List */}
      <div
        role="tablist"
        aria-label="Programme stages"
        className="flex flex-wrap gap-2 border-b border-border pb-4"
      >
        {STAGES.map((s, idx) => {
          const isSelected = activeStageIndex === idx;
          return (
            <button
              key={s.stage}
              id={`${baseId}-tab-${idx}`}
              role="tab"
              type="button"
              aria-selected={isSelected}
              aria-controls={`${baseId}-panel-${idx}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => setActiveStageIndex(idx)}
              onKeyDown={(e) => handleKeyDown(e, idx)}
              className={[
                "px-4 py-2 text-sm font-medium transition-colors cursor-pointer rounded-[var(--radius-control)] select-none",
                "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                isSelected
                  ? "bg-surface text-accent border border-border"
                  : "bg-transparent text-muted hover:text-ink hover:border-border border border-transparent",
              ].join(" ")}
            >
              Stage {s.stage}
            </button>
          );
        })}
      </div>

      {/* Active Tab Panel */}
      <div
        key={currentStage.stage}
        id={`${baseId}-panel-${activeStageIndex}`}
        role="tabpanel"
        tabIndex={0}
        aria-labelledby={`${baseId}-tab-${activeStageIndex}`}
        className="pt-8 focus-visible:outline-none"
      >
        <div className="grid grid-cols-1 md:grid-cols-[16rem_1fr] gap-8">
          {/* Metadata Column */}
          <div className="space-y-6">
            <div>
              <span className="text-xs uppercase tracking-wider text-muted font-mono block mb-1">
                Duration
              </span>
              <p className="text-ink font-medium m-0">{currentStage.duration}</p>
            </div>

            <div>
              <span className="text-xs uppercase tracking-wider text-muted font-mono block mb-1">
                Milestone deliverable
              </span>
              <p className="text-ink text-sm leading-relaxed border-l-2 border-accent pl-3 m-0 bg-surface/50 py-2">
                {currentStage.deliverable}
              </p>
            </div>
          </div>

          {/* Topics & Details Column */}
          <div>
            <h3 className="font-display text-ink text-xl mb-4">
              Stage {currentStage.stage}: {currentStage.title}
            </h3>

            <div className="border border-border rounded-[var(--radius-panel)] p-6 bg-surface/30">
              <span className="text-xs uppercase tracking-wider text-muted font-mono block mb-4">
                Core curriculum & competencies
              </span>
              <ul className="list-none p-0 m-0 space-y-3">
                {currentStage.topics.map((topic) => (
                  <li
                    key={topic}
                    className="flex items-center gap-3 text-muted text-[length:var(--text-body)]"
                  >
                    <span
                      className="inline-block w-1.5 h-1.5 rounded-full bg-accent shrink-0"
                      aria-hidden="true"
                    />
                    <span className="text-ink">{topic}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}