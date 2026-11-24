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
      <main id="main" tabIndex={-1} className="mx-auto px-6 pt-16 pb-24 max-w-[var(--container-max)] min-h-[calc(100vh-16rem)]">
        <Breadcrumbs
          pathname="/events/verify"
          customLabels={{ verify: "Check-in verification" }}
        />
        <header className="border-b border-border pb-8 mb-8">
          <div className="flex items-center gap-2 mb-3">
            <span className="font-mono text-xs text-accent">event operations</span>
            <span className="font-mono text-xs text-muted">/ registration desk</span>
          </div>
          <h1 className="font-display text-ink leading-tight mb-4 text-[length:var(--text-h1)]">
            Attendee check-in verification
          </h1>
          <p className="text-muted text-[length:var(--text-body)] leading-[var(--leading-body)] max-w-[var(--measure)]">
            Verify passes issued by the registration wizard, mark attendees as checked in, and keep the event manifest in sync on this device.
          </p>
        </header>

        <Suspense fallback={<p className="font-mono text-sm text-muted">Loading verification portal…</p>}>
          <EventCheckinScanner />
        </Suspense>
      </main>
      <Footer />
    </>
  );
}
