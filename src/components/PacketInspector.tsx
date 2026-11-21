"use client";

import React, { useState, useMemo, useCallback } from "react";
import rawPacketsData from "@/content/protocol-packets.json";
import { CopyButton } from "@/src/components/CopyButton";

/* ── Types ─────────────────────────────────────────────────────────── */

export interface PacketField {
  name: string;
  byteRange: [number, number];
  value: string;
  description: string;
}

export interface ProtocolPacket {
  id: string;
  name: string;
  protocol: string;
  standard: string;
  summary: string;
  rawHex: string;
  fields: PacketField[];
}

const PRESET_PACKETS = rawPacketsData as unknown as ProtocolPacket[];

/* ── Utility Functions ─────────────────────────────────────────────── */

/** Clean arbitrary string into sanitized hex bytes array */
function parseHexBytes(hexStr: string): string[] {
  const cleaned = hexStr.replace(/[^0-9a-fA-F]/g, "").toUpperCase();
  const bytes: string[] = [];
  for (let i = 0; i < cleaned.length; i += 2) {
    bytes.push(cleaned.slice(i, i + 2));
  }
  return bytes;
}

/** Convert hex byte to ASCII representation (. for non-printable) */
function hexToAscii(hexByte: string): string {
  if (hexByte.length < 2) return ".";
  const charCode = parseInt(hexByte, 16);
  if (Number.isNaN(charCode)) return ".";
  // ASCII 32 to 126 are printable
  if (charCode >= 32 && charCode <= 126) {
    return String.fromCharCode(charCode);
  }
  return ".";
}

/** Format raw hex into space-delimited byte pairs */
function formatHexPairs(rawInput: string): string {
  const bytes = parseHexBytes(rawInput);
  return bytes.join(" ");
}

/** Convert hex array into C byte array string */
function formatCByteArray(bytes: string[]): string {
  if (bytes.length === 0) return "uint8_t packet[] = {};";
  const formatted = bytes.map((b) => `0x${b.padStart(2, "0")}`).join(", ");
  return `const uint8_t packet[${bytes.length}] = { ${formatted} };`;
}

/** Convert hex array into Python bytes literal */
function formatPythonBytes(bytes: string[]): string {
  if (bytes.length === 0) return 'b""';
  const formatted = bytes.map((b) => `\\x${b.toLowerCase().padStart(2, "0")}`).join("");
  return `packet = b"${formatted}"`;
}

/** Calculate Modbus CRC-16 (polynomial 0xA001) */
function computeModbusCrc(bytes: string[]): string | null {
  if (bytes.length < 3) return null;
  // Compute over all bytes except the last 2 CRC bytes
  let crc = 0xffff;
  for (let i = 0; i < bytes.length - 2; i++) {
    const b = parseInt(bytes[i], 16);
    if (Number.isNaN(b)) return null;
    crc ^= b;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x0001) !== 0) {
        crc = (crc >> 1) ^ 0xa001;
      } else {
        crc = crc >> 1;
      }
    }
  }
  const lowByte = crc & 0xff;
  const highByte = (crc >> 8) & 0xff;
  return `${lowByte.toString(16).padStart(2, "0").toUpperCase()} ${highByte.toString(16).padStart(2, "0").toUpperCase()}`;
}

/* ── Main Component ────────────────────────────────────────────────── */

