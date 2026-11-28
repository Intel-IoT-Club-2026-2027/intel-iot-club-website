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
      <div className="pb-12">
        <h2
          id="timeline-heading"
          className="font-[var(--font-heading)] font-bold text-[36px] leading-[44px] tracking-[-0.01em] text-[var(--text-primary)] mb-2"
        >
          Recruitment journey
        </h2>
        <span
          className="block w-10 h-[2px] bg-[var(--accent)] mb-8"
          aria-hidden="true"
        />

        {/* Timeline Stages */}
        <ol className="list-none p-0 m-0 space-y-4">
          {STAGES.map((stage) => (
            <li
              key={stage.number}
              className="grid grid-cols-1 md:grid-cols-[auto_1fr] items-start gap-4 md:gap-8 p-6 bg-[var(--bg-card)] border border-[var(--border)] rounded-[var(--radius-md)] shadow-[var(--shadow-card)]"
            >
              <span className="font-[var(--font-heading)] font-extrabold text-[40px] leading-none text-[var(--accent)] select-none">
                {stage.number}
              </span>
              <div>
                <h3 className="font-[var(--font-heading)] font-semibold text-[18px] leading-[28px] text-[var(--text-primary)] mb-1.5">
                  {stage.title}
                </h3>
                <p className="text-[var(--text-secondary)] text-[16px] leading-[24px] m-0">
                  {stage.description}
                </p>
              </div>
            </li>
          ))}
        </ol>

        {/* Eligibility Highlights */}
        <div className="mt-12 p-6 bg-[var(--bg-card)] border border-[var(--border)] rounded-[var(--radius-md)] shadow-[var(--shadow-card)]">
          <div className="grid grid-cols-1 md:grid-cols-[14rem_1fr] gap-6 md:gap-8">
            <h3 className="font-[var(--font-heading)] font-semibold text-[18px] leading-[28px] text-[var(--text-primary)] m-0">
              Eligibility & details
            </h3>
            <ul className="list-none p-0 m-0 space-y-3">
              {ELIGIBILITY_POINTS.map((point) => (
                <li
                  key={point}
                  className="flex items-start gap-3 text-[var(--text-secondary)] text-[16px] leading-[24px]"
                >
                  <span
                    className="inline-block w-2 h-2 rounded-full bg-[var(--accent)] mt-2 shrink-0"
                    aria-hidden="true"
                  />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Action Button */}
        <div className="mt-10 flex items-center">
          <Button
            href="/contact"
            variant="primary"
            className="bg-[var(--accent)] hover:bg-[var(--accent-hover)] border-[var(--accent)] !text-white px-6 py-3 rounded-[var(--radius-sm)] shadow-[var(--shadow-card)]"
          >
            Apply now
          </Button>
        </div>
      </div>
    </section>
  );
}
