import type { Metadata } from "next";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { Breadcrumbs } from "@/src/components/Breadcrumbs";
import { TelemetryWaveformInspector } from "@/src/components/TelemetryWaveformInspector";
import { PinoutVisualizer } from "@/src/components/PinoutVisualizer";
import { EdgeModelEstimator } from "@/src/components/EdgeModelEstimator";
import { MeshTopologyVisualizer } from "@/src/components/MeshTopologyVisualizer";
import {
  LabWorkbenchView,
} from "@/src/components/LabWorkbenchView";
import { type HardwareItem, type ProjectReference } from "@/src/components/LabInventoryGrid";
import hardwareData from "@/content/hardware.json";
import projectsData from "@/content/projects.json";

export const metadata: Metadata = {
  title: "Hardware Lab & Workbenches",
  description:
    "Physical microcontrollers, edge compute nodes, sensors, interactive power budget calculators, TinyML memory footprint estimators, RF mesh network topology simulators, and workbench instruments at the Intel IoT Club lab.",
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
          <Breadcrumbs pathname="/lab" />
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

        {/* Interactive Pinout & Multiplexer Workbench Section */}
        <div className="mx-auto px-6 pb-16 max-w-[var(--container-max)]">
          <PinoutVisualizer />
        </div>

        {/* Interactive Edge TinyML Deployment & Memory Footprint Estimator Section */}
        <section
          id="edge-ml-estimator"
          aria-label="Interactive edge TinyML deployment and memory footprint estimator"
          className="mx-auto px-6 pb-16 max-w-[var(--container-max)]"
        >
          <EdgeModelEstimator />
        </section>

        {/* RF Mesh Network Topology & Path Loss Simulator */}
        <section
          aria-label="RF mesh network topology & path loss simulator"
          className="mx-auto px-6 pb-16 max-w-[var(--container-max)]"
        >
          <div className="flex items-center gap-2 mb-3">
            <span className="font-mono text-xs text-accent">04 rf propagation</span>
            <span className="font-mono text-xs text-muted">/ mesh topology &amp; path loss</span>
          </div>
          <h2 className="font-display text-ink text-2xl font-normal mb-2">
            RF mesh network topology &amp; path loss simulator
          </h2>
          <p className="text-muted text-sm max-w-[var(--measure)] mb-6">
            Real-time multi-hop wireless link analysis using the Friis transmission formula. Drag nodes to inspect live RSSI, toggle router offline states to trigger dynamic self-healing rerouting, and animate telemetry packet hops to edge gateways.
          </p>
          <MeshTopologyVisualizer />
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