export function PacketInspector() {
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    PRESET_PACKETS[0]?.id || "mqtt-publish-qos1"
  );
  const [customHexInput, setCustomHexInput] = useState<string>(
    PRESET_PACKETS[0]?.rawHex || ""
  );
  const [isCustomMode, setIsCustomMode] = useState<boolean>(false);
  const [hoveredByteIndex, setHoveredByteIndex] = useState<number | null>(null);
  const [hoveredFieldIndex, setHoveredFieldIndex] = useState<number | null>(null);
  const [selectedFieldIndex, setSelectedFieldIndex] = useState<number | null>(null);
  const [viewMode, setViewMode] = useState<"inspector" | "bitmask" | "export">("inspector");

  const currentPreset = useMemo(() => {
    return PRESET_PACKETS.find((p) => p.id === selectedPresetId) || PRESET_PACKETS[0];
  }, [selectedPresetId]);

  // Handle switching preset
  const handleSelectPreset = useCallback((presetId: string) => {
    setSelectedPresetId(presetId);
    const target = PRESET_PACKETS.find((p) => p.id === presetId);
    if (target) {
      setCustomHexInput(target.rawHex);
      setIsCustomMode(false);
      setHoveredByteIndex(null);
      setHoveredFieldIndex(null);
      setSelectedFieldIndex(null);
    }
  }, []);

  // Handle custom hex editing
  const handleHexChange = useCallback((e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setCustomHexInput(e.target.value);
    setIsCustomMode(true);
  }, []);

  // Format hex input
  const handleAutoFormat = useCallback(() => {
    setCustomHexInput((prev) => formatHexPairs(prev));
  }, []);

  // Reset to original preset
  const handleResetPreset = useCallback(() => {
    if (currentPreset) {
      setCustomHexInput(currentPreset.rawHex);
      setIsCustomMode(false);
      setHoveredByteIndex(null);
      setHoveredFieldIndex(null);
      setSelectedFieldIndex(null);
    }
  }, [currentPreset]);

  // Parsed bytes from input
  const parsedBytes = useMemo(() => {
    return parseHexBytes(customHexInput);
  }, [customHexInput]);

  // Determine which field maps to a given byte index
  const getFieldForByte = useCallback(
    (byteIdx: number): { field: PacketField; index: number } | null => {
      if (!currentPreset || !currentPreset.fields) return null;
      for (let i = 0; i < currentPreset.fields.length; i++) {
        const f = currentPreset.fields[i];
        if (byteIdx >= f.byteRange[0] && byteIdx <= f.byteRange[1]) {
          return { field: f, index: i };
        }
      }
      return null;
    },
    [currentPreset]
  );

  // Active highlighted range: either from hovered field, selected field, or field containing hovered byte
  const activeHighlightedRange = useMemo<[number, number] | null>(() => {
    const activeFieldIdx = hoveredFieldIndex !== null ? hoveredFieldIndex : selectedFieldIndex;
    if (activeFieldIdx !== null && currentPreset?.fields[activeFieldIdx]) {
      return currentPreset.fields[activeFieldIdx].byteRange;
    }
    if (hoveredByteIndex !== null) {
      const match = getFieldForByte(hoveredByteIndex);
      if (match) {
        return match.field.byteRange;
      }
      return [hoveredByteIndex, hoveredByteIndex];
    }
    return null;
  }, [hoveredFieldIndex, selectedFieldIndex, currentPreset, hoveredByteIndex, getFieldForByte]);

  // Active field being inspected in breakdown tree
  const activeField = useMemo<PacketField | null>(() => {
    const activeIdx = hoveredFieldIndex !== null ? hoveredFieldIndex : selectedFieldIndex;
    if (activeIdx !== null && currentPreset?.fields[activeIdx]) {
      return currentPreset.fields[activeIdx];
    }
    if (hoveredByteIndex !== null) {
      const match = getFieldForByte(hoveredByteIndex);
      return match ? match.field : null;
    }
    return null;
  }, [hoveredFieldIndex, selectedFieldIndex, currentPreset, hoveredByteIndex, getFieldForByte]);

  // Currently focused byte for bitmask dissection
  const activeByteIndex = useMemo(() => {
    if (hoveredByteIndex !== null && hoveredByteIndex < parsedBytes.length) {
      return hoveredByteIndex;
    }
    if (activeHighlightedRange !== null && activeHighlightedRange[0] < parsedBytes.length) {
      return activeHighlightedRange[0];
    }
    return parsedBytes.length > 0 ? 0 : null;
  }, [hoveredByteIndex, activeHighlightedRange, parsedBytes]);

  const activeByteHex = activeByteIndex !== null ? parsedBytes[activeByteIndex] : null;

  // Convert active byte into 8 bits
  const bitRepresentation = useMemo(() => {
    if (!activeByteHex || activeByteHex.length < 2) return null;
    const num = parseInt(activeByteHex, 16);
    if (Number.isNaN(num)) return null;
    const binary = num.toString(2).padStart(8, "0");
    return binary.split("").map((b, idx) => ({
      bitIndex: 7 - idx,
      value: b,
      isSet: b === "1",
    }));
  }, [activeByteHex]);

  // Validation sanity diagnostics
  const validationReport = useMemo(() => {
    const issues: string[] = [];
    let isValid = true;
    const totalBytes = parsedBytes.length;

    if (totalBytes === 0) {
      return { isValid: false, status: "Empty packet buffer", issues: ["Provide at least one hex byte."] };
    }

    // Protocol-specific sanity checks
    if (currentPreset.protocol === "MQTT" && !isCustomMode) {
      if (totalBytes < 2) {
        issues.push("MQTT packet requires at least 2 bytes (Fixed Header).");
        isValid = false;
      }
    } else if (currentPreset.protocol === "CoAP" && !isCustomMode) {
      if (totalBytes < 4) {
        issues.push("CoAP message requires at least 4 bytes of mandatory header.");
        isValid = false;
      }
    } else if (currentPreset.protocol === "Modbus") {
      if (totalBytes < 4) {
        issues.push("Modbus RTU frame requires at least 4 bytes (Address, Function, and CRC).");
        isValid = false;
      } else {
        const calculatedCrc = computeModbusCrc(parsedBytes);
        const actualCrc = `${parsedBytes[parsedBytes.length - 2] || ""} ${parsedBytes[parsedBytes.length - 1] || ""}`.trim();
        if (calculatedCrc && actualCrc && calculatedCrc !== actualCrc) {
          issues.push(`CRC-16 mismatch: expected ${calculatedCrc}, found ${actualCrc}.`);
          isValid = false;
        }
      }
    }

    return {
      isValid,
      status: isValid ? "Compliant frame structure" : "Framing or checksum error detected",
      issues,
    };
  }, [parsedBytes, currentPreset, isCustomMode]);

  return (
    <div
      className="border border-border bg-surface rounded-sm p-4 sm:p-6 space-y-6 overflow-hidden min-w-0"
      data-testid="packet-inspector-workbench"
    >
      {/* Top Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-border">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="font-mono text-xs text-accent">protocol analysis</span>
            <span className="font-mono text-xs text-muted">/ packet byte parser</span>
          </div>
          <h3 className="font-display text-ink text-xl font-normal">
            Binary Packet Payload Inspector
          </h3>
          <p className="text-muted text-xs mt-1">
            Standard:{" "}
            <span className="text-ink font-mono">{currentPreset.standard}</span>
          </p>
        </div>

        {/* Global Toolbar Actions */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode("inspector")}
            className={`px-3 py-1.5 text-xs font-mono rounded-sm transition-colors cursor-pointer focus-visible:outline-accent ${
              viewMode === "inspector"
                ? "bg-accent-dim text-ink border border-accent font-medium"
                : "border border-border text-muted hover:text-ink hover:border-accent"
            }`}
          >
            Hex Inspector
          </button>
          <button
            type="button"
            onClick={() => setViewMode("bitmask")}
            className={`px-3 py-1.5 text-xs font-mono rounded-sm transition-colors cursor-pointer focus-visible:outline-accent ${
              viewMode === "bitmask"
                ? "bg-accent-dim text-ink border border-accent font-medium"
                : "border border-border text-muted hover:text-ink hover:border-accent"
            }`}
          >
            Bitmask View
          </button>
          <button
            type="button"
            onClick={() => setViewMode("export")}
            className={`px-3 py-1.5 text-xs font-mono rounded-sm transition-colors cursor-pointer focus-visible:outline-accent ${
              viewMode === "export"
                ? "bg-accent-dim text-ink border border-accent font-medium"
                : "border border-border text-muted hover:text-ink hover:border-accent"
            }`}
          >
            Export Firmware
          </button>
        </div>
      </div>

      {/* Preset Selector Bar */}
      <div className="space-y-2">
        <label
          htmlFor="packet-preset-selector"
          className="block font-mono text-xs text-muted"
        >
          Select protocol preset stream:
        </label>
        <div
          id="packet-preset-selector"
          role="tablist"
          aria-label="IoT Protocol packet presets"
          className="flex flex-wrap gap-2"
        >
          {PRESET_PACKETS.map((preset) => {
            const isSelected = preset.id === selectedPresetId;
            return (
              <button
                key={preset.id}
                role="tab"
                aria-selected={isSelected}
                onClick={() => handleSelectPreset(preset.id)}
                className={`px-3 py-2 text-xs font-mono rounded-sm border transition-colors cursor-pointer focus-visible:outline-accent ${
                  isSelected
                    ? "border-accent bg-accent-dim text-ink font-medium"
                    : "border-border bg-bg text-muted hover:text-ink hover:border-muted"
                }`}
              >
                <span className={`mr-1.5 font-bold ${isSelected ? "text-ink" : "text-accent"}`}>
                  [{preset.protocol}]
                </span>
                {preset.name}
              </button>
            );
          })}
        </div>
        <p className="text-muted text-xs pt-1">
          {currentPreset.summary}
        </p>
      </div>

      {/* Hex Stream Editor & Formatter Sandbox */}
      <div className="border border-border bg-bg rounded-sm p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-ink font-semibold">Raw Byte Stream</span>
            <span className="font-mono text-xs px-2 py-0.5 rounded-sm border border-border bg-surface text-muted">
              {parsedBytes.length} bytes ({parsedBytes.length * 8} bits)
            </span>
            {isCustomMode && (
              <span className="font-mono text-xs px-2 py-0.5 rounded-sm border border-accent text-ink bg-accent-dim font-medium">
                Custom Edit
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleAutoFormat}
              title="Auto-format into 2-digit hex pairs"
              className="px-2.5 py-1 text-xs font-mono border border-border text-muted hover:text-ink hover:border-accent rounded-sm cursor-pointer focus-visible:outline-accent transition-colors"
            >
              Format Hex
            </button>
            {isCustomMode && (
              <button
                type="button"
                onClick={handleResetPreset}
                title="Restore default preset hex bytes"
                className="px-2.5 py-1 text-xs font-mono border border-border text-muted hover:text-ink hover:border-accent rounded-sm cursor-pointer focus-visible:outline-accent transition-colors"
              >
                Reset Preset
              </button>
            )}
            <CopyButton textToCopy={customHexInput} label="Copy Hex" />
          </div>
        </div>

        <textarea
          id="custom-hex-sandbox"
          aria-label="Raw hexadecimal byte stream input"
          rows={2}
          value={customHexInput}
          onChange={handleHexChange}
          placeholder="Paste or type hexadecimal bytes (e.g. 32 14 00 0A...)"
          className="w-full bg-surface border border-border text-ink font-mono text-xs p-3 rounded-sm focus:border-accent focus-visible:outline-accent transition-colors resize-y leading-relaxed"
          spellCheck={false}
        />

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 font-mono text-xs">
          <div className="flex items-center gap-2">
            <span
              className={`w-2 h-2 rounded-full ${
                validationReport.isValid ? "bg-accent" : "bg-muted"
              }`}
            />
            <span className={validationReport.isValid ? "text-ink" : "text-muted"}>
              {validationReport.status}
            </span>
          </div>
          {validationReport.issues.length > 0 && (
            <span className="text-muted text-xs">
              {validationReport.issues.join("; ")}
            </span>
          )}
        </div>
      </div>

      {/* View Mode: Inspector */}
      {viewMode === "inspector" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Column: Interactive Hex Byte Matrix & ASCII Preview (7 cols) */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-muted uppercase tracking-wider">
                Hexadecimal Matrix
              </span>
              <span className="font-mono text-xs text-muted">
                Hover byte to inspect field
              </span>
            </div>

            {/* Matrix Container */}
            <div
              className="border border-border bg-bg rounded-sm p-4 overflow-x-auto"
              tabIndex={0}
              aria-label="Hex byte grid"
            >
              {parsedBytes.length === 0 ? (
                <div className="text-center py-8 text-muted font-mono text-xs">
                  No valid hex bytes detected. Type or paste hex in the box above.
                </div>
              ) : (
                <div className="space-y-2">
                  {/* Hex Table Matrix */}
                  <table className="w-full border-collapse font-mono text-xs">
                    <thead>
                      <tr className="border-b border-border text-muted text-left">
                        <th className="py-1 px-2 text-[10px] font-normal w-14">Offset</th>
                        <th className="py-1 px-2 text-[10px] font-normal" colSpan={8}>
                          Hex Octets (00..07)
                        </th>
                        <th className="py-1 px-2 text-[10px] font-normal w-24">ASCII</th>
                      </tr>
                    </thead>
                    <tbody>
                      {Array.from({ length: Math.ceil(parsedBytes.length / 8) }).map(
                        (_, rowIndex) => {
                          const startIdx = rowIndex * 8;
                          const rowBytes = parsedBytes.slice(startIdx, startIdx + 8);
                          const offsetStr = `0x${startIdx
                            .toString(16)
                            .padStart(4, "0")
                            .toUpperCase()}`;

                          return (
                            <tr
                              key={rowIndex}
                              className="border-b border-border/40 hover:bg-surface/50 transition-colors"
                            >
                              {/* Offset Address */}
                              <td className="py-1.5 px-2 text-muted select-none text-[11px]">
                                {offsetStr}
                              </td>

                              {/* 8 Byte Cells */}
                              <td className="py-1.5 px-2" colSpan={8}>
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  {rowBytes.map((byte, colIdx) => {
                                    const byteIdx = startIdx + colIdx;
                                    const isHighlighted =
                                      activeHighlightedRange !== null &&
                                      byteIdx >= activeHighlightedRange[0] &&
                                      byteIdx <= activeHighlightedRange[1];
                                    const isDirectlyHovered =
                                      hoveredByteIndex === byteIdx;

                                    return (
                                      <button
                                        key={byteIdx}
                                        type="button"
                                        onMouseEnter={() =>
                                          setHoveredByteIndex(byteIdx)
                                        }
                                        onMouseLeave={() =>
                                          setHoveredByteIndex(null)
                                        }
                                        onFocus={() =>
                                          setHoveredByteIndex(byteIdx)
                                        }
                                        onBlur={() => setHoveredByteIndex(null)}
                                        onClick={() => {
                                          const matched = getFieldForByte(byteIdx);
                                          if (matched) {
                                            setSelectedFieldIndex(
                                              selectedFieldIndex === matched.index
                                                ? null
                                                : matched.index
                                            );
                                          }
                                        }}
                                        aria-label={`Byte offset ${byteIdx}: 0x${byte}`}
                                        className={`px-2 py-1 font-mono text-xs rounded-sm border transition-all cursor-pointer focus-visible:outline-accent ${
                                          isHighlighted
                                            ? "border-accent bg-accent-dim text-ink font-bold"
                                            : "border-border bg-surface text-ink hover:border-accent hover:text-accent"
                                        } ${
                                          isDirectlyHovered
                                            ? "ring-1 ring-accent"
                                            : ""
                                        }`}
                                      >
                                        {byte}
                                      </button>
                                    );
                                  })}
                                </div>
                              </td>

                              {/* ASCII String Preview */}
                              <td className="py-1.5 px-2 text-ink font-mono text-xs select-none tracking-widest">
                                {rowBytes.map((b) => hexToAscii(b)).join("")}
                              </td>
                            </tr>
                          );
                        }
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Current Active Byte Inspector Callout */}
            {activeByteHex && activeByteIndex !== null && (
              <div className="border border-border bg-surface rounded-sm p-3 flex flex-wrap items-center justify-between gap-3 text-xs font-mono min-w-0">
                <div className="flex flex-wrap items-center gap-2 sm:gap-3">
                  <span className="text-muted">Offset:</span>
                  <span className="text-ink">
                    [{activeByteIndex}] (0x
                    {activeByteIndex.toString(16).padStart(2, "0").toUpperCase()})
                  </span>
                  <span className="text-muted">Hex:</span>
                  <span className="text-accent font-bold">0x{activeByteHex}</span>
                  <span className="text-muted">Dec:</span>
                  <span className="text-ink">{parseInt(activeByteHex, 16)}</span>
                  <span className="text-muted">ASCII:</span>
                  <span className="text-ink">
                    &apos;{hexToAscii(activeByteHex)}&apos;
                  </span>
                </div>
                {activeField && (
                  <span className="text-muted">
                    Field:{" "}
                    <span className="text-ink font-semibold">
                      {activeField.name}
                    </span>
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Right Column: Decoded Field Breakdown Tree (5 cols) */}
          <div className="lg:col-span-5 space-y-4">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs text-muted uppercase tracking-wider">
                Decoded Protocol Fields
              </span>
              <span className="font-mono text-xs text-muted">
                {currentPreset.fields.length} definitions
              </span>
            </div>

            <div
              className="space-y-3 max-h-[500px] overflow-y-auto pr-1"
              role="list"
              aria-label="Protocol field breakdown"
            >
              {currentPreset.fields.map((field, idx) => {
                const isSelected = selectedFieldIndex === idx;
                const isHovered = hoveredFieldIndex === idx;
                const isActiveByByte =
                  hoveredByteIndex !== null &&
                  hoveredByteIndex >= field.byteRange[0] &&
                  hoveredByteIndex <= field.byteRange[1];

                const isHighlighted = isSelected || isHovered || isActiveByByte;

                return (
                  <div
                    key={field.name}
                    role="listitem"
                    tabIndex={0}
                    onMouseEnter={() => setHoveredFieldIndex(idx)}
                    onMouseLeave={() => setHoveredFieldIndex(null)}
                    onFocus={() => setHoveredFieldIndex(idx)}
                    onBlur={() => setHoveredFieldIndex(null)}
                    onClick={() =>
                      setSelectedFieldIndex(isSelected ? null : idx)
                    }
                    className={`border rounded-sm p-3.5 transition-all cursor-pointer focus-visible:outline-accent ${
                      isHighlighted
                        ? "border-accent bg-surface shadow-sm ring-1 ring-accent"
                        : "border-border bg-bg hover:border-muted"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-1.5">
                      <span className="font-mono text-xs text-ink font-semibold leading-tight">
                        {field.name}
                      </span>
                      <span className="font-mono text-[11px] px-1.5 py-0.5 rounded-sm border border-border bg-bg text-ink shrink-0">
                        {field.byteRange[0] === field.byteRange[1]
                          ? `Byte ${field.byteRange[0]}`
                          : `Bytes ${field.byteRange[0]}..${field.byteRange[1]}`}
                      </span>
                    </div>

                    <div className="font-mono text-xs text-accent font-medium mb-1 break-all">
                      {field.value}
                    </div>

                    <p className="text-muted text-xs leading-relaxed">
                      {field.description}
                    </p>
                  </div>
                );
              })}

              {isCustomMode && (
                <div className="border border-border/60 bg-surface/40 rounded-sm p-3 text-muted text-xs leading-relaxed">
                  <span className="font-semibold text-ink">Custom Hex Notice:</span>{" "}
                  You are editing an arbitrary packet buffer. Preset field mapping
                  corresponds to the original protocol template.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* View Mode: Bitmask Inspector */}
      {viewMode === "bitmask" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between pb-2 border-b border-border">
            <div>
              <span className="font-mono text-xs text-accent">8-bit register analysis</span>
              <h4 className="font-display text-ink text-lg font-normal">
                Octet Bitmask Breakdown
              </h4>
            </div>
            <div className="font-mono text-xs text-muted">
              Select byte:{" "}
              <select
                aria-label="Select octet for bitmask inspection"
                value={activeByteIndex ?? 0}
                onChange={(e) => setHoveredByteIndex(Number(e.target.value))}
                className="bg-bg border border-border text-ink px-2 py-1 rounded-sm focus-visible:outline-accent"
              >
                {parsedBytes.map((b, i) => (
                  <option key={i} value={i}>
                    Byte [{i}]: 0x{b}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {bitRepresentation ? (
            <div className="space-y-4">
              <div className="border border-border bg-bg rounded-sm p-4">
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2 text-center font-mono">
                  {bitRepresentation.map((bit) => (
                    <div
                      key={bit.bitIndex}
                      className={`border rounded-sm p-2 sm:p-3 transition-colors ${
                        bit.isSet
                          ? "border-accent bg-accent-dim text-ink"
                          : "border-border bg-surface text-muted"
                      }`}
                    >
                      <div className={`text-[10px] mb-1 ${bit.isSet ? "text-ink/80" : "text-muted"}`}>
                        Bit {bit.bitIndex}
                      </div>
                      <div className="text-xl font-bold">{bit.value}</div>
                      <div className={`text-[9px] mt-1 ${bit.isSet ? "text-ink/80" : "text-muted"}`}>
                        2^{bit.bitIndex} = {1 << bit.bitIndex}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {activeField && (
                <div className="border border-border bg-surface rounded-sm p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs text-ink font-semibold">
                      Associated Protocol Field: {activeField.name}
                    </span>
                    <span className="font-mono text-xs text-accent">
                      {activeField.value}
                    </span>
                  </div>
                  <p className="text-muted text-xs leading-relaxed">
                    {activeField.description}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <div className="text-muted text-xs font-mono py-8 text-center">
              No active byte selected for bitmask analysis.
            </div>
          )}
        </div>
      )}

      {/* View Mode: Export Firmware Code */}
      {viewMode === "export" && (
        <div className="space-y-6">
          <div className="pb-2 border-b border-border">
            <span className="font-mono text-xs text-accent">firmware integration</span>
            <h4 className="font-display text-ink text-lg font-normal">
              Code Snippets &amp; Byte Arrays
            </h4>
            <p className="text-muted text-xs mt-1">
              Copy ready-to-flash payload buffers for embedded C (ESP-IDF, Arduino) or Python (MicroPython, Scapy).
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Embedded C */}
            <div className="border border-border bg-bg rounded-sm p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-ink font-semibold">
                  C / C++ (Arduino, ESP-IDF)
                </span>
                <CopyButton textToCopy={formatCByteArray(parsedBytes)} label="Copy C Array" />
              </div>
              <pre className="p-3 bg-surface border border-border text-ink font-mono text-xs rounded-sm overflow-x-auto">
                <code>{formatCByteArray(parsedBytes)}</code>
              </pre>
            </div>

            {/* Python / MicroPython */}
            <div className="border border-border bg-bg rounded-sm p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-ink font-semibold">
                  Python / MicroPython / Scapy
                </span>
                <CopyButton textToCopy={formatPythonBytes(parsedBytes)} label="Copy Python" />
              </div>
              <pre className="p-3 bg-surface border border-border text-ink font-mono text-xs rounded-sm overflow-x-auto">
                <code>{formatPythonBytes(parsedBytes)}</code>
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
