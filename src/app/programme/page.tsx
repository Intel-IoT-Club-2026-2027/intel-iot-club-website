import type { Metadata } from "next";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { StageList } from "@/src/components/StageList";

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
          className="mx-auto px-6 pt-16 pb-24"
          style={{ maxWidth: "var(--container-max)" }}
        >
          <h1
            className="font-display text-ink leading-tight mb-3"
            style={{ fontSize: "var(--text-h1)", fontFamily: "var(--font-display)" }}
          >
            Trainee programme
          </h1>
          <p
            className="text-muted mb-12"
            style={{ fontSize: "var(--text-body)", lineHeight: "var(--leading-body)", maxWidth: "var(--measure)" }}
          >
            Every new member joins as a trainee and works through four stages.
            There&apos;s no timeline — you progress when your work shows it.
          </p>

          <StageList />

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
