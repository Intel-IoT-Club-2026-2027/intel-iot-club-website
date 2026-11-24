import {
  formatHexBytes,
  type BitSample,
  type BusConfiguration,
  type BusWaveform,
  type I2cConfiguration,
  type LogicLevel,
  type ProtocolAnnotation,
  type SignalName,
  type SignalTrack,
  type SignalTransition,
  type SpiConfiguration,
} from "./model";

type DigitalLevel = 0 | 1;

function signal(initial: LogicLevel) {
  const transitions: SignalTransition[] = [{ timeNs: 0, level: initial }];
  return {
    transitions,
    set(timeNs: number, level: LogicLevel) {
      if (transitions[transitions.length - 1].level !== level) transitions.push({ timeNs, level });
    },
  };
}

const bitAt = (byte: number, bitIndex: number): DigitalLevel => ((byte >> bitIndex) & 1) === 1 ? 1 : 0;

/** Ideal zero-rise-time signals; no clock stretching, arbitration or analog RC model.
 * I2C framing/timing reference: https://www.nxp.com/docs/en/user-guide/UM10204.pdf
 * The 60/40 low/high split meets tLOW/tHIGH at both supported rates (Table 11).
 */
function generateI2c(configuration: I2cConfiguration, unresponsiveTarget = false): BusWaveform {
  const period = 1e9 / configuration.frequencyHz;
  const low = period * 0.6;
  const high = period - low;
  const dataDelay = 300; // ns after SCL falling; below tVD;DAT at both rates.
  const scl = signal(1);
  const sda = signal(1);
  const samples: BitSample[] = [];
  const annotations: ProtocolAnnotation[] = [];
  let time = low;
  let byteIndex = 0;

  function annotate(kind: ProtocolAnnotation["kind"], startNs: number, endNs: number, label: string, byteValue?: number) {
    annotations.push({ id: `i2c-${annotations.length}`, kind, startNs, endNs, label, byteValue, signal: "sda" });
  }

  function start(repeated: boolean) {
    if (repeated) {
      // Release SDA while SCL is low, then allow tSU;STA before another START.
      sda.set(time + dataDelay, 1);
      scl.set(time + low, 1);
      time += low * 2;
    }
    sda.set(time, 0);
    annotate(repeated ? "repeated-start" : "start", time, time + high, repeated ? "Repeated START" : "START");
    time += high;
    scl.set(time, 0);
  }

  function clockBit(value: DigitalLevel, bitIndex: number, role: BitSample["role"], label: string) {
    const validFromNs = time + dataDelay;
    sda.set(validFromNs, value);
    scl.set(time + low, 1);
    scl.set(time + period, 0);
    samples.push({
      timeNs: time + low,
      clockSignal: "scl",
      edge: "rising",
      dataSignal: "sda",
      value,
      byteIndex,
      bitIndex,
      role,
      label,
      validFromNs,
      validUntilNs: time + period + dataDelay,
      holdReferenceNs: time + period,
    });
    time += period;
  }

  function sendByte(value: number, address: boolean, label: string) {
    const startNs = time;
    for (let bitIndex = 7; bitIndex >= 0; bitIndex--) {
      const role = address ? (bitIndex === 0 ? "direction" : "address") : "data";
      clockBit(bitAt(value, bitIndex), bitIndex, role,
        address ? (bitIndex === 0 ? "R/W bit" : `Address bit A${bitIndex - 1}`) : `Data bit ${bitIndex}`);
    }
    annotate(address ? "address" : "data", startNs, time, label, value);
  }

  function acknowledge(nack: boolean, controller: boolean) {
    const startNs = time;
    clockBit(nack ? 1 : 0, -1, nack ? "nack" : "ack",
      nack ? (controller ? "Controller NACK (read complete)" : "Target NACK (unresponsive)") : `${controller ? "Controller" : "Target"} ACK`);
    annotate(nack ? "nack" : "ack", startNs, time, nack ? (controller ? "NACK" : "Target NACK") : "ACK");
    byteIndex++;
  }

  for (const [phaseIndex, transfer] of configuration.transfers.entries()) {
    start(phaseIndex > 0);
    const read = transfer.direction === "read";
    sendByte((configuration.address << 1) | (read ? 1 : 0), true,
      `Address 0x${formatHexBytes([configuration.address])} / ${read ? "R" : "W"}`);
    acknowledge(unresponsiveTarget, false);
    if (unresponsiveTarget) break; // Abort at the address NACK; do not invent target data.
    transfer.bytes.forEach((byte, index) => {
      sendByte(byte, false, `${read ? "Read simulated" : "Write"} 0x${formatHexBytes([byte])}`);
      acknowledge(read && index === transfer.bytes.length - 1, read);
    });
  }

  // Prepare SDA low during SCL low; STOP is exclusively the subsequent SDA rise.
  sda.set(time + dataDelay, 0);
  scl.set(time + low, 1);
  time += period;
  sda.set(time, 1);
  annotate("stop", time, time + low, "STOP");
  return {
    protocol: "i2c", clockPeriodNs: period, durationNs: time + low,
    tracks: [{ signal: "scl", transitions: scl.transitions }, { signal: "sda", transitions: sda.transitions }],
    annotations, samples,
  };
}

