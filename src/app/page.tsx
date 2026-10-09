import type { Metadata } from "next";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { Button } from "@/src/components/Button";
import { RuleList, type RuleItem } from "@/src/components/RuleList";
import { SignalTrace } from "@/src/components/SignalTrace";
import { StageList } from "@/src/components/StageList";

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
        className="mx-auto px-6 flex flex-col md:flex-row gap-x-12 gap-y-6"
        style={{ maxWidth: "var(--container-max)" }}
      >
        {/* Label column */}
        <div className="shrink-0" style={{ width: "var(--label-col)" }}>
          <h2
            id={`${id}-heading`}
            className="text-sm font-medium text-muted uppercase tracking-wide"
            style={{ fontFamily: "var(--font-body)", fontSize: "var(--text-sm)" }}
          >
            {label}
          </h2>
        </div>

        {/* Content column */}
        <div className="flex-1 min-w-0">{children}</div>
      </div>
    </section>
  );
}

/* --- Real data ------------------------------------------------------------ */
const PROJECTS: RuleItem[] = [
  {
    id: "smart-grocery-basket",
    title: "Smart Grocery Basket",
    summary:
      "IoT barcode-scanning cart that handles checkout automatically. Node.js + Next.js + ESP32.",
    status: "shipped",
    href: "https://github.com/Intel-IoT-Club-2026-2027",
    hrefLabel: "GitHub",
    detail:
      "A smart grocery cart built around an ESP32 microcontroller and a barcode scanner. Items are identified as they are scanned and added to a live bill tracked by a Node.js backend. A Next.js frontend displays the running total and allows cashier-less checkout. The system uses WebSockets for real-time communication between the cart and the server.",
  },
  {
    id: "bicycle-stand-locker",
    title: "Bicycle Stand Locker",
    summary: "Smart bike lock system controlled via app. Node.js + ESP32.",
    status: "shipped",
    href: "https://github.com/Intel-IoT-Club-2026-2027",
    hrefLabel: "GitHub",
    detail:
      "An IoT smart bicycle lock that replaces physical keys with app-based authentication. An ESP32 drives a solenoid lock; a Node.js backend handles user sessions and lock commands; a JavaScript frontend lets students lock and unlock their bikes from their phones. Designed and deployed for the campus bicycle stand.",
  },
];

const WINGS: RuleItem[] = [
  {
    id: "ai-software",
    title: "AI & Software",
    summary:
      "AI systems, agents, backend infrastructure, developer tooling.",
    meta: "Head: Tharun N V",
  },
  {
    id: "physical-ai",
    title: "Physical AI",
    summary: "Edge AI, IoT, embedded systems, sensors, robotics.",
    meta: "Head: TODO(content)",
  },
  {
    id: "pr",
    title: "PR",
    summary: "Events, outreach, industry connections.",
    meta: "Head: TODO(content)",
  },
];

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
            className="mx-auto px-6 animate-fade"
            style={{ maxWidth: "var(--container-max)" }}
          >
            <h1
              className="text-ink font-display leading-tight"
              style={{ fontSize: "var(--text-h1)", fontFamily: "var(--font-display)", maxWidth: "20ch" }}
            >
              Building intelligent systems, from silicon to software.
            </h1>

            <p
              className="mt-6 text-muted leading-relaxed"
              style={{
                fontSize: "var(--text-body)",
                lineHeight: "var(--leading-body)",
                maxWidth: "var(--measure)",
              }}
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
            <p className="mt-6 text-xs text-muted">
              Click a row to read more about the project.
            </p>
          </div>
        </Section>

        {/* -- Wings --------------------------------------------------------- */}
        <Section id="wings" label="Our Focus Areas">
          <div className="animate-fade animation-delay-200">
            <RuleList items={WINGS} />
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
