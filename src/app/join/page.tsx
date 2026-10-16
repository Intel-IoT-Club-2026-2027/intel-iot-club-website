import type { Metadata } from "next";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { RecruitmentTimeline } from "@/src/components/RecruitmentTimeline";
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
          <Breadcrumbs pathname="/join" />
          <h1 className="font-display text-ink leading-tight mb-3 text-[length:var(--text-h1)]">
            Join the club
          </h1>
          <p className="text-muted mb-12 text-[length:var(--text-body)] leading-[var(--leading-body)] max-w-[var(--measure)]">
            We recruit trainees at the start of each academic semester.
            Recruitment is open to all students at Amrita Vishwa Vidyapeetham,
            Coimbatore.
          </p>

          <RecruitmentTimeline />

          <section aria-labelledby="faq-heading" className="mt-16 pt-16 border-t border-border">
            <h2
              id="faq-heading"
              className="font-display text-ink text-[length:var(--text-h2)] leading-tight mb-8"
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