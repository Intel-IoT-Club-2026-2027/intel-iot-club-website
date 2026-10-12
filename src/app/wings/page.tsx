import type { Metadata } from "next";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { RuleList, type RuleItem } from "@/src/components/RuleList";
import wingsData from "@/content/wings.json";

export const metadata: Metadata = {
  title: "Wings",
  description:
    "The three wings of Intel IoT Club: AI & Software, Physical AI, and PR.",
};

const WINGS: RuleItem[] = (
  wingsData as Array<{
    id: string;
    title: string;
    description: string;
    head: string | null;
    headConfirmed: boolean;
  }>
).map((w) => ({
  id: w.id,
  title: w.title,
  summary: w.description,
  meta: w.headConfirmed && w.head ? `Head: ${w.head}` : "Head: TODO(content)",
}));

export default function WingsPage() {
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
            Wings
          </h1>
          <p
            className="text-muted mb-12"
            style={{ fontSize: "var(--text-body)", lineHeight: "var(--leading-body)", maxWidth: "var(--measure)" }}
          >
            The club operates across three specialist wings. Each wing has a
            head who owns technical direction and membership.
          </p>

          <RuleList items={WINGS} />
        </div>
      </main>
      <Footer />
    </>
  );
}
