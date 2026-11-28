import { ErrorBoundary } from "@/src/components/ErrorBoundary";
import type { Metadata } from "next";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { Breadcrumbs } from "@/src/components/Breadcrumbs";
import { StageList } from "@/src/components/StageList";
import { StageChecklist } from "@/src/components/StageChecklist";
import { TraineeRoadmap } from "@/src/components/TraineeRoadmap";
import { StageDiagnosticQuiz } from "@/src/components/StageDiagnosticQuiz";
import { TraineeProgressDashboard } from "@/src/components/TraineeProgressDashboard";
import { FadeIn } from "@/src/components/FadeIn";

export const metadata: Metadata = {
  title: "Programme",
  description:
    "The Intel IoT Club trainee programme — four stages from fundamentals to shipping real work.",
};

export default function ProgrammePage() {
  return (
    <>
      <Header />
      <main className="bg-[var(--bg-page)]">
        {/* Page Header Block */}
        <header className="bg-[var(--bg-card)] border-b border-[var(--border)]">
          <div className="mx-auto px-6 pt-12 pb-8 max-w-[var(--container-max)]">
            <Breadcrumbs pathname="/programme" />
            <h1 className="font-[var(--font-heading)] font-extrabold text-[40px] sm:text-[56px] leading-[1.07] tracking-[-0.02em] text-[var(--text-primary)] mb-3">
              Trainee programme
            </h1>
            <p className="font-[var(--font-body)] text-[18px] leading-[28px] text-[var(--text-secondary)] max-w-[var(--measure)]">
              Every new member joins as a trainee and works through four stages.
              There&apos;s no timeline — you progress when your work shows it.
            </p>
          </div>
        </header>

        {/* Page Body */}
        <div className="mx-auto px-6 py-12 max-w-[var(--container-max)] space-y-12">
          <FadeIn>
            <StageList />
          </FadeIn>

          <FadeIn>
            <ErrorBoundary workbenchName="Stage Checklist">
              <StageChecklist />
            </ErrorBoundary>
          </FadeIn>

          <FadeIn>
            <ErrorBoundary workbenchName="Trainee Roadmap">
              <TraineeRoadmap />
            </ErrorBoundary>
          </FadeIn>

          <FadeIn>
            <ErrorBoundary workbenchName="Stage Diagnostic Quiz">
              <StageDiagnosticQuiz />
            </ErrorBoundary>
          </FadeIn>

          <FadeIn>
            <ErrorBoundary workbenchName="Trainee Progress Dashboard">
              <TraineeProgressDashboard />
            </ErrorBoundary>
          </FadeIn>
        </div>
      </main>
      <Footer />
    </>
  );
}
