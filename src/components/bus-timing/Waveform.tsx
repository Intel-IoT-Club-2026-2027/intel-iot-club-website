import { useId, useRef, useState, type PointerEvent } from "react";
import { Button } from "../Button";
import type { BusWaveform, LogicLevel, SignalTrack } from "./model";
import { inspectTiming, nearestSampleIndex, samplingTimes, signalLabel } from "./simulation";

// SVG viewBox geometry, not design-system spacing. Each clock period is 36 units.
const LEFT = 96;
const RIGHT = 24;
const TOP = 112;
const ROW = 56;
const PERIOD_WIDTH = 36;

export function formatTime(timeNs: number): string {
  return timeNs >= 1000 ? `${Number((timeNs / 1000).toFixed(3))} µs` : `${Number(timeNs.toFixed(3))} ns`;
}

function digitalPaths(track: SignalTrack, row: number, scale: number, durationNs: number) {
  const center = TOP + row * ROW;
  const y = (level: LogicLevel) => center + (level === "unknown" ? 0 : level === 1 ? -10 : 10);
  let known = "";
  let unknown = "";
  track.transitions.forEach((transition, index) => {
    const next = track.transitions[index + 1];
    const x1 = LEFT + transition.timeNs * scale;
    const x2 = LEFT + (next?.timeNs ?? durationNs) * scale;
    const horizontal = `M${x1} ${y(transition.level)}H${x2}`;
    if (transition.level === "unknown") unknown += horizontal;
    else known += horizontal;
    if (next) {
      const vertical = `M${x2} ${y(transition.level)}V${y(next.level)}`;
      if (transition.level === "unknown" || next.level === "unknown") unknown += vertical;
      else known += vertical;
    }
  });
  return { known, unknown };
}

