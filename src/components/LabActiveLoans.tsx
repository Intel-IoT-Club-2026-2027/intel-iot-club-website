"use client";

import { useMemo } from "react";
import type { LabLoanRecord } from "./LabLoanModal";

interface LabActiveLoansProps {
  loans: LabLoanRecord[];
  onMarkReturned: (loanId: string) => void;
  onClearReturned?: () => void;
  onOpenNewLoanModal: () => void;
}

export function LabActiveLoans({
  loans,
  onMarkReturned,
  onClearReturned,
  onOpenNewLoanModal,
}: LabActiveLoansProps) {
  const activeCount = useMemo(() => {
    return loans.filter((l) => l.status === "Active Loan" || l.status === "Pending Approval").length;
  }, [loans]);

  const returnedCount = useMemo(() => {
    return loans.filter((l) => l.status === "Returned").length;
  }, [loans]);

  // Calculate days remaining or overdue
  const getDueStatus = (expectedReturnDate: string, status: string) => {
    if (status === "Returned") {
      return { label: "Returned & Released", isOverdue: false, isDueSoon: false };
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const returnDate = new Date(expectedReturnDate);
    returnDate.setHours(0, 0, 0, 0);

    const diffTime = returnDate.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return {
        label: `Overdue by ${Math.abs(diffDays)} day${Math.abs(diffDays) === 1 ? "" : "s"}`,
        isOverdue: true,
        isDueSoon: true,
      };
    } else if (diffDays === 0) {
      return { label: "Due Today", isOverdue: false, isDueSoon: true };
    } else if (diffDays === 1) {
      return { label: "Due Tomorrow (1 day left)", isOverdue: false, isDueSoon: true };
    } else {
      return { label: `${diffDays} days remaining`, isOverdue: false, isDueSoon: false };
    }
  };

  return (
    <section
      aria-label="My active lab equipment loans"
      className="p-6 sm:p-8 bg-surface border border-border rounded-[var(--radius-panel)] mb-12"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-border">
        <div>
          <div className="flex items-center gap-2 mb-1.5">
            <span className="font-mono text-xs text-accent">04.3 telemetry</span>
            <span className="font-mono text-xs text-muted">/ local checkout queue</span>
          </div>
          <div className="flex items-center gap-3">
            <h2 className="font-display text-2xl text-ink">
              My active lab loans
            </h2>
            <span className="font-mono text-xs px-2 py-0.5 rounded-[var(--radius-control)] bg-surface text-accent border border-accent">
              {activeCount} active
            </span>
          </div>
          <p className="text-xs font-mono text-muted mt-1">
            Persisted in your local browser storage. Track checked-out hardware, return deadlines, and release items when returned to the bench.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {returnedCount > 0 && onClearReturned && (
            <button
              type="button"
              onClick={onClearReturned}
              className="px-3 py-1.5 text-xs font-mono text-muted hover:text-ink border border-border hover:border-muted rounded-[var(--radius-control)] transition-colors duration-[var(--dur-fast)]"
            >
              Clear returned ({returnedCount})
            </button>
          )}

          <button
            type="button"
            onClick={onOpenNewLoanModal}
            className="px-3 py-1.5 text-xs font-mono text-ink bg-bg border border-border hover:border-accent rounded-[var(--radius-control)] transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            + New loan request
          </button>
        </div>
      </div>

      {/* Loans List or Empty State */}
      <div className="mt-6">
        {loans.length === 0 ? (
          <div className="p-8 border border-dashed border-border rounded-[var(--radius-control)] bg-bg/40 text-center">
            <p className="font-mono text-xs text-muted mb-3">
              No active equipment loans recorded in this session. Configure a Starter Kit or select equipment from the workbench inventory to submit a checkout request.
            </p>
            <button
              type="button"
              onClick={onOpenNewLoanModal}
              className="text-xs font-mono text-accent hover:underline underline-offset-4 cursor-pointer"
            >
              Create your first loan request
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {loans.map((loan) => {
              const dueInfo = getDueStatus(loan.expectedReturnDate, loan.status);
              const isReturned = loan.status === "Returned";
              const isPending = loan.status === "Pending Approval";

              return (
                <article
                  key={loan.id}
                  className={[
                    "p-5 rounded-[var(--radius-control)] border transition-all duration-[var(--dur-fast)] flex flex-col justify-between",
                    isReturned
                      ? "bg-bg/40 border-border/70 opacity-70"
                      : "bg-bg border-border hover:border-accent/50",
                  ].join(" ")}
                >
                  <div>
                    {/* Status & Deadline Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <div className="flex items-center gap-2">
                        <span
                          className={[
                            "inline-flex items-center gap-1.5 text-xs font-mono px-2 py-0.5 rounded-[var(--radius-control)] border",
                            isReturned
                              ? "bg-surface text-muted border-border"
                              : isPending
                              ? "bg-surface text-ink border-border"
                              : "bg-surface text-accent border-accent",
                          ].join(" ")}
                        >
                          <span
                            className={[
                              "w-1.5 h-1.5 rounded-full",
                              isReturned ? "bg-muted" : "bg-accent",
                            ].join(" ")}
                            aria-hidden="true"
                          />
                          <span>{loan.status}</span>
                        </span>

                        <span className="text-xs font-mono text-muted">
                          {loan.wing}
                        </span>
                      </div>

                      <span
                        className={[
                          "text-xs font-mono px-2 py-0.5 rounded-[var(--radius-control)] border",
                          dueInfo.isOverdue
                            ? "border-accent text-accent bg-surface"
                            : "border-border text-muted bg-surface",
                        ].join(" ")}
                      >
                        {dueInfo.label}
                      </span>
                    </div>

                    {/* Project Title */}
                    <h3 className="font-display text-lg text-ink mb-1.5">
                      {loan.projectTitle}
                    </h3>

                    {/* Member Attribution */}
                    <div className="flex items-center gap-2 text-xs font-mono text-muted mb-3">
                      <span>{loan.fullName}</span>
                      <span className="text-border">/</span>
                      <span className="text-ink">{loan.rollNumber}</span>
                    </div>

                    {/* Equipment Items List */}
                    <div className="p-3 bg-surface border border-border rounded-[var(--radius-control)] mb-3">
                      <span className="block font-mono text-xs text-muted mb-1.5">
                        Items on loan ({loan.itemNames.length})
                      </span>
                      <ul className="space-y-1">
                        {loan.itemNames.map((name, i) => (
                          <li
                            key={i}
                            className="text-xs font-mono text-ink flex items-center gap-2"
                          >
                            <span className="w-1 h-1 rounded-full bg-accent" aria-hidden="true" />
                            <span className="truncate">{name}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Technical Justification */}
                    <p className="text-xs font-mono text-muted line-clamp-2 mb-4 italic">
                      &ldquo;{loan.justification}&rdquo;
                    </p>
                  </div>

                  {/* Footer & Action */}
                  <div className="pt-3 border-t border-border flex items-center justify-between gap-2 text-[11px] font-mono text-muted">
                    <span>
                      Requested: {new Date(loan.requestDate).toLocaleDateString()}
                    </span>

                    {!isReturned ? (
                      <button
                        type="button"
                        onClick={() => onMarkReturned(loan.id)}
                        className="px-3 py-1 text-xs font-mono text-ink bg-surface border border-border hover:border-accent hover:text-accent rounded-[var(--radius-control)] transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent cursor-pointer"
                      >
                        Mark Item as Returned
                      </button>
                    ) : (
                      <span className="text-accent text-xs">
                        Returned &amp; closed
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
}