/** CPHA=0 samples the leading edge; CPHA=1 samples the trailing edge.
 * Reference: https://www.st.com/resource/en/application_note/an5543-guidelines-for-enhanced-spi-communication-on-stm32-mcus-and-mpus-stmicroelectronics.pdf
 * Device-specific delays are not inferred from this ideal digital model.
 */
function generateSpi(configuration: SpiConfiguration): BusWaveform {
  const period = 1e9 / configuration.frequencyHz;
  const half = period / 2;
  const cpol: DigitalLevel = configuration.mode >= 2 ? 1 : 0;
  const cpha = configuration.mode & 1;
  const cs = signal(1);
  const sck = signal(cpol);
  const mosi = signal(0);
  const miso = signal("unknown");
  const samples: BitSample[] = [];
  const annotations: ProtocolAnnotation[] = [];
  const assertedAt = period;
  cs.set(assertedAt, 0);

  configuration.mosiBytes.forEach((byte, byteIndex) => {
    for (let bitIndex = 7; bitIndex >= 0; bitIndex--) {
      const base = assertedAt + (byteIndex * 8 + 7 - bitIndex) * period;
      const leading = base + half;
      const trailing = base + period;
      const launch = cpha === 0 ? base : leading;
      const sampleTime = cpha === 0 ? leading : trailing;
      const validUntilNs = cpha === 0 ? trailing : trailing + half;
      sck.set(leading, cpol === 0 ? 1 : 0);
      sck.set(trailing, cpol);
      const values = [
        { dataSignal: "mosi" as const, value: bitAt(byte, bitIndex), track: mosi },
        { dataSignal: "miso" as const, value: bitAt(configuration.misoBytes[byteIndex], bitIndex), track: miso },
      ];
      for (const { dataSignal, value, track } of values) {
        track.set(launch, value);
        samples.push({
          timeNs: sampleTime, clockSignal: "sck", edge: cpol === cpha ? "rising" : "falling",
          dataSignal, value, byteIndex, bitIndex, role: "data",
          label: `${dataSignal === "miso" ? "Simulated MISO" : "MOSI"} bit ${bitIndex}`,
          validFromNs: launch, validUntilNs, holdReferenceNs: sampleTime,
        });
      }
    }
    for (const [dataSignal, value] of [["mosi", byte], ["miso", configuration.misoBytes[byteIndex]]] as const) {
      annotations.push({
        id: `spi-${byteIndex}-${dataSignal}`, kind: "data", signal: dataSignal,
        startNs: assertedAt + byteIndex * 8 * period, endNs: assertedAt + (byteIndex + 1) * 8 * period,
        label: `${dataSignal === "miso" ? "MISO simulated" : "MOSI"} 0x${formatHexBytes([value])}`, byteValue: value,
      });
    }
  });
  const releasedAt = assertedAt + configuration.mosiBytes.length * 8 * period + half;
  cs.set(releasedAt, 1);
  miso.set(releasedAt, "unknown");
  annotations.push({ id: "spi-cs", kind: "chip-select", signal: "cs", startNs: assertedAt, endNs: releasedAt, label: "CS asserted (active low)" });
  return {
    protocol: "spi", clockPeriodNs: period, durationNs: releasedAt + period,
    tracks: [
      { signal: "cs", transitions: cs.transitions }, { signal: "sck", transitions: sck.transitions },
      { signal: "mosi", transitions: mosi.transitions }, { signal: "miso", transitions: miso.transitions },
    ], annotations, samples,
  };
}

/** Input must come from the validated configuration boundary in model.ts. */
export function generateBusWaveform(configuration: BusConfiguration, options: { unresponsiveI2cTarget?: boolean } = {}): BusWaveform {
  return configuration.protocol === "i2c" ? generateI2c(configuration, options.unresponsiveI2cTarget) : generateSpi(configuration);
}

export function levelAt(track: SignalTrack, timeNs: number): LogicLevel {
  let level = track.transitions[0].level;
  for (const transition of track.transitions) {
    if (transition.timeNs > timeNs) break;
    level = transition.level;
  }
  return level;
}

export function samplingTimes(waveform: BusWaveform): number[] {
  return [...new Set(waveform.samples.map((sample) => sample.timeNs))];
}

export function inspectTiming(waveform: BusWaveform, sampleIndex: number) {
  const times = samplingTimes(waveform);
  const index = Math.max(0, Math.min(Math.round(sampleIndex), times.length - 1));
  const timeNs = times[index];
  return {
    index, timeNs,
    levels: waveform.tracks.map((track) => ({ signal: track.signal, level: levelAt(track, timeNs) })),
    samples: waveform.samples.filter((sample) => sample.timeNs === timeNs).map((sample) => ({
      ...sample,
      setupNs: sample.clockValid === false || sample.timingUncertain || sample.value === "unknown" ? null : sample.timeNs - sample.validFromNs,
      holdNs: sample.clockValid === false || sample.timingUncertain || sample.value === "unknown" ? null : sample.validUntilNs - sample.holdReferenceNs,
    })),
  };
}

/** Snap a pointer time to the nearest sampling edge, including the endpoints. */
export function nearestSampleIndex(waveform: BusWaveform, timeNs: number): number {
  return samplingTimes(waveform).reduce((best, time, index, times) =>
    Math.abs(time - timeNs) < Math.abs(times[best] - timeNs) ? index : best, 0);
}

export function signalLabel(signal: SignalName): string {
  return signal === "miso" ? "MISO (simulated)" : signal.toUpperCase();
}
