export type BusProtocol = "i2c" | "spi";
export type I2cFrequencyHz = 100000 | 400000;
export type SpiMode = 0 | 1 | 2 | 3;
export type LogicLevel = 0 | 1 | "unknown";
export type SignalName = "scl" | "sda" | "cs" | "sck" | "mosi" | "miso";

export const MAX_BYTES_PER_PHASE = 64;

export interface I2cTransfer {
  direction: "write" | "read";
  bytes: readonly number[];
}

export interface I2cConfiguration {
  protocol: "i2c";
  frequencyHz: I2cFrequencyHz;
  /** Unshifted seven-bit address; the generator supplies the direction bit. */
  address: number;
  /** Adjacent phases are joined with a repeated START, with one final STOP. */
  transfers: readonly I2cTransfer[];
}

export interface SpiConfiguration {
  protocol: "spi";
  frequencyHz: number;
  mode: SpiMode;
  bitOrder: "msb-first";
  chipSelect: "active-low";
  mosiBytes: readonly number[];
  /** Simulated response, including a byte for every transmitted byte. */
  misoBytes: readonly number[];
}

export type BusConfiguration = I2cConfiguration | SpiConfiguration;

export interface BusPreset {
  id: string;
  name: string;
  description: string;
  configuration: BusConfiguration;
}

/** Waveform time is measured in nanoseconds, independently of SVG coordinates. */
export interface SignalTransition {
  timeNs: number;
  level: LogicLevel;
}

export interface SignalTrack {
  signal: SignalName;
  /** First entry establishes the level at time zero; later times increase. */
  transitions: readonly SignalTransition[];
  /** Illustrative normalized voltage, not measured analog data. */
  analogPoints?: readonly { timeNs: number; fraction: number }[];
}

export interface ProtocolAnnotation {
  id: string;
  kind: "start" | "repeated-start" | "stop" | "address" | "ack" | "nack" | "data" | "chip-select";
  startNs: number;
  endNs: number;
  label: string;
  byteValue?: number;
  signal?: SignalName;
}

export interface BitSample {
  timeNs: number;
  clockSignal: "scl" | "sck";
  edge: "rising" | "falling";
  dataSignal: "sda" | "mosi" | "miso";
  value: LogicLevel;
  byteIndex: number;
  bitIndex: number;
  role: "address" | "direction" | "data" | "ack" | "nack";
  label: string;
  /** Scheduled per-bit valid window, including unchanged consecutive bits. */
  validFromNs: number;
  validUntilNs: number;
  /** I2C uses SCL falling; SPI uses the sampling edge as its hold reference. */
  holdReferenceNs: number;
  expectedValue?: LogicLevel;
  issue?: string;
  clockValid?: boolean;
  timingUncertain?: boolean;
}

export interface BusWaveform {
  protocol: BusProtocol;
  clockPeriodNs: number;
  durationNs: number;
  tracks: readonly SignalTrack[];
  annotations: readonly ProtocolAnnotation[];
  samples: readonly BitSample[];
  diagnosticNote?: string;
}

export interface ValidationIssue {
  field: string;
  message: string;
}

export type ValidationResult<T> =
  | { ok: true; value: T }
  | { ok: false; issues: readonly ValidationIssue[] };

export type BusDraft =
  | {
      protocol: "i2c";
      frequencyHz: I2cFrequencyHz;
      address: string;
      transfers: readonly { direction: "write" | "read"; bytes: string }[];
    }
  | {
      protocol: "spi";
      frequencyHz: number;
      mode: SpiMode;
      mosiBytes: string;
      misoBytes: string;
    };

function invalid(field: string, message: string): ValidationResult<never> {
  return { ok: false, issues: [{ field, message }] };
}

export function formatHexBytes(bytes: readonly number[]): string {
  return bytes.map((byte) => byte.toString(16).toUpperCase().padStart(2, "0")).join(" ");
}

export function parseHexBytes(input: string, field = "bytes"): ValidationResult<readonly number[]> {
  const trimmed = input.trim();
  if (!trimmed) return invalid(field, "Enter at least one hexadecimal byte.");
  const tokens = trimmed.split(/\s+/);
  if (tokens.length > MAX_BYTES_PER_PHASE) {
    return invalid(field, `Enter at most ${MAX_BYTES_PER_PHASE} bytes per phase.`);
  }
  const invalidIndex = tokens.findIndex((token) => !/^(?:0x)?[\da-f]{1,2}$/i.test(token));
  if (invalidIndex !== -1) {
    return invalid(field, `Byte ${invalidIndex + 1} must be 00–FF, optionally prefixed with 0x. Separate bytes with spaces.`);
  }
  return { ok: true, value: tokens.map((token) => Number.parseInt(token.replace(/^0x/i, ""), 16)) };
}

export function parseI2cAddress(input: string): ValidationResult<number> {
  if (!/^(?:0x)?[\da-f]{1,2}$/i.test(input.trim())) {
    return invalid("address", "Enter a seven-bit hexadecimal address from 00 to 7F.");
  }
  const address = Number.parseInt(input.trim().replace(/^0x/i, ""), 16);
  return address <= 0x7f
    ? { ok: true, value: address }
    : invalid("address", "Use an unshifted seven-bit address from 00 to 7F; omit the read/write bit.");
}

