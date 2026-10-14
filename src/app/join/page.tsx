import type { Metadata } from "next";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { Button } from "@/src/components/Button";
import { FaqAccordion } from "@/src/components/FaqAccordion";
import { Breadcrumbs } from "@/src/components/Breadcrumbs";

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
        <div className="mx-auto px-6 pt-16 pb-24 max-w-[var(--container-max)]">
          <Breadcrumbs />
          <h1 className="font-display text-ink leading-tight mb-3 text-[length:var(--text-h1)]">
            Join the club
          </h1>
          <p className="text-muted mb-12 text-[length:var(--text-body)] leading-[var(--leading-body)] max-w-[var(--measure)]">
            We recruit trainees at the start of each academic semester.
            Recruitment is open to all students at Amrita Vishwa Vidyapeetham,
            Coimbatore.
          </p>

          {/* TODO(content): Add joining criteria, application link, and contact for queries */}
          <div className="border border-border rounded-[var(--radius-panel)] px-6 py-8 max-w-[var(--measure)] mb-16">
            <p className="text-sm text-muted mb-6">
              <strong className="text-ink">TODO(content)</strong> — joining
              details, criteria, and the application link will be added here
              before the next recruitment cycle.
            </p>
            <Button href="/contact" variant="ghost">
              Ask us a question
            </Button>
          </div>

          <section
            aria-labelledby="faq-heading"
            className="max-w-[var(--measure)]"
          >
            <h2
              id="faq-heading"
              className="font-display text-ink leading-tight mb-6 text-[length:var(--text-h2)]"
            >
              Frequently asked questions
            </h2>
            <FaqAccordion />
          </section>
        </div>
      </main>
      <Footer />
    </>
  );
}