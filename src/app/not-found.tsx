import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { Button } from "@/src/components/Button";

export default function NotFound() {
  return (
    <>
      <Header />

      <main className="min-h-[calc(100vh-20rem)] flex items-center py-20 bg-[var(--bg-page)]">
        <div className="mx-auto px-6 w-full max-w-[var(--container-max)]">
          <div className="max-w-[var(--measure)]">
            <div className="flex items-center gap-2 mb-3">
              <span className="font-[var(--font-mono)] text-xs text-[var(--accent)] font-semibold">404</span>
              <span className="font-[var(--font-mono)] text-xs text-[var(--text-secondary)]">/ resource missing</span>
            </div>

            <h1 className="font-[var(--font-heading)] font-extrabold text-[40px] sm:text-[56px] leading-[1.07] tracking-[-0.02em] text-[var(--text-primary)] mb-4">
              Page not found
            </h1>

            <p className="font-[var(--font-body)] text-[18px] leading-[28px] text-[var(--text-secondary)] mb-8">
              The hardware documentation, laboratory spec, or route you requested does not exist, may have been relocated, or is temporarily unavailable.
            </p>

            <div className="flex flex-wrap gap-4">
              <Button href="/" variant="primary" className="shadow-xs hover:shadow-md transition-shadow">
                Return to Home
              </Button>
              <Button href="/projects" variant="ghost">
                Browse Projects
              </Button>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}