import type { Metadata } from "next";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { StageList } from "@/src/components/StageList";
import { StageChecklist } from "@/src/components/StageChecklist";
import { Breadcrumbs } from "@/src/components/Breadcrumbs";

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
        <div
          className="mx-auto px-6 pt-16 pb-24 max-w-[var(--container-max)]"
        >
          <Breadcrumbs />
          <h1
            className="font-display text-ink leading-tight mb-3 text-[length:var(--text-h1)] font-display"
          >
            Trainee programme
          </h1>
          <p
            className="text-muted mb-12 text-[length:var(--text-body)] leading-[var(--leading-body)] max-w-[var(--measure)]"
          >
            Every new member joins as a trainee and works through four stages.
            There&apos;s no timeline — you progress when your work shows it.
          </p>

          <StageList />

          <StageChecklist />

          {/* TODO(content): Add more detail on each stage, mentors, and expectations */}
          <p className="mt-16 text-xs text-muted border border-border px-4 py-3 rounded-[var(--radius-panel)]">
            <strong className="text-ink">TODO(content)</strong> — this page
            will be expanded with detailed stage expectations, mentor names,
            and example tasks.
          </p>
        </div>
      </main>
      <Footer />
    </>
  );
}