export function createBusDraft(configuration: BusConfiguration): BusDraft {
  if (configuration.protocol === "i2c") {
    return {
      protocol: "i2c",
      frequencyHz: configuration.frequencyHz,
      address: formatHexBytes([configuration.address]),
      transfers: configuration.transfers.map((transfer) => ({
        direction: transfer.direction,
        bytes: formatHexBytes(transfer.bytes),
      })),
    };
  }
  return {
    protocol: "spi",
    frequencyHz: configuration.frequencyHz,
    mode: configuration.mode,
    mosiBytes: formatHexBytes(configuration.mosiBytes),
    misoBytes: formatHexBytes(configuration.misoBytes),
  };
}

export function validateBusDraft(draft: BusDraft): ValidationResult<BusConfiguration> {
  const issues: ValidationIssue[] = [];
  if (draft.protocol === "i2c") {
    const address = parseI2cAddress(draft.address);
    if (!address.ok) issues.push(...address.issues);
    if (draft.frequencyHz !== 100000 && draft.frequencyHz !== 400000) {
      issues.push({ field: "frequencyHz", message: "Choose Standard Mode (100 kHz) or Fast Mode (400 kHz)." });
    }
    if (!draft.transfers.length) {
      issues.push({ field: "transfers", message: "Add at least one transfer phase." });
    }
    const transfers: I2cTransfer[] = [];
    draft.transfers.forEach((transfer, index) => {
      const bytes = parseHexBytes(transfer.bytes, `transfers.${index}.bytes`);
      if (bytes.ok) transfers.push({ direction: transfer.direction, bytes: bytes.value });
      else issues.push(...bytes.issues);
    });
    if (issues.length || !address.ok) return { ok: false, issues };
    return { ok: true, value: { protocol: "i2c", frequencyHz: draft.frequencyHz, address: address.value, transfers } };
  }

  const mosi = parseHexBytes(draft.mosiBytes, "mosiBytes");
  const miso = parseHexBytes(draft.misoBytes, "misoBytes");
  if (!mosi.ok) issues.push(...mosi.issues);
  if (!miso.ok) issues.push(...miso.issues);
  if (!Number.isSafeInteger(draft.frequencyHz) || draft.frequencyHz <= 0) {
    issues.push({ field: "frequencyHz", message: "Clock frequency must be a positive integer in hertz." });
  }
  if (![0, 1, 2, 3].includes(draft.mode)) {
    issues.push({ field: "mode", message: "Choose SPI Mode 0, 1, 2 or 3." });
  }
  if (mosi.ok && miso.ok && mosi.value.length !== miso.value.length) {
    issues.push({ field: "misoBytes", message: "Provide one simulated MISO byte for every MOSI byte, including command and dummy bytes." });
  }
  if (issues.length || !mosi.ok || !miso.ok) return { ok: false, issues };
  return {
    ok: true,
    value: {
      protocol: "spi",
      frequencyHz: draft.frequencyHz,
      mode: draft.mode,
      bitOrder: "msb-first",
      chipSelect: "active-low",
      mosiBytes: mosi.value,
      misoBytes: miso.value,
    },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isByteArray(value: unknown): value is number[] {
  return Array.isArray(value) && value.length > 0 && value.length <= MAX_BYTES_PER_PHASE &&
    value.every((byte) => Number.isInteger(byte) && byte >= 0 && byte <= 255);
}

function isConfiguration(value: unknown): value is BusConfiguration {
  if (!isRecord(value)) return false;
  if (value.protocol === "i2c") {
    return (value.frequencyHz === 100000 || value.frequencyHz === 400000) &&
      typeof value.address === "number" && Number.isInteger(value.address) && value.address >= 0 && value.address <= 0x7f &&
      Array.isArray(value.transfers) && value.transfers.length > 0 &&
      value.transfers.every((transfer) => isRecord(transfer) &&
        (transfer.direction === "write" || transfer.direction === "read") && isByteArray(transfer.bytes));
  }
  return value.protocol === "spi" && typeof value.frequencyHz === "number" &&
    Number.isSafeInteger(value.frequencyHz) && value.frequencyHz > 0 &&
    (value.mode === 0 || value.mode === 1 || value.mode === 2 || value.mode === 3) &&
    value.bitOrder === "msb-first" && value.chipSelect === "active-low" &&
    isByteArray(value.mosiBytes) && isByteArray(value.misoBytes) && value.mosiBytes.length === value.misoBytes.length;
}

/** Check the JSON boundary instead of asserting that imported data is typed. */
export function loadBusPresets(data: unknown): BusPreset[] {
  if (!Array.isArray(data) || !data.length) throw new Error("Bus timing presets must be a non-empty array.");
  const ids = new Set<string>();
  const presets = data.map((entry, index): BusPreset => {
    if (!isRecord(entry) || typeof entry.id !== "string" || !/^[a-z0-9-]+$/.test(entry.id) ||
      typeof entry.name !== "string" || !entry.name.trim() ||
      typeof entry.description !== "string" || !entry.description.trim() || !isConfiguration(entry.configuration)) {
      throw new Error(`Invalid bus timing preset at index ${index}.`);
    }
    if (ids.has(entry.id)) throw new Error(`Duplicate bus timing preset id: ${entry.id}.`);
    ids.add(entry.id);
    return { id: entry.id, name: entry.name, description: entry.description, configuration: entry.configuration };
  });
  if (!presets.some((preset) => preset.configuration.protocol === "i2c") ||
    !presets.some((preset) => preset.configuration.protocol === "spi")) {
    throw new Error("Bus timing presets must cover both I2C and SPI.");
  }
  return presets;
}
