import type { BusConfiguration, BusProtocol, BusWaveform, LogicLevel, SignalTrack, SignalTransition } from "./model";
import { generateBusWaveform, levelAt } from "./simulation";

export const FAULT_SCENARIOS = [
  { id: "none", protocol: "both", name: "No fault", explanation: "Ideal digital signals and compatible bus settings.", steps: [] },
  {
    id: "i2c-weak-pullups", protocol: "i2c", name: "Weak pull-ups (illustrative RC)",
    explanation: "Both lines use an illustrative 10 kΩ pull-up and 200 pF load: τ = 2 µs and 30–70% rise time ≈ 1.695 µs. Released lines charge exponentially; this is not a floating bus. A precharged idle bus and instantaneous low-going edges are assumed. Intended annotations are not a reliable decode. At 400 kHz the SCL high window can end before the line reaches 70% of VDD.",
    steps: [
      "Probe SDA and SCL with a low-capacitance probe and a short ground connection. Trigger on START or a slow SCL rise.",
      "Measure 30–70% rise time and verify that the high voltage is reached before sampling. Compare with the selected mode and device datasheet; probe capacitance also loads the bus.",
      "Check fitted resistor values, bus capacitance, connectors and parallel pull-ups. Recalculate pull-up limits before changing resistance; verify low-level sink current as well as rise time.",
    ],
  },
  {
    id: "i2c-missing-pullups", protocol: "i2c", name: "Missing pull-ups (floating release)",
    explanation: "Driven-low portions remain low, but a released SDA or SCL is unknown, shown dashed. No exponential curve, stable high voltage or valid clock edge is assumed. Cursor positions and annotations show intended traffic, not a successfully decoded transfer. Real leakage, coupling and intermittent connections can produce unpredictable readings.",
    steps: [
      "Use an oscilloscope to check idle voltage and released intervals on both lines. A logic analyzer's digital HIGH alone does not establish a healthy pull-up.",
      "With power removed, inspect continuity and resistance to the intended pull-up rail, including jumpers, connectors and fitted parts. Check the board schematic for internal or module pull-ups.",
      "Confirm a common ground and compatible voltage rails, then restore appropriate external pull-ups and repeat the analog rise-time measurement. Do not model a missing resistor as a known slow rise.",
    ],
  },
  {
    id: "i2c-nack", protocol: "i2c", name: "NACK / unresponsive target",
    explanation: "The target does not pull SDA low during the address byte's ninth clock. The controller sees HIGH (NACK), aborts and sends STOP. No register or response bytes are transferred. This differs from the controller's intentional final NACK after a successful read.",
    steps: [
      "Trigger on START and count eight address/direction clocks followed by the ninth acknowledgement clock. Verify that SDA stays high on the ninth pulse.",
      "Check target power, reset, wiring, address straps and the unshifted seven-bit address. Confirm the target is ready and the requested clock is supported.",
      "Compare with a successful read: the target ACKs its address, and only the controller's last read-byte NACK ends the transfer normally.",
    ],
  },
  {
    id: "spi-phase-mismatch", protocol: "spi", name: "SPI CPHA mismatch",
    explanation: "The transmitter keeps the selected SPI mode, but the receiver uses the opposite CPHA with the same CPOL. Red markers show incompatible capture edges. A capture at a data transition has no timing margin and is marked unknown, not forced to a fabricated bit value. Consecutive equal bits can still look correct, so corruption depends on the data pattern and hardware delays.",
    steps: [
      "Capture CS, SCK, MOSI and MISO together. Determine the idle clock level and compare the device's required launch/capture edges with the configured CPOL and CPHA.",
      "Zoom into a changing bit and measure setup/hold around the receiver's capture edge. Look for bit shifts or pattern-dependent errors; try a known alternating test pattern.",
      "Match both devices' SPI mode and verify CS timing and propagation delay against their datasheets. A decoder configured with the same wrong mode can conceal the problem.",
    ],
  },
] as const;

export type BusFault = typeof FAULT_SCENARIOS[number]["id"];
export const RC_TAU_NS = 2000;
export const RC_RISE_30_70_NS = RC_TAU_NS * Math.log(0.7 / 0.3);
const RISE_30_NS = -RC_TAU_NS * Math.log(0.7);
const RISE_70_NS = -RC_TAU_NS * Math.log(0.3);

export function applicableFaults(protocol: BusProtocol) {
  return FAULT_SCENARIOS.filter((scenario) => scenario.protocol === "both" || scenario.protocol === protocol);
}

function append(events: SignalTransition[], timeNs: number, level: LogicLevel) {
  if (!events.length || events[events.length - 1].level !== level) events.push({ timeNs, level });
}

/** Normalized RC response with instantaneous discharge. This does not predict floating voltage.
 * Thresholds/rise-time definition: NXP UM10204, Figure 41.
 */
function slowRiseTrack(track: SignalTrack, durationNs: number): SignalTrack {
  const transitions: SignalTransition[] = [];
  const analogPoints: { timeNs: number; fraction: number }[] = [];
  track.transitions.forEach((event, index) => {
    const end = track.transitions[index + 1]?.timeNs ?? durationNs;
    if (event.level === 0 || index === 0) {
      const level = event.level === 0 ? 0 : 1;
      append(transitions, event.timeNs, level);
      analogPoints.push({ timeNs: event.timeNs, fraction: level }, { timeNs: end, fraction: level });
    } else {
      if (event.timeNs + RISE_30_NS < end) append(transitions, event.timeNs + RISE_30_NS, "unknown");
      if (event.timeNs + RISE_70_NS < end) append(transitions, event.timeNs + RISE_70_NS, 1);
      // Twelve samples per charging segment are sufficient for an illustrative SVG curve.
      for (let step = 0; step <= 12; step++) {
        const elapsed = (end - event.timeNs) * step / 12;
        analogPoints.push({ timeNs: event.timeNs + elapsed, fraction: 1 - Math.exp(-elapsed / RC_TAU_NS) });
      }
    }
  });
  return { ...track, transitions, analogPoints };
}

