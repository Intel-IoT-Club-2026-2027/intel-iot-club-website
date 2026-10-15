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
}));

export default function ProjectsPage() {
  return (
    <>
      <Header />
      <main>
        <div
          className="mx-auto px-6 pt-16 pb-24 max-w-[var(--container-max)]"
        >
          <Breadcrumbs />
          <h1
            className="font-display text-ink leading-tight mb-3 text-[length:var(--text-h1)]"
          >
            Projects
          </h1>
          <p
            className="text-muted mb-12 text-[length:var(--text-body)] leading-[var(--leading-body)] max-w-[var(--measure)]"
          >
            Hardware and software we&apos;ve built and shipped. Click a row or &quot;View specs&quot; to inspect architecture, pinouts, and hardware specifications.
          </p>

          <ProjectsContent
            items={PROJECTS}
            searchableData={SEARCHABLE}
            projects={raw}
          />
        </div>
      </main>
      <Footer />
    </>
  );
}
