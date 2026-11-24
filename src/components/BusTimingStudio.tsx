"use client";

import { useId, useMemo, useState } from "react";
import presetsData from "@/content/bus-timing-presets.json";
import {
  createBusDraft,
  formatHexBytes,
  loadBusPresets,
  MAX_BYTES_PER_PHASE,
  validateBusDraft,
  type BusDraft,
  type BusPreset,
  type BusProtocol,
  type SpiMode,
} from "./bus-timing/model";
import { simulateBus, type BusFault } from "./bus-timing/faults";
import { Waveform } from "./bus-timing/Waveform";
import { DiagnosticInspector } from "./bus-timing/DiagnosticInspector";
import { FirmwarePanel } from "./bus-timing/FirmwarePanel";
import type { FirmwareTarget } from "./bus-timing/firmware";

const PRESETS = loadBusPresets(presetsData);
const CONTROL_CLASS = "w-full min-w-0 rounded-[var(--radius-control)] border border-border bg-bg px-[var(--space-3)] py-[var(--space-2)] text-ink text-[length:var(--text-sm)]";
const ROW_CLASS = "grid min-w-0 gap-[var(--space-4)] border-t border-border py-[var(--space-6)] md:grid-cols-[var(--label-col)_minmax(0,1fr)]";
const LABEL_CLASS = "text-ink text-[length:var(--text-sm)]";
const HELP_CLASS = "text-muted text-[length:var(--text-sm)]";

function presetState(preset: BusPreset) {
  return { presetId: preset.id, draft: createBusDraft(preset.configuration), modified: false };
}

function ByteInput({ id, label, value, onChange, error }: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
}) {
  return (
    <div className={ROW_CLASS}>
      <label htmlFor={id} className={LABEL_CLASS}>{label}</label>
      <div className="min-w-0 space-y-[var(--space-2)]">
        <input
          id={id}
          type="text"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          spellCheck={false}
          autoComplete="off"
          aria-invalid={Boolean(error)}
          aria-describedby={`${id}-help${error ? ` ${id}-error` : ""}`}
          className={`${CONTROL_CLASS} font-mono`}
        />
        <p id={`${id}-help`} className={HELP_CLASS}>
          Space-separated hex bytes, such as AA 55 or 0xAA 0x55. Maximum {MAX_BYTES_PER_PHASE} bytes.
        </p>
        {error && <p id={`${id}-error`} className="text-status-danger text-[length:var(--text-sm)]">{error}</p>}
      </div>
    </div>
  );
}

