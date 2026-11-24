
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

export const metadata: Metadata = {
  title: "Programme",
  description:
    "The Intel IoT Club trainee programme — four stages from fundamentals to shipping real work.",
};

export default function ProgrammePage() {
  return (
    <>
      <Header />
      <main>
        <div className="mx-auto px-6 pt-16 pb-24 max-w-[var(--container-max)]">
          <Breadcrumbs pathname="/programme" />
          <h1 className="font-display text-ink leading-tight mb-3 text-[length:var(--text-h1)]">
            Trainee programme
          </h1>
          <p className="text-muted mb-12 text-[length:var(--text-body)] leading-[var(--leading-body)] max-w-[var(--measure)]">
            Every new member joins as a trainee and works through four stages.
            There&apos;s no timeline — you progress when your work shows it.
          </p>

          <StageList />

          <ErrorBoundary workbenchName="Stage Checklist"><StageChecklist /></ErrorBoundary>

          <ErrorBoundary workbenchName="Trainee Roadmap"><TraineeRoadmap /></ErrorBoundary>

          <ErrorBoundary workbenchName="Stage Diagnostic Quiz"><StageDiagnosticQuiz /></ErrorBoundary>

          <ErrorBoundary workbenchName="Trainee Progress Dashboard"><TraineeProgressDashboard /></ErrorBoundary>
        </div>
      </main>
      <Footer />
    </>
  );
}
