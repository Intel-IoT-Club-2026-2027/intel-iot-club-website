import { expect, test } from "@playwright/test";
import presetsData from "../content/bus-timing-presets.json";
import { createBusDraft, loadBusPresets, parseHexBytes, parseI2cAddress, validateBusDraft, type BusWaveform, type I2cConfiguration, type SignalName, type SpiConfiguration, type SpiMode } from "../src/components/bus-timing/model";
import { generateBusWaveform, inspectTiming, levelAt, nearestSampleIndex, samplingTimes } from "../src/components/bus-timing/simulation";
import { applicableFaults, RC_RISE_30_70_NS, simulateBus } from "../src/components/bus-timing/faults";
import { generateFirmwareExample } from "../src/components/bus-timing/firmware";

const presets = loadBusPresets(presetsData);
function track(waveform: BusWaveform, signal: SignalName) {
  const result = waveform.tracks.find((entry) => entry.signal === signal);
  if (!result) throw new Error(`Missing track: ${signal}`);
  return result;
}
function i2c(frequencyHz: 100000 | 400000 = 100000): I2cConfiguration {
  return { protocol: "i2c", frequencyHz, address: 0x50, transfers: [{ direction: "write", bytes: [0x10] }, { direction: "read", bytes: [0x12, 0x34] }] };
}
function spi(mode: SpiMode): SpiConfiguration {
  return { protocol: "spi", frequencyHz: 1000000, mode, bitOrder: "msb-first", chipSelect: "active-low", mosiBytes: [0xa5, 0x3c], misoBytes: [0x96, 0x0f] };
}

test("all four presets validate, round-trip and generate deterministic bounded transitions", () => {
  expect(presets).toHaveLength(4);
  for (const preset of presets) {
    const before = JSON.stringify(preset);
    expect(validateBusDraft(createBusDraft(preset.configuration))).toEqual({ ok: true, value: preset.configuration });
    const waveform = generateBusWaveform(preset.configuration);
    expect(generateBusWaveform(preset.configuration)).toEqual(waveform);
    expect(JSON.stringify(preset)).toBe(before);
    for (const signal of waveform.tracks) {
      expect(signal.transitions[0].timeNs).toBe(0);
      signal.transitions.forEach((event, index) => {
        expect(event.timeNs).toBeLessThanOrEqual(waveform.durationNs);
        if (index > 0) {
          expect(event.timeNs).toBeGreaterThan(signal.transitions[index - 1].timeNs);
          expect(event.level).not.toBe(signal.transitions[index - 1].level);
        }
      });
    }
    for (const sample of waveform.samples) expect(levelAt(track(waveform, sample.dataSignal), sample.timeNs)).toBe(sample.value);
  }
});

test("register read sends seven-bit address + R/W, register, repeated START and normal final NACK", () => {
  const waveform = generateBusWaveform(i2c());
  expect(waveform.tracks.map((entry) => entry.signal)).toEqual(["scl", "sda"]);
  expect(waveform.samples).toHaveLength(45); // five bytes, each with its ninth clock
  const bytes = Array.from({ length: 5 }, (_, byteIndex) => waveform.samples
    .filter((sample) => sample.byteIndex === byteIndex && sample.bitIndex >= 0)
    .reduce((byte, sample) => byte * 2 + Number(sample.value), 0));
  expect(bytes).toEqual([0xa0, 0x10, 0xa1, 0x12, 0x34]);
  expect(waveform.samples.filter((sample) => sample.role === "direction").map((sample) => sample.value)).toEqual([0, 1]);
  expect(waveform.samples.filter((sample) => sample.bitIndex === -1).map((sample) => sample.role)).toEqual(["ack", "ack", "ack", "ack", "nack"]);
  expect(waveform.samples.at(-1)?.label).toBe("Controller NACK (read complete)");
  expect(waveform.annotations.filter((entry) => ["start", "repeated-start", "stop"].includes(entry.kind)).map((entry) => entry.kind)).toEqual(["start", "repeated-start", "stop"]);
  expect(waveform.samples.filter((sample) => sample.byteIndex === 0).map((sample) => sample.bitIndex)).toEqual([7, 6, 5, 4, 3, 2, 1, 0, -1]);
});

