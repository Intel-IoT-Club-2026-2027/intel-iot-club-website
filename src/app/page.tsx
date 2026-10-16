import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { Button } from "@/src/components/Button";
import { RuleList, type RuleItem } from "@/src/components/RuleList";
import { SignalTrace } from "@/src/components/SignalTrace";
import { StageList } from "@/src/components/StageList";
import { HomepageTelemetrySuite } from "@/src/components/HomepageTelemetrySuite";
import projectsData from "@/content/projects.json";
import wingsData from "@/content/wings.json";

export const metadata: Metadata = {
  title: "Intel IoT Club — Amrita Coimbatore",
  description:
    "An engineering club at Amrita Vishwa Vidyapeetham working at the edge of AI and physical systems. We build hardware, write software, and ship both.",
};

/* --- Section layout helper ----------------------------------------------- */
function Section({
  id,
  label,
  children,
}: {
  id: string;
  label: string;
  children: React.ReactNode;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-heading`} className="py-16 border-t border-border">
      <div
        className="mx-auto px-6 flex flex-col md:flex-row gap-x-12 gap-y-6 max-w-[var(--container-max)]"
      >
        {/* Label column */}
        <header className="shrink-0 w-[var(--label-col)]">
          <h2
            id={`${id}-heading`}
            className="text-sm font-medium text-muted uppercase tracking-wide font-body"
          >
            {label}
          </h2>
        </header>

        {/* Content column */}
        <div className="flex-1 min-w-0">{children}</div>
      </div>
    </section>
  );
}

/* --- Dynamic data mapping ------------------------------------------------ */
interface ProjectData {
  id: string;
  title: string;
  tagline: string;
  description?: string;
  status?: string;
  github?: string;
  href?: string;
  hrefLabel?: string;
  meta?: string;
}

interface WingData {
  id: string;
  name?: string;
  title?: string;
  tagline?: string;
  description?: string;
  mission?: string;
  head?: {
    name: string;
    status?: string;
    confirmed?: boolean;
    role?: string;
    note?: string;
  };
  status?: string;
  href?: string;
  hrefLabel?: string;
  detail?: string;
  meta?: string;
}

const PROJECTS: RuleItem[] = (projectsData as ProjectData[]).map((p) => ({
  id: p.id,
  title: p.title,
  summary: p.tagline,
  status: p.status,
  href: p.github ?? p.href,
  hrefLabel: p.hrefLabel ?? "GitHub",
  detail: p.description,
  meta: p.meta,
}));

const WINGS: RuleItem[] = (wingsData as WingData[]).map((w) => ({
  id: w.id,
  title: w.title ?? w.name ?? w.id,
  summary: w.tagline ?? w.description ?? "",
  status: w.status,
  href: w.href,
  hrefLabel: w.hrefLabel ?? "View",
  detail: w.detail ?? w.description ?? w.mission,
  meta: w.meta ?? (w.head?.name ? `Head: ${w.head.name}` : undefined),
}));

const TEAM: RuleItem[] = [
  {
    id: "vaishak",
    title: "Vaishak",
    summary: "President. AI & Software wing, Physical AI wing, PR.",
  },
  {
    id: "tharun-nv",
    title: "Tharun N V",
    summary: "AI & Software head.",
  },
  {
    id: "physical-ai-head",
    title: "TODO(content)",
    summary: "Physical AI head. Name to be confirmed.",
  },
  {
    id: "pr-head",
    title: "TODO(content)",
    summary: "PR head. Name to be confirmed.",
  },
];

/* --- Page ----------------------------------------------------------------- */
export default function HomePage() {
  return (
    <>
      <Header />

      <main>
        {/* -- Hero ---------------------------------------------------------- */}
        <section
          aria-label="Introduction"
          className="relative pt-20 pb-0 overflow-hidden"
        >
          <div
            className="mx-auto px-6 animate-fade max-w-[var(--container-max)]"
          >
            <h1
              className="text-ink font-display leading-tight text-[length:var(--text-h1)] max-w-[20ch]"
            >
              Building intelligent systems, from silicon to software.
            </h1>

            <p
              className="mt-6 text-muted text-[length:var(--text-body)] leading-[var(--leading-body)] max-w-[var(--measure)]"
            >
              We are a student-led engineering team at Amrita Vishwa Vidyapeetham exploring the intersection of artificial intelligence, backend systems, and physical computing.
            </p>

            <div className="mt-10 flex flex-wrap gap-4">
              <Button href="/projects" variant="primary">
                See our projects
              </Button>
              <Button href="/join" variant="ghost">
                Join the club
              </Button>
            </div>

            {/* Live IoT Edge Telemetry & Hardware Signal Instrumentation Suite */}
            <div className="mt-14">
              <HomepageTelemetrySuite />
            </div>
          </div>

          {/* Signature oscilloscope trace — draws once on mount */}
          <div className="mt-16">
            <SignalTrace />
          </div>
        </section>

        {/* -- Projects ------------------------------------------------------ */}
        <Section id="projects" label="Recent Work">
          <div className="animate-fade animation-delay-100">
            <RuleList items={PROJECTS} />
            <footer className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs text-muted">
                Select a project title to read more about the project.
              </p>
              <Link
                href="/projects"
                className="text-xs text-accent underline underline-offset-2 hover:decoration-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-[var(--radius-control)] transition-all duration-[var(--dur-fast)]"
              >
                Explore all projects →
              </Link>
            </footer>
          </div>
        </Section>

        {/* -- Wings --------------------------------------------------------- */}
        <Section id="wings" label="Our Focus Areas">
          <div className="animate-fade animation-delay-200">
            <RuleList items={WINGS} />
            <footer className="mt-6 flex flex-wrap items-center justify-between gap-4">
              <p className="text-xs text-muted">
                Click a wing to view its core mission and focus areas.
              </p>
              <Link
                href="/wings"
                className="text-xs text-accent underline underline-offset-2 hover:decoration-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-[var(--radius-control)] transition-all duration-[var(--dur-fast)]"
              >
                Learn about our wings →
              </Link>
            </footer>
          </div>
        </Section>

        {/* -- Programme ----------------------------------------------------- */}
        <Section id="programme" label="Trainee Journey">
          <div className="animate-fade animation-delay-300">
            <p className="text-sm text-muted leading-relaxed max-w-[var(--measure)]">
              Every new member starts as a trainee. Here is how you will progress from learning the basics to shipping real features alongside the team.
            </p>
            <StageList />
          </div>
        </Section>

        {/* -- Team ---------------------------------------------------------- */}
        <Section id="team" label="Leadership">
          <div className="animate-fade animation-delay-400">
            <RuleList items={TEAM} />
          </div>
        </Section>
      </main>

      <Footer />
    </>
  );
}
