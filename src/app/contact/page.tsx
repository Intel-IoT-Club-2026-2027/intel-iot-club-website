import type { Metadata } from "next";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Get in touch with Intel IoT Club at Amrita Vishwa Vidyapeetham, Coimbatore.",
};

export default function ContactPage() {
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
            Contact
          </h1>
          <p
            className="text-muted mb-12"
            style={{ fontSize: "var(--text-body)", lineHeight: "var(--leading-body)", maxWidth: "var(--measure)" }}
          >
            For membership queries, project collaborations, or press, reach
            out to the club leads.
          </p>

          {/* TODO(content): Add official email, LinkedIn, and any contact form */}
          <div
            className="border border-border rounded-[var(--radius-panel)] px-6 py-8"
            style={{ maxWidth: "var(--measure)" }}
          >
            <p className="text-sm text-muted">
              <strong className="text-ink">TODO(content)</strong> — official
              contact details will be added here. In the meantime, reach us
              via the{" "}
              <a
                href="https://github.com/Intel-IoT-Club-2026-2027"
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent underline decoration-1 underline-offset-2 hover:decoration-2 transition-all duration-[var(--dur-fast)]"
              >
                GitHub organisation
              </a>
              .
            </p>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
