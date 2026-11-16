import { useId, useMemo } from "react";
import { CopyButton } from "../CopyButton";
import type { BusConfiguration } from "./model";
import { generateFirmwareExample, type FirmwareTarget } from "./firmware";

export function FirmwarePanel({ configuration, target, onTargetChange }: {
  configuration: BusConfiguration;
  target: FirmwareTarget;
  onTargetChange: (target: FirmwareTarget) => void;
}) {
  const id = useId();
  const example = useMemo(() => generateFirmwareExample(configuration, target), [configuration, target]);
  return (
    <section aria-labelledby={`${id}-heading`} className="min-w-0 space-y-[var(--space-4)] border-t border-border pt-[var(--space-6)]">
      <h3 id={`${id}-heading`} className="font-display text-[length:var(--text-h3)]">Firmware initialization</h3>
      <p className="text-muted text-[length:var(--text-sm)]">
        Examples use the selected bus speed and compatible SPI mode. Diagnostic faults are not applied to the code.
        Review the target assumptions before adapting it to hardware.
      </p>
      <div className="space-y-[var(--space-2)]">
        <label htmlFor={`${id}-target`} className="block text-ink text-[length:var(--text-sm)]">Firmware target</label>
        <select id={`${id}-target`} value={target} onChange={(event) => {
          if (event.target.value === "esp-idf" || event.target.value === "stm32-hal") onTargetChange(event.target.value);
        }} className="w-full min-w-0 rounded-[var(--radius-control)] border border-border bg-bg px-[var(--space-3)] py-[var(--space-2)] text-ink text-[length:var(--text-sm)]">
          <option value="esp-idf">Classic ESP32 / ESP-IDF v5.3.2</option>
          <option value="stm32-hal">STM32F407VG / STM32F4 HAL v1.8.2</option>
        </select>
      </div>
      <ul aria-label="Firmware hardware assumptions" className="list-disc space-y-[var(--space-2)] pl-[var(--space-6)] text-muted text-[length:var(--text-sm)]">
        {example.assumptions.map((assumption) => <li key={assumption}>{assumption}</li>)}
      </ul>
      <div className="flex flex-wrap items-center justify-between gap-[var(--space-3)]">
        <p className="text-ink text-[length:var(--text-sm)]">{example.targetLabel}</p>
        <CopyButton key={example.code} textToCopy={example.code} label="firmware" />
      </div>
      <pre role="region" aria-label="Generated firmware initialization code" tabIndex={0} className="max-h-[calc(var(--space-24)*4)] max-w-full min-w-0 overflow-auto rounded-[var(--radius-control)] border border-border bg-bg p-[var(--space-4)] font-mono text-ink text-[length:var(--text-xs)]"><code>{example.code}</code></pre>
      <p className="flex flex-wrap gap-[var(--space-3)] text-[length:var(--text-sm)] text-accent">
        {example.references.map((reference) => <a key={reference.url} href={reference.url} target="_blank" rel="noopener noreferrer" className="underline">{reference.title}</a>)}
      </p>
    </section>
  );
}
