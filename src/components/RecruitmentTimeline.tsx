"use client";

import React from "react";
import { Button } from "@/src/components/Button";

interface Stage {
  number: string;
  title: string;
  description: string;
}

const STAGES: Stage[] = [
  {
    number: "01",
    title: "Stage 1 — Application Submission",
    description:
      "An online questionnaire detailing technical interests, previous projects, or problem-solving experience.",
  },
  {
    number: "02",
    title: "Stage 2 — Technical Screening & Workshop",
    description:
      "A hands-on mini task or guided session evaluating problem-solving drive.",
  },
  {
    number: "03",
    title: "Stage 3 — Cohort Induction",
    description:
      "Matched into one of the three specialist wings (AI & Software, Physical AI, PR) as a Stage 1 Trainee.",
  },
];

const ELIGIBILITY_POINTS = [
  "Open to all branches and years at Amrita Vishwa Vidyapeetham, Coimbatore.",
  "No prior hardware experience required for Stage 1.",
  "Estimated weekly commitment: 4–6 hours.",
];

export function RecruitmentTimeline() {
  return (
    <section aria-labelledby="timeline-heading" className="w-full">
      <div className="border-t border-border pt-12 pb-16">
        <h2
          id="timeline-heading"
          className="font-display text-ink text-[length:var(--text-h2)] leading-tight mb-8"
        >
          Recruitment journey
        </h2>

        {/* Timeline Stages */}
        <ol className="list-none p-0 m-0 border-t border-border">
          {STAGES.map((stage) => (
            <li
              key={stage.number}
              className="grid grid-cols-1 md:grid-cols-[12rem_1fr] gap-2 md:gap-8 py-8 border-b border-border"
            >
              <div className="flex items-baseline gap-3">
                <span className="text-accent font-mono text-sm">
                  {stage.number}
                </span>
                <span className="font-medium text-ink text-[length:var(--text-body)]">
                  {stage.title}
                </span>
              </div>
              <p className="text-muted text-[length:var(--text-body)] leading-[var(--leading-body)] m-0">
                {stage.description}
              </p>
            </li>
          ))}
        </ol>

        {/* Eligibility Highlights */}
        <div className="mt-14 pt-10 border-t border-border">
          <div className="grid grid-cols-1 md:grid-cols-[12rem_1fr] gap-6 md:gap-8">
            <h3 className="font-display text-ink text-lg m-0">
              Eligibility & details
            </h3>
            <ul className="list-none p-0 m-0 space-y-4">
              {ELIGIBILITY_POINTS.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-3 text-muted text-[length:var(--text-body)] leading-[var(--leading-body)]"
                >
                  <span
                    className="inline-block w-1.5 h-1.5 rounded-full bg-accent mt-2 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Action Button */}
        <div className="mt-12 flex items-center">
          <Button href="/contact" variant="primary">
            Apply now
          </Button>
        </div>
      </div>
    </section>
  );
}