export function BusTimingStudio() {
  const baseId = useId();
  const [state, setState] = useState(() => presetState(PRESETS[0]));
  const [fault, setFault] = useState<BusFault>("none");
  const [firmwareTarget, setFirmwareTarget] = useState<FirmwareTarget>("esp-idf");
  const { draft } = state;
  const selectedPreset = PRESETS.find((preset) => preset.id === state.presetId) ?? PRESETS[0];
  const availablePresets = PRESETS.filter((preset) => preset.configuration.protocol === draft.protocol);
  const validation = useMemo(() => validateBusDraft(draft), [draft]);
  const waveform = useMemo(() => validation.ok ? simulateBus(validation.value, fault) : null, [validation, fault]);
  const issues = validation.ok ? [] : validation.issues;
  const errorFor = (field: string) => issues.find((issue) => issue.field === field)?.message;

  function updateDraft(nextDraft: BusDraft) {
    setState((previous) => ({ ...previous, draft: nextDraft, modified: true }));
  }

  function selectProtocol(protocol: BusProtocol) {
    const preset = PRESETS.find((entry) => entry.configuration.protocol === protocol);
    if (preset) {
      setState(presetState(preset));
      setFault("none");
    }
  }

  return (
    <div
      role="group"
      aria-label="Bus timing configuration"
      onKeyDown={(event) => {
        // Keep the neighboring oscilloscope's window-level Space shortcut from
        // cancelling native button activation or scrolling inside this studio.
        if (event.code === "Space") event.stopPropagation();
      }}
      className="min-w-0 rounded-[var(--radius-panel)] border border-border bg-surface p-[var(--space-4)] sm:p-[var(--space-6)]"
    >
      <fieldset className="min-w-0 border-0 p-0 pb-[var(--space-6)]">
        <legend className={`${LABEL_CLASS} mb-[var(--space-3)]`}>Protocol</legend>
        <div className="flex flex-wrap gap-[var(--space-6)]">
          {(["i2c", "spi"] as const).map((protocol) => (
            <label key={protocol} className="inline-flex items-center gap-[var(--space-2)] text-ink">
              <input
                type="radio"
                name={`${baseId}-protocol`}
                value={protocol}
                checked={draft.protocol === protocol}
                onChange={() => selectProtocol(protocol)}
                className="accent-accent"
              />
              {protocol === "i2c" ? "I2C" : "SPI"}
            </label>
          ))}
        </div>
      </fieldset>

      <div className={ROW_CLASS}>
        <label htmlFor={`${baseId}-preset`} className={LABEL_CLASS}>Preset template</label>
        <div className="min-w-0 space-y-[var(--space-2)]">
          <select
            id={`${baseId}-preset`}
            value={state.presetId}
            onChange={(event) => {
              const preset = PRESETS.find((entry) => entry.id === event.target.value);
              if (preset) {
                setState(presetState(preset));
                setFault("none");
              }
            }}
            aria-describedby={`${baseId}-preset-description`}
            className={CONTROL_CLASS}
          >
            {availablePresets.map((preset) => <option key={preset.id} value={preset.id}>{preset.name}</option>)}
          </select>
          <p id={`${baseId}-preset-description`} className={HELP_CLASS}>{selectedPreset.description}</p>
          <p className={HELP_CLASS}>
            {state.modified ? "Configuration modified from this template. " : ""}
            Selecting a template or switching protocol replaces the current inputs.
          </p>
        </div>
      </div>

      {draft.protocol === "i2c" ? (
        <>
          <div className={ROW_CLASS}>
            <label htmlFor={`${baseId}-speed`} className={LABEL_CLASS}>I2C clock</label>
            <select
              id={`${baseId}-speed`}
              value={draft.frequencyHz}
              onChange={(event) => updateDraft({ ...draft, frequencyHz: event.target.value === "100000" ? 100000 : 400000 })}
              className={CONTROL_CLASS}
            >
              <option value={100000}>Standard Mode (100 kHz)</option>
              <option value={400000}>Fast Mode (400 kHz)</option>
            </select>
          </div>
          <div className={ROW_CLASS}>
            <label htmlFor={`${baseId}-address`} className={LABEL_CLASS}>Seven-bit address</label>
            <div className="min-w-0 space-y-[var(--space-2)]">
              <input
                id={`${baseId}-address`}
                type="text"
                value={draft.address}
                onChange={(event) => updateDraft({ ...draft, address: event.target.value })}
                spellCheck={false}
                autoComplete="off"
                aria-invalid={Boolean(errorFor("address"))}
                aria-describedby={`${baseId}-address-help${errorFor("address") ? ` ${baseId}-address-error` : ""}`}
                className={`${CONTROL_CLASS} font-mono`}
              />
              <p id={`${baseId}-address-help`} className={HELP_CLASS}>Hexadecimal 00–7F. Omit the read/write bit.</p>
              {errorFor("address") && <p id={`${baseId}-address-error`} className="text-status-danger text-[length:var(--text-sm)]">{errorFor("address")}</p>}
            </div>
          </div>
          {draft.transfers.map((transfer, index) => (
            <ByteInput
              key={index}
              id={`${baseId}-phase-${index}`}
              label={`${transfer.direction === "write" ? "Write" : "Simulated read"} phase ${index + 1} bytes`}
              value={transfer.bytes}
              error={errorFor(`transfers.${index}.bytes`)}
              onChange={(bytes) => updateDraft({
                ...draft,
                transfers: draft.transfers.map((entry, entryIndex) => entryIndex === index ? { ...entry, bytes } : entry),
              })}
            />
          ))}
        </>
      ) : (
        <>
          <div className={ROW_CLASS}>
            <label htmlFor={`${baseId}-mode`} className={LABEL_CLASS}>SPI mode</label>
            <div className="min-w-0 space-y-[var(--space-2)]">
              <select
                id={`${baseId}-mode`}
                value={draft.mode}
                onChange={(event) => {
                  const mode = Number(event.target.value);
                  if (mode === 0 || mode === 1 || mode === 2 || mode === 3) updateDraft({ ...draft, mode });
                }}
                aria-describedby={`${baseId}-spi-settings`}
                className={CONTROL_CLASS}
              >
                {([0, 1, 2, 3] satisfies SpiMode[]).map((mode) => (
                  <option key={mode} value={mode}>Mode {mode} (CPOL {mode >> 1}, CPHA {mode & 1})</option>
                ))}
              </select>
              <p id={`${baseId}-spi-settings`} className={HELP_CLASS}>
                Template clock: {draft.frequencyHz / 1000000} MHz. Eight-bit transfers, most significant bit first, active-low chip select.
              </p>
            </div>
          </div>
          <ByteInput
            id={`${baseId}-mosi`}
            label="MOSI transmit bytes"
            value={draft.mosiBytes}
            onChange={(mosiBytes) => updateDraft({ ...draft, mosiBytes })}
            error={errorFor("mosiBytes")}
          />
          <ByteInput
            id={`${baseId}-miso`}
            label="MISO simulated response bytes"
            value={draft.misoBytes}
            onChange={(misoBytes) => updateDraft({ ...draft, misoBytes })}
            error={errorFor("misoBytes")}
          />
        </>
      )}

      <div className={ROW_CLASS}>
        <span className={LABEL_CLASS}>Transaction summary</span>
        <div className="min-w-0 space-y-[var(--space-3)]">
          <p role="status" aria-atomic="true" className={HELP_CLASS}>
            {validation.ok ? "Configuration valid." : "Correct the highlighted inputs to prepare a valid transaction."}
          </p>
          {validation.ok && (
            <dl className="space-y-[var(--space-3)] text-[length:var(--text-sm)]">
              <div>
                <dt className="text-muted">Bus clock</dt>
                <dd className="font-mono text-ink">{validation.value.frequencyHz / 1000} kHz</dd>
              </div>
              {validation.value.protocol === "i2c" ? (
                <>
                  <div>
                    <dt className="text-muted">Address</dt>
                    <dd className="font-mono text-ink">0x{formatHexBytes([validation.value.address])}</dd>
                  </div>
                  {validation.value.transfers.map((transfer, index) => (
                    <div key={index}>
                      <dt className="text-muted">Phase {index + 1}: {transfer.direction === "write" ? "write" : "simulated read"}</dt>
                      <dd className="break-words font-mono text-ink">{formatHexBytes(transfer.bytes)}</dd>
                    </div>
                  ))}
                </>
              ) : (
                <div>
                  <dt className="text-muted">SPI configuration</dt>
                  <dd className="font-mono text-ink">Mode {validation.value.mode}, CPOL {validation.value.mode >> 1}, CPHA {validation.value.mode & 1}</dd>
                </div>
              )}
            </dl>
          )}
        </div>
      </div>
      <DiagnosticInspector protocol={draft.protocol} fault={fault} onFaultChange={setFault} waveform={waveform} configuration={validation.ok ? validation.value : null} />
      {waveform && <Waveform key={`${state.presetId}-${fault}`} waveform={waveform} />}
      {validation.ok && <FirmwarePanel configuration={validation.value} target={firmwareTarget} onTargetChange={setFirmwareTarget} />}
    </div>
  );
}
