import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { Button } from "@/src/components/Button";

export default function NotFound() {
  return (
    <>
      <Header />

      <main className="min-h-[calc(100vh-20rem)] flex items-center py-20">
        <div
          className="mx-auto px-6 w-full"
          style={{ maxWidth: "var(--container-max)" }}
        >
          <div className="max-w-[var(--measure)]">
            <h1
              className="text-ink font-display leading-tight"
              style={{
                fontSize: "var(--text-h1)",
                fontFamily: "var(--font-display)",
              }}
            >
              404 — Page not found
            </h1>

            <p
              className="mt-6 text-muted leading-relaxed"
              style={{
                fontSize: "var(--text-body)",
                lineHeight: "var(--leading-body)",
              }}
            >
              The page you are looking for does not exist, may have been relocated, or is temporarily unavailable.
            </p>

            <div className="mt-8 flex flex-wrap gap-4">
              <Button href="/" variant="primary">
                Return Home
              </Button>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}