for (const frequency of [100000, 400000] as const) {
  test(`I2C ${frequency} Hz keeps SDA stable high-clock except START/STOP and meets digital timing`, () => {
    const waveform = generateBusWaveform(i2c(frequency));
    const scl = track(waveform, "scl");
    const sda = track(waveform, "sda");
    const special = waveform.annotations.filter((annotation) => ["start", "repeated-start", "stop"].includes(annotation.kind));
    const highClockChanges = sda.transitions.slice(1).filter((event) => levelAt(scl, event.timeNs) === 1);
    expect(highClockChanges.map((event) => event.timeNs)).toEqual(special.map((event) => event.startNs));
    expect(highClockChanges.map((event) => event.level)).toEqual([0, 0, 1]);
    expect(levelAt(scl, waveform.durationNs)).toBe(1);
    expect(levelAt(sda, waveform.durationNs)).toBe(1);
    expect(waveform.clockPeriodNs).toBe(frequency === 100000 ? 10000 : 2500);
    for (let index = 1; index < scl.transitions.length - 1; index++) {
      const event = scl.transitions[index];
      const minimum = event.level === 0 ? (frequency === 100000 ? 4700 : 1300) : (frequency === 100000 ? 4000 : 600);
      expect(scl.transitions[index + 1].timeNs - event.timeNs).toBeGreaterThanOrEqual(minimum);
    }
    for (let index = 0; index < waveform.samples.length; index++) {
      const sample = waveform.samples[index];
      const inspected = inspectTiming(waveform, index).samples[0];
      expect(inspected.setupNs).toBeGreaterThanOrEqual(frequency === 100000 ? 250 : 100);
      expect(inspected.holdNs).toBe(300);
      expect(inspected.holdReferenceNs).toBeGreaterThan(sample.timeNs);
      if (index % 9 > 0) expect(sample.timeNs - waveform.samples[index - 1].timeNs).toBe(waveform.clockPeriodNs);
    }
  });
}

test("I2C burst write acknowledges every byte without a repeated START or normal read NACK", () => {
  const waveform = generateBusWaveform(presets[1].configuration);
  expect(waveform.samples).toHaveLength(45);
  expect(waveform.samples.filter((sample) => sample.role === "ack")).toHaveLength(5);
  expect(waveform.annotations.some((entry) => entry.kind === "repeated-start" || entry.kind === "nack")).toBe(false);
});

for (const mode of [0, 1, 2, 3] as const) {
  test(`SPI Mode ${mode} has the expected idle level, capture edge, MSB-first duplex bits and setup/hold`, () => {
    const waveform = generateBusWaveform(spi(mode));
    const cpol = mode >= 2 ? 1 : 0;
    const phase = mode % 2;
    const sck = track(waveform, "sck");
    const cs = track(waveform, "cs");
    expect(waveform.tracks.map((entry) => entry.signal)).toEqual(["cs", "sck", "mosi", "miso"]);
    expect(levelAt(sck, 0)).toBe(cpol);
    expect(levelAt(sck, waveform.durationNs)).toBe(cpol);
    expect(sck.transitions).toHaveLength(33);
    expect(waveform.samples.filter((sample) => sample.dataSignal === "mosi").map((sample) => sample.value).join("")).toBe("1010010100111100");
    expect(waveform.samples.filter((sample) => sample.dataSignal === "miso").map((sample) => sample.value).join("")).toBe("1001011000001111");
    expect(waveform.samples[0].timeNs).toBe(phase === 0 ? 1500 : 2000);
    expect(cs.transitions.map((entry) => entry.level)).toEqual([1, 0, 1]);
    expect(cs.transitions.at(-1)!.timeNs).toBeGreaterThan(waveform.samples.at(-1)!.timeNs);
    expect(levelAt(track(waveform, "miso"), 0)).toBe("unknown");
    expect(levelAt(track(waveform, "miso"), waveform.durationNs)).toBe("unknown");
    for (const sample of waveform.samples) {
      expect(sample.edge).toBe(mode === 0 || mode === 3 ? "rising" : "falling");
      expect(levelAt(sck, sample.timeNs - 1)).toBe(sample.edge === "rising" ? 0 : 1);
      expect(levelAt(sck, sample.timeNs)).toBe(sample.edge === "rising" ? 1 : 0);
      expect(levelAt(cs, sample.timeNs)).toBe(0);
      expect(sample.timeNs - sample.validFromNs).toBe(500);
      expect(sample.validUntilNs - sample.holdReferenceNs).toBe(500);
      expect(track(waveform, sample.dataSignal).transitions.some((event) => event.timeNs === sample.timeNs)).toBe(false);
    }
  });
}

