import type { Metadata } from "next";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import {
  LabInventoryGrid,
  type HardwareItem,
  type ProjectReference,
} from "@/src/components/LabInventoryGrid";
import { Breadcrumbs } from "@/src/components/Breadcrumbs";
import { TelemetryWaveformInspector } from "@/src/components/TelemetryWaveformInspector";
import hardwareData from "@/content/hardware.json";
import projectsData from "@/content/projects.json";

export const metadata: Metadata = {
  title: "Hardware Lab & Equipment",
  description:
    "Physical microcontrollers, edge compute nodes, sensors, and workbench test instruments available in the Intel IoT Club lab at Amrita Coimbatore.",
};

const inventory = hardwareData as unknown as HardwareItem[];
const projectsList: ProjectReference[] = (
  projectsData as Array<{ id: string; title: string }>
).map((p) => ({
  id: p.id,
  title: p.title,
}));

export default function LabPage() {
  const totalUnits = inventory.length;
  const inDeploymentCount = inventory.filter(
    (item) => item.availability === "In Deployment"
  ).length;
  const availableCount = totalUnits - inDeploymentCount;

  return (
    <>
      <Header />
      <main>
        {/* Lab Introduction Hero */}
        <section
          aria-label="Hardware lab overview"
          className="mx-auto px-6 pt-16 pb-12 max-w-[var(--container-max)]"
        >
          <Breadcrumbs />
          <div className="flex items-center gap-2 mb-3">
            <span className="font-mono text-xs text-accent">04 lab</span>
            <span className="font-mono text-xs text-muted">/ workbench inventory</span>
          </div>

          <h1 className="font-display text-ink leading-tight mb-4 text-[length:var(--text-h1)]">
            Hardware lab &amp; equipment
          </h1>

          <p className="text-muted text-[length:var(--text-body)] leading-[var(--leading-body)] max-w-[var(--measure)]">
            The club operates a dedicated physical hardware workbench at Amrita
            Coimbatore. Members prototype with high-density edge compute nodes,
            real-time microcontrollers, multi-modal sensor arrays, and precision
            test bench instruments.
          </p>

          {/* Workbench Status Telemetry Strip */}
          <div className="mt-8 grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-surface border border-border rounded-[var(--radius-panel)] max-w-3xl">
            <div>
              <span className="block font-mono text-[11px] text-muted uppercase">
                Cataloged Units
              </span>
              <span className="font-mono text-lg font-medium text-ink">
                {totalUnits}
              </span>
            </div>
            <div>
              <span className="block font-mono text-[11px] text-muted uppercase">
                Available for Builds
              </span>
              <span className="font-mono text-lg font-medium text-accent">
                {availableCount}
              </span>
            </div>
            <div>
              <span className="block font-mono text-[11px] text-muted uppercase">
                Active in Field
              </span>
              <span className="font-mono text-lg font-medium text-ink">
                {inDeploymentCount}
              </span>
            </div>
            <div>
              <span className="block font-mono text-[11px] text-muted uppercase">
                Categories
              </span>
              <span className="font-mono text-lg font-medium text-ink">
                04
              </span>
            </div>
          </div>
        </section>

        {/* Workbench Signal Oscilloscope & Logic Analyzer */}
        <section
          aria-label="Workbench signal oscilloscope & logic analyzer"
          className="mx-auto px-6 pb-12 max-w-[var(--container-max)]"
        >
          <div className="flex items-center gap-2 mb-3">
            <span className="font-mono text-xs text-accent">02 signal inspection</span>
            <span className="font-mono text-xs text-muted">/ live dso waveform rig</span>
          </div>
          <h2 className="font-display text-ink text-2xl font-normal mb-2">
            Workbench logic analyzer &amp; oscilloscope
          </h2>
          <p className="text-muted text-sm max-w-[var(--measure)] mb-6">
            Live multi-channel hardware trace testing simulated analog accelerometer vibration, motor driver PWM duty cycles, and 2-wire I2C protocol frames from lab workbench testbeds.
          </p>
          <TelemetryWaveformInspector />
        </section>

        {/* Hardware Directory Grid Section */}
        <div className="mx-auto px-6 pb-24 max-w-[var(--container-max)]">
          <LabInventoryGrid items={inventory} projects={projectsList} />
        </div>
      </main>
      <Footer />
    </>
  );
}
