"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useReducedMotion } from "@/src/hooks/useReducedMotion";

export type Timebase = "1ms" | "5ms" | "20ms";
export type VoltageScale = "1V" | "2V" | "3.3V";
export type PwmDuty = 25 | 50 | 75;

export interface HexField {
  offset: string;
  bytes: string;
  name: string;
  description: string;
  valueDecoded: string;
}

export interface ProtocolPacket {
  id: string;
  seq: number;
  timestamp: string;
  nodeId: string;
  nodeName: string;
  protocol: "I2C Bus" | "SPI Stream" | "BLE Radio" | "UART TTL";
  rawBytes: string[];
  fields: HexField[];
  summary: string;
  crcOk: boolean;
}

const DEFAULT_PACKETS: ProtocolPacket[] = [
  {
    id: "pkt-dso-101",
    seq: 101,
    timestamp: "02:24:12.104",
    nodeId: "node-01",
    nodeName: "ESP32-SmartGrocery",
    protocol: "I2C Bus",
    rawBytes: ["AA", "55", "01", "08", "2A", "1E", "4F", "9B"],
    summary: "Barcode EAN-13 tare weight (480.2g), RSSI -58dBm",
    crcOk: true,
    fields: [
      {
        offset: "0x00-0x01",
        bytes: "AA 55",
        name: "Preamble & Sync Word",
        description: "Standard hardware start-of-frame framing delimiter (10101010 01010101)",
        valueDecoded: "0xAA55 (Synchronized)",
      },
      {
        offset: "0x02",
        bytes: "01",
        name: "Transmitter Node ID",
        description: "Cluster device address (Node 01: Smart Grocery Basket ESP32)",
        valueDecoded: "node-01",
      },
      {
        offset: "0x03",
        bytes: "08",
        name: "Payload Octet Count",
        description: "Length of subsequent sensor telemetry bytes",
        valueDecoded: "8 bytes",
      },
      {
        offset: "0x04-0x05",
        bytes: "2A 1E",
        name: "Calibrated Telemetry Payload",
        description: "Tare weight calibrated cell adc reading and optical barcode strobe",
        valueDecoded: "Tare: 480.2g (Status: OK)",
      },
      {
        offset: "0x06-0x07",
        bytes: "4F 9B",
        name: "CRC-16-CCITT Checksum",
        description: "Polynomial X^16 + X^12 + X^5 + 1 error detection word",
        valueDecoded: "0x4F9B (Verified Pass)",
      },
    ],
  },
  {
    id: "pkt-dso-102",
    seq: 102,
    timestamp: "02:24:14.382",
    nodeId: "node-03",
    nodeName: "BME280-EnvironmentalLab",
    protocol: "I2C Bus",
    rawBytes: ["AA", "55", "03", "06", "14", "A2", "E3", "12"],
    summary: "Ambient temp 24.1°C, CO2 412ppm, IAQ index 26",
    crcOk: true,
    fields: [
      {
        offset: "0x00-0x01",
        bytes: "AA 55",
        name: "Preamble & Sync Word",
        description: "Standard hardware start-of-frame framing delimiter",
        valueDecoded: "0xAA55 (Synchronized)",
      },
      {
        offset: "0x02",
        bytes: "03",
        name: "Transmitter Node ID",
        description: "Cluster device address (Node 03: Environmental Chamber BME280)",
        valueDecoded: "node-03",
      },
      {
        offset: "0x03",
        bytes: "06",
        name: "Payload Octet Count",
        description: "Length of atmospheric telemetry block",
        valueDecoded: "6 bytes",
      },
      {
        offset: "0x04-0x05",
        bytes: "14 A2",
        name: "Atmospheric Telemetry",
        description: "Compensated temperature register + relative humidity ratio",
        valueDecoded: "24.1°C / 56.2% RH",
      },
      {
        offset: "0x06-0x07",
        bytes: "E3 12",
        name: "CRC-16-CCITT Checksum",
        description: "CRC error detection word computed over frame payload",
        valueDecoded: "0xE312 (Verified Pass)",
      },
    ],
  },
  {
    id: "pkt-dso-103",
    seq: 103,
    timestamp: "02:24:16.891",
    nodeId: "node-02",
    nodeName: "ESP32-BicycleLocker",
    protocol: "BLE Radio",
    rawBytes: ["AA", "55", "02", "0A", "01", "FE", "89", "4C"],
    summary: "Solenoid locked, battery 92% (4180mV), auth token valid",
    crcOk: true,
    fields: [
      {
        offset: "0x00-0x01",
        bytes: "AA 55",
        name: "Preamble & Sync Word",
        description: "Frame synchronization preamble",
        valueDecoded: "0xAA55 (Synchronized)",
      },
      {
        offset: "0x02",
        bytes: "02",
        name: "Transmitter Node ID",
        description: "Cluster device address (Node 02: Bicycle Locker BLE)",
        valueDecoded: "node-02",
      },
      {
        offset: "0x03",
        bytes: "0A",
        name: "Payload Octet Count",
        description: "Length of locker status block",
        valueDecoded: "10 bytes",
      },
      {
        offset: "0x04-0x05",
        bytes: "01 FE",
        name: "Actuator & Power State",
        description: "Solenoid driver pinout register and battery ADC level",
        valueDecoded: "Solenoid: SECURED / 4180mV",
      },
      {
        offset: "0x06-0x07",
        bytes: "89 4C",
        name: "CRC-16-CCITT Checksum",
        description: "Polynomial error checking word",
        valueDecoded: "0x894C (Verified Pass)",
      },
    ],
  },
  {
    id: "pkt-dso-104",
    seq: 104,
    timestamp: "02:24:19.450",
    nodeId: "node-04",
    nodeName: "Jetson-EdgeVisionRig",
    protocol: "SPI Stream",
    rawBytes: ["AA", "55", "04", "0C", "38", "42", "B5", "A0"],
    summary: "YOLOv8n TensorRT pipeline (28.1 FPS, 35.0ms inference)",
    crcOk: true,
    fields: [
      {
        offset: "0x00-0x01",
        bytes: "AA 55",
        name: "Preamble & Sync Word",
        description: "Hardware synchronizer word",
        valueDecoded: "0xAA55 (Synchronized)",
      },
      {
        offset: "0x02",
        bytes: "04",
        name: "Transmitter Node ID",
        description: "Cluster device address (Node 04: Jetson Orin Nano Edge Vision)",
        valueDecoded: "node-04",
      },
      {
        offset: "0x03",
        bytes: "0C",
        name: "Payload Octet Count",
        description: "Length of TinyML detection record",
        valueDecoded: "12 bytes",
      },
      {
        offset: "0x04-0x05",
        bytes: "38 42",
        name: "Inference Detection Class",
        description: "Class index 0 (Person 0.94 conf) + Class index 1 (Bicycle 0.88)",
        valueDecoded: "Person: 94% / Bicycle: 88%",
      },
      {
        offset: "0x06-0x07",
        bytes: "B5 A0",
        name: "CRC-16-CCITT Checksum",
        description: "Frame verification parity checksum",
        valueDecoded: "0xB5A0 (Verified Pass)",
      },
    ],
  },
];