export function Waveform({ waveform }: { waveform: BusWaveform }) {
  const id = useId();
  const [cursor, setCursor] = useState(0);
  const scrollRef = useRef<HTMLDivElement>(null);
  const times = samplingTimes(waveform);
  const inspection = inspectTiming(waveform, cursor);
  const scale = PERIOD_WIDTH / waveform.clockPeriodNs;
  const width = LEFT + waveform.durationNs * scale + RIGHT;
  const height = TOP + waveform.tracks.length * ROW;
  const cursorX = LEFT + inspection.timeNs * scale;
  const title = `${waveform.protocol === "i2c" ? "I2C" : "SPI"} timing waveform`;
  const firstFault = waveform.samples.find((sample) => sample.issue && (sample.value === "unknown" || sample.expectedValue !== sample.value))
    ?? waveform.samples.find((sample) => sample.issue);
  const faultyTimes = new Set(waveform.samples.filter((sample) => sample.issue).map((sample) => sample.timeNs));

  function selectSample(index: number, reveal = true) {
    const next = Math.max(0, Math.min(index, times.length - 1));
    setCursor(next);
    if (reveal && scrollRef.current) {
      scrollRef.current.scrollTo({ left: LEFT + times[next] * scale - scrollRef.current.clientWidth / 2, behavior: "auto" });
    }
  }

  function selectPointer(event: PointerEvent<SVGSVGElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - rect.left) * width / rect.width;
    selectSample(nearestSampleIndex(waveform, (x - LEFT) / scale), false);
  }

  return (
    <figure className="min-w-0 space-y-[var(--space-4)] border-t border-border pt-[var(--space-6)]">
      <figcaption id={`${id}-caption`} className="space-y-[var(--space-2)]">
        <h3 className="font-display text-[length:var(--text-h3)]">Digital bus waveform</h3>
        <p className="text-muted text-[length:var(--text-sm)]">
          Select a sampling edge on the trace or use the timing cursor below. Scroll horizontally for the full transaction.
          Read bytes and MISO responses are simulated; dashed levels are unspecified outside the active SPI exchange.
        </p>
        {waveform.diagnosticNote && <p className="text-status-warning text-[length:var(--text-sm)]">{waveform.diagnosticNote}</p>}
      </figcaption>
      <div
        ref={scrollRef}
        role="region"
        aria-label="Scrollable digital waveform"
        tabIndex={0}
        className="max-w-full min-w-0 overflow-x-auto rounded-[var(--radius-control)] border border-border bg-bg"
      >
        <svg
          role="img"
          aria-labelledby={`${id}-title ${id}-description`}
          width={width}
          height={height}
          viewBox={`0 0 ${width} ${height}`}
          className="block max-w-none cursor-crosshair font-mono text-[length:var(--text-xs)]"
          onPointerDown={(event) => {
            if (event.button !== 0) return;
            selectPointer(event);
            // Touch remains available for horizontal scrolling, without capture.
            if (event.pointerType === "mouse") event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={(event) => {
            if (event.pointerType === "mouse" && event.buttons === 1) selectPointer(event);
          }}
          onPointerUp={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
          }}
        >
          <title id={`${id}-title`}>{title}</title>
          <desc id={`${id}-description`}>
            {waveform.tracks.map((track) => signalLabel(track.signal)).join(", ")} tracks with annotated frames.
            Clock period {formatTime(waveform.clockPeriodNs)}. The timing cursor and transaction annotations provide a text alternative.
          </desc>
          {times.map((time) => (
            <line key={time} x1={LEFT + time * scale} x2={LEFT + time * scale} y1={TOP - 24} y2={height - 24} stroke={faultyTimes.has(time) ? "var(--status-danger)" : "var(--border)"} strokeDasharray="2 4" />
          ))}
          {waveform.annotations.map((annotation) => {
            const control = ["start", "repeated-start", "stop", "chip-select"].includes(annotation.kind);
            const lane = control ? 2 : annotation.signal === "miso" || annotation.kind === "ack" || annotation.kind === "nack" ? 1 : 0;
            const x = LEFT + annotation.startNs * scale;
            const end = LEFT + annotation.endNs * scale;
            const y = 16 + lane * 24;
            return (
              <g key={annotation.id}>
                <title>{`${annotation.label}, ${formatTime(annotation.startNs)} to ${formatTime(annotation.endNs)}`}</title>
                <path d={`M${x} ${y + 6}H${end}`} fill="none" stroke="var(--border)" />
                <text x={x + 2} y={y} fill={annotation.kind === "nack" ? "var(--status-warning)" : "var(--ink)"}>{annotation.label}</text>
              </g>
            );
          })}
          {waveform.tracks.map((track, row) => {
            const paths = digitalPaths(track, row, scale, waveform.durationNs);
            const analogPath = track.analogPoints?.map((point, index) => `${index === 0 ? "M" : "L"}${LEFT + point.timeNs * scale} ${TOP + row * ROW + 10 - point.fraction * 20}`).join("");
            return (
              <g key={track.signal}>
                <text x={12} y={TOP + row * ROW + 4} fill="var(--ink)">{track.signal.toUpperCase()}</text>
                <path data-signal={track.signal} data-analog-signal={analogPath ? track.signal : undefined} d={analogPath ?? paths.known} fill="none" stroke={track.signal === "sda" || track.signal === "mosi" || track.signal === "miso" ? "var(--accent)" : "var(--ink)"} strokeWidth={1.5} shapeRendering={analogPath ? "auto" : "crispEdges"} />
                {!analogPath && <path d={paths.unknown} fill="none" stroke="var(--muted)" strokeWidth={1.5} strokeDasharray="4 3" />}
                {waveform.samples.filter((sample) => sample.dataSignal === track.signal && sample.issue).map((sample) => (
                  <circle key={sample.timeNs} data-fault-sample={track.signal} cx={LEFT + sample.timeNs * scale} cy={TOP + row * ROW} r={4} fill="var(--bg)" stroke="var(--status-danger)" strokeWidth={1.5}><title>{sample.issue}</title></circle>
                ))}
              </g>
            );
          })}
          <line data-cursor="true" x1={cursorX} x2={cursorX} y1={TOP - 24} y2={height - 24} stroke="var(--status-warning)" strokeWidth={2} />
          <text x={cursorX + 4} y={height - 8} fill="var(--ink)">{formatTime(inspection.timeNs)}</text>
        </svg>
      </div>

      <div className="space-y-[var(--space-3)]">
        <label htmlFor={`${id}-cursor`} className="block text-ink text-[length:var(--text-sm)]">Timing cursor (sampling edge)</label>
        <input
          id={`${id}-cursor`}
          type="range"
          min={0}
          max={times.length - 1}
          step={1}
          value={inspection.index}
          onChange={(event) => selectSample(Number(event.target.value))}
          aria-valuetext={`Sample ${inspection.index + 1} of ${times.length}, ${formatTime(inspection.timeNs)}`}
          aria-describedby={`${id}-timing-note`}
          className="block w-full accent-accent"
        />
        <div className="flex flex-wrap gap-[var(--space-3)]">
          <Button variant="ghost" disabled={inspection.index === 0} onClick={() => selectSample(inspection.index - 1)}>Previous sample</Button>
          <Button variant="ghost" disabled={inspection.index === times.length - 1} onClick={() => selectSample(inspection.index + 1)}>Next sample</Button>
          {firstFault && <Button variant="ghost" onClick={() => selectSample(nearestSampleIndex(waveform, firstFault.timeNs))}>Inspect first fault</Button>}
        </div>
      </div>

      <div role="region" aria-label="Timing inspection" aria-live="polite" aria-atomic="true" className="space-y-[var(--space-4)] text-[length:var(--text-sm)]">
        <dl className="grid min-w-0 gap-[var(--space-4)] sm:grid-cols-2">
          <div><dt className="text-muted">Cursor time</dt><dd className="font-mono text-ink">{formatTime(inspection.timeNs)}</dd></div>
          <div><dt className="text-muted">Requested clock period</dt><dd className="font-mono text-ink">{formatTime(waveform.clockPeriodNs)}</dd></div>
          <div className="sm:col-span-2"><dt className="text-muted">Signal levels</dt><dd className="break-words font-mono text-ink">{inspection.levels.map(({ signal, level }) => `${signalLabel(signal)}: ${level}`).join(", ")}</dd></div>
        </dl>
        {inspection.samples.map((sample) => (
          <dl key={sample.dataSignal} aria-label={`${signalLabel(sample.dataSignal)} sample`} className="grid min-w-0 gap-[var(--space-3)] border-t border-border pt-[var(--space-3)] sm:grid-cols-2">
            <div><dt className="text-muted">Selected bit</dt><dd className="text-ink">{sample.label}: {sample.value} (byte {sample.byteIndex + 1})</dd></div>
            <div><dt className="text-muted">Sampling edge</dt><dd className="text-ink">{sample.clockSignal.toUpperCase()} {sample.clockValid === false ? `intended ${sample.edge} (not observed)` : sample.edge}</dd></div>
            <div><dt className="text-muted">Data setup before sampling</dt><dd className="font-mono text-ink">{sample.setupNs === null ? "Unavailable under this fault" : formatTime(sample.setupNs)}</dd></div>
            <div><dt className="text-muted">Data hold {waveform.protocol === "i2c" ? "after SCL falling" : "after sampling"}</dt><dd className="font-mono text-ink">{sample.holdNs === null ? "Unavailable under this fault" : formatTime(sample.holdNs)}</dd></div>
            {sample.expectedValue !== undefined && <div><dt className="text-muted">Expected bit without fault</dt><dd className="font-mono text-ink">{sample.expectedValue}</dd></div>}
            {sample.issue && <div className="sm:col-span-2"><dt className="text-muted">Diagnostic finding</dt><dd className="text-status-danger">{sample.issue}</dd></div>}
          </dl>
        ))}
      </div>
      <p id={`${id}-timing-note`} className="text-muted text-[length:var(--text-sm)]">
        Setup and hold describe the modelled per-bit valid window, including consecutive equal bits.
        I2C data hold is referenced to SCL falling; SPI data hold is referenced to its sampling edge.
        {waveform.tracks.some((track) => track.analogPoints)
          ? " Voltage curves illustrate the stated RC assumptions with 30%/70% digital thresholds."
          : " Driven transitions are idealized; released levels can be unknown under a fault."}
        Actual rise times and device timing limits require the hardware datasheet.
        {waveform.protocol === "i2c" && " The final controller NACK ends a normal read; it is not a fault."}
      </p>
      <details className="text-[length:var(--text-sm)]">
        <summary className="cursor-pointer text-accent">Transaction annotations</summary>
        <ol className="list-decimal space-y-[var(--space-2)] pl-[var(--space-6)] pt-[var(--space-3)] text-ink">
          {waveform.annotations.map((annotation) => (
            <li key={annotation.id}>{annotation.label}: {formatTime(annotation.startNs)} to {formatTime(annotation.endNs)}</li>
          ))}
        </ol>
      </details>
    </figure>
  );
}
