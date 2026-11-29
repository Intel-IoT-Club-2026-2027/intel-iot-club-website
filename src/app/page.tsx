import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { Button } from "@/src/components/Button";
import { RuleList, type RuleItem } from "@/src/components/RuleList";
import { SignalTrace } from "@/src/components/SignalTrace";
import { StageList } from "@/src/components/StageList";
import { HomepageTelemetrySuite } from "@/src/components/HomepageTelemetrySuite";
import { TechSphere3D } from "@/src/components/TechSphere3D";
import { FadeIn } from "@/src/components/FadeIn";
import projectsData from "@/content/projects.json";
import wingsData from "@/content/wings.json";
import teamData from "@/content/team.json";

export const metadata: Metadata = {
  title: "Intel IoT Club — Amrita Coimbatore",
  description:
    "An engineering club at Amrita Vishwa Vidyapeetham working at the edge of AI and physical systems. We build hardware, write software, and ship both.",
};

/* --- Section layout helper ----------------------------------------------- */
function Section({
  id,
  label,
  bgClass = "bg-[var(--bg-page)]",
  children,
}: {
  id: string;
  label: string;
  bgClass?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-heading`}
      className={`py-20 ${bgClass}`}
    >
      <div className="mx-auto px-6 max-w-[var(--container-max)]">
        <FadeIn>
          <div className="flex flex-col md:flex-row gap-x-12 gap-y-6">
            {/* Label column */}
            <header className="shrink-0 w-[var(--label-col)]">
              <h2
                id={`${id}-heading`}
                className="font-[var(--font-heading)] text-[36px] leading-[44px] font-bold tracking-[-0.01em] text-[var(--text-primary)]"
              >
                {label}
              </h2>
              <span
                className="block w-10 h-[2px] bg-[var(--accent)] mt-3"
                aria-hidden="true"
              />
            </header>

            {/* Content column */}
            <div className="flex-1 min-w-0">{children}</div>
          </div>
        </FadeIn>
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

interface TeamMemberData {
  id: string;
  name: string;
  role: string;
  summary: string;
  confirmed?: boolean;
  focus?: string;
}

const TEAM: RuleItem[] = (teamData as TeamMemberData[]).slice(0, 4).map((m) => ({
  id: m.id,
  title: m.name === "TBA" ? `${m.role} (In appointment)` : m.name,
  summary: `${m.role}. ${m.summary}`,
  status: m.confirmed ? "Confirmed" : "In appointment",
  href: "/team",
  hrefLabel: "Profile",
  detail: m.focus,
}));

/* --- Page ----------------------------------------------------------------- */
export default function HomePage() {
  return (
    <>
      <Header />

      <main>
        {/* -- Hero ---------------------------------------------------------- */}
        <section
          aria-label="Introduction"
          className="relative pt-24 pb-0 overflow-hidden"
          style={{
            background:
              "linear-gradient(135deg, #0F172A 0%, #164E63 50%, #0F172A 100%)",
          }}
        >
          {/* Subtle CSS-only dot grid pattern */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                "radial-gradient(rgba(248, 250, 252, 0.08) 1px, transparent 1px)",
              backgroundSize: "24px 24px",
            }}
          />

          <div className="relative mx-auto px-6 max-w-[var(--container-max)]">
            <h1 className="font-[var(--font-heading)] font-extrabold text-[40px] sm:text-[56px] leading-[1.07] tracking-[-0.02em] text-white max-w-[20ch]">
              Building intelligent systems, from silicon to software.
            </h1>

            <p className="mt-6 font-[var(--font-body)] text-[18px] leading-[28px] font-normal text-slate-300 max-w-[var(--measure)]">
              We are a student-led engineering team at Amrita Vishwa Vidyapeetham exploring the intersection of artificial intelligence, backend systems, and physical computing.
            </p>

            <div className="mt-10 flex flex-wrap gap-4">
              <Button
                href="/projects"
                variant="primary"
                className="bg-[var(--accent)] hover:bg-[var(--accent-hover)] border-[var(--accent)] text-white font-semibold rounded-[var(--radius-sm)]"
              >
                See our projects
              </Button>
              <Button
                href="/join"
                variant="ghost"
                className="bg-transparent border-white/40 !text-white hover:border-white hover:bg-white/10 hover:!text-white rounded-[var(--radius-sm)]"
              >
                Join the club
              </Button>
            </div>
          </div>

          {/* Signature oscilloscope trace — draws once on mount */}
          <div className="relative mt-16">
            <SignalTrace />
          </div>
        </section>

        {/* -- Telemetry ----------------------------------------------------- */}
        <section
          aria-label="Live telemetry instrumentation"
          className="py-20 bg-[var(--bg-page)]"
        >
          <div className="mx-auto px-6 max-w-[var(--container-max)]">
            <FadeIn>
              <div className="flex items-center gap-3 mb-6">
                <span
                  className="inline-block w-2.5 h-2.5 rounded-full bg-[var(--accent)] shrink-0"
                  aria-hidden="true"
                />
                <h2 className="font-[var(--font-heading)] text-[24px] leading-[32px] font-semibold text-[var(--text-primary)]">
                  Telemetry &amp; Hardware Instrumentation
                </h2>
              </div>

              <div className="bg-[var(--bg-card)] border border-[var(--border)] border-t-[3px] border-t-[var(--accent)] rounded-[var(--radius-lg)] shadow-[var(--shadow-card)] overflow-hidden p-6">
                <HomepageTelemetrySuite />
              </div>
            </FadeIn>
          </div>
        </section>

        {/* -- Domains & Technologies We Explore --------------------------- */}
        <section
          id="domains"
          aria-labelledby="domains-heading"
          className="py-20 bg-[var(--bg-card)] border-y border-[var(--border)]"
        >
          <div className="mx-auto px-6 max-w-[var(--container-max)]">
            <div className="flex flex-col lg:flex-row gap-12 items-center">
              {/* Left Column Text */}
              <div className="lg:w-[380px] shrink-0 space-y-4">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-[var(--radius-full)] bg-[var(--accent)]/10 text-[var(--accent-dark)] text-xs font-[var(--font-mono)] font-bold tracking-wider uppercase">
                  <span className="w-1.5 h-1.5 rounded-full bg-[var(--accent)]" />
                  EXPLORE
                </div>
                <h2
                  id="domains-heading"
                  className="font-[var(--font-heading)] text-[32px] sm:text-[44px] font-bold leading-[1.12] tracking-[-0.02em] text-[var(--text-primary)]"
                >
                  Domains we explore
                </h2>
                <p className="text-[15px] sm:text-[16px] text-[var(--text-secondary)] leading-relaxed font-[var(--font-body)]">
                  Pick a track, follow a learning path, and go as deep as you want. Move your pointer over the sphere to spin it.
                </p>
                <div className="pt-2 flex flex-wrap gap-2 text-xs font-[var(--font-mono)]">
                  <span className="px-2.5 py-1 bg-[var(--bg-page)] border border-[var(--border)] rounded-[var(--radius-sm)] text-[var(--text-secondary)]">
                    20+ Technologies
                  </span>
                  <span className="px-2.5 py-1 bg-[var(--bg-page)] border border-[var(--border)] rounded-[var(--radius-sm)] text-[var(--accent-dark)] font-medium">
                    Intel oneAPI &amp; OpenVINO
                  </span>
                </div>
              </div>

              {/* Right Column: 3D Tech Sphere */}
              <div className="flex-1 w-full min-w-0">
                <TechSphere3D />
              </div>
            </div>
          </div>
        </section>

        {/* -- Projects ------------------------------------------------------ */}
        <Section id="projects" label="Recent Work" bgClass="bg-[var(--bg-card)]">
          <RuleList items={PROJECTS} />
          <footer className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <p className="text-[13px] leading-[20px] text-[var(--text-secondary)]">
              Select a project title to read more about the project.
            </p>
            <Link
              href="/projects"
              className="text-xs font-semibold text-[var(--accent-text)] hover:text-[var(--accent-hover)] underline underline-offset-2 hover:decoration-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-[var(--radius-sm)] transition-all duration-200"
            >
              Explore all projects →
            </Link>
          </footer>
        </Section>

        {/* -- Wings --------------------------------------------------------- */}
        <Section
          id="wings"
          label="Our Focus Areas"
          bgClass="bg-[var(--bg-page)]"
        >
          <RuleList items={WINGS} />
          <footer className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <p className="text-[13px] leading-[20px] text-[var(--text-secondary)]">
              Click a wing to view its core mission and focus areas.
            </p>
            <Link
              href="/wings"
              className="text-xs font-semibold text-[var(--accent-text)] hover:text-[var(--accent-hover)] underline underline-offset-2 hover:decoration-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-[var(--radius-sm)] transition-all duration-200"
            >
              Learn about our wings →
            </Link>
          </footer>
        </Section>

        {/* -- Programme ----------------------------------------------------- */}
        <Section
          id="programme"
          label="Trainee Journey"
          bgClass="bg-[var(--bg-card)]"
        >
          <p className="text-[16px] leading-[24px] text-[var(--text-secondary)] max-w-[var(--measure)]">
            Every new member starts as a trainee. Here is how you will progress from learning the basics to shipping real features alongside the team.
          </p>
          <StageList />
        </Section>

        {/* -- Team ---------------------------------------------------------- */}
        <Section id="team" label="Leadership" bgClass="bg-[var(--bg-page)]">
          <RuleList items={TEAM} />
          <footer className="mt-6 flex flex-wrap items-center justify-between gap-4">
            <p className="text-[13px] leading-[20px] text-[var(--text-secondary)]">
              Executive leads and wing directors guiding technical initiatives.
            </p>
            <Link
              href="/team"
              className="text-xs font-semibold text-[var(--accent-text)] hover:text-[var(--accent-hover)] underline underline-offset-2 hover:decoration-2 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-[var(--radius-sm)] transition-all duration-200"
            >
              View full leadership directory →
            </Link>
          </footer>
        </Section>
      </main>

      <Footer />
    </>
  );
}
