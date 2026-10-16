import type { Metadata } from "next";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { LabWorkbenchView } from "@/src/components/LabWorkbenchView";
import type {
  HardwareItem,
  ProjectReference,
} from "@/src/components/LabInventoryGrid";
import { Breadcrumbs } from "@/src/components/Breadcrumbs";
import hardwareData from "@/content/hardware.json";
import projectsData from "@/content/projects.json";

export const metadata: Metadata = {
  title: "Hardware Lab & Equipment",
  description:
    "Physical microcontrollers, edge compute nodes, sensors, workbench test instruments, guided starter kits, and equipment loan system in the Intel IoT Club lab at Amrita Coimbatore.",
};

const inventory = hardwareData as unknown as HardwareItem[];
const projectsList: ProjectReference[] = (
  projectsData as Array<{ id: string; title: string }>
).map((p) => ({
  id: p.id,
  title: p.title,
}));

export default function LabPage() {
  return (
    <>
      <Header />
      <main>
        {/* Lab Introduction Hero */}
        <section
          aria-label="Hardware lab overview"
          className="mx-auto px-6 pt-16 pb-8 max-w-[var(--container-max)]"
        >
          <Breadcrumbs />
          <div className="flex items-center gap-2 mb-3">
            <span className="font-mono text-xs text-accent">04 lab</span>
            <span className="font-mono text-xs text-muted">/ workbench inventory &amp; loans</span>
          </div>

          <h1 className="font-display text-ink leading-tight mb-4 text-[length:var(--text-h1)]">
            Hardware lab &amp; equipment
          </h1>

          <p className="text-muted text-[length:var(--text-body)] leading-[var(--leading-body)] max-w-[var(--measure)]">
            The club operates a dedicated physical hardware workbench at Amrita
            Coimbatore. Members prototype with high-density edge compute nodes,
            real-time microcontrollers, multi-modal sensor arrays, and precision
            test bench instruments. Configure specialized hardware kits or request equipment checkout for your builds.
          </p>
        </section>

        {/* Interactive Workbench, Starter Kits, Active Loans, and Inventory Directory */}
        <div className="mx-auto px-6 pb-24 max-w-[var(--container-max)]">
          <LabWorkbenchView items={inventory} projects={projectsList} />
        </div>
      </main>
      <Footer />
    </>
  );
}
