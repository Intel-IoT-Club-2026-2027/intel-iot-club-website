
import { ErrorBoundary } from "@/src/components/ErrorBoundary";
import type { Metadata } from "next";
import notesData from "@/content/notes.json";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { Breadcrumbs } from "@/src/components/Breadcrumbs";
import { NotesList, type NoteItem } from "@/src/components/NotesList";
import CodeWorkbench from "@/src/components/CodeWorkbench";
import { CryptoPlayground } from "@/src/components/CryptoPlayground";

export const metadata: Metadata = {
  title: "Engineering Notes",
  description:
    "Deep dives, PCB teardowns, and firmware notes from the lab authored by Intel IoT Club members at Amrita Coimbatore.",
};

export default function NotesPage() {
  const notes = notesData as NoteItem[];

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
            <Breadcrumbs pathname="/notes" />
            <div className="flex items-center gap-2 mb-3">
              <span className="font-[var(--font-mono)] text-xs text-[var(--accent)]">
                03 publications
              </span>
              <span className="font-[var(--font-mono)] text-xs text-[var(--text-secondary)]">
                / technical teardowns
              </span>
            </div>
            <h1 className="font-[var(--font-heading)] font-extrabold text-[40px] sm:text-[56px] leading-[1.07] tracking-[-0.02em] text-[var(--text-primary)] mb-3">
              Engineering Notes
            </h1>
            <p className="font-[var(--font-body)] text-[18px] leading-[28px] text-[var(--text-secondary)] max-w-[var(--measure)]">
              Deep dives, PCB teardowns, and firmware notes from the lab. Technical writeups, circuit
              reverse engineering teardowns, and engineering reports authored by club members.
            </p>
          </div>
        </header>

        {/* Page Content */}
        <div className="mx-auto px-6 py-12 max-w-[var(--container-max)]">
          <NotesList notes={notes} />

          <div className="border-t border-[var(--border)] mt-16 pt-16">
            <ErrorBoundary workbenchName="Code Workbench"><CodeWorkbench /></ErrorBoundary>
          </div>

          <div className="border-t border-[var(--border)] mt-16 pt-16">
            <ErrorBoundary workbenchName="Crypto Playground"><CryptoPlayground /></ErrorBoundary>
          </div>
        </div>
      </main>
      <Footer />
    </>
  );
}
