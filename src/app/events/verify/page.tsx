import { Suspense } from "react";
import type { Metadata } from "next";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { Breadcrumbs } from "@/src/components/Breadcrumbs";
import { EventCheckinScanner } from "@/src/components/EventCheckinScanner";

export const metadata: Metadata = {
  title: "Attendee Check-In Verification",
  description:
    "Event operations portal for verifying digital attendee passes and checking in registered participants at Intel IoT Club events.",
};

export default function VerifyPage() {
  return (
    <>
      <Header />
      <main id="main" tabIndex={-1} className="bg-[var(--bg-page)] min-h-[calc(100vh-16rem)]">
        {/* Page Header Block */}
        <header className="bg-[var(--bg-card)] border-b border-[var(--border)]">
          <div className="mx-auto px-6 pt-12 pb-8 max-w-[var(--container-max)]">
            <Breadcrumbs pathname="/events/verify" />
            <div className="flex items-center gap-2 mb-3">
              <span className="font-[var(--font-mono)] text-xs text-[var(--accent)]">event operations</span>
              <span className="font-[var(--font-mono)] text-xs text-[var(--text-secondary)]">/ registration desk</span>
            </div>
            <h1 className="font-[var(--font-heading)] font-extrabold text-[40px] sm:text-[56px] leading-[1.07] tracking-[-0.02em] text-[var(--text-primary)] mb-3">
              Attendee check-in verification
            </h1>
            <p className="font-[var(--font-body)] text-[18px] leading-[28px] text-[var(--text-secondary)] max-w-[var(--measure)]">
              Verify passes issued by the registration wizard, mark attendees as checked in, and keep the event manifest in sync on this device.
            </p>
          </div>
        </header>

        {/* Page Content */}
        <div className="mx-auto px-6 py-12 max-w-[var(--container-max)]">
          <Suspense fallback={<p className="font-[var(--font-mono)] text-sm text-[var(--text-secondary)]">Loading verification portal…</p>}>
            <EventCheckinScanner />
          </Suspense>
        </div>
      </main>
      <Footer />
    </>
  );
}
