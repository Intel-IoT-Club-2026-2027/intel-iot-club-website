import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import teamData from "@/content/team.json";
import { Breadcrumbs } from "@/src/components/Breadcrumbs";

export const metadata: Metadata = {
  title: "Team",
  description:
    "The executive leads and wing heads of Intel IoT Club at Amrita Vishwa Vidyapeetham, Coimbatore.",
};

export interface TeamMember {
  id: string;
  name: string;
  role: string;
  summary: string;
  description?: string;
  focus: string;
  github?: string | null;
  confirmed: boolean;
  status: string;
}

const team = teamData as TeamMember[];

export default function TeamPage() {
  return (
    <>
      <Header />
      <main id="main">
        {/* Page Hero */}
        <section
          aria-label="Team introduction"
          className="mx-auto px-6 pt-16 pb-12 max-w-[var(--container-max)]"
        >
          <Breadcrumbs />
          <div className="flex items-center gap-2 mb-3">
            <span className="font-mono text-xs text-accent">04 leadership positions</span>
            <span className="font-mono text-xs text-muted">/ club direction</span>
          </div>

          <h1 className="font-display text-ink leading-tight mb-4 text-[length:var(--text-h1)]">
            Team
          </h1>

          <p className="text-muted text-[length:var(--text-body)] leading-[var(--leading-body)] max-w-[var(--measure)] font-body">
            The executive leads and wing heads guiding technical direction, engineering standards,
            and external initiatives across the club at Amrita Vishwa Vidyapeetham, Coimbatore.
          </p>
        </section>

        {/* Leadership Profiles Asymmetric Grid */}
        <section
          aria-label="Leadership profiles"
          className="mx-auto px-6 pb-24 max-w-[var(--container-max)]"
        >
          <div className="divide-y divide-border border-y border-border">
            {team.map((member, index) => {
              const indexFormatted = String(index + 1).padStart(2, "0");

              return (
                <article
                  key={member.id}
                  id={member.id}
                  className="py-12 lg:py-16 first:pt-10 last:pb-16"
                >
                  <div className="flex flex-col lg:flex-row gap-x-14 gap-y-8">
                    {/* Asymmetric label & identity column (24ch) */}
                    <div className="w-full lg:w-[var(--label-col)] shrink-0 flex flex-col justify-between gap-6">
                      <div>
                        <div className="flex items-center gap-2 mb-3">
                          <span className="font-mono text-xs text-accent">
                            {indexFormatted}
                          </span>
                          <span className="font-mono text-xs text-muted">
                            / {member.confirmed ? "confirmed" : "pending"}
                          </span>
                        </div>

                        <h2 className="font-display text-ink text-2xl lg:text-3xl leading-snug mb-3">
                          {member.confirmed ? member.name : member.role}
                        </h2>

                        {member.confirmed ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 text-xs font-mono text-accent border border-accent/40 bg-accent-dim/40 px-2.5 py-1 rounded-[var(--radius-control)]">
                              <span
                                className="w-1.5 h-1.5 rounded-full bg-accent"
                                aria-hidden="true"
                              />
                              {member.role}
                            </span>
                          </div>
                        ) : (
                          <div className="space-y-2">
                            <div className="text-xs font-mono text-muted">
                              Candidate TBA
                            </div>
                            <div>
                              <span className="inline-flex items-center gap-1.5 text-xs font-mono text-muted border border-border bg-surface px-2.5 py-1 rounded-[var(--radius-control)]">
                                <span
                                  className="w-1.5 h-1.5 rounded-full border border-muted"
                                  aria-hidden="true"
                                />
                                In confirmation / TBA
                              </span>
                            </div>
                          </div>
                        )}
                      </div>

                      {/* GitHub link for confirmed leads */}
                      {member.confirmed && member.github && (
                        <div>
                          <a
                            href={member.github}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-2 text-xs font-mono text-muted hover:text-accent border border-border hover:border-accent bg-surface px-3 py-1.5 rounded-[var(--radius-control)] transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                            aria-label={`${member.name} on GitHub (opens in new tab)`}
                          >
                            <svg
                              className="w-4 h-4 fill-current shrink-0"
                              viewBox="0 0 24 24"
                              aria-hidden="true"
                            >
                              <path
                                fillRule="evenodd"
                                clipRule="evenodd"
                                d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
                              />
                            </svg>
                            <span>GitHub Profile</span>
                          </a>
                        </div>
                      )}
                    </div>

                    {/* Wide content column */}
                    <div className="flex-1 min-w-0 space-y-6">
                      {/* Overview / Scope */}
                      <div>
                        <div className="text-xs font-mono text-muted mb-2">
                          {member.confirmed ? "Scope of leadership" : "Position overview"}
                        </div>
                        <p className="text-ink text-base sm:text-lg font-normal leading-relaxed max-w-[var(--measure)] font-body">
                          {member.summary}
                        </p>
                      </div>

                      {/* Domain focus panel */}
                      {member.focus && (
                        <div className="border border-border bg-surface p-5 rounded-[var(--radius-panel)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                          <div>
                            <div className="text-xs font-mono text-muted mb-1">
                              Technical domain focus
                            </div>
                            <div className="text-sm font-medium text-ink font-body">
                              {member.focus}
                            </div>
                          </div>

                          <div className="shrink-0">
                            {member.confirmed ? (
                              <span className="text-xs font-mono text-accent">
                                Active tenure
                              </span>
                            ) : (
                              <span className="text-xs font-mono text-muted">
                                Upcoming cycle
                              </span>
                            )}
                          </div>
                        </div>
                      )}

                      {/* Appointment status note for unconfirmed */}
                      {!member.confirmed && (
                        <div className="border border-border bg-surface/40 p-4 rounded-[var(--radius-panel)] flex items-start gap-2.5">
                          <span
                            className="text-accent font-mono text-xs select-none mt-0.5 shrink-0"
                            aria-hidden="true"
                          >
                            —
                          </span>
                          <p className="text-xs text-muted leading-relaxed font-body">
                            {member.status}
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>

          {/* Join / recruitment footer callout */}
          <div className="mt-16 p-6 sm:p-8 border border-border bg-surface rounded-[var(--radius-panel)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
            <div>
              <h2 className="font-display text-ink text-xl mb-1.5">
                Join our engineering wings
              </h2>
              <p className="text-muted text-sm font-body max-w-[var(--measure)] leading-relaxed">
                We recruit student engineers across AI &amp; Software, Physical AI, and PR wings every academic cycle.
              </p>
            </div>
            <div className="flex items-center gap-3 shrink-0">
              <Link
                href="/programme"
                className="inline-flex items-center text-xs font-mono text-accent hover:underline decoration-1 underline-offset-2 transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                Programme roadmap
              </Link>
              <Link
                href="/join"
                className="inline-flex items-center text-xs font-mono text-ink bg-surface border border-border hover:border-accent hover:text-accent px-3 py-1.5 rounded-[var(--radius-control)] transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                Apply to join
              </Link>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}
