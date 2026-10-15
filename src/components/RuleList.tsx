"use client";

import React, { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

export interface RuleItem {
  id: string;
  title: string;
  summary: string;
  status?: string;
  meta?: string;        /* e.g. "Head: Tharun N V" */
  href?: string;
  hrefLabel?: string;
  detail?: string;      /* expanded content, shown on click */
  actionLabel?: string; /* e.g. "View specs" */
  onAction?: (item: RuleItem) => void;
}

interface RuleListProps {
  items: RuleItem[];
  className?: string;
  onItemSelect?: (item: RuleItem) => void;
}

export function RuleList({
  items,
  className = "",
  onItemSelect,
}: RuleListProps) {
  const [openId, setOpenId] = useState<string | null>(null);

  function toggle(id: string) {
    setOpenId((prev) => (prev === id ? null : id));
  }

  return (
    <ul
      role="list"
      className={`divide-y divide-border border-y border-border ${className}`}
    >
      {items.map((item) => {
        const isOpen = openId === item.id;
        const hasDetail = Boolean(item.detail);
        const isClickable = Boolean(onItemSelect) || hasDetail;

        return (
          <li key={item.id} id={item.id} className="group">
            <div
              role={isClickable ? "button" : undefined}
              tabIndex={isClickable ? 0 : undefined}
              aria-expanded={onItemSelect ? undefined : hasDetail ? isOpen : undefined}
              aria-controls={onItemSelect ? undefined : hasDetail ? `detail-${item.id}` : undefined}
              aria-haspopup={onItemSelect ? "dialog" : undefined}
              onClick={
                isClickable
                  ? () => {
                      if (onItemSelect) {
                        onItemSelect(item);
                      } else if (hasDetail) {
                        toggle(item.id);
                      }
                    }
                  : undefined
              }
              onKeyDown={
                isClickable
                  ? (e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        if (onItemSelect) {
                          onItemSelect(item);
                        } else if (hasDetail) {
                          toggle(item.id);
                        }
                      }
                    }
                  : undefined
              }
              className={[
                "flex flex-col sm:flex-row sm:items-baseline gap-x-6 gap-y-1",
                "py-4 px-0",
                isClickable
                  ? "cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-[var(--radius-control)]"
                  : "",
                "transition-colors duration-[var(--dur-fast)]",
                isOpen ? "text-accent" : "",
              ].join(" ")}
            >
              {/* Title column */}
              <span
                className={[
                  "shrink-0 font-medium text-base leading-snug",
                  "transition-colors duration-[var(--dur-fast)]",
                  "group-hover:text-accent",
                  isOpen ? "text-accent" : "text-ink",
                ].join(" ")}
              >
                {item.title}
              </span>

              {/* Summary + meta row */}
              <span className="flex-1 flex flex-wrap items-baseline gap-x-4 gap-y-1">
                <span className="text-muted text-sm leading-snug flex-1 min-w-0">
                  {item.summary}
                </span>
                {item.meta && (
                  <span className="text-muted text-xs leading-snug shrink-0">
                    {item.meta}
                  </span>
                )}
              </span>

              {/* Status + link + action row */}
              <span className="flex items-center gap-x-4 shrink-0">
                {item.status && (
                  <span
                    className="text-xs text-muted border border-border px-2 py-0.5 rounded-[var(--radius-control)]"
                    aria-label={`Status: ${item.status}`}
                  >
                    {item.status}
                  </span>
                )}
                {item.actionLabel && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (item.onAction) {
                        item.onAction(item);
                      } else if (onItemSelect) {
                        onItemSelect(item);
                      }
                    }}
                    className={[
                      "text-xs text-accent underline cursor-pointer",
                      "decoration-1 underline-offset-2",
                      "hover:decoration-2",
                      "transition-all duration-[var(--dur-fast)]",
                      "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-[var(--radius-control)]",
                    ].join(" ")}
                  >
                    {item.actionLabel}
                  </button>
                )}
                {item.href && (
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className={[
                      "text-xs text-accent underline",
                      "decoration-1 underline-offset-2",
                      "hover:decoration-2",
                      "transition-all duration-[var(--dur-fast)]",
                      "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-[var(--radius-control)]",
                    ].join(" ")}
                  >
                    {item.hrefLabel ?? "View"}
                  </a>
                )}
              </span>
            </div>

            {/* Expandable detail panel (used when onItemSelect is not active) */}
            {!onItemSelect && hasDetail && (
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    id={`detail-${item.id}`}
                    key="detail"
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{
                      duration: 0.22,
                      ease: [0.2, 0.7, 0.2, 1],
                    }}
                    className="overflow-hidden"
                  >
                    <p className="pb-4 text-sm text-muted leading-relaxed max-w-[var(--measure)]">
                      {item.detail}
                    </p>
                  </motion.div>
                )}
              </AnimatePresence>
            )}
          </li>
        );
      })}
    </ul>
  );
}
