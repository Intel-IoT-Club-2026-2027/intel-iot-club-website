import type { Metadata } from "next";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { RecruitmentTimeline } from "@/src/components/RecruitmentTimeline";
import { FaqAccordion } from "@/src/components/FaqAccordion";
import { Breadcrumbs } from "@/src/components/Breadcrumbs";
import { FadeIn } from "@/src/components/FadeIn";

export const metadata: Metadata = {
  title: "Join",
  description:
    "How to join Intel IoT Club at Amrita Vishwa Vidyapeetham, Coimbatore.",
};

export default function JoinPage() {
  return (
    <>
      <Header />
      <main className="bg-[var(--bg-page)]">
        {/* Page Header Block */}
        <header className="bg-[var(--bg-card)] border-b border-[var(--border)]">
          <div className="mx-auto px-6 pt-12 pb-8 max-w-[var(--container-max)]">
            <Breadcrumbs pathname="/join" />
            <h1 className="font-[var(--font-heading)] font-extrabold text-[40px] sm:text-[56px] leading-[1.07] tracking-[-0.02em] text-[var(--text-primary)] mb-3">
              Join the club
            </h1>
            <p className="font-[var(--font-body)] text-[18px] leading-[28px] text-[var(--text-secondary)] max-w-[var(--measure)]">
              We recruit trainees at the start of each academic semester.
              Recruitment is open to all students at Amrita Vishwa Vidyapeetham,
              Coimbatore.
            </p>
          </div>
        </header>

        {/* Page Body */}
        <div className="mx-auto px-6 py-12 max-w-[var(--container-max)]">
          <FadeIn>
            <RecruitmentTimeline />
          </FadeIn>

          <FadeIn>
            <section
              aria-labelledby="faq-heading"
              className="mt-16 pt-12 border-t border-[var(--border)]"
            >
              <h2
                id="faq-heading"
                className="font-[var(--font-heading)] font-bold text-[36px] leading-[44px] tracking-[-0.01em] text-[var(--text-primary)] mb-2"
              >
                Frequently asked questions
              </h2>
              <span
                className="block w-10 h-[2px] bg-[var(--accent)] mb-8"
                aria-hidden="true"
              />
              <FaqAccordion />
            </section>
          </FadeIn>
        </div>
      </main>
      <Footer />
    </>
  );
}
