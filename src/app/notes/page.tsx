import type { Metadata } from "next";
import notesData from "@/content/notes.json";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { NotesList, type NoteItem } from "@/src/components/NotesList";

export const metadata: Metadata = {
  title: "Engineering Notes & Technical Teardowns | Intel IoT Club",
  description:
    "Deep dives, PCB teardowns, and firmware notes from the lab authored by Intel IoT Club members.",
};

export default function NotesPage() {
  const notes = notesData as NoteItem[];

  return (
    <>
      <Header />
      <main
        id="main-content"
        className="mx-auto px-6 py-12 md:py-16 max-w-[var(--container-max)] min-h-[calc(100vh-16rem)]"
      >
        <header className="border-b border-border pb-8">
          <p className="text-xs uppercase tracking-widest font-mono text-accent mb-2">
            Publications
          </p>
          <h1 className="text-3xl md:text-4xl font-serif text-ink tracking-tight mb-4">
            Engineering Notes
          </h1>
          <p className="text-base text-muted max-w-[66ch] leading-relaxed">
            Deep dives, PCB teardowns, and firmware notes from the lab. Technical writeups, circuit
            reverse engineering teardowns, and engineering reports authored by club members.
          </p>
        </header>

        <NotesList notes={notes} />
      </main>
      <Footer />
    </>
  );
}