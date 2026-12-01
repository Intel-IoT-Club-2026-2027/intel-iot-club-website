import type { Metadata } from "next";
import Image from "next/image";
import { Archivo_Black } from "next/font/google";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { Button } from "@/src/components/Button";
import { RuleList, type RuleItem } from "@/src/components/RuleList";
import { StageList } from "@/src/components/StageList";
import { TechSphere3D } from "@/src/components/TechSphere3D";
import { WingsDeck } from "@/src/components/WingsDeck";
import { EventsSlideshow } from "@/src/components/EventsSlideshow";
import { LeadershipShowcase } from "@/src/components/LeadershipShowcase";
import type { TeamMember } from "@/src/components/TeamDirectory";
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
          className="relative overflow-hidden py-20 bg-[var(--bg-page)] border-b border-[var(--border)]"
        >
          {/* Ambient classroom workshop photo brightly visible, feathering softly into --bg-page */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 select-none overflow-hidden">
            <Image
              src="/images/domains-workshop-bg.jpg"
              alt=""
              fill
              sizes="100vw"
              unoptimized
              className="object-cover object-[center_64%] opacity-[0.86] saturate-[0.96]"
            />
            {/* Soft top & bottom border feather into --bg-page */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--bg-page) 88%, transparent) 0%, transparent 16%, transparent 84%, color-mix(in srgb, var(--bg-page) 88%, transparent) 100%)",
              }}
            />
            {/* Gentle readability veil behind the left copy, letting the workshop photo shine clearly across the right & outer scene */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(90deg, color-mix(in srgb, var(--bg-page) 92%, transparent) 0%, color-mix(in srgb, var(--bg-page) 78%, transparent) 28%, color-mix(in srgb, var(--bg-page) 22%, transparent) 52%, color-mix(in srgb, var(--bg-page) 12%, transparent) 88%, color-mix(in srgb, var(--bg-page) 60%, transparent) 100%)",
              }}
            />
          </div>

          <div className="relative z-10 mx-auto px-6 max-w-[var(--container-max)]">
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
                  <span className="px-2.5 py-1 bg-[var(--bg-page)]/75 backdrop-blur-sm border border-[var(--border)] rounded-[var(--radius-sm)] text-[var(--text-secondary)]">
                    20+ Technologies
                  </span>
                  <span className="px-2.5 py-1 bg-[var(--bg-page)]/75 backdrop-blur-sm border border-[var(--border)] rounded-[var(--radius-sm)] text-[var(--accent-dark)] font-medium">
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

        <section
          id="wings"
          data-home-section="wings"
          data-home-divider
          tabIndex={-1}
          aria-labelledby="wings-heading"
          className="relative border-t border-cyan-200/70 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-accent"
          style={{
            background:
              "linear-gradient(180deg, #f0f9ff 0%, #ecfeff 32%, #e0f7fa 65%, #f0fdfa 100%)",
          }}
        >
          {/* Subtle light architectural accent glow matching Club Wings palette */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              backgroundImage:
                "radial-gradient(circle at 20% 22%, rgba(8, 145, 178, 0.08) 0%, transparent 45%), radial-gradient(circle at 82% 70%, rgba(14, 116, 144, 0.09) 0%, transparent 48%), radial-gradient(rgba(14, 116, 144, 0.14) 1px, transparent 1px)",
              backgroundSize: "100% 100%, 100% 100%, 28px 28px",
            }}
          />
          <div className="relative z-10">
            <WingsDeck wings={wingsData} />
          </div>
        </section>

        <Section
          id="events"
          label="Events and workshops"
          intro="Photos and highlights from the club’s 2025 hackathon and workshops."
          action={{ href: "/events", label: "View all events" }}
          tone="bg-surface"
          wide
        >
          <EventsSlideshow
            events={eventsData.map((event) => ({
              id: event.id,
              title: event.title,
              tagline: event.tagline,
              category: event.category,
              date: event.date,
              formattedDate: eventDate.format(new Date(event.date)),
              venue: "venue" in event ? event.venue : undefined,
              mode: "mode" in event ? event.mode : undefined,
              participants: event.participants,
              image: event.image,
              imageAlt: event.imageAlt,
              galleryCount: event.gallery?.length ?? 0,
            }))}
          />
        </Section>

        <section
          id="programme"
          data-home-section="programme"
          data-home-divider
          tabIndex={-1}
          aria-labelledby="programme-heading"
          className="relative overflow-hidden border-t border-border bg-bg py-12 sm:py-20 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-accent"
        >
          {/* Ambient hands-on trainee mentoring photo softly fading into --bg-page */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 select-none overflow-hidden">
            <Image
              src="/images/programme-trainee-bg.jpg"
              alt=""
              fill
              sizes="100vw"
              unoptimized
              className="object-cover object-[center_58%] opacity-[0.9] saturate-[0.98]"
            />
            {/* Gentle top & bottom edge feather so the full photo reads clearly across the section */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(180deg, color-mix(in srgb, var(--bg-page) 88%, transparent) 0%, transparent 15%, transparent 85%, color-mix(in srgb, var(--bg-page) 90%, transparent) 100%)",
              }}
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  "linear-gradient(90deg, color-mix(in srgb, var(--bg-page) 36%, transparent) 0%, color-mix(in srgb, var(--bg-page) 8%, transparent) 48%, color-mix(in srgb, var(--bg-page) 28%, transparent) 100%)",
              }}
            />
          </div>

          <div className="relative z-10 mx-auto grid max-w-[var(--container-max)] gap-6 px-5 sm:px-6 lg:gap-10">
            <header
              style={{
                background: "color-mix(in srgb, var(--bg-page) 64%, transparent)",
              }}
              className="max-w-2xl rounded-[14px] backdrop-blur-md p-4 sm:p-5 border border-white/60 w-fit"
            >
              <h2 id="programme-heading" data-scroll-reveal="heading" className="text-3xl font-extrabold tracking-tight text-[var(--text-primary)] sm:text-4xl">
                <span>Trainee journey</span>
              </h2>
              <p className="mt-2.5 text-sm font-semibold leading-relaxed text-[var(--text-primary)]" data-scroll-reveal="intro">
                Follow the stages from learning the fundamentals to contributing to club projects.
              </p>
            </header>
            <div className="min-w-0">
              <div className="-mx-3 sm:mx-0"><StageList revealOnScroll /></div>
              <div className="mt-6" data-scroll-reveal="intro">
                <Button href="/programme" variant="primary" className="shadow-md font-bold motion-reduce:transition-none">
                  Explore the trainee programme
                </Button>
              </div>
            </div>
          </div>
        </section>

        <Section
          id="team"
          label="Club leadership"
          intro="Meet the 2026–2027 president, wing heads, and co-heads."
          action={{ href: "/team", label: "View the full team" }}
          tone="bg-surface"
          wide
        >
          <LeadershipShowcase members={teamData as TeamMember[]} />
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
