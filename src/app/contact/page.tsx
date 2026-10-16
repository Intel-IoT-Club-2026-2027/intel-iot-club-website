import type { Metadata } from "next";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { ContactForm } from "@/src/components/ContactForm";
import { CopyButton } from "@/src/components/CopyButton";
import { Breadcrumbs } from "@/src/components/Breadcrumbs";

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
          <Breadcrumbs pathname="/contact" />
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

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-12 items-start max-w-[var(--container-max)]">
            <div className="max-w-[var(--measure)] w-full">
              <ContactForm />
            </div>

            <aside className="border border-border rounded-[var(--radius-panel)] p-6 bg-surface">
              <h2 className="text-sm font-medium text-ink uppercase tracking-wide mb-3">
                Official channels
              </h2>
              <p className="text-sm text-muted mb-4 leading-relaxed">
                For open-source projects, repository discussions, and technical contributions, reach us via our official GitHub organisation.
              </p>
              <div className="flex flex-col gap-3 mb-6">
                <a
                  href={GITHUB_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm text-accent underline decoration-1 underline-offset-2 hover:decoration-2 transition-all duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-[var(--radius-control)]"
                >
                  GitHub organisation
                </a>
                <div className="flex items-center justify-between gap-2 pt-2 border-t border-border">
                  <code className="text-xs text-muted font-mono truncate">
                    {GITHUB_URL}
                  </code>
                  <CopyButton textToCopy={GITHUB_URL} label="Copy URL" />
                </div>
              </div>
              <div className="border-t border-border pt-4">
                <h3 className="text-xs font-medium text-muted uppercase tracking-wide mb-1">
                  Location
                </h3>
                <p className="text-xs text-muted leading-relaxed">
                  Amrita Vishwa Vidyapeetham, Coimbatore
                </p>
              </div>
            </aside>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
