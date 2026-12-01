import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Archivo_Black } from "next/font/google";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { Button } from "@/src/components/Button";
import { RuleList, type RuleItem } from "@/src/components/RuleList";
import { StageList } from "@/src/components/StageList";
import { TechSphere3D } from "@/src/components/TechSphere3D";
import { HomeTelemetryPreview } from "@/src/components/HomeTelemetryPreview";
import { HomeScrollReveals } from "@/src/components/HomeScrollReveals";
import projectsData from "@/content/projects.json";
import wingsData from "@/content/wings.json";
import eventsData from "@/content/events.json";
import teamData from "@/content/team.json";
import "./home.css";
import { HeroEntrance } from "@/src/components/HeroEntrance";

const archivoBlack = Archivo_Black({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  fallback: ["system-ui", "sans-serif"],
});

export const metadata: Metadata = {
  title: "Intel IoT Club — Amrita Coimbatore",
  description:
    "An engineering club at Amrita Vishwa Vidyapeetham working at the edge of AI and physical systems. We build hardware, write software, and ship both.",
};

/* --- Section layout helper ----------------------------------------------- */
function Section({
  id,
  label,
  intro,
  action,
  tone = "bg-bg",
  wide = false,
  children,
}: {
  id: string;
  label: string;
  intro: string;
  action?: { href: string; label: string };
  tone?: string;
  wide?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      data-home-section={id}
      data-home-divider
      tabIndex={-1}
      aria-labelledby={`${id}-heading`}
      className={`border-t border-border py-12 sm:py-20 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-accent ${tone}`}
    >
      <div className={`mx-auto grid max-w-[var(--container-max)] gap-6 px-5 sm:px-6 lg:gap-12 ${wide ? "" : "lg:grid-cols-[minmax(0,14rem)_minmax(0,1fr)]"}`}>
        <header className={id === "events" ? "lg:sticky lg:top-[calc(var(--site-header-height,70px)+var(--space-6))] lg:self-start" : undefined}>
          <h2 id={`${id}-heading`} data-scroll-reveal="heading" className="text-3xl font-bold tracking-tight sm:text-4xl">
            <span>{label}</span>
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-muted" data-scroll-reveal="intro">{intro}</p>
        </header>
        <div className="min-w-0">
          {children}
          {action && (
            <div className="mt-6" data-scroll-reveal="intro">
              <Button href={action.href} variant="ghost" className="motion-reduce:transition-none">
                {action.label}
              </Button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

/* --- Dynamic data mapping ------------------------------------------------ */
const projects: RuleItem[] = projectsData.map((project) => ({
  id: project.id,
  title: project.title,
  summary: project.tagline,
  status: project.status,
  href: project.github,
  hrefLabel: "GitHub",
  detail: project.description,
  meta: project.stack.slice(0, 3).join(", "),
}));

const eventDate = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Asia/Kolkata",
});

/* --- Page ----------------------------------------------------------------- */
export default function HomePage() {
  return (
    <>
      <Header homepage />

      <main id="main" className="home-story">
        <HomeScrollReveals />
        {/* -- Hero ---------------------------------------------------------- */}
        <section
          id="home"
          data-home-section="home"
          tabIndex={-1}
          aria-labelledby="home-heading"
          className="home-hero"
        >
          <HeroEntrance
            enabled={process.env.NODE_ENV === "development" || process.env.HERO_STARTUP_MOTION_APPROVED === "true"}
            interactive={process.env.NODE_ENV === "development" || process.env.SILICON_PROCESSOR_MOTION_APPROVED === "true"}
            heading={
              <h1 id="home-heading" className={`home-hero__title ${archivoBlack.className}`}>
                <span>Building</span>{" "}
                <span>intelligent</span>{" "}
                <span>systems,</span>{" "}
                <span className="home-hero__closing">from silicon to software.</span>
              </h1>
            }
            actions={
              <div className="home-hero__actions">
                <Button href="#projects" variant="primary">
                  See our projects
                </Button>
                <Button href="#join" variant="ghost" className="home-hero__join">
                  Join the club
                </Button>
              </div>
            }
          />
        </section>

        {/* -- Domains & Technologies We Explore --------------------------- */}
        <section
          id="domains"
          data-home-section="home"
          data-home-divider="bottom"
          aria-labelledby="domains-heading"
          className="py-20 bg-[var(--bg-page)] border-b border-[var(--border)]"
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
                  data-scroll-reveal="heading"
                  className="font-[var(--font-heading)] text-[32px] sm:text-[44px] font-bold leading-[1.12] tracking-[-0.02em] text-[var(--text-primary)]"
                >
                  <span>Domains we explore</span>
                </h2>
                <p data-scroll-reveal="intro" className="text-[15px] sm:text-[16px] text-[var(--text-secondary)] leading-relaxed font-[var(--font-body)]">
                  Pick a track, follow a learning path, and go as deep as you want. Move your pointer over the sphere to spin it.
                </p>
                <div data-scroll-reveal="text" className="pt-2 flex flex-wrap gap-2 text-xs font-[var(--font-mono)]">
                  <span className="px-2.5 py-1 bg-[var(--bg-page)] border border-[var(--border)] rounded-[var(--radius-sm)] text-[var(--text-secondary)]">
                    20+ Technologies
                  </span>
                  <span className="px-2.5 py-1 bg-[var(--bg-page)] border border-[var(--border)] rounded-[var(--radius-sm)] text-[var(--accent-dark)] font-medium">
                    Intel oneAPI &amp; OpenVINO
                  </span>
                </div>
              </div>

              {/* Right Column: 3D Tech Sphere */}
              <div className="flex-1 w-full min-w-0" data-scroll-reveal="sphere">
                <TechSphere3D />
              </div>
            </div>
          </div>
        </section>

        <Section
          id="projects"
          label="Engineering projects"
          intro="See how the club combines embedded hardware and software to solve campus problems."
          action={{ href: "/projects", label: "View all projects" }}
          tone="bg-surface"
          wide
        >
          <RuleList items={projects} revealRows />
        </Section>

        <Section
          id="wings"
          label="Club wings"
          intro="Explore the teams behind the club’s engineering work and community."
          action={{ href: "/wings", label: "Explore all wings" }}
          wide
        >
          <ul className="grid gap-5 md:grid-cols-3">
            {wingsData.map((wing, index) => (
              <li key={wing.id} className="home-wing" data-scroll-reveal="wing">
                <Link
                  href={`/wings#${wing.id}`}
                  aria-labelledby={`home-wing-${wing.id}`}
                  className="home-wing__card block h-full overflow-hidden rounded-[var(--radius-panel)] border border-border bg-surface"
                >
                  <div className="home-wing__banner relative aspect-[2/1] overflow-hidden bg-card-hover">
                    <Image src={wing.image} alt="" fill sizes="(min-width: 768px) 33vw, 100vw" className="object-cover" />
                  </div>
                  <div className="space-y-2 p-5">
                    <div className="home-wing__index" aria-hidden="true">
                      <span>{String(index + 1).padStart(2, "0")}</span>
                      <span className="home-wing__arrow">↗</span>
                    </div>
                    <h3 id={`home-wing-${wing.id}`} className="home-wing__title text-2xl font-bold">
                      {wing.title}
                    </h3>
                    <p className="text-sm leading-relaxed text-muted">{wing.tagline}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </Section>

        <Section
          id="lab"
          label="Engineering lab"
          intro="Explore how engineers read sensor streams and inspect digital waveforms."
          tone="bg-surface"
          wide
        >
          <div data-scroll-reveal="panel" className="rounded-[var(--radius-panel)] bg-dark p-4 sm:p-6">
            <p className="mb-4 text-sm leading-relaxed text-[var(--text-inverse)]">
              The telemetry console and waveform inspector use simulated signals. The demo runs in your browser.
            </p>
            <HomeTelemetryPreview />
          </div>
        </Section>

        <Section
          id="events"
          label="Events and workshops"
          intro="Photos and highlights from the club’s 2025 hackathon and workshops."
          action={{ href: "/events", label: "View all events" }}
        >
          <ul className="divide-y divide-border border-y border-border">
            {eventsData.map((event) => (
              <li key={event.id} data-scroll-reveal="event" className="grid gap-3 py-4 sm:grid-cols-[9rem_minmax(0,1fr)] sm:items-center sm:gap-5">
                <div className="relative aspect-[16/10] overflow-hidden rounded-[var(--radius-control)] bg-card-hover sm:aspect-[4/3]">
                  <Image src={event.image} alt={event.imageAlt} fill sizes="(min-width: 640px) 144px, 100vw" className="object-contain" />
                </div>
                <div className="space-y-1">
                  <time dateTime={event.date} className="text-xs text-muted">{eventDate.format(new Date(event.date))}</time>
                  <h3 className="text-lg font-semibold">{event.title}</h3>
                  <p className="text-sm leading-relaxed text-muted">{event.tagline}</p>
                </div>
              </li>
            ))}
          </ul>
        </Section>

        <Section
          id="programme"
          label="Trainee journey"
          intro="Follow the stages from learning the fundamentals to contributing to club projects."
          action={{ href: "/programme", label: "Explore the trainee programme" }}
          tone="bg-surface"
          wide
        >
          <div className="-mx-3 sm:mx-0"><StageList revealOnScroll /></div>
        </Section>

        <Section
          id="team"
          label="Club leadership"
          intro="Meet the 2026–2027 president, wing heads, and co-heads."
          action={{ href: "/team", label: "View the full team" }}
          tone="bg-surface"
        >
          <ul className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
            {teamData.map((member) => (
              <li key={member.id} data-scroll-reveal="text" className="space-y-1 border-b border-border py-3">
                <h3 className="text-base font-semibold">{member.confirmed ? member.name : "Appointment pending"}</h3>
                <p className="text-sm text-muted">{member.role}</p>
              </li>
            ))}
          </ul>
        </Section>

        <Section
          id="join"
          label="Join the club"
          intro="Recruitment is open to Amrita Coimbatore students across branches and years."
          action={{ href: "/join", label: "See how to apply" }}
          tone="bg-accent-light/40"
        >
          <p data-scroll-reveal="text" className="text-sm leading-relaxed text-muted">
            Start as a trainee in AI &amp; Software, Physical AI, or PR. The recruitment page covers eligibility, screening, and induction.
          </p>
        </Section>

        <Section
          id="contact"
          label="Contact"
          intro="Talk to the club about membership, project collaboration, or events."
          action={{ href: "/contact", label: "Contact the club" }}
        >
          <div data-scroll-reveal="contact" className="space-y-2 text-sm leading-relaxed text-muted">
            <p>Intel IoT Lab, AB-3 Academic Block</p>
            <p>Amrita Vishwa Vidyapeetham, Ettimadai, Coimbatore</p>
            <a href="mailto:inteliotclub@amrita.edu" className="break-words rounded-sm text-accent underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
              inteliotclub@amrita.edu
            </a>
          </div>
        </Section>
      </main>

      <Footer />
    </>
  );
}
