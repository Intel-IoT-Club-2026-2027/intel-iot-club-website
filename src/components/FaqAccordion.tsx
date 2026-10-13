"use client";

import React, { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: "eligibility",
    question: "Who is eligible to join?",
    answer:
      "Students from all engineering years and departments at Amrita Coimbatore are eligible to apply, provided they have a drive to build.",
  },
  {
    id: "experience",
    question: "Do I need prior hardware or IoT experience?",
    answer: "No prerequisite experience is required for Stage 1 Fundamentals.",
  },
  {
    id: "commitment",
    question: "What is the weekly time commitment?",
    answer: "Roughly 4–6 hours per week for projects and workshops.",
  },
  {
    id: "process",
    question: "How does the recruitment process work?",
    answer:
      "The application form is reviewed, followed by a brief technical discussion and/or induction.",
  },
];

interface FaqAccordionProps {
  className?: string;
  items?: FaqItem[];
}

export function FaqAccordion({
  className = "",
  items = FAQ_ITEMS,
}: FaqAccordionProps) {
  const [openIds, setOpenIds] = useState<Set<string>>(new Set());
  const shouldReduceMotion = useReducedMotion();

  const toggle = (id: string) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  return (
    <div
      className={`divide-y divide-border border-y border-border ${className}`}
    >
      {items.map((item) => {
        const isOpen = openIds.has(item.id);
        const panelId = `faq-panel-${item.id}`;
        const triggerId = `faq-trigger-${item.id}`;

        return (
          <div key={item.id} className="py-2">
            <h3>
              <button
                type="button"
                id={triggerId}
                aria-expanded={isOpen}
                aria-controls={panelId}
                onClick={() => toggle(item.id)}
                className="group flex w-full items-center justify-between py-4 text-left font-medium text-ink transition-colors duration-[var(--dur-fast)] hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-background"
              >
                <span className="text-[length:var(--text-body)] font-semibold">
                  {item.question}
                </span>
                <span
                  aria-hidden="true"
                  className="ml-4 shrink-0 text-muted transition-transform duration-[var(--dur-fast)] group-hover:text-accent"
                  style={{
                    transform: isOpen ? "rotate(45deg)" : "rotate(0deg)",
                  }}
                >
                  +
                </span>
              </button>
            </h3>

            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={panelId}
                  role="region"
                  aria-labelledby={triggerId}
                  initial={
                    shouldReduceMotion
                      ? { opacity: 0 }
                      : { height: 0, opacity: 0 }
                  }
                  animate={
                    shouldReduceMotion
                      ? { opacity: 1 }
                      : { height: "auto", opacity: 1 }
                  }
                  exit={
                    shouldReduceMotion
                      ? { opacity: 0 }
                      : { height: 0, opacity: 0 }
                  }
                  transition={
                    shouldReduceMotion
                      ? { duration: 0 }
                      : {
                          ease: [0.2, 0.7, 0.2, 1],
                          duration: 0.3,
                        }
                  }
                  className="overflow-hidden"
                >
                  <p className="pb-4 pt-1 text-[length:var(--text-body)] leading-[var(--leading-body)] text-muted">
                    {item.answer}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}