test("cursor inspection clamps endpoints, snaps to edges and returns both simultaneous SPI bits", () => {
  const waveform = generateBusWaveform(spi(1));
  const times = samplingTimes(waveform);
  expect(times).toHaveLength(16);
  expect(inspectTiming(waveform, -10).index).toBe(0);
  expect(inspectTiming(waveform, 999).index).toBe(15);
  expect(nearestSampleIndex(waveform, 0)).toBe(0);
  expect(nearestSampleIndex(waveform, 1e9)).toBe(15);
  expect(nearestSampleIndex(waveform, times[3] + 100)).toBe(3);
  expect(inspectTiming(waveform, 0).samples.map((sample) => sample.dataSignal)).toEqual(["mosi", "miso"]);
  expect(inspectTiming(waveform, 0).samples.map((sample) => sample.setupNs)).toEqual([500, 500]);
});

test("validation rejects partial hex, oversized payloads, shifted addresses and unequal duplex lengths", () => {
  for (const text of ["", "0x", "GG", "AA55", "100", "FF,01", "12junk"]) expect(parseHexBytes(text).ok).toBe(false);
  expect(parseHexBytes(" 0xAA\t55\n0X0f ")).toEqual({ ok: true, value: [170, 85, 15] });
  expect(parseHexBytes(Array(64).fill("AA").join(" ")).ok).toBe(true);
  expect(parseHexBytes(Array(65).fill("AA").join(" ")).ok).toBe(false);
  expect(parseI2cAddress("80").ok).toBe(false);
  const draft = createBusDraft(spi(0));
  if (draft.protocol !== "spi") throw new Error("Expected SPI draft");
  expect(validateBusDraft({ ...draft, misoBytes: "00" }).ok).toBe(false);
});

test("faults are protocol-scoped, reject incompatible selections and do not mutate configuration", () => {
  expect(applicableFaults("spi").map((entry) => entry.id)).toEqual(["none", "spi-phase-mismatch"]);
  expect(applicableFaults("i2c").map((entry) => entry.id)).toEqual(["none", "i2c-weak-pullups", "i2c-missing-pullups", "i2c-nack"]);
  expect(() => simulateBus(spi(0), "i2c-nack")).toThrow();
  expect(() => simulateBus(i2c(), "spi-phase-mismatch")).toThrow();
  const config = i2c();
  const before = JSON.stringify(config);
  for (const { id } of applicableFaults("i2c")) simulateBus(config, id);
  expect(JSON.stringify(config)).toBe(before);
  expect(simulateBus(config)).toEqual(generateBusWaveform(config));
});

