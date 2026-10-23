import type { Metadata } from "next";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { WingCard, type WingData } from "@/src/components/WingCard";
import { WingSideNav } from "@/src/components/WingSideNav";
import { WingIcon } from "@/src/components/WingIcon";
import { Breadcrumbs } from "@/src/components/Breadcrumbs";
import { TechRadar } from "@/src/components/TechRadar";
import { WingCompetencyRadar } from "@/src/components/WingCompetencyRadar";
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

      <main>
        {/* Page Hero */}
        <section
          aria-label="Wings introduction"
          className="mx-auto px-6 pt-16 pb-12 max-w-[var(--container-max)]"
        >
          <Breadcrumbs pathname="/wings" />
          <div className="flex items-center gap-2 mb-3">
            <span className="font-mono text-xs text-accent">03 divisions</span>
            <span className="font-mono text-xs text-muted">/ club structure</span>
          </div>

          <h1 className="font-display text-ink leading-tight mb-4 text-[length:var(--text-h1)]">
            Wings
          </h1>

          <p className="text-muted text-[length:var(--text-body)] leading-[var(--leading-body)] max-w-[var(--measure)]">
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
                className="inline-flex items-center gap-2 text-xs font-mono text-muted bg-surface border border-border px-3 py-1.5 rounded-[var(--radius-control)] hover:text-ink hover:border-accent transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
              >
                <WingIcon id={wing.id} className="w-3.5 h-3.5 text-accent" />
                <span className="text-accent">{`0${i + 1}`}</span>
                <span>{wing.name}</span>
              </a>
            ))}
            <a
              href="#competency-radar"
              className="inline-flex items-center gap-2 text-xs font-mono text-muted bg-surface border border-border px-3 py-1.5 rounded-[var(--radius-control)] hover:text-ink hover:border-accent transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span className="w-2 h-2 rounded-full bg-accent" aria-hidden="true" />
              <span>Competency radar</span>
            </a>
            <a
              href="#tech-radar"
              className="inline-flex items-center gap-2 text-xs font-mono text-muted bg-surface border border-border px-3 py-1.5 rounded-[var(--radius-control)] hover:text-ink hover:border-accent transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <span className="w-2 h-2 rounded-full bg-accent" aria-hidden="true" />
              <span>Technology radar</span>
            </a>
          </nav>
        </section>

        {/* Wings List with Asymmetric Layout */}
        <div className="mx-auto px-6 max-w-[var(--container-max)]">
          <div className="divide-y divide-border border-y border-border">
            {wings.map((wing, index) => (
              <WingCard key={wing.id} wing={wing} index={index + 1} />
            ))}
          </div>
        </div>

        {/* Wing Competency Radar & Self-Assessment Matrix */}
        <div className="mx-auto px-6 max-w-[var(--container-max)]">
          <WingCompetencyRadar />
        </div>

        {/* Club Technology Radar & Architecture Stack Explorer */}
        <div className="mx-auto px-6 pb-24 max-w-[var(--container-max)]">
          <TechRadar />
        </div>
      </main>
      <Footer />
    </>
  );
}