function intendedAnnotations(waveform: BusWaveform) {
  return waveform.annotations.map((annotation) => ({ ...annotation, label: `Intended ${annotation.label}` }));
}

function weakPullups(waveform: BusWaveform): BusWaveform {
  const tracks = waveform.tracks.map((track) => slowRiseTrack(track, waveform.durationNs));
  const scl = tracks.find((track) => track.signal === "scl")!;
  const sda = tracks.find((track) => track.signal === "sda")!;
  return {
    ...waveform, tracks, annotations: intendedAnnotations(waveform),
    diagnosticNote: "Illustrative RC voltage and thresholded logic. Annotations show intended traffic. A red marker denotes an unavailable clock/data sample; timing values are withheld for that sample.",
    samples: waveform.samples.map((sample) => {
      const observedEdge = sample.timeNs + RISE_70_NS;
      const clockValid = observedEdge < sample.holdReferenceNs;
      const timeNs = clockValid ? observedEdge : sample.timeNs;
      const value = clockValid ? levelAt(sda, timeNs) : "unknown";
      const lastStable = sda.transitions.filter((event) => event.timeNs <= timeNs && event.level === value).at(-1)?.timeNs ?? sample.validFromNs;
      return {
        ...sample, timeNs, value, expectedValue: sample.value,
        clockValid: clockValid && levelAt(scl, timeNs) === 1,
        validFromNs: Math.max(sample.validFromNs, lastStable),
        timingUncertain: value !== sample.value,
        issue: !clockValid ? "SCL never reaches the assumed 70% high threshold before it is driven low again."
          : value !== sample.value ? "SDA has not reached a reliable value at the delayed clock edge." : undefined,
      };
    }),
  };
}

function missingPullups(waveform: BusWaveform): BusWaveform {
  return {
    ...waveform,
    tracks: waveform.tracks.map((track) => ({ ...track, transitions: track.transitions.map((event) => ({ ...event, level: event.level === 1 ? "unknown" as const : event.level })) })),
    annotations: intendedAnnotations(waveform),
    diagnosticNote: "Released lines are electrically unknown. Cursor positions and annotations are intended events; a valid SCL rising edge and decoded bits cannot be established.",
    samples: waveform.samples.map((sample) => ({
      ...sample, value: "unknown", expectedValue: sample.value, clockValid: false,
      issue: "No pull-up establishes a known SCL high level; this intended clock edge is not observed.",
    })),
  };
}

function phaseMismatch(waveform: BusWaveform, configuration: BusConfiguration): BusWaveform {
  if (configuration.protocol !== "spi") throw new Error("CPHA mismatch requires SPI.");
  const half = waveform.clockPeriodNs / 2;
  const shift = (configuration.mode & 1) === 0 ? half : -half;
  return {
    ...waveform,
    diagnosticNote: "Red markers use the receiver's incompatible CPHA edge; transmitted waveforms stay unchanged. Unknown samples may capture either adjacent bit. Stable equal bits do not prove the mode is correct.",
    samples: waveform.samples.map((sample) => {
      const timeNs = sample.timeNs + shift;
      const track = waveform.tracks.find((entry) => entry.signal === sample.dataSignal)!;
      // Floating-point event equality, not an invented receiver aperture.
      const onTransition = track.transitions.some((event) => Math.abs(event.timeNs - timeNs) < 1e-6);
      return {
        ...sample, timeNs, edge: sample.edge === "rising" ? "falling" as const : "rising" as const,
        value: onTransition ? "unknown" : levelAt(track, timeNs), expectedValue: sample.value,
        holdReferenceNs: timeNs,
        timingUncertain: true,
        issue: onTransition ? "Wrong CPHA captures a changing bit with no setup/hold margin; the result is indeterminate."
          : "Wrong CPHA edge; this unchanged bit may appear correct, but timing compatibility is not established.",
      };
    }),
  };
}

export function simulateBus(configuration: BusConfiguration, fault: BusFault = "none"): BusWaveform {
  if (!applicableFaults(configuration.protocol).some((scenario) => scenario.id === fault)) {
    throw new Error(`Fault ${fault} does not apply to ${configuration.protocol}.`);
  }
  const waveform = generateBusWaveform(configuration, { unresponsiveI2cTarget: fault === "i2c-nack" });
  if (fault === "i2c-weak-pullups") return weakPullups(waveform);
  if (fault === "i2c-missing-pullups") return missingPullups(waveform);
  if (fault === "spi-phase-mismatch") return phaseMismatch(waveform, configuration);
  if (fault === "i2c-nack") {
    return {
      ...waveform, diagnosticNote: "Target address NACK: ninth clock is HIGH and the controller sends STOP. This is not the normal final controller NACK of a completed read.",
      samples: waveform.samples.map((sample) => sample.role === "nack" ? {
        ...sample, expectedValue: 0, issue: "Target did not acknowledge its address; transfer aborted before payload data.",
      } : sample),
    };
  }
  return waveform;
}