test("unresponsive address produces nine clocks, SDA high on NACK, STOP and no invented payload", () => {
  const waveform = simulateBus(i2c(), "i2c-nack");
  expect(waveform.samples).toHaveLength(9);
  const nack = waveform.samples[8];
  expect(nack.role).toBe("nack");
  expect(nack.label).toBe("Target NACK (unresponsive)");
  expect(nack.value).toBe(1);
  expect(nack.expectedValue).toBe(0);
  expect(levelAt(track(waveform, "sda"), nack.timeNs)).toBe(1);
  expect(levelAt(track(waveform, "scl"), nack.timeNs)).toBe(1);
  expect(inspectTiming(waveform, 8).samples[0].setupNs).toBe(5700);
  expect(waveform.annotations.map((entry) => entry.kind)).toEqual(["start", "address", "nack", "stop"]);
  expect(waveform.durationNs).toBeLessThan(generateBusWaveform(i2c()).durationNs);
  const normal = simulateBus(i2c()).samples.at(-1)!;
  expect(normal.label).toBe("Controller NACK (read complete)");
  expect(normal.issue).toBeUndefined();
});

test("floating releases stay unknown and cannot establish SCL capture edges", () => {
  const baseline = generateBusWaveform(i2c());
  const waveform = simulateBus(i2c(), "i2c-missing-pullups");
  for (const signal of waveform.tracks) {
    expect(signal.analogPoints).toBeUndefined();
    signal.transitions.forEach((event, index) => {
      const ideal = track(baseline, signal.signal).transitions[index];
      expect(event.level).toBe(ideal.level === 1 ? "unknown" : 0);
    });
  }
  expect(waveform.samples.every((sample) => sample.value === "unknown" && sample.clockValid === false)).toBe(true);
  expect(waveform.annotations.every((annotation) => annotation.label.startsWith("Intended "))).toBe(true);
  expect(inspectTiming(waveform, 0).samples[0].setupNs).toBeNull();
  expect(inspectTiming(waveform, 0).samples[0].holdNs).toBeNull();
});

test("illustrative RC produces exponential voltage, threshold delay and lost Fast Mode clock highs", () => {
  const waveform = simulateBus(i2c(400000), "i2c-weak-pullups");
  expect(RC_RISE_30_70_NS).toBeCloseTo(1694.5957, 3);
  const baseline = generateBusWaveform(i2c(400000));
  for (const signal of waveform.tracks) {
    expect(signal.analogPoints!.length).toBeGreaterThan(signal.transitions.length);
    expect(signal.analogPoints!.every((point) => point.fraction >= 0 && point.fraction <= 1)).toBe(true);
  }
  const firstRise = track(baseline, "scl").transitions.find((event) => event.timeNs > 0 && event.level === 1)!;
  const endOfHigh = firstRise.timeNs + 1000;
  const voltage = track(waveform, "scl").analogPoints!.find((point) => point.timeNs === endOfHigh)!;
  expect(voltage.fraction).toBeCloseTo(1 - Math.exp(-0.5), 6);
  expect(voltage.fraction).toBeLessThan(0.7);
  expect(waveform.samples.every((sample) => sample.clockValid === false && sample.value === "unknown")).toBe(true);
  const standard = simulateBus(i2c(), "i2c-weak-pullups");
  expect(standard.samples[0].timeNs).toBeCloseTo(generateBusWaveform(i2c()).samples[0].timeNs + 2407.9456, 3);
  expect(standard.samples.every((sample) => sample.clockValid)).toBe(true);
});

for (const mode of [0, 1, 2, 3] as const) {
  test(`CPHA mismatch for Mode ${mode} moves capture edges and marks transitions indeterminate`, () => {
    const baseline = generateBusWaveform(spi(mode));
    const waveform = simulateBus(spi(mode), "spi-phase-mismatch");
    expect(waveform.tracks).toEqual(baseline.tracks);
    expect(waveform.samples[0].timeNs - baseline.samples[0].timeNs).toBe(mode % 2 === 0 ? 500 : -500);
    expect(waveform.samples[0].value).toBe("unknown");
    expect(waveform.samples[0].expectedValue).toBe(1);
    expect(waveform.samples.every((sample) => sample.issue)).toBe(true);
    expect(waveform.samples.some((sample) => sample.value !== "unknown")).toBe(true);
    for (const sample of waveform.samples) {
      expect(levelAt(track(waveform, "cs"), sample.timeNs)).toBe(0);
      expect(levelAt(track(waveform, "sck"), sample.timeNs)).toBe(sample.edge === "rising" ? 1 : 0);
    }
    expect(inspectTiming(waveform, 0).samples.every((sample) => sample.setupNs === null && sample.holdNs === null)).toBe(true);
  });
}

