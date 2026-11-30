import type { Metadata } from "next";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { type RuleItem } from "@/src/components/RuleList";
import {
  ProjectsContent,
  type SearchableProject,
} from "@/src/components/ProjectsContent";
import { type DetailProject } from "@/src/components/ProjectDetailDrawer";
import { Breadcrumbs } from "@/src/components/Breadcrumbs";
import { FadeIn } from "@/src/components/FadeIn";
import projectsData from "@/content/projects.json";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "Hardware and software projects built and shipped by Intel IoT Club members at Amrita Coimbatore.",
};

const raw = projectsData as DetailProject[];

const PROJECTS: RuleItem[] = raw.map((p) => ({
  id: p.id,
  title: p.title,
  summary: p.tagline,
  status: p.status,
  href: p.github,
  hrefLabel: "GitHub",
  detail: p.description,
  actionLabel: "View specs",
}));

const SEARCHABLE: SearchableProject[] = raw.map((p) => ({
  id: p.id,
  title: p.title,
  tagline: p.tagline,
  description: p.description,
  stack: p.stack,
  image: p.image ?? null,
}));

export default function ProjectsPage() {
  return (
    <>
      <Header />
      <main className="bg-[var(--bg-page)]">
        {/* Page Header Block */}
        <header className="bg-[var(--bg-card)] border-b border-[var(--border)]">
          <div className="mx-auto px-6 pt-12 pb-8 max-w-[var(--container-max)]">
            <Breadcrumbs pathname="/projects" />
            <h1 className="font-[var(--font-heading)] font-extrabold text-[40px] sm:text-[56px] leading-[1.07] tracking-[-0.02em] text-[var(--text-primary)] mb-3">
              Projects
            </h1>
            <p className="font-[var(--font-body)] text-[18px] leading-[28px] text-[var(--text-secondary)] max-w-[var(--measure)]">
              Hardware and software we&apos;ve built and shipped. Click a row or &quot;View specs&quot; to inspect architecture, pinouts, and hardware specifications.
            </p>
          </div>
        </header>

        {/* Page Body */}
        <div className="mx-auto px-6 py-12 max-w-[var(--container-max)]">
          <FadeIn>
            <ProjectsContent
              items={PROJECTS}
              searchableData={SEARCHABLE}
              projects={raw}
            />
          </FadeIn>
        </div>
      </main>
      <Footer />
    </>
  );
}