export function TelemetryWaveformInspector() {
  const prefersReduced = useReducedMotion();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // DSO Controls
  const [userOverrideFrozen, setUserOverrideFrozen] = useState<boolean | null>(null);
  const isFrozen = userOverrideFrozen !== null ? userOverrideFrozen : Boolean(prefersReduced);

  const toggleFrozen = useCallback(() => {
    setUserOverrideFrozen((prev) => (prev !== null ? !prev : !prefersReduced));
  }, [prefersReduced]);

  const [timebase, setTimebase] = useState<Timebase>("5ms");
  const [voltageScale, setVoltageScale] = useState<VoltageScale>("2V");
  const [pwmDuty, setPwmDuty] = useState<PwmDuty>(50);
  const [triggerVoltage, setTriggerVoltage] = useState<number>(1.65); // 0.0V to 3.3V

  // Channel toggles
  const [ch1Visible, setCh1Visible] = useState<boolean>(true); // Analog Vibration
  const [ch2Visible, setCh2Visible] = useState<boolean>(true); // Digital PWM
  const [ch3Visible, setCh3Visible] = useState<boolean>(true); // Bus Logic Analyzer

  // Packet Inspector state
  const [packets] = useState<ProtocolPacket[]>(DEFAULT_PACKETS);
  const [selectedPacketId, setSelectedPacketId] = useState<string>("pkt-dso-101");
  const [selectedByteIndex, setSelectedByteIndex] = useState<number | null>(0);
  const [burstFlash, setBurstFlash] = useState<boolean>(false);

  // Time tracking ref for smooth continuous animation without drift
  const timeRef = useRef<number>(0);
  const animationFrameRef = useRef<number | null>(null);
  const lastFpsCalcRef = useRef<number>(0);
  const frameCountRef = useRef<number>(0);
  const liveFpsRef = useRef<number>(60);

  // Selected Packet resolution
  const activePacket =
    packets.find((p) => p.id === selectedPacketId) ?? packets[0];

  // Resolve active byte field details
  const activeField =
    selectedByteIndex !== null && selectedByteIndex >= 0
      ? activePacket.fields.find((f) => {
          if (f.offset.includes("-")) {
            const [startStr, endStr] = f.offset.replace(/0x/g, "").split("-");
            const start = parseInt(startStr, 16);
            const end = parseInt(endStr, 16);
            return selectedByteIndex >= start && selectedByteIndex <= end;
          }
          const offsetNum = parseInt(f.offset.replace(/0x/g, ""), 16);
          return selectedByteIndex === offsetNum;
        }) ?? activePacket.fields[0]
      : activePacket.fields[0];

  // Trigger burst flash animation on canvas when selecting a packet
  const handleSelectPacket = useCallback((pktId: string) => {
    setSelectedPacketId(pktId);
    setSelectedByteIndex(0);
    setBurstFlash(true);
    const timer = setTimeout(() => setBurstFlash(false), 850);
    return () => clearTimeout(timer);
  }, []);

  // Keyboard shortcut listener: Space to toggle Run/Freeze
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't trigger if focus is in an input or textarea
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement
      ) {
        return;
      }
      if (e.code === "Space") {
        e.preventDefault();
        toggleFrozen();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [toggleFrozen]);

  // Main 60fps HTML5 Canvas Render Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let isRunning = true;
    lastFpsCalcRef.current = performance.now();

    // Timebase multiplier (speed and horizontal stretch)
    const timeScaleFactor =
      timebase === "1ms" ? 2.5 : timebase === "5ms" ? 1.0 : 0.35;

    // Voltage amplitude multiplier
    const voltScaleFactor =
      voltageScale === "1V" ? 1.35 : voltageScale === "2V" ? 1.0 : 0.65;

    const render = (now: number) => {
      if (!isRunning) return;

      // Update FPS counter every ~500ms
      frameCountRef.current += 1;
      if (now - lastFpsCalcRef.current >= 500) {
        liveFpsRef.current = Math.round(
          (frameCountRef.current * 1000) / (now - lastFpsCalcRef.current)
        );
        frameCountRef.current = 0;
        lastFpsCalcRef.current = now;
      }

      // Step simulation clock if not frozen
      if (!isFrozen) {
        timeRef.current += 0.028 * timeScaleFactor;
      }
      const simTime = timeRef.current;

      const width = canvas.width;
      const height = canvas.height;

      // 1. Clear Canvas with Base Color
      ctx.fillStyle = "#0E1117"; // tokens.css var(--bg)
      ctx.fillRect(0, 0, width, height);

      // 2. Draw Authentic DSO Graticule Grid (10 horizontal x 8 vertical divisions)
      const numCols = 10;
      const numRows = 8;
      const colWidth = width / numCols;
      const rowHeight = height / numRows;

      ctx.save();
      ctx.strokeStyle = "#222C3C"; // tokens.css var(--border)
      ctx.lineWidth = 1;
      ctx.setLineDash([2, 4]);

      // Vertical divisions
      for (let c = 1; c < numCols; c++) {
        const x = Math.round(c * colWidth) + 0.5;
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }

      // Horizontal divisions
      for (let r = 1; r < numRows; r++) {
        const y = Math.round(r * rowHeight) + 0.5;
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }

      // Major Center Crosshairs Sub-division Tick Marks
      ctx.setLineDash([]);
      ctx.strokeStyle = "#4A9EBF"; // accent crosshair indicator
      ctx.globalAlpha = 0.25;

      const midX = Math.round(width / 2) + 0.5;
      const midY = Math.round(height / 2) + 0.5;

      // Center horizontal axis
      ctx.beginPath();
      ctx.moveTo(0, midY);
      ctx.lineTo(width, midY);
      ctx.stroke();

      // Center vertical axis
      ctx.beginPath();
      ctx.moveTo(midX, 0);
      ctx.lineTo(midX, height);
      ctx.stroke();

      // Sub-ticks along center axes (5 minor ticks per div)
      for (let i = 0; i <= width; i += colWidth / 5) {
        ctx.beginPath();
        ctx.moveTo(Math.round(i) + 0.5, midY - 3);
        ctx.lineTo(Math.round(i) + 0.5, midY + 3);
        ctx.stroke();
      }
      for (let i = 0; i <= height; i += rowHeight / 5) {
        ctx.beginPath();
        ctx.moveTo(midX - 3, Math.round(i) + 0.5);
        ctx.lineTo(midX + 3, Math.round(i) + 0.5);
        ctx.stroke();
      }
      ctx.restore();

      // 3. Draw Transmission Burst Flash Highlight (when packet is selected)
      if (burstFlash) {
        ctx.save();
        ctx.fillStyle = "#1E3A4A"; // var(--accent-dim)
        ctx.globalAlpha = 0.45;
        ctx.fillRect(0, 0, width, height);
        ctx.strokeStyle = "#4A9EBF";
        ctx.lineWidth = 1;
        ctx.strokeRect(2, 2, width - 4, height - 4);
        ctx.restore();
      }

      // 4. Draw Trigger Threshold Line
      const triggerY = height - (triggerVoltage / 3.3) * height;
      ctx.save();
      ctx.strokeStyle = "#4A9EBF";
      ctx.globalAlpha = 0.4;
      ctx.lineWidth = 1;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(0, triggerY);
      ctx.lineTo(width, triggerY);
      ctx.stroke();

      // Trigger Indicator Marker (Right edge)
      ctx.fillStyle = "#4A9EBF";
      ctx.globalAlpha = 0.85;
      ctx.font = "9px monospace";
      ctx.fillText(`T: ${triggerVoltage.toFixed(2)}V`, width - 58, triggerY - 4);
      ctx.restore();

      // -----------------------------------------------------------------------
      // Channel 1: Simulated Noisy Analog Voltage Waveform (3.3V Sensor Trace)
      // -----------------------------------------------------------------------
      if (ch1Visible) {
        ctx.save();
        ctx.strokeStyle = "#4A9EBF"; // var(--accent)
        ctx.lineWidth = 1.75;
        ctx.beginPath();

        const ch1BaseY = rowHeight * 1.8;
        const ch1Amp = 28 * voltScaleFactor;

        for (let x = 0; x <= width; x += 2) {
          const normX = (x / width) * 14 * timeScaleFactor;
          // Harmonic wave mix + vibration micro-jitter
          const signal =
            Math.sin(normX - simTime * 2.8) * 0.75 +
            Math.sin(normX * 2.4 - simTime * 4.2) * 0.35 +
            Math.cos(normX * 5.1 - simTime * 6.5) * 0.15 +
            (Math.sin(normX * 19.3) * 0.08); // high-freq sensor noise

          const y = ch1BaseY - signal * ch1Amp;
          if (x === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();

        // Channel Ground Indicator Glyph [1 >]
        ctx.fillStyle = "#4A9EBF";
        ctx.font = "bold 9px monospace";
        ctx.fillText("1▶", 4, ch1BaseY + 3);
        ctx.restore();
      }

      // -----------------------------------------------------------------------
      // Channel 2: Digital PWM Pulse Train with Variable Duty Cycle
      // -----------------------------------------------------------------------
      if (ch2Visible) {
        ctx.save();
        ctx.strokeStyle = "#F0EDE6"; // var(--ink)
        ctx.lineWidth = 1.75;
        ctx.beginPath();

        const ch2HighY = rowHeight * 3.7;
        const ch2LowY = rowHeight * 4.6;
        const pwmPeriodPx = Math.max(24, 70 / timeScaleFactor);
        const dutyFraction = pwmDuty / 100;
        const highWidthPx = pwmPeriodPx * dutyFraction;
        const offsetPx = (simTime * 65) % pwmPeriodPx;

        let prevHigh = false;
        let isFirstPoint = true;

        for (let x = 0; x <= width; x += 1) {
          const cyclePos = (x + offsetPx) % pwmPeriodPx;
          const isHigh = cyclePos < highWidthPx;
          const y = isHigh ? ch2HighY : ch2LowY;

          if (isFirstPoint) {
            ctx.moveTo(x, y);
            isFirstPoint = false;
            prevHigh = isHigh;
          } else {
            // Draw clean vertical square-wave edge transitions
            if (isHigh !== prevHigh) {
              const transY = prevHigh ? ch2HighY : ch2LowY;
              ctx.lineTo(x, transY);
              ctx.lineTo(x, y);
              prevHigh = isHigh;
            } else {
              ctx.lineTo(x, y);
            }
          }
        }
        ctx.stroke();

        // Channel Ground Indicator Glyph [2 >]
        ctx.fillStyle = "#F0EDE6";
        ctx.font = "bold 9px monospace";
        ctx.fillText("2▶", 4, ch2LowY + 3);

        // PWM Duty annotation
        ctx.fillStyle = "#8A96A8";
        ctx.font = "9px monospace";
        ctx.fillText(`PWM ${pwmDuty}%`, width - 52, ch2HighY - 4);
        ctx.restore();
      }

      // -----------------------------------------------------------------------
      // Channel 3: Bus Logic Analyzer (2-Wire I2C Protocol: SCL Clock & SDA Data)
      // -----------------------------------------------------------------------
      if (ch3Visible) {
        ctx.save();

        const sclHighY = rowHeight * 6.0;
        const sclLowY = rowHeight * 6.6;
        const sdaHighY = rowHeight * 7.1;
        const sdaLowY = rowHeight * 7.7;

        // Protocol bit definitions (I2C Frame sequence: START, ADDR 0x76, R/W, ACK, DATA, STOP)
        const frameSequence = [
          { type: "IDLE", sda: 1, scl: 1, label: "" },
          { type: "START", sda: 0, scl: 1, label: "START" },
          // Address 0x76 (1110110b)
          { type: "BIT", sda: 1, scl: 0, label: "A6" },
          { type: "BIT", sda: 1, scl: 0, label: "A5" },
          { type: "BIT", sda: 1, scl: 0, label: "A4" },
          { type: "BIT", sda: 0, scl: 0, label: "A3" },
          { type: "BIT", sda: 1, scl: 0, label: "A2" },
          { type: "BIT", sda: 1, scl: 0, label: "A1" },
          { type: "BIT", sda: 0, scl: 0, label: "A0" },
          // Write bit (0)
          { type: "BIT", sda: 0, scl: 0, label: "WR" },
          // ACK bit (low)
          { type: "ACK", sda: 0, scl: 0, label: "ACK" },
          // Data byte 0x2A (00101010b)
          { type: "BIT", sda: 0, scl: 0, label: "D7" },
          { type: "BIT", sda: 0, scl: 0, label: "D6" },
          { type: "BIT", sda: 1, scl: 0, label: "D5" },
          { type: "BIT", sda: 0, scl: 0, label: "D4" },
          { type: "BIT", sda: 1, scl: 0, label: "D3" },
          { type: "BIT", sda: 0, scl: 0, label: "D2" },
          { type: "BIT", sda: 1, scl: 0, label: "D1" },
          { type: "BIT", sda: 0, scl: 0, label: "D0" },
          // ACK bit
          { type: "ACK", sda: 0, scl: 0, label: "ACK" },
          // STOP bit
          { type: "STOP", sda: 1, scl: 1, label: "STOP" },
          { type: "IDLE", sda: 1, scl: 1, label: "" },
        ];

        const bitWidthPx = Math.max(22, 34 / timeScaleFactor);
        const totalFrameWidth = frameSequence.length * bitWidthPx;
        const scrollOffset = (simTime * 50) % totalFrameWidth;

        // Draw SCL (Clock trace) in text-muted
        ctx.strokeStyle = "#8A96A8"; // var(--muted)
        ctx.lineWidth = 1.5;
        ctx.beginPath();

        for (let x = 0; x <= width; x += 1) {
          const framePos = (x + scrollOffset) % totalFrameWidth;
          const bitIndex = Math.floor(framePos / bitWidthPx);
          const posInBit = framePos % bitWidthPx;
          const item = frameSequence[bitIndex] ?? frameSequence[0];

          let isHigh = false;
          if (item.type === "IDLE" || item.type === "STOP") {
            isHigh = true;
          } else if (item.type === "START") {
            isHigh = true;
          } else {
            // Regular SCL clock pulse: high in middle half of bit slot
            isHigh = posInBit > bitWidthPx * 0.25 && posInBit < bitWidthPx * 0.75;
          }

          const y = isHigh ? sclHighY : sclLowY;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Draw SDA (Data trace) in text-accent
        ctx.strokeStyle = "#4A9EBF"; // var(--accent)
        ctx.lineWidth = 1.75;
        ctx.beginPath();

        for (let x = 0; x <= width; x += 1) {
          const framePos = (x + scrollOffset) % totalFrameWidth;
          const bitIndex = Math.floor(framePos / bitWidthPx);
          const posInBit = framePos % bitWidthPx;
          const item = frameSequence[bitIndex] ?? frameSequence[0];

          let isHigh = Boolean(item.sda);
          if (item.type === "START") {
            isHigh = posInBit < bitWidthPx * 0.5; // SDA drops halfway
          } else if (item.type === "STOP") {
            isHigh = posInBit > bitWidthPx * 0.5; // SDA rises halfway
          }

          const y = isHigh ? sdaHighY : sdaLowY;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Delineate Phase Markers & Annotations
        ctx.fillStyle = "#8A96A8";
        ctx.font = "8px monospace";

        for (let b = 0; b < frameSequence.length; b++) {
          const item = frameSequence[b];
          if (!item.label) continue;
          const bitX = Math.round(b * bitWidthPx - scrollOffset);
          // If in visible bounds
          if (bitX >= -bitWidthPx && bitX <= width) {
            ctx.fillText(item.label, bitX + 2, sdaLowY + 11);
          }
        }

        // Channel Labels
        ctx.fillStyle = "#8A96A8";
        ctx.font = "bold 9px monospace";
        ctx.fillText("SCL▶", 4, sclLowY + 3);

        ctx.fillStyle = "#4A9EBF";
        ctx.fillText("SDA▶", 4, sdaLowY + 3);

        ctx.restore();
      }

      // 5. Draw On-Screen Display (OSD) Header Status Overlay
      ctx.save();
      ctx.fillStyle = "#F0EDE6";
      ctx.font = "10px monospace";

      // Top Left Instrument Status
      ctx.fillText(
        `TIME: ${timebase}/div   VOLT: ${voltageScale}/div   TRIG: ${triggerVoltage.toFixed(2)}V AUTO`,
        14,
        18
      );

      // Top Right State & FPS
      const stateBadge = isFrozen ? "[ FROZEN // HOLD ]" : `[ RUN // ${liveFpsRef.current} FPS ]`;
      ctx.fillStyle = isFrozen ? "#8A96A8" : "#4A9EBF";
      ctx.textAlign = "right";
      ctx.fillText(stateBadge, width - 14, 18);
      ctx.restore();

      animationFrameRef.current = requestAnimationFrame(render);
    };

    animationFrameRef.current = requestAnimationFrame(render);

    return () => {
      isRunning = false;
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [
    isFrozen,
    timebase,
    voltageScale,
    pwmDuty,
    triggerVoltage,
    ch1Visible,
    ch2Visible,
    ch3Visible,
    burstFlash,
  ]);

  // Export Packet Log as CSV
  const handleExportCsv = () => {
    const headers = ["Seq", "Timestamp", "NodeId", "NodeName", "Protocol", "RawHex", "Summary", "CRC"];
    const rows = packets.map((p) => [
      p.seq,
      p.timestamp,
      p.nodeId,
      p.nodeName,
      p.protocol,
      p.rawBytes.join(" "),
      `"${p.summary.replace(/"/g, '""')}"`,
      p.crcOk ? "VALID" : "ERROR",
    ]);

    const csvContent = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", `telemetry-packet-stream-${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Capture Oscilloscope Snapshot as PNG
  const handleCaptureSnapshot = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL("image/png");
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `oscilloscope-waveform-capture-${Date.now()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <section
      role="region"
      aria-label="Interactive digital oscilloscope and telemetry packet inspector"
      className="bg-surface border border-border rounded-[var(--radius-panel)] p-4 sm:p-6 w-full overflow-hidden"
    >
      {/* Instrument Header & Tactical Top Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between pb-4 border-b border-border gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-xs font-semibold uppercase tracking-wider text-ink">
              Digital Storage Oscilloscope &amp; Protocol Logic Analyzer
            </span>
            <span className="font-mono text-[10px] text-muted border border-border px-1.5 py-0.5 rounded-[var(--radius-control)] bg-bg">
              Rig: DSO-6000 {"//"} 60 FPS Sweep
            </span>
          </div>
          <p className="font-mono text-[11px] text-muted mt-1">
            Real-time physical voltage waveform synthesis, PWM gate drive analyzer, and frame byte inspector
          </p>
        </div>

        {/* Global Instrument Action Buttons */}
        <div className="flex items-center gap-2 flex-wrap">
          {/* Run / Freeze Sweep */}
          <button
            type="button"
            onClick={toggleFrozen}
            aria-label={isFrozen ? "Resume oscilloscope sweep (Space)" : "Freeze oscilloscope sweep (Space)"}
            className={`font-mono text-xs px-3.5 py-1.5 rounded-[var(--radius-control)] border transition-colors duration-[var(--dur-fast)] active:translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent flex items-center gap-2 ${
              isFrozen
                ? "bg-surface border-border text-muted hover:text-ink hover:border-border"
                : "border-accent bg-accent-dim text-ink font-medium"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${isFrozen ? "bg-muted" : "bg-accent"}`}
            />
            <span>{isFrozen ? "Resume (Space)" : "Freeze (Space)"}</span>
          </button>

          {/* Snapshot Capture */}
          <button
            type="button"
            onClick={handleCaptureSnapshot}
            aria-label="Capture Oscilloscope Snapshot as PNG"
            className="font-mono text-xs px-3 py-1.5 rounded-[var(--radius-control)] border border-border bg-surface text-muted hover:text-ink hover:border-border transition-colors duration-[var(--dur-fast)] active:translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent flex items-center gap-1.5"
          >
            <svg
              aria-hidden="true"
              className="w-3.5 h-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>
            <span>Snapshot PNG</span>
          </button>

          {/* Export CSV */}
          <button
            type="button"
            onClick={handleExportCsv}
            aria-label="Export Packet Log as CSV"
            className="font-mono text-xs px-3 py-1.5 rounded-[var(--radius-control)] border border-border bg-surface text-muted hover:text-ink hover:border-border transition-colors duration-[var(--dur-fast)] active:translate-y-px focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent flex items-center gap-1.5"
          >
            <svg
              aria-hidden="true"
              className="w-3.5 h-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Hardware Instrument Knobs & Scale Controls Bar */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 my-4 p-3 bg-bg border border-border rounded-[var(--radius-control)] font-mono text-xs">
        {/* Timebase Scale Knob */}
        <div>
          <span className="text-muted block text-[11px] mb-1.5 uppercase">
            Timebase Scale:
          </span>
          <div className="flex items-center gap-1.5">
            {(["1ms", "5ms", "20ms"] as Timebase[]).map((tb) => (
              <button
                key={tb}
                type="button"
                onClick={() => setTimebase(tb)}
                className={`px-2 py-1 rounded-[var(--radius-control)] border text-[11px] transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  timebase === tb
                    ? "border-accent bg-accent-dim text-ink font-semibold"
                    : "border-border bg-surface text-muted hover:text-ink hover:border-border"
                }`}
              >
                {tb}/div
              </button>
            ))}
          </div>
        </div>

        {/* Voltage Scale Knob */}
        <div>
          <span className="text-muted block text-[11px] mb-1.5 uppercase">
            Voltage Scale:
          </span>
          <div className="flex items-center gap-1.5">
            {(["1V", "2V", "3.3V"] as VoltageScale[]).map((vs) => (
              <button
                key={vs}
                type="button"
                onClick={() => setVoltageScale(vs)}
                className={`px-2 py-1 rounded-[var(--radius-control)] border text-[11px] transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  voltageScale === vs
                    ? "border-accent bg-accent-dim text-ink font-semibold"
                    : "border-border bg-surface text-muted hover:text-ink hover:border-border"
                }`}
              >
                {vs}/div
              </button>
            ))}
          </div>
        </div>

        {/* PWM Duty Cycle Selector */}
        <div>
          <span className="text-muted block text-[11px] mb-1.5 uppercase">
            CH2 PWM Duty:
          </span>
          <div className="flex items-center gap-1.5">
            {([25, 50, 75] as PwmDuty[]).map((duty) => (
              <button
                key={duty}
                type="button"
                onClick={() => setPwmDuty(duty)}
                className={`px-2 py-1 rounded-[var(--radius-control)] border text-[11px] transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  pwmDuty === duty
                    ? "border-accent bg-accent-dim text-ink font-semibold"
                    : "border-border bg-surface text-muted hover:text-ink hover:border-border"
                }`}
              >
                {duty}%
              </button>
            ))}
          </div>
        </div>

        {/* Trigger Threshold Slider */}
        <div>
          <div className="flex items-center justify-between text-[11px] mb-1 text-muted uppercase">
            <span>Trigger Level:</span>
            <span className="text-ink font-semibold">{triggerVoltage.toFixed(2)}V</span>
          </div>
          <input
            type="range"
            min="0.4"
            max="3.0"
            step="0.05"
            value={triggerVoltage}
            onChange={(e) => setTriggerVoltage(parseFloat(e.target.value))}
            aria-label="Oscilloscope voltage trigger threshold"
            className="w-full accent-[var(--accent)] cursor-pointer"
          />
        </div>
      </div>

      {/* Channel Visibility Filter Toggles */}
      <div className="flex items-center justify-between pb-3 flex-wrap gap-2 text-xs font-mono">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-muted text-[11px] mr-1 uppercase">Channels:</span>

          {/* CH1 Toggle */}
          <button
            type="button"
            onClick={() => setCh1Visible(!ch1Visible)}
            aria-pressed={ch1Visible}
            className={`px-2.5 py-1 rounded-[var(--radius-control)] border flex items-center gap-1.5 transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              ch1Visible
                ? "border-accent bg-accent-dim text-ink font-medium"
                : "border-border bg-surface text-muted hover:text-ink hover:border-border"
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${ch1Visible ? "bg-accent" : "bg-muted"}`} />
            <span>CH1: Analog Vibration</span>
          </button>

          {/* CH2 Toggle */}
          <button
            type="button"
            onClick={() => setCh2Visible(!ch2Visible)}
            aria-pressed={ch2Visible}
            className={`px-2.5 py-1 rounded-[var(--radius-control)] border flex items-center gap-1.5 transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              ch2Visible
                ? "border-accent bg-accent-dim text-ink font-medium"
                : "border-border bg-surface text-muted hover:text-ink hover:border-border"
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${ch2Visible ? "bg-ink" : "bg-muted"}`} />
            <span>CH2: Digital PWM</span>
          </button>

          {/* CH3 Toggle */}
          <button
            type="button"
            onClick={() => setCh3Visible(!ch3Visible)}
            aria-pressed={ch3Visible}
            className={`px-2.5 py-1 rounded-[var(--radius-control)] border flex items-center gap-1.5 transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
              ch3Visible
                ? "border-accent bg-accent-dim text-ink font-medium"
                : "border-border bg-surface text-muted hover:text-ink hover:border-border"
            }`}
          >
            <span className={`w-1.5 h-1.5 rounded-full ${ch3Visible ? "bg-accent" : "bg-muted"}`} />
            <span>CH3: I2C Logic (SCL/SDA)</span>
          </button>
        </div>

        <span className="text-muted text-[11px] hidden md:inline">
          Sweep: 60 FPS Continuous Sweep
        </span>
      </div>

      {/* Main High-Performance Oscilloscope Canvas */}
      <div
        ref={containerRef}
        className="relative w-full border border-border rounded-[var(--radius-control)] bg-bg overflow-hidden focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        tabIndex={0}
        aria-label="Oscilloscope canvas screen. Press Space to pause or resume."
      >
        <canvas
          ref={canvasRef}
          width={840}
          height={340}
          className="w-full h-auto block aspect-[840/340]"
        />

        {/* Screen Reader Waveform Live Description */}
        <div className="sr-only" aria-live="polite">
          {isFrozen
            ? "Oscilloscope is frozen. Frame waveform held for inspection."
            : `Oscilloscope streaming live. Timebase ${timebase} per division, Voltage scale ${voltageScale} per division. Trigger set to ${triggerVoltage.toFixed(2)} Volts.`}
        </div>
      </div>

      {/* Protocol Frame Hex Inspector & Byte Dissection Suite */}
      <div className="mt-6 pt-5 border-t border-border">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 gap-2">
          <div>
            <h3 className="font-mono text-xs font-semibold text-ink uppercase tracking-wider">
              Protocol Frame Hex Inspector &amp; Packet Dissector
            </h3>
            <p className="font-mono text-[11px] text-muted mt-0.5">
              Select any incoming transmission packet to trigger waveform burst analysis or hover bytes to inspect decoded bitfields
            </p>
          </div>
          <span className="font-mono text-[11px] text-muted self-start sm:self-auto">
            Decoded Payload: {activePacket.protocol}
          </span>
        </div>

        {/* Packets Stream Table */}
        <div
          tabIndex={0}
          role="region"
          aria-label="Packets stream table"
          className="border border-border rounded-[var(--radius-control)] overflow-x-auto terminal-scroll focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
        >
          <table className="w-full text-left font-mono text-xs border-collapse">
            <thead>
              <tr className="bg-bg border-b border-border text-muted text-[11px]">
                <th className="py-2 px-3 font-medium">Seq</th>
                <th className="py-2 px-3 font-medium">Timestamp</th>
                <th className="py-2 px-3 font-medium">Device Node</th>
                <th className="py-2 px-3 font-medium">Protocol</th>
                <th className="py-2 px-3 font-medium">Raw Hex Stream</th>
                <th className="py-2 px-3 font-medium">Summary</th>
                <th className="py-2 px-3 font-medium text-right">CRC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {packets.map((pkt) => {
                const isSelected = pkt.id === selectedPacketId;
                return (
                  <tr
                    key={pkt.id}
                    onClick={() => handleSelectPacket(pkt.id)}
                    tabIndex={0}
                    role="button"
                    aria-pressed={isSelected}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        handleSelectPacket(pkt.id);
                      }
                    }}
                    className={`cursor-pointer transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                      isSelected
                        ? "bg-accent-dim text-ink"
                        : "bg-surface hover:bg-bg text-muted hover:text-ink"
                    }`}
                  >
                    <td className="py-2 px-3 font-semibold text-ink">#{pkt.seq}</td>
                    <td className={`py-2 px-3 ${isSelected ? "text-ink" : "text-muted"}`}>{pkt.timestamp}</td>
                    <td className="py-2 px-3 text-ink font-medium">{pkt.nodeName}</td>
                    <td className={`py-2 px-3 ${isSelected ? "text-ink" : "text-muted"}`}>{pkt.protocol}</td>
                    <td className="py-2 px-3">
                      <span className="text-ink font-semibold tracking-wider">
                        {pkt.rawBytes.join(" ")}
                      </span>
                    </td>
                    <td className={`py-2 px-3 truncate max-w-xs ${isSelected ? "text-ink" : "text-muted"}`}>{pkt.summary}</td>
                    <td className="py-2 px-3 text-right">
                      <span className="text-[10px] uppercase font-semibold text-accent border border-accent/40 bg-bg px-1.5 py-0.5 rounded-[var(--radius-control)]">
                        PASS
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Selected Packet Interactive Byte-by-Byte Field Dissector */}
        <div className="mt-4 p-4 bg-bg border border-border rounded-[var(--radius-control)]">
          <div className="flex flex-col md:flex-row md:items-center justify-between pb-3 border-b border-border gap-2">
            <div>
              <span className="font-mono text-xs font-semibold text-ink uppercase tracking-wider">
                Hex Frame Dissection: {activePacket.nodeName} (#{activePacket.seq})
              </span>
              <p className="font-mono text-[11px] text-muted mt-0.5">
                Click or hover individual octets below to trace hardware protocol field definitions
              </p>
            </div>
            <span className="font-mono text-[11px] text-accent font-medium">
              Frame Status: Verified Valid CRC-16
            </span>
          </div>

          {/* Interactive Byte Array Pills */}
          <div className="flex items-center gap-2 flex-wrap my-4 font-mono">
            {activePacket.rawBytes.map((byte, idx) => {
              const isSelectedByte = selectedByteIndex === idx;
              return (
                <button
                  key={`${activePacket.id}-byte-${idx}`}
                  type="button"
                  onClick={() => setSelectedByteIndex(idx)}
                  onMouseEnter={() => setSelectedByteIndex(idx)}
                  aria-label={`Inspect byte offset ${idx}, value ${byte}`}
                  className={`px-3 py-1.5 rounded-[var(--radius-control)] border text-xs font-semibold transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:translate-y-px ${
                    isSelectedByte
                      ? "border-accent bg-accent-dim text-ink"
                      : "border-border bg-surface text-muted hover:text-ink hover:border-border"
                  }`}
                >
                  <span className="block text-[9px] text-ink font-normal">
                    0x{idx.toString(16).padStart(2, "0").toUpperCase()}
                  </span>
                  <span>{byte}</span>
                </button>
              );
            })}
          </div>

          {/* Active Field Decoder Inspector Card */}
          <div className="p-3 bg-surface border border-border rounded-[var(--radius-control)] font-mono text-xs">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-border/80 gap-2">
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-accent font-semibold px-1.5 py-0.5 rounded-[var(--radius-control)] bg-bg border border-border">
                  OFFSET {activeField.offset}
                </span>
                <span className="text-ink font-semibold">{activeField.name}</span>
              </div>
              <span className="text-muted text-[11px]">
                Raw Bytes: <span className="text-ink font-medium">{activeField.bytes}</span>
              </span>
            </div>

            <div className="mt-2.5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px]">
              <div>
                <span className="text-muted block uppercase text-[10px] mb-0.5">
                  Protocol Definition:
                </span>
                <p className="text-muted leading-relaxed">{activeField.description}</p>
              </div>
              <div>
                <span className="text-muted block uppercase text-[10px] mb-0.5">
                  Decoded Engineering Value:
                </span>
                <p className="text-ink font-medium leading-relaxed">{activeField.valueDecoded}</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tactical Instrument Footer */}
      <footer className="mt-4 pt-3 border-t border-border flex items-center justify-between text-muted text-[11px] font-mono">
        <div className="flex items-center gap-2">
          <span>Buffer: {packets.length} packets cached</span>
          <span className="text-border">/</span>
          <span>Sample Rate: 100kS/s Virtual DAC</span>
        </div>
        <div className="text-[10px] hidden sm:inline text-muted">
          Intel IoT Club Instrumentation Workbench {"//"} Rig DSO-6000
        </div>
      </footer>
    </section>
  );
}

export default TelemetryWaveformInspector;
