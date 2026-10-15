import type { Metadata } from "next";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { Breadcrumbs } from "@/src/components/Breadcrumbs";
import {
  LabWorkbenchView,
} from "@/src/components/LabWorkbenchView";
import { type HardwareItem, type ProjectReference } from "@/src/components/LabInventoryGrid";
import hardwareData from "@/content/hardware.json";
import projectsData from "@/content/projects.json";

export const metadata: Metadata = {
  title: "Hardware Lab & Workbenches",
  description:
    "Physical microcontrollers, edge compute nodes, sensors, interactive power budget calculators, and workbench instruments at the Intel IoT Club lab.",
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
            <span className="font-mono text-xs text-muted">/ engineering workbenches</span>
          </div>

          <h1 className="font-display text-ink leading-tight mb-4 text-[length:var(--text-h1)]">
            Hardware lab &amp; workbenches
          </h1>

          <p className="text-muted text-[length:var(--text-body)] leading-[var(--leading-body)] max-w-[var(--measure)]">
            The club operates a dedicated physical hardware workbench at Amrita
            Coimbatore. Members prototype with high-density edge compute nodes,
            real-time microcontrollers, multi-modal sensor arrays, and precision
            power profiling engines.
          </p>
        </section>

        {/* Lab Workbench Navigation & Interactive Modules */}
        <div className="mx-auto px-6 pb-24 max-w-[var(--container-max)]">
          <LabWorkbenchView inventory={inventory} projectsList={projectsList} />
        </div>
      </main>
      <Footer />
    </>
  );
}
