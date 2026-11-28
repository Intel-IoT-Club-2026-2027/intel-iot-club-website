import type { Metadata } from "next";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { WingCard, type WingData } from "@/src/components/WingCard";
import { WingSideNav } from "@/src/components/WingSideNav";
import { WingIcon } from "@/src/components/WingIcon";
import { Breadcrumbs } from "@/src/components/Breadcrumbs";
import { TechRadar } from "@/src/components/TechRadar";
import { WingCompetencyRadar } from "@/src/components/WingCompetencyRadar";
import { FadeIn, StaggerContainer, StaggerItem } from "@/src/components/FadeIn";
import wingsData from "@/content/wings.json";

export const metadata: Metadata = {
  title: "Wings",
  description:
    "The three specialist wings of Intel IoT Club: AI & Software, Physical AI, and PR. Domain focus areas, core technologies, and leadership.",
};

const wings = wingsData as unknown as WingData[];

export default function WingsPage() {
  const navTargets = wings.map((w) => ({ id: w.id, name: w.name }));

  return (
    <>
      <Header />

      {/* Floating side navigation dock on the side of the website */}
      <WingSideNav wings={navTargets} />

      <main className="bg-[var(--bg-page)]">
        {/* Page Header Block */}
        <header className="bg-[var(--bg-card)] border-b border-[var(--border)]">
          <div className="mx-auto px-6 pt-12 pb-8 max-w-[var(--container-max)]">
            <Breadcrumbs pathname="/wings" />
            <div className="flex items-center gap-2 mb-3">
              <span className="font-[var(--font-mono)] text-xs text-[var(--accent)]">
                03 divisions
              </span>
              <span className="font-[var(--font-mono)] text-xs text-[var(--text-secondary)]">
                / club structure
              </span>
            </div>

            <h1 className="font-[var(--font-heading)] font-extrabold text-[40px] sm:text-[56px] leading-[1.07] tracking-[-0.02em] text-[var(--text-primary)] mb-3">
              Wings
            </h1>

            <p className="font-[var(--font-body)] text-[18px] leading-[28px] text-[var(--text-secondary)] max-w-[var(--measure)]">
              The club operates across three specialist wings. Each wing has a head
              who owns technical direction and membership, uniting software
              systems, edge physical computing, and external outreach.
            </p>

            {/* Quick jump navigation */}
            <nav aria-label="Jump to wing" className="mt-8 flex flex-wrap gap-2.5">
              {wings.map((wing, i) => (
                <a
                  key={wing.id}
                  href={`#${wing.id}`}
                  className="inline-flex items-center gap-2 text-xs font-[var(--font-mono)] text-[var(--text-secondary)] bg-[var(--bg-page)] border border-[var(--border)] px-3 py-1.5 rounded-[var(--radius-sm)] hover:text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                >
                  <WingIcon id={wing.id} className="w-3.5 h-3.5 text-[var(--accent)]" />
                  <span className="text-[var(--accent)]">{`0${i + 1}`}</span>
                  <span>{wing.name}</span>
                </a>
              ))}
              <a
                href="#competency-radar"
                className="inline-flex items-center gap-2 text-xs font-[var(--font-mono)] text-[var(--text-secondary)] bg-[var(--bg-page)] border border-[var(--border)] px-3 py-1.5 rounded-[var(--radius-sm)] hover:text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                <span className="w-2 h-2 rounded-full bg-[var(--accent)]" aria-hidden="true" />
                <span>Competency radar</span>
              </a>
              <a
                href="#tech-radar"
                className="inline-flex items-center gap-2 text-xs font-[var(--font-mono)] text-[var(--text-secondary)] bg-[var(--bg-page)] border border-[var(--border)] px-3 py-1.5 rounded-[var(--radius-sm)] hover:text-[var(--text-primary)] hover:border-[var(--accent)] transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
              >
                <span className="w-2 h-2 rounded-full bg-[var(--accent)]" aria-hidden="true" />
                <span>Technology radar</span>
              </a>
            </nav>
          </div>
        </header>

        {/* Page Body */}
        <div className="mx-auto px-6 py-12 max-w-[var(--container-max)]">
          {/* Wings List with Asymmetric Layout */}
          <StaggerContainer className="divide-y divide-[var(--border)]">
            {wings.map((wing, index) => (
              <StaggerItem key={wing.id}>
                <WingCard wing={wing} index={index + 1} />
              </StaggerItem>
            ))}
          </StaggerContainer>

          {/* Wing Competency Radar & Self-Assessment Matrix */}
          <FadeIn className="mt-12">
            <WingCompetencyRadar />
          </FadeIn>

          {/* Club Technology Radar & Architecture Stack Explorer */}
          <FadeIn className="mt-12 pb-12">
            <TechRadar />
          </FadeIn>
        </div>
      </main>
      <Footer />
    </>
  );
}
