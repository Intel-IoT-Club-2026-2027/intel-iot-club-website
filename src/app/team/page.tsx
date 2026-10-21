import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { Breadcrumbs } from "@/src/components/Breadcrumbs";
import { TeamDirectory, type TeamMember } from "@/src/components/TeamDirectory";
import teamData from "@/content/team.json";

export const metadata: Metadata = {
  title: "Team",
  description:
    "The executive leads and wing heads of Intel IoT Club at Amrita Vishwa Vidyapeetham, Coimbatore.",
};

const members = teamData as TeamMember[];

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
          <Breadcrumbs pathname="/team" />
          <div className="flex items-center gap-2 mb-3">
            <span className="font-mono text-xs text-accent">06 leadership positions</span>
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

        {/* Leadership & Member Directory */}
        <section
          aria-label="Club directory"
          className="mx-auto px-6 pb-24 max-w-[var(--container-max)]"
        >
          <TeamDirectory members={members} />

          {/* Join / recruitment callout */}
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
