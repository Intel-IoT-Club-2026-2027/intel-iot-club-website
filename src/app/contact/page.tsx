import type { Metadata } from "next";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { CopyButton } from "@/src/components/CopyButton";

export const metadata: Metadata = {
  title: "Contact",
  description:
    "Get in touch with Intel IoT Club at Amrita Vishwa Vidyapeetham, Coimbatore.",
};

const GITHUB_URL = "https://github.com/Intel-IoT-Club-2026-2027";

export default function ContactPage() {
  return (
    <>
      <Header />
      <main>
        <div
          className="mx-auto px-6 pt-16 pb-24 max-w-[var(--container-max)]"
        >
          <h1
            className="font-display text-ink leading-tight mb-3 text-[length:var(--text-h1)]"
          >
            Contact
          </h1>
          <p
            className="text-muted mb-12 text-[length:var(--text-body)] leading-[var(--leading-body)] max-w-[var(--measure)]"
          >
            For membership queries, project collaborations, or press, reach
            out to the club leads.
          </p>

          <div
            className="border border-border rounded-[var(--radius-panel)] px-6 py-8 max-w-[var(--measure)] flex flex-col gap-4"
          >
            <p className="text-sm text-muted">
              <strong className="text-ink">TODO(content)</strong> — official
              contact details will be added here. In the meantime, reach us
              via the{" "}
              <a
                href={GITHUB_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent underline decoration-1 underline-offset-2 hover:decoration-2 transition-all duration-[var(--dur-fast)]"
              >
                GitHub organisation
              </a>
              .
            </p>

            <div className="flex items-center justify-between gap-3 pt-3 border-t border-border">
              <code className="text-xs text-muted font-mono truncate">
                {GITHUB_URL}
              </code>
              <CopyButton textToCopy={GITHUB_URL} label="Copy URL" />
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}