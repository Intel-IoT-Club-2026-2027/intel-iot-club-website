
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
        className="mx-auto px-6 pt-16 pb-24 max-w-[var(--container-max)] min-h-[calc(100vh-16rem)]"
      >
        <Breadcrumbs pathname="/notes" />
        <header className="border-b border-border pb-8 mb-8">
          <div className="flex items-center gap-2 mb-3">
            <span className="font-mono text-xs text-accent">03 publications</span>
            <span className="font-mono text-xs text-muted">/ technical teardowns</span>
          </div>
          <h1 className="font-display text-ink text-[length:var(--text-h1)] leading-tight mb-4">
            Engineering Notes
          </h1>
          <p className="text-muted text-[length:var(--text-body)] leading-[var(--leading-body)] max-w-[var(--measure)]">
            Deep dives, PCB teardowns, and firmware notes from the lab. Technical writeups, circuit
            reverse engineering teardowns, and engineering reports authored by club members.
          </p>
        </header>

        <NotesList notes={notes} />

        <div className="border-t border-border mt-16 pt-16">
          <ErrorBoundary workbenchName="Code Workbench"><CodeWorkbench /></ErrorBoundary>
        </div>

        <div className="border-t border-border mt-16 pt-16">
          <ErrorBoundary workbenchName="Crypto Playground"><CryptoPlayground /></ErrorBoundary>
        </div>
      </main>
      <Footer />
    </>
  );
}
