"use client";

import React, { useState } from "react";
import { DisclosurePanel } from "./DisclosurePanel";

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
  revealRows?: boolean;
}

export function RuleList({
  items,
  className = "",
  onItemSelect,
  revealRows = false,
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
          <li key={item.id} id={item.id} className="group" data-scroll-reveal={revealRows ? "project" : undefined}>
            <div
              className={[
                "flex flex-col sm:flex-row sm:items-baseline gap-x-6 gap-y-1",
                "py-4 px-0",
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
                {isClickable ? (
                  <button
                    type="button"
                    aria-expanded={hasDetail ? isOpen : undefined}
                    aria-controls={hasDetail ? `detail-${item.id}` : undefined}
                    aria-haspopup={onItemSelect && !hasDetail ? "dialog" : undefined}
                    onClick={() => {
                      if (hasDetail) {
                        toggle(item.id);
                      } else if (onItemSelect) {
                        onItemSelect(item);
                      }
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        if (hasDetail) {
                          toggle(item.id);
                        } else if (onItemSelect) {
                          onItemSelect(item);
                        }
                      }
                    }}
                    className="text-left cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-[var(--radius-control)]"
                  >
                    {item.title}
                  </button>
                ) : (
                  item.title
                )}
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

            {/* Expandable detail panel */}
            {hasDetail && (
              <DisclosurePanel id={`detail-${item.id}`} open={isOpen}>
                <div className="mt-2 mb-3 p-4 rounded-[var(--radius-sm)] border border-[var(--border)] border-l-2 border-l-[var(--accent)] bg-[var(--bg-page)]/80 shadow-xs">
                  <p className="text-sm text-[var(--text-secondary)] leading-relaxed max-w-[var(--measure)]">
                    {item.detail}
                  </p>
                </div>
              </DisclosurePanel>
            )}
          </li>
        );
      })}
    </ul>
  );
}
