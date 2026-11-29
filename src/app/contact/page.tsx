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
      <main
        id="main-content"
        tabIndex={-1}
        className="bg-[var(--bg-page)] min-h-[calc(100vh-16rem)]"
      >
        {/* Page Header Block */}
        <header className="bg-[var(--bg-card)] border-b border-[var(--border)]">
          <div className="mx-auto px-6 pt-12 pb-8 max-w-[var(--container-max)]">
            <Breadcrumbs pathname="/contact" />
            <div className="flex items-center gap-2 mb-3">
              <span className="font-[var(--font-mono)] text-xs text-[var(--accent)]">
                get in touch
              </span>
              <span className="font-[var(--font-mono)] text-xs text-[var(--text-secondary)]">
                / club channels
              </span>
            </div>
            <h1 className="font-[var(--font-heading)] font-extrabold text-[40px] sm:text-[56px] leading-[1.07] tracking-[-0.02em] text-[var(--text-primary)] mb-3">
              Contact
            </h1>
            <p className="font-[var(--font-body)] text-[18px] leading-[28px] text-[var(--text-secondary)] max-w-[var(--measure)]">
              For membership queries, project collaborations, or press inquiries, reach
              out directly to our student leads and research mentors.
            </p>
          </div>
        </header>

        {/* Page Content */}
        <div className="mx-auto px-6 py-12 max-w-[var(--container-max)]">
          <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-8 items-start">
            <div className="w-full bg-[var(--bg-card)] border border-[var(--border)] rounded-[var(--radius-md)] p-6 sm:p-8 shadow-[var(--shadow-card)]">
              <ContactForm />
            </div>

            <aside className="border border-[var(--border)] rounded-[var(--radius-md)] p-6 bg-[var(--bg-card)] shadow-[var(--shadow-card)] space-y-6">
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)] font-[var(--font-mono)] mb-2">
                  Official Channels
                </h2>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  For open-source projects, repository discussions, and technical contributions, reach us via our official GitHub organization.
                </p>
              </div>

              <div className="flex flex-col gap-3 pt-4 border-t border-[var(--border)]">
                <a
                  href={GITHUB_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-sm font-medium text-[var(--accent)] hover:text-[var(--accent-hover)] underline decoration-1 underline-offset-2 hover:decoration-2 transition-all rounded-[var(--radius-sm)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)]"
                >
                  GitHub Organization →
                </a>
                <div className="flex items-center justify-between gap-2 p-2.5 bg-[var(--bg-page)] rounded-[var(--radius-sm)] border border-[var(--border)]">
                  <code className="text-xs text-[var(--text-secondary)] font-[var(--font-mono)] truncate">
                    {GITHUB_URL}
                  </code>
                  <CopyButton textToCopy={GITHUB_URL} label="Copy URL" />
                </div>
              </div>

              <div className="border-t border-[var(--border)] pt-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] font-[var(--font-mono)] mb-1.5">
                  Lab Location
                </h3>
                <p className="text-sm text-[var(--text-primary)] leading-relaxed font-medium">
                  Intel IoT Lab, AB-3 Academic Block
                </p>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Amrita Vishwa Vidyapeetham, Ettimadai, Coimbatore — 641112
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
