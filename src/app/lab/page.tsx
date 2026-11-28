import { ErrorBoundary } from "@/src/components/ErrorBoundary";
import type { Metadata } from "next";
import { Header } from "@/src/components/Header";
import { Footer } from "@/src/components/Footer";
import { Breadcrumbs } from "@/src/components/Breadcrumbs";
import { TelemetryWaveformInspector } from "@/src/components/TelemetryWaveformInspector";
import { BusTimingStudioLoader } from "@/src/components/BusTimingStudioLoader";
import { PinoutVisualizer } from "@/src/components/PinoutVisualizer";
import { EdgeModelEstimator } from "@/src/components/EdgeModelEstimatorWrapper";
import { PacketInspector } from "@/src/components/PacketInspectorWrapper";
import { MeshTopologyVisualizer } from "@/src/components/MeshTopologyVisualizer";
import { MqttBrokerSimulator } from "@/src/components/MqttBrokerSimulatorWrapper";
import { SensorTimeSeriesStudio } from "@/src/components/SensorTimeSeriesStudioWrapper";
import { type TelemetrySignalPreset } from "@/src/components/SensorTimeSeriesStudio";
import { SensorCalibrationStudio } from "@/src/components/SensorCalibrationStudio";
import { InterruptSimulatorLoader } from "@/src/components/InterruptSimulatorLoader";
import { PcbTraceCalculator } from "@/src/components/PcbTraceCalculator";
import { PidTuningStudioLoader } from "@/src/components/PidTuningStudioLoader";
import { ConvLayerExplorer } from "@/src/components/ConvLayerExplorerWrapper";
import {
  LabWorkbenchView,
} from "@/src/components/LabWorkbenchView";
import { type HardwareItem, type ProjectReference } from "@/src/components/LabInventoryGrid";
import { FadeIn } from "@/src/components/FadeIn";
import hardwareData from "@/content/hardware.json";
import projectsData from "@/content/projects.json";
import telemetrySignalsData from "@/content/telemetry-signals.json";

export const metadata: Metadata = {
  title: "Hardware Lab & Workbenches",
  description:
    "Physical microcontrollers, edge compute nodes, sensors, interactive power budget calculators, IPC-2152 PCB trace width calculators, TinyML memory footprint estimators, RF mesh network topology simulators, network protocol payload inspectors, MQTT pub/sub broker simulators, sensor calibration and FFT spectral analyzers, interrupt latency simulators, PID controller tuning studios, 2D CNN convolution kernel visualizers, and workbench instruments at the Intel IoT Club lab.",
};

