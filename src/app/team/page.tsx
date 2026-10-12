import type { Metadata } from "next";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { RuleList, type RuleItem } from "@/src/components/RuleList";

export const metadata: Metadata = {
  title: "Team",
  description:
    "The leads and wing heads of Intel IoT Club at Amrita Vishwa Vidyapeetham, Coimbatore.",
};

const TEAM: RuleItem[] = [
  {
    id: "vaishak",
    title: "Vaishak",
    summary: "President. Oversees AI & Software, Physical AI, and PR wings.",
  },
  {
    id: "tharun-nv",
    title: "Tharun N V",
    summary: "AI & Software head. Leads AI systems, backend, and developer tooling work.",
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

export default function TeamPage() {
  return (
    <>
      <Header />
      <main>
        <div
          className="mx-auto px-6 pt-16 pb-24"
          style={{ maxWidth: "var(--container-max)" }}
        >
          <h1
            className="font-display text-ink leading-tight mb-3"
            style={{ fontSize: "var(--text-h1)", fontFamily: "var(--font-display)" }}
          >
            Team
          </h1>
          <p
            className="text-muted mb-12"
            style={{ fontSize: "var(--text-body)", lineHeight: "var(--leading-body)", maxWidth: "var(--measure)" }}
          >
            The leads who run the club and each wing. Wing heads for Physical
            AI and PR are being confirmed.
          </p>

          <RuleList items={TEAM} />
        </div>
      </main>
      <Footer />
    </>
  );
}
