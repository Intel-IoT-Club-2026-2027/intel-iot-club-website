import type { Metadata } from "next";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { Button } from "@/src/components/Button";

export const metadata: Metadata = {
  title: "Join",
  description:
    "How to join Intel IoT Club at Amrita Vishwa Vidyapeetham, Coimbatore.",
};

export default function JoinPage() {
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
            Join the club
          </h1>
          <p
            className="text-muted mb-12"
            style={{ fontSize: "var(--text-body)", lineHeight: "var(--leading-body)", maxWidth: "var(--measure)" }}
          >
            We recruit trainees at the start of each academic semester.
            Recruitment is open to all students at Amrita Vishwa Vidyapeetham,
            Coimbatore.
          </p>

          {/* TODO(content): Add joining criteria, application link, and contact for queries */}
          <div
            className="border border-border rounded-[var(--radius-panel)] px-6 py-8"
            style={{ maxWidth: "var(--measure)" }}
          >
            <p className="text-sm text-muted mb-6">
              <strong className="text-ink">TODO(content)</strong> — joining
              details, criteria, and the application link will be added here
              before the next recruitment cycle.
            </p>
            <Button href="/contact" variant="ghost">
              Ask us a question
            </Button>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
