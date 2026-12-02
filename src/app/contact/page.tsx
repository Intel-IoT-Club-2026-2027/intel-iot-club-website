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
const CLUB_EMAIL = "inteliotclub@amrita.edu";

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
              {/* Faculty Coordinator */}
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)] font-[var(--font-mono)] mb-3">
                  Faculty Coordinator
                </h2>
                <div className="space-y-4">
                  <div className="text-xs space-y-1">
                    <p className="font-semibold text-[var(--text-primary)] text-sm">Dr. Anbazhagan Mahadevan</p>
                    <p className="text-[var(--text-secondary)]">CSE — Faculty Coordinator</p>
                    <a
                      href="mailto:m_anbazhagan@cb.amrita.edu"
                      className="text-[var(--accent)] hover:underline break-all block font-[var(--font-mono)] text-[11px]"
                    >
                      m_anbazhagan@cb.amrita.edu
                    </a>
                  </div>
                </div>
              </div>

              {/* Official Channels */}
              <div className="border-t border-[var(--border)] pt-5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-primary)] font-[var(--font-mono)] mb-2">
                  Official Channels
                </h2>
                <p className="text-xs text-[var(--text-secondary)] mb-4 leading-relaxed">
                  For projects, event notifications, hackathon registrations, and community updates:
                </p>
                <div className="space-y-3">
                  <div>
                    <span className="text-[11px] text-[var(--text-secondary)] uppercase tracking-wider block font-medium mb-1">
                      Club Email
                    </span>
                    <div className="flex items-center justify-between gap-2 p-2 bg-[var(--bg-page)] rounded-[var(--radius-sm)] border border-[var(--border)]">
                      <a
                        href={`mailto:${CLUB_EMAIL}`}
                        className="text-xs text-[var(--accent)] underline decoration-1 underline-offset-2 hover:decoration-2 transition-all font-[var(--font-mono)] truncate"
                      >
                        {CLUB_EMAIL}
                      </a>
                      <CopyButton textToCopy={CLUB_EMAIL} label="Copy" />
                    </div>
                  </div>

                  <div>
                    <span className="text-[11px] text-[var(--text-secondary)] uppercase tracking-wider block font-medium mb-1">
                      GitHub Organization
                    </span>
                    <div className="flex items-center justify-between gap-2 p-2 bg-[var(--bg-page)] rounded-[var(--radius-sm)] border border-[var(--border)]">
                      <a
                        href={GITHUB_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-[var(--accent)] underline decoration-1 underline-offset-2 hover:decoration-2 transition-all font-[var(--font-mono)] truncate"
                      >
                        Intel-IoT-Club-2026-2027
                      </a>
                      <CopyButton textToCopy={GITHUB_URL} label="Copy URL" />
                    </div>
                  </div>

                  <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between gap-2">
                    <span className="text-xs text-[var(--text-secondary)]">Instagram</span>
                    <a
                      href="https://www.instagram.com/inteliotclub/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-[var(--accent)] hover:underline font-[var(--font-mono)]"
                    >
                      @inteliotclub ↗
                    </a>
                  </div>

                  <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between gap-2">
                    <span className="text-xs text-[var(--text-secondary)]">LinkedIn</span>
                    <a
                      href="https://www.linkedin.com/company/intel-iot-club/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-[var(--accent)] hover:underline font-[var(--font-mono)]"
                    >
                      intel-iot-club ↗
                    </a>
                  </div>

                  <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between gap-2">
                    <span className="text-xs text-[var(--text-secondary)]">Linktree</span>
                    <a
                      href="https://linktr.ee/inteliotclub"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-[var(--accent)] hover:underline font-[var(--font-mono)]"
                    >
                      linktr.ee/inteliotclub ↗
                    </a>
                  </div>
                </div>
              </div>

              {/* Location */}
              <div className="border-t border-[var(--border)] pt-4">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] font-[var(--font-mono)] mb-1.5">
                  Lab Location
                </h3>
                <p className="text-sm text-[var(--text-primary)] leading-relaxed font-medium">
                  Intel IoT Lab, E-405, AB-2 Academic Block
                </p>
                <p className="text-xs text-[var(--text-secondary)] leading-relaxed">
                  Amrita Vishwa Vidyapeetham, Ettimadai, Coimbatore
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
