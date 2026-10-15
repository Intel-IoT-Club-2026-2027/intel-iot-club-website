import type { Metadata } from "next";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { type RuleItem } from "@/src/components/RuleList";
import {
  ProjectsContent,
  type SearchableProject,
} from "@/src/components/ProjectsContent";
import { Breadcrumbs } from "@/src/components/Breadcrumbs";
import projectsData from "@/content/projects.json";

export const metadata: Metadata = {
  title: "Projects",
  description:
    "Hardware and software projects built and shipped by Intel IoT Club members at Amrita Coimbatore.",
};

type RawProject = {
  id: string;
  title: string;
  tagline: string;
  description: string;
  stack: string[];
  status: string;
  github: string;
};

const raw = projectsData as RawProject[];

const PROJECTS: RuleItem[] = raw.map((p) => ({
  id: p.id,
  title: p.title,
  summary: p.tagline,
  status: p.status,
  href: p.github,
  hrefLabel: "GitHub",
  detail: p.description,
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
            className="font-display text-ink leading-tight mb-3 text-[length:var(--text-h1)] font-display"
          >
            Projects
          </h1>
          <p
            className="text-muted mb-12 text-[length:var(--text-body)] leading-[var(--leading-body)] max-w-[var(--measure)]"
          >
            Hardware and software we&apos;ve built and shipped. Select a project title to
            read more.
          </p>

          <ProjectsContent items={PROJECTS} searchableData={SEARCHABLE} />
        </div>
      </main>
      <Footer />
    </>
  );
}

