import { useId } from "react";
import type { BusConfiguration, BusProtocol, BusWaveform } from "./model";
import { applicableFaults, FAULT_SCENARIOS, type BusFault } from "./faults";

export function DiagnosticInspector({ protocol, fault, onFaultChange, waveform, configuration }: {
  protocol: BusProtocol;
  fault: BusFault;
  onFaultChange: (fault: BusFault) => void;
  waveform: BusWaveform | null;
  configuration: BusConfiguration | null;
}) {
  const id = useId();
  const choices = applicableFaults(protocol);
  const selected = FAULT_SCENARIOS.find((scenario) => scenario.id === fault)!;
  return (
    <section aria-labelledby={`${id}-heading`} className="min-w-0 space-y-[var(--space-4)] border-t border-border py-[var(--space-6)]">
      <h3 id={`${id}-heading`} className="font-display text-[length:var(--text-h3)]">Bus diagnostic fault inspector</h3>
      <div className="space-y-[var(--space-2)]">
        <label htmlFor={`${id}-fault`} className="block text-ink text-[length:var(--text-sm)]">Diagnostic fault</label>
        <select id={`${id}-fault`} value={fault} onChange={(event) => {
          const choice = choices.find((scenario) => scenario.id === event.target.value);
          if (choice) onFaultChange(choice.id);
        }} aria-describedby={`${id}-description`} className="w-full min-w-0 rounded-[var(--radius-control)] border border-border bg-bg px-[var(--space-3)] py-[var(--space-2)] text-ink text-[length:var(--text-sm)]">
          {choices.map((scenario) => <option key={scenario.id} value={scenario.id}>{scenario.name}</option>)}
        </select>
        <p id={`${id}-description`} className="text-muted text-[length:var(--text-sm)]">{selected.explanation}</p>
      </div>
      {fault !== "none" && (
        <div role="region" aria-label="Bus diagnostic results" className="space-y-[var(--space-4)] text-[length:var(--text-sm)]">
          <p aria-live="polite" className="text-ink">
            {waveform ? `${waveform.samples.filter((sample) => sample.value === "unknown").length} of ${waveform.samples.length} channel samples are indeterminate. ${waveform.samples.filter((sample) => sample.clockValid === false).length} have no established clock edge.`
              : "Correct the transaction inputs to inspect fault results."}
          </p>
          {fault === "spi-phase-mismatch" && configuration?.protocol === "spi" && (
            <p className="text-ink">Transmitter mode {configuration.mode}; receiver mode {configuration.mode ^ 1} (opposite CPHA, same CPOL).</p>
          )}
          <p className="text-muted">A deterministic illustration cannot predict noise, leakage or metastability. A known sample value does not certify electrical timing compliance.</p>
          <h4 className="font-display text-[length:var(--text-h3)] text-ink">Oscilloscope investigation</h4>
          <ol className="list-decimal space-y-[var(--space-2)] pl-[var(--space-6)] text-muted">
            {selected.steps.map((step) => <li key={step}>{step}</li>)}
          </ol>
        </div>
      )}
    </section>
  );
}
