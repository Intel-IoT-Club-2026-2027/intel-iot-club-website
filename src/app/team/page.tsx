import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { Breadcrumbs } from "@/src/components/Breadcrumbs";
import { TeamDirectory, type TeamMember } from "@/src/components/TeamDirectory";
import { FadeIn } from "@/src/components/FadeIn";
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
      <main id="main" className="bg-[var(--bg-page)]">
        {/* Page Header Block */}
        <header className="bg-[var(--bg-card)] border-b border-[var(--border)]">
          <div className="mx-auto px-6 pt-12 pb-8 max-w-[var(--container-max)]">
            <Breadcrumbs pathname="/team" />
            <div className="flex items-center gap-2 mb-3">
              <span className="font-[var(--font-mono)] text-xs text-[var(--accent)]">
                07 leadership positions
              </span>
              <span className="font-[var(--font-mono)] text-xs text-[var(--text-secondary)]">
                / club direction
              </span>
            </div>

            <h1 className="font-[var(--font-heading)] font-extrabold text-[40px] sm:text-[56px] leading-[1.07] tracking-[-0.02em] text-[var(--text-primary)] mb-3">
              Team
            </h1>

            <p className="font-[var(--font-body)] text-[18px] leading-[28px] text-[var(--text-secondary)] max-w-[var(--measure)]">
              The executive leads and wing heads guiding technical direction, engineering standards,
              and external initiatives across the club at Amrita Vishwa Vidyapeetham, Coimbatore.
            </p>
          </div>
        </header>

        {/* Leadership & Member Directory */}
        <section
          aria-label="Club directory"
          className="mx-auto px-6 py-12 max-w-[var(--container-max)]"
        >
          <FadeIn>
            <TeamDirectory members={members} />
          </FadeIn>

          {/* Join / recruitment callout */}
          <FadeIn>
            <div className="mt-16 p-6 sm:p-8 border border-[var(--border)] bg-[var(--bg-card)] rounded-[var(--radius-md)] shadow-[var(--shadow-card)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
              <div>
                <h2 className="font-[var(--font-heading)] font-semibold text-[24px] leading-[32px] text-[var(--text-primary)] mb-1.5">
                  Join our engineering wings
                </h2>
                <p className="text-[var(--text-secondary)] text-[14px] font-[var(--font-body)] max-w-[var(--measure)] leading-relaxed">
                  We recruit student engineers across AI &amp; Software, Physical AI, and PR wings every academic cycle.
                </p>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                <Link
                  href="/programme"
                  className="inline-flex items-center text-xs font-medium text-[var(--accent)] hover:text-[var(--accent-hover)] hover:underline decoration-1 underline-offset-2 transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-[var(--radius-sm)]"
                >
                  Programme roadmap
                </Link>
                <Link
                  href="/join"
                  className="inline-flex items-center text-xs font-medium text-white bg-[var(--accent)] hover:bg-[var(--accent-hover)] px-4 py-2 rounded-[var(--radius-sm)] transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                >
                  Apply to join
                </Link>
              </div>
            </div>
          </FadeIn>
        </section>
      </main>
      <Footer />
    </>
  );
}