test("phase mismatch does not force corruption of unchanged bits", () => {
  const waveform = simulateBus({ ...spi(0), mosiBytes: [255, 255], misoBytes: [255, 255] }, "spi-phase-mismatch");
  expect(waveform.samples.every((sample) => sample.value === 1)).toBe(true);
  expect(waveform.samples.every((sample) => sample.issue?.includes("unchanged bit"))).toBe(true);
});

for (const frequencyHz of [100000, 400000] as const) {
  test(`I2C firmware targets use ${frequencyHz} Hz, correct address conventions and explicit board pins`, () => {
    const idf = generateFirmwareExample(i2c(frequencyHz), "esp-idf");
    const hal = generateFirmwareExample(i2c(frequencyHz), "stm32-hal");
    expect(idf.code).toContain(`.scl_speed_hz = ${frequencyHz}`);
    expect(idf.code).toContain(".device_address = 0x50");
    expect(idf.code).toContain("i2c_new_master_bus");
    expect(idf.code).toContain(".flags.enable_internal_pullup = false");
    expect(idf.code).toContain("GPIO_NUM_21");
    expect(idf.code).not.toContain("i2c_driver_install");
    expect(hal.code).toContain(`.Init.ClockSpeed = ${frequencyHz}U`);
    expect(hal.code).toContain("LAB_TARGET_ADDRESS_7BIT << 1");
    expect(hal.code).toContain(".Init.OwnAddress1 = 0");
    expect(hal.code).toContain("GPIO_AF4_I2C1");
    expect(hal.code).not.toMatch(/\.Timing\s*=/);
    expect(idf.targetLabel).toContain("v5.3.2");
    expect(hal.targetLabel).toContain("STM32F407VG");
    expect(hal.assumptions.join(" ")).toContain("not been compiled");
  });
}

for (const mode of [0, 1, 2, 3] as const) {
  test(`SPI Mode ${mode} firmware reflects polarity/phase and requested rate without invented clock registers`, () => {
    const configuration = { ...spi(mode), frequencyHz: 2000000 };
    const idf = generateFirmwareExample(configuration, "esp-idf");
    const hal = generateFirmwareExample(configuration, "stm32-hal");
    expect(idf.code).toContain(`.mode = ${mode}`);
    expect(idf.code).toContain(".clock_speed_hz = 2000000");
    expect(idf.code).toContain("SPI_CLK_SRC_DEFAULT");
    expect(idf.code).toContain("SPI2_HOST");
    expect(hal.code).toContain(mode >= 2 ? "SPI_POLARITY_HIGH" : "SPI_POLARITY_LOW");
    expect(hal.code).toContain(mode % 2 === 1 ? "SPI_PHASE_2EDGE" : "SPI_PHASE_1EDGE");
    expect(hal.code).toContain("LAB_SPI_REQUEST_HZ 2000000U");
    expect(hal.code).toContain("HAL_RCC_GetPCLK2Freq()");
    for (const divisor of [2, 4, 8, 16, 32, 64, 128, 256]) expect(hal.code).toContain(`{${divisor}U, SPI_BAUDRATEPRESCALER_${divisor}}`);
    expect(hal.code).toContain("(uint64_t)pclk <= (uint64_t)LAB_SPI_REQUEST_HZ * choices[index].divisor");
    expect(hal.code).toContain("return HAL_ERROR");
    expect(hal.code).not.toContain("TIMINGR =");
    expect(hal.assumptions.join(" ")).toContain("exact match is not guaranteed");
  });
}