const inventory = hardwareData as unknown as HardwareItem[];
const telemetrySignals = telemetrySignalsData as unknown as TelemetrySignalPreset[];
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
      <main className="bg-[var(--bg-page)]">
        {/* Page Header Block */}
        <header className="bg-[var(--bg-card)] border-b border-[var(--border)]">
          <div className="mx-auto px-6 pt-12 pb-8 max-w-[var(--container-max)]">
            <Breadcrumbs pathname="/lab" />
            <div className="flex items-center gap-2 mb-3">
              <span className="font-[var(--font-mono)] text-xs text-[var(--accent)]">
                04 lab
              </span>
              <span className="font-[var(--font-mono)] text-xs text-[var(--text-secondary)]">
                / engineering workbenches
              </span>
            </div>

            <h1 className="font-[var(--font-heading)] font-extrabold text-[40px] sm:text-[56px] leading-[1.07] tracking-[-0.02em] text-[var(--text-primary)] mb-3">
              Hardware lab &amp; workbenches
            </h1>

            <p className="font-[var(--font-body)] text-[18px] leading-[28px] text-[var(--text-secondary)] max-w-[var(--measure)]">
              The club operates a dedicated physical hardware workbench at Amrita
              Coimbatore. Members prototype with high-density edge compute nodes,
              real-time microcontrollers, multi-modal sensor arrays, and precision
              power profiling engines.
            </p>
          </div>
        </header>

        {/* Page Body */}
        <div className="pt-12 pb-12">
          {/* Workbench Signal Oscilloscope & Logic Analyzer (Real-time telemetry — no extra FadeIn) */}
          <section
            aria-label="Workbench signal oscilloscope & logic analyzer"
            className="mx-auto px-6 pb-12 max-w-[var(--container-max)]"
          >
            <div className="flex items-center gap-2 mb-3">
              <span className="font-[var(--font-mono)] text-xs text-[var(--accent)]">
                02 signal inspection
              </span>
              <span className="font-[var(--font-mono)] text-xs text-[var(--text-secondary)]">
                / live dso waveform rig
              </span>
            </div>
            <h2 className="font-[var(--font-heading)] text-[var(--text-primary)] text-[24px] leading-[32px] font-semibold mb-2">
              Workbench logic analyzer &amp; oscilloscope
            </h2>
            <p className="text-[var(--text-secondary)] text-sm max-w-[var(--measure)] mb-6">
              Live multi-channel hardware trace testing simulated analog accelerometer vibration, motor driver PWM duty cycles, and 2-wire I2C protocol frames from lab workbench testbeds.
            </p>
            <ErrorBoundary workbenchName="Telemetry Waveform Inspector">
              <TelemetryWaveformInspector />
            </ErrorBoundary>
          </section>

          <FadeIn>
            <section
              id="bus-timing-studio"
              aria-labelledby="bus-timing-studio-heading"
              className="mx-auto px-6 pb-16 max-w-[var(--container-max)]"
            >
              <h2
                id="bus-timing-studio-heading"
                className="font-[var(--font-heading)] text-[var(--text-primary)] text-[24px] leading-[32px] font-semibold mb-2"
              >
                I2C and SPI bus timing studio
              </h2>
              <p className="text-[var(--text-secondary)] text-sm max-w-[var(--measure)] mb-6">
                Explore simulated bus transactions, inspect sampling and timing,
                investigate protocol faults, and adapt firmware initialization examples
                to your hardware.
              </p>
              <BusTimingStudioLoader />
            </section>
          </FadeIn>

          {/* Interactive Pinout & Multiplexer Workbench Section */}
          <FadeIn className="mx-auto px-6 pb-16 max-w-[var(--container-max)]">
            <ErrorBoundary workbenchName="Pinout Visualizer">
              <PinoutVisualizer />
            </ErrorBoundary>
          </FadeIn>

          {/* Interactive Edge TinyML Deployment & Memory Footprint Estimator Section */}
          <FadeIn>
            <section
              id="edge-ml-estimator"
              aria-label="Interactive edge TinyML deployment and memory footprint estimator"
              className="mx-auto px-6 pb-16 max-w-[var(--container-max)]"
            >
              <ErrorBoundary workbenchName="Edge Model Estimator">
                <EdgeModelEstimator />
              </ErrorBoundary>
            </section>
          </FadeIn>

          {/* Interactive Protocol Packet Inspector & Hex Parser */}
          <FadeIn>
            <section
              id="packet-inspector"
              aria-label="Interactive network protocol payload inspector & packet byte parser"
              className="mx-auto px-6 pb-16 max-w-[var(--container-max)] overflow-hidden"
            >
              <div className="flex items-center gap-2 mb-3">
                <span className="font-[var(--font-mono)] text-xs text-[var(--accent)]">
                  03 protocol inspection
                </span>
                <span className="font-[var(--font-mono)] text-xs text-[var(--text-secondary)]">
                  / binary packet byte parser
                </span>
              </div>
              <h2 className="font-[var(--font-heading)] text-[var(--text-primary)] text-[24px] leading-[32px] font-semibold mb-2">
                Network protocol payload inspector
              </h2>
              <p className="text-[var(--text-secondary)] text-sm max-w-[var(--measure)] mb-6">
                Inspect raw hexadecimal byte streams, analyze bitfields and header flags, decode MQTT, CoAP, BLE, LoRaWAN, and Modbus frames, or paste custom firmware packets for real-time validation.
              </p>
              <PacketInspector />
            </section>
          </FadeIn>

          {/* RF Mesh Network Topology & Path Loss Simulator */}
          <FadeIn>
            <section
              aria-label="RF mesh network topology & path loss simulator"
              className="mx-auto px-6 pb-16 max-w-[var(--container-max)] overflow-hidden"
            >
              <div className="flex items-center gap-2 mb-3">
                <span className="font-[var(--font-mono)] text-xs text-[var(--accent)]">
                  04 rf propagation
                </span>
                <span className="font-[var(--font-mono)] text-xs text-[var(--text-secondary)]">
                  / mesh topology &amp; path loss
                </span>
              </div>
              <h2 className="font-[var(--font-heading)] text-[var(--text-primary)] text-[24px] leading-[32px] font-semibold mb-2">
                RF mesh network topology &amp; path loss simulator
              </h2>
              <p className="text-[var(--text-secondary)] text-sm max-w-[var(--measure)] mb-6">
                Real-time multi-hop wireless link analysis using the Friis transmission formula. Drag nodes to inspect live RSSI, toggle router offline states to trigger dynamic self-healing rerouting, and animate telemetry packet hops to edge gateways.
              </p>
              <MeshTopologyVisualizer />
            </section>
          </FadeIn>

          {/* Interactive MQTT Pub/Sub Broker Hierarchy Simulator & Wildcard Matcher Section */}
          <FadeIn>
            <section
              id="mqtt-broker-simulator"
              aria-label="Interactive MQTT pub-sub broker hierarchy simulator and wildcard topic matcher"
              className="mx-auto px-6 pb-16 max-w-[var(--container-max)] overflow-hidden"
            >
              <div className="flex items-center gap-2 mb-3">
                <span className="font-[var(--font-mono)] text-xs text-[var(--accent)]">
                  04 protocol simulation
                </span>
                <span className="font-[var(--font-mono)] text-xs text-[var(--text-secondary)]">
                  / mqtt broker hierarchy &amp; qos
                </span>
              </div>
              <h2 className="font-[var(--font-heading)] text-[var(--text-primary)] text-[24px] leading-[32px] font-semibold mb-2">
                MQTT pub/sub broker hierarchy &amp; wildcard matcher
              </h2>
              <p className="text-[var(--text-secondary)] text-sm max-w-[var(--measure)] mb-6">
                Virtual local MQTT broker simulator featuring hierarchical topic tree branch inspection, RFC-compliant single-level (<code className="text-[var(--accent)]">+</code>) and multi-level (<code className="text-[var(--accent)]">#</code>) wildcard filtering, live delivery bus, and QoS 0/1/2 handshake sequence diagrams.
              </p>
              <MqttBrokerSimulator />
            </section>
          </FadeIn>

          {/* Interactive Sensor Telemetry Time-Series Plot & FFT Spectral Analyzer */}
          <FadeIn>
            <section
              id="sensor-fft-studio"
              aria-label="Interactive sensor telemetry time-series plot and FFT spectral frequency analyzer"
              className="mx-auto px-6 pb-16 max-w-[var(--container-max)]"
            >
              <SensorTimeSeriesStudio presets={telemetrySignals} />
            </section>
          </FadeIn>

          {/* Interactive 2D Convolution Layer Kernel Activation & Feature Map Visualizer Section */}
          <FadeIn>
            <section
              id="conv-layer-explorer"
              aria-label="Interactive 2D convolution layer kernel activation and feature map visualizer"
              className="mx-auto px-6 pb-16 max-w-[var(--container-max)]"
            >
              <ConvLayerExplorer />
            </section>
          </FadeIn>

          {/* Sensor Calibration Studio */}
          <FadeIn>
            <section
              aria-label="Sensor calibration studio"
              className="mx-auto px-6 pb-16 max-w-[var(--container-max)]"
            >
              <SensorCalibrationStudio />
            </section>
          </FadeIn>

          {/* PID Controller Tuning Studio */}
          <FadeIn className="mx-auto px-6 pb-16 max-w-[var(--container-max)]">
            <PidTuningStudioLoader />
          </FadeIn>

          {/* Interactive Microcontroller Interrupt Latency & Nested ISR Simulator */}
          <FadeIn className="mx-auto px-6 pb-16 max-w-[var(--container-max)]">
            <InterruptSimulatorLoader />
          </FadeIn>

          {/* Interactive PCB Trace Width & Current Carrying Capacity IPC-2152 Calculator Section */}
          <FadeIn>
            <section
              id="pcb-trace-calculator"
              aria-label="Interactive PCB trace width and current carrying capacity IPC-2152 calculator"
              className="mx-auto px-6 pb-16 max-w-[var(--container-max)]"
            >
              <PcbTraceCalculator />
            </section>
          </FadeIn>

          {/* Lab Workbench Navigation & Interactive Modules */}
          <FadeIn className="mx-auto px-6 pb-12 max-w-[var(--container-max)]">
            <ErrorBoundary workbenchName="Lab Workbench View">
              <LabWorkbenchView inventory={inventory} projectsList={projectsList} />
            </ErrorBoundary>
          </FadeIn>
        </div>
      </main>
      <Footer />
    </>
  );
}
