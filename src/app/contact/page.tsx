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

            <aside className="border border-border rounded-[var(--radius-panel)] p-6 bg-surface space-y-6">
              {/* Faculty Coordinators */}
              <div>
                <h2 className="text-sm font-medium text-ink uppercase tracking-wide mb-3">
                  Faculty Coordinators
                </h2>
                <div className="space-y-4">
                  <div className="text-xs space-y-1">
                    <p className="font-semibold text-ink text-sm">Dr. Anbazhagan Mahadevan</p>
                    <p className="text-muted">CSE — Faculty Coordinator</p>
                    <a
                      href="mailto:m_anbazhagan@cb.amrita.edu"
                      className="text-accent hover:underline break-all block font-mono text-[11px]"
                    >
                      m_anbazhagan@cb.amrita.edu
                    </a>
                  </div>
                  <div className="text-xs space-y-1 pt-3 border-t border-border">
                    <p className="font-semibold text-ink text-sm">Dr. Anantha Narayanan V</p>
                    <p className="text-muted">CSE — IoT Lab Faculty Incharge</p>
                    <a
                      href="mailto:v_ananthanarayanan@cb.amrita.edu"
                      className="text-accent hover:underline break-all block font-mono text-[11px]"
                    >
                      v_ananthanarayanan@cb.amrita.edu
                    </a>
                  </div>
                </div>
              </div>

              {/* Official Channels */}
              <div className="border-t border-border pt-5">
                <h2 className="text-sm font-medium text-ink uppercase tracking-wide mb-3">
                  Official channels
                </h2>
                <p className="text-xs text-muted mb-4 leading-relaxed">
                  For projects, event notifications, hackathon registrations, and community updates:
                </p>
                <div className="space-y-3">
                  <div>
                    <span className="text-[11px] text-muted uppercase tracking-wider block font-medium mb-1">
                      GitHub Organisation
                    </span>
                    <div className="flex items-center justify-between gap-2">
                      <a
                        href={GITHUB_URL}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-accent underline decoration-1 underline-offset-2 hover:decoration-2 transition-all font-mono truncate"
                      >
                        Intel-IoT-Club-2026-2027
                      </a>
                      <CopyButton textToCopy={GITHUB_URL} label="Copy URL" />
                    </div>
                  </div>

                  <div className="pt-2 border-t border-border flex items-center justify-between gap-2">
                    <span className="text-xs text-muted">Instagram</span>
                    <a
                      href="https://www.instagram.com/inteliotclub/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-accent hover:underline font-mono"
                    >
                      @inteliotclub ↗
                    </a>
                  </div>

                  <div className="pt-2 border-t border-border flex items-center justify-between gap-2">
                    <span className="text-xs text-muted">Linktree</span>
                    <a
                      href="https://linktr.ee/inteliotclub"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-accent hover:underline font-mono"
                    >
                      linktr.ee/inteliotclub ↗
                    </a>
                  </div>
                </div>
              </div>

              {/* Location */}
              <div className="border-t border-border pt-4">
                <h3 className="text-xs font-medium text-muted uppercase tracking-wide mb-1">
                  Location
                </h3>
                <p className="text-xs text-muted leading-relaxed">
                  Intel IoT Lab, AB-3, Amrita Vishwa Vidyapeetham, Coimbatore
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
