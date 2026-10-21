'use client';

import React, { useState, useRef, useId } from 'react';
import snippetsData from '../../content/code-snippets.json';

interface Annotation {
  line: number;
  type: string;
  title: string;
  detail: string;
}

interface Snippet {
  id: string;
  name: string;
  ecosystem: string;
  description: string;
  code: string;
  annotations: Annotation[];
}

interface HardwarePreset {
  name: string;
  chip: string;
  register: string;
  value: number;
  description: string;
  bitFieldDesc: Record<number, string>;
}

const HARDWARE_PRESETS: HardwarePreset[] = [
  {
    name: 'ESP32 GPIO Set High',
    chip: 'ESP32',
    register: 'GPIO_OUT_W1TS_REG',
    value: 0x00000010, // Bit 4 set (GPIO4 high)
    description: 'Writing 1 to bit n sets GPIO pin n output high without modifying any other GPIO pins in hardware.',
    bitFieldDesc: {
      4: 'Bit 4: GPIO4 Output Set High'
    }
  },
  {
    name: 'STM32 Enable GPIOA Clock',
    chip: 'STM32F4',
    register: 'RCC_AHB1ENR',
    value: 0x00000001, // Bit 0 (GPIOAEN)
    description: 'Enables peripheral clock gate for GPIO Port A on the AHB1 high-speed peripheral bus.',
    bitFieldDesc: {
      0: 'Bit 0 (GPIOAEN): GPIO Port A Clock Gating Enable'
    }
  },
  {
    name: 'ATmega328P Port B Direction',
    chip: 'AVR ATmega328P',
    register: 'DDRB',
    value: 0x00000020, // Bit 5 (PB5 / Arduino Pin 13 built-in LED)
    description: 'Configures Port B Pin 5 (PB5) as a digital output driver while keeping pins 0-4 as inputs.',
    bitFieldDesc: {
      5: 'Bit 5 (DDB5): PB5 Output Direction Enable (Arduino D13)'
    }
  }
];

export function CodeWorkbench() {
  const snippets = snippetsData as Snippet[];
  const [selectedSnippetId, setSelectedSnippetId] = useState<string>(snippets[0]?.id || 'esp-idf-c');
  const [selectedLineAnnotation, setSelectedLineAnnotation] = useState<Annotation | null>(null);

  // 32-bit register state represented as unsigned 32-bit integer
  const [registerValue, setRegisterValue] = useState<number>(0x00000010);
  const [selectedPreset, setSelectedPreset] = useState<string>(HARDWARE_PRESETS[0].name);
  const [bitwiseOperand, setBitwiseOperand] = useState<string>('0x000000FF');
  const [macroName, setMacroName] = useState<string>('PERIPH_CONFIG_MASK');
  const [copiedFormat, setCopiedFormat] = useState<string | null>(null);
  const [announceMsg, setAnnounceMsg] = useState<string>('');

  const bitRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const baseId = useId();

  const currentSnippet = snippets.find((s) => s.id === selectedSnippetId) || snippets[0];
  const lines = currentSnippet.code.split('\n');

  // Parse bitwise operand safely
  const getParsedOperand = (): number => {
    const cleaned = bitwiseOperand.trim();
    const parsed = parseInt(cleaned, cleaned.startsWith('0x') || cleaned.startsWith('0X') ? 16 : 10);
    return isNaN(parsed) ? 0 : parsed >>> 0;
  };

  // Toggle single bit
  const handleToggleBit = (bitIndex: number) => {
    const nextVal = (registerValue ^ (1 << bitIndex)) >>> 0;
    setRegisterValue(nextVal);
    const stateStr = (nextVal & (1 << bitIndex)) ? '1' : '0';
    setAnnounceMsg(`Bit ${bitIndex} toggled to ${stateStr}`);
  };

  // Keyboard navigation across the 32 bits
  const handleBitKeyDown = (e: React.KeyboardEvent, index: number) => {
    let targetIndex = index;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      targetIndex = index > 0 ? index - 1 : 31;
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      targetIndex = index < 31 ? index + 1 : 0;
    } else if (e.key === 'Home') {
      e.preventDefault();
      targetIndex = 31;
    } else if (e.key === 'End') {
      e.preventDefault();
      targetIndex = 0;
    }

    if (targetIndex !== index) {
      bitRefs.current[targetIndex]?.focus();
    }
  };

  // Keyboard navigation for code tabs
  const handleTabKeyDown = (e: React.KeyboardEvent, currentIndex: number) => {
    let nextIndex = currentIndex;
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      nextIndex = (currentIndex + 1) % snippets.length;
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      nextIndex = (currentIndex - 1 + snippets.length) % snippets.length;
    }

    if (nextIndex !== currentIndex) {
      setSelectedSnippetId(snippets[nextIndex].id);
      setSelectedLineAnnotation(null);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  // Bitwise simulator operations
  const applyBitwiseOp = (op: 'AND' | 'OR' | 'XOR' | 'NOT' | 'SHL' | 'SHR' | 'CLEAR') => {
    const operandVal = getParsedOperand();
    let res = registerValue;

    if (op === 'AND') {
      res = (registerValue & operandVal) >>> 0;
      setAnnounceMsg(`Applied AND with 0x${operandVal.toString(16).toUpperCase()}`);
    } else if (op === 'OR') {
      res = (registerValue | operandVal) >>> 0;
      setAnnounceMsg(`Applied OR with 0x${operandVal.toString(16).toUpperCase()}`);
    } else if (op === 'XOR') {
      res = (registerValue ^ operandVal) >>> 0;
      setAnnounceMsg(`Applied XOR with 0x${operandVal.toString(16).toUpperCase()}`);
    } else if (op === 'NOT') {
      res = (~registerValue) >>> 0;
      setAnnounceMsg('Applied bitwise NOT operation');
    } else if (op === 'SHL') {
      res = (registerValue << 1) >>> 0;
      setAnnounceMsg('Shifted bits left by 1');
    } else if (op === 'SHR') {
      res = (registerValue >>> 1);
      setAnnounceMsg('Shifted bits right by 1');
    } else if (op === 'CLEAR') {
      res = 0;
      setAnnounceMsg('Cleared register bits to zero');
    }
    setRegisterValue(res);
  };

  const handleApplyPreset = (presetName: string) => {
    const preset = HARDWARE_PRESETS.find((p) => p.name === presetName);
    if (!preset) return;
    setSelectedPreset(preset.name);
    setRegisterValue(preset.value >>> 0);
    setAnnounceMsg(`Loaded preset ${preset.name}`);
  };

  const hexString = '0x' + registerValue.toString(16).toUpperCase().padStart(8, '0');
  const binaryPadded = registerValue.toString(2).padStart(32, '0');
  const binaryNibbles = binaryPadded.match(/.{1,4}/g)?.join(' ') || binaryPadded;

  const activePreset = HARDWARE_PRESETS.find((p) => p.name === selectedPreset);

  const copyToClipboard = (type: 'c' | 'rust', text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedFormat(type);
    setAnnounceMsg(`Copied ${type === 'c' ? 'C macro' : 'Rust constant'} to clipboard`);
    setTimeout(() => setCopiedFormat(null), 2500);
  };

  const cleanMacroName = macroName.trim().toUpperCase().replace(/[^A-Z0-9_]/g, '_') || 'PERIPH_CONFIG_MASK';
  const cSnippet = `#define ${cleanMacroName} ${hexString}U`;
  const rustSnippet = `pub const ${cleanMacroName}: u32 = ${hexString};`;

  // 4 Bytes: Byte 3 (Bits 31-24), Byte 2 (Bits 23-16), Byte 1 (Bits 15-8), Byte 0 (Bits 7-0)
  const bytes = [
    { label: 'Byte 3 [31:24]', bits: [31, 30, 29, 28, 27, 26, 25, 24] },
    { label: 'Byte 2 [23:16]', bits: [23, 22, 21, 20, 19, 18, 17, 16] },
    { label: 'Byte 1 [15:8]', bits: [15, 14, 13, 12, 11, 10, 9, 8] },
    { label: 'Byte 0 [7:0]', bits: [7, 6, 5, 4, 3, 2, 1, 0] },
  ];

  return (
    <section 
      className="space-y-12"
      aria-labelledby="workbench-heading"
    >
      {/* Screen reader live announcements */}
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announceMsg}
      </div>

      {/* Section 1: Multi-Language Firmware Playground */}
      <div className="border border-border rounded-[var(--radius-control)] bg-surface p-6 sm:p-8 space-y-6">
        <div>
          <span className="font-mono text-xs uppercase tracking-wider text-accent font-medium">
            Interactive Technical Teardown
          </span>
          <h2 id="workbench-heading" className="font-display text-2xl sm:text-3xl text-ink font-normal tracking-tight mt-1">
            Firmware Implementation Workbench
          </h2>
          <p className="text-muted text-sm sm:text-base mt-2 max-w-[66ch]">
            Inspect bare-metal firmware patterns across four embedded ecosystems. Select marked lines to analyze hardware register manipulations, atomic barriers, and latency trade-offs.
          </p>
        </div>

        {/* Tab Header */}
        <div 
          role="tablist" 
          aria-label="Firmware ecosystems"
          className="flex flex-wrap gap-2 border-b border-border pb-3"
        >
          {snippets.map((snip, tabIdx) => {
            const isSelected = snip.id === selectedSnippetId;
            return (
              <button
                key={snip.id}
                ref={(el) => {
                  tabRefs.current[tabIdx] = el;
                }}
                role="tab"
                id={`tab-${snip.id}`}
                aria-selected={isSelected}
                aria-controls={`panel-${snip.id}`}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => {
                  setSelectedSnippetId(snip.id);
                  setSelectedLineAnnotation(null);
                }}
                onKeyDown={(e) => handleTabKeyDown(e, tabIdx)}
                className={`px-3 py-1.5 font-mono text-xs font-medium rounded-[var(--radius-control)] border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  isSelected
                    ? 'bg-ink text-surface border-ink'
                    : 'bg-surface text-muted border-border hover:text-ink hover:border-ink'
                }`}
              >
                {snip.name}
              </button>
            );
          })}
        </div>

        {/* Tab Panel */}
        <div
          role="tabpanel"
          id={`panel-${currentSnippet.id}`}
          aria-labelledby={`tab-${currentSnippet.id}`}
          tabIndex={0}
          className="space-y-4 focus-visible:outline-none"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs font-mono text-muted gap-2 border-b border-border pb-3">
            <div>
              <span className="text-ink font-medium">Ecosystem:</span> {currentSnippet.ecosystem}
            </div>
            <div>{currentSnippet.description}</div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Code Listing with Line Number Annotations */}
            <div
              tabIndex={0}
              role="region"
              aria-label="Code listing"
              className="lg:col-span-8 overflow-x-auto border border-border rounded-[var(--radius-control)] bg-surface p-4 font-mono text-xs leading-relaxed text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <table className="w-full border-collapse">
                <tbody>
                  {lines.map((lineText, idx) => {
                    const lineNum = idx + 1;
                    const annotation = currentSnippet.annotations.find((a) => a.line === lineNum);
                    const isAnnotated = !!annotation;
                    const isSelected = selectedLineAnnotation?.line === lineNum;

                    return (
                      <tr 
                        key={lineNum}
                        tabIndex={isAnnotated ? 0 : undefined}
                        role={isAnnotated ? 'button' : undefined}
                        aria-pressed={isAnnotated ? isSelected : undefined}
                        aria-label={isAnnotated ? `Line ${lineNum}: ${annotation?.title}` : undefined}
                        onKeyDown={(e) => {
                          if (isAnnotated && (e.key === 'Enter' || e.key === ' ')) {
                            e.preventDefault();
                            setSelectedLineAnnotation(isSelected ? null : annotation);
                          }
                        }}
                        onClick={() => {
                          if (annotation) {
                            setSelectedLineAnnotation(isSelected ? null : annotation);
                          }
                        }}
                        className={`transition-colors ${
                          isSelected
                            ? 'bg-accent-dim text-accent font-medium'
                            : isAnnotated
                            ? 'bg-accent-dim/40 hover:bg-accent-dim/70 cursor-pointer'
                            : 'hover:bg-border/30'
                        }`}
                      >
                        {/* Line number and marker */}
                        <td className="w-12 select-none pr-3 text-right text-muted align-top">
                          <span className="inline-flex items-center gap-1.5">
                            {isAnnotated && (
                              <span
                                aria-hidden="true"
                                className="w-2 h-2 rounded-full bg-accent inline-block"
                              />
                            )}
                            <span>{lineNum}</span>
                          </span>
                        </td>
                        {/* Code string */}
                        <td className="whitespace-pre font-mono pl-2 text-left">
                          {lineText || ' '}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Annotation Inspector Drawer */}
            <div className="lg:col-span-4 border border-border rounded-[var(--radius-control)] p-4 bg-surface flex flex-col justify-between">
              <div className="space-y-3">
                <div className="font-mono text-xs uppercase tracking-wider text-muted font-medium border-b border-border pb-2">
                  Technical Line Inspector
                </div>
                {selectedLineAnnotation ? (
                  <div className="space-y-3">
                    <div className="inline-block px-2 py-0.5 rounded-[var(--radius-control)] font-mono text-xs font-medium border border-border bg-accent-dim text-accent">
                      {selectedLineAnnotation.type} &bull; Line {selectedLineAnnotation.line}
                    </div>
                    <h3 className="font-display text-lg text-ink font-normal">
                      {selectedLineAnnotation.title}
                    </h3>
                    <p className="text-muted text-xs leading-relaxed">
                      {selectedLineAnnotation.detail}
                    </p>
                  </div>
                ) : (
                  <div className="py-8 text-center text-muted text-xs font-mono space-y-2">
                    <p>Click or focus any highlighted line in the source code to view architectural register trade-offs and memory implications.</p>
                    <p className="text-xs text-muted font-medium">
                      Annotated lines: {currentSnippet.annotations.map((a) => `L${a.line}`).join(', ')}
                    </p>
                  </div>
                )}
              </div>

              <div className="border-t border-border pt-3 mt-4 text-xs font-mono text-muted">
                Click line again to clear selection.
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: 32-Bit Register Bitmask Calculator */}
      <div className="border border-border rounded-[var(--radius-control)] bg-surface p-6 sm:p-8 space-y-8">
        <div>
          <span className="font-mono text-xs uppercase tracking-wider text-accent font-medium">
            Hardware Diagnostics
          </span>
          <h2 className="font-display text-2xl sm:text-3xl text-ink font-normal tracking-tight mt-1">
            32-Bit Register Bitmask & Hex Calculator
          </h2>
          <p className="text-muted text-sm sm:text-base mt-2 max-w-[66ch]">
            Microcontroller peripheral configuration requires precise bit manipulation. Toggle individual register bits below to simulate bitwise transformations, view hardware presets, and generate type-safe constants.
          </p>
        </div>

        {/* Hardware Presets Selector */}
        <div className="space-y-2">
          <label htmlFor={`${baseId}-preset-label`} className="block font-mono text-xs uppercase tracking-wider text-muted font-medium">
            Load Hardware Peripheral Preset:
          </label>
          <div id={`${baseId}-preset-label`} className="flex flex-wrap gap-2">
            {HARDWARE_PRESETS.map((preset) => (
              <button
                key={preset.name}
                type="button"
                onClick={() => handleApplyPreset(preset.name)}
                className={`px-3 py-1 font-mono text-xs rounded-[var(--radius-control)] border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                  selectedPreset === preset.name
                    ? 'bg-ink text-surface border-ink font-medium'
                    : 'bg-surface text-muted border-border hover:text-ink hover:border-ink'
                }`}
              >
                {preset.name}
              </button>
            ))}
          </div>
          {activePreset && (
            <p className="text-xs text-muted font-mono pt-1">
              <span className="text-ink font-medium">{activePreset.chip} &bull; {activePreset.register}:</span> {activePreset.description}
            </p>
          )}
        </div>

        {/* 32-Bit Visual Grid Grouped by Bytes & 4-bit Nibbles */}
        <div className="space-y-4">
          <div className="flex items-center justify-between font-mono text-xs text-muted border-b border-border pb-2">
            <span>MSB (Bit 31)</span>
            <span className="hidden sm:inline">Use Arrow keys to navigate, Space or Enter to toggle</span>
            <span>LSB (Bit 0)</span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
            {bytes.map((byteBlock) => (
              <div 
                key={byteBlock.label} 
                className="border border-border rounded-[var(--radius-control)] p-3 bg-surface space-y-2"
              >
                <div className="font-mono text-xs font-medium text-muted border-b border-border pb-1">
                  {byteBlock.label}
                </div>
                {/* 2 Nibbles of 4 bits */}
                <div className="flex gap-2">
                  {[byteBlock.bits.slice(0, 4), byteBlock.bits.slice(4, 8)].map((nibble, nIdx) => (
                    <div key={nIdx} className="grid grid-cols-4 gap-1 flex-1">
                      {nibble.map((bitIndex) => {
                        const isSet = (registerValue & (1 << bitIndex)) !== 0;
                        const hasPresetDesc = activePreset?.bitFieldDesc[bitIndex];

                        return (
                          <div key={bitIndex} className="flex flex-col items-center">
                            <span className="font-mono text-[10px] text-muted mb-1 select-none">
                              {bitIndex}
                            </span>
                            <button
                              ref={(el) => {
                                bitRefs.current[bitIndex] = el;
                              }}
                              type="button"
                              role="switch"
                              aria-checked={isSet}
                              aria-label={`Bit ${bitIndex}: ${isSet ? '1' : '0'}${hasPresetDesc ? ` (${hasPresetDesc})` : ''}`}
                              title={hasPresetDesc || `Bit ${bitIndex}`}
                              tabIndex={bitIndex === 31 ? 0 : -1}
                              onClick={() => handleToggleBit(bitIndex)}
                              onKeyDown={(e) => handleBitKeyDown(e, bitIndex)}
                              className={`w-full aspect-square flex items-center justify-center font-mono text-xs font-semibold rounded-[var(--radius-control)] border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                                isSet
                                  ? 'bg-ink text-surface border-ink'
                                  : 'bg-surface text-muted border-border hover:border-ink hover:text-ink'
                              }`}
                            >
                              {isSet ? '1' : '0'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Real-time representations */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 border border-border rounded-[var(--radius-control)] p-4 bg-surface">
          <div className="space-y-1">
            <span className="font-mono text-xs uppercase tracking-wider text-muted font-medium">Hexadecimal</span>
            <div className="font-mono text-lg text-ink font-semibold tracking-wide">
              {hexString}
            </div>
          </div>
          <div className="space-y-1">
            <span className="font-mono text-xs uppercase tracking-wider text-muted font-medium">Unsigned Decimal</span>
            <div className="font-mono text-lg text-ink font-semibold tracking-wide">
              {registerValue.toLocaleString()}
            </div>
          </div>
          <div className="space-y-1">
            <span className="font-mono text-xs uppercase tracking-wider text-muted font-medium">Binary Nibbles</span>
            <div className="font-mono text-xs text-ink font-medium tracking-wider pt-1 break-all">
              {binaryNibbles}
            </div>
          </div>
        </div>

        {/* Bitwise Operations Simulator with AND, OR, XOR, NOT, SHL, SHR */}
        <div className="space-y-4 border border-border rounded-[var(--radius-control)] p-4 bg-surface">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="font-mono text-xs uppercase tracking-wider text-muted font-medium">
              Bitwise Operation Simulator:
            </span>
            <div className="flex items-center gap-2">
              <label htmlFor={`${baseId}-operand`} className="font-mono text-xs text-muted">
                Mask Operand:
              </label>
              <input
                id={`${baseId}-operand`}
                type="text"
                value={bitwiseOperand}
                onChange={(e) => setBitwiseOperand(e.target.value)}
                placeholder="0x000000FF"
                className="w-32 px-2 py-1 font-mono text-xs border border-border rounded-[var(--radius-control)] bg-surface text-ink focus-visible:outline-accent"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => applyBitwiseOp('AND')}
              className="px-3 py-1.5 font-mono text-xs font-medium rounded-[var(--radius-control)] border border-border bg-surface text-ink hover:border-ink focus-visible:outline-accent"
            >
              AND (&amp;)
            </button>
            <button
              type="button"
              onClick={() => applyBitwiseOp('OR')}
              className="px-3 py-1.5 font-mono text-xs font-medium rounded-[var(--radius-control)] border border-border bg-surface text-ink hover:border-ink focus-visible:outline-accent"
            >
              OR (|)
            </button>
            <button
              type="button"
              onClick={() => applyBitwiseOp('XOR')}
              className="px-3 py-1.5 font-mono text-xs font-medium rounded-[var(--radius-control)] border border-border bg-surface text-ink hover:border-ink focus-visible:outline-accent"
            >
              XOR (^)
            </button>
            <button
              type="button"
              onClick={() => applyBitwiseOp('NOT')}
              className="px-3 py-1.5 font-mono text-xs font-medium rounded-[var(--radius-control)] border border-border bg-surface text-ink hover:border-ink focus-visible:outline-accent"
            >
              NOT (~)
            </button>
            <button
              type="button"
              onClick={() => applyBitwiseOp('SHL')}
              className="px-3 py-1.5 font-mono text-xs font-medium rounded-[var(--radius-control)] border border-border bg-surface text-ink hover:border-ink focus-visible:outline-accent"
            >
              Shift Left (&lt;&lt; 1)
            </button>
            <button
              type="button"
              onClick={() => applyBitwiseOp('SHR')}
              className="px-3 py-1.5 font-mono text-xs font-medium rounded-[var(--radius-control)] border border-border bg-surface text-ink hover:border-ink focus-visible:outline-accent"
            >
              Shift Right (&gt;&gt; 1)
            </button>
            <button
              type="button"
              onClick={() => applyBitwiseOp('CLEAR')}
              className="px-3 py-1.5 font-mono text-xs font-medium rounded-[var(--radius-control)] border border-border bg-surface text-muted hover:text-ink hover:border-ink focus-visible:outline-accent"
            >
              Clear All (0x0)
            </button>
          </div>
        </div>

        {/* Copy & Code Snippet Generator */}
        <div className="border-t border-border pt-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <span className="font-mono text-xs uppercase tracking-wider text-muted font-medium">
              Export Bitmask Constant:
            </span>
            <div className="flex items-center gap-2">
              <label htmlFor={`${baseId}-macro-name`} className="font-mono text-xs text-muted">
                Constant Name:
              </label>
              <input
                id={`${baseId}-macro-name`}
                type="text"
                value={macroName}
                onChange={(e) => setMacroName(e.target.value)}
                placeholder="PERIPH_CONFIG_MASK"
                className="w-48 px-2 py-1 font-mono text-xs border border-border rounded-[var(--radius-control)] bg-surface text-ink focus-visible:outline-accent"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* C Macro */}
            <div className="border border-border rounded-[var(--radius-control)] p-3 bg-surface flex items-center justify-between gap-2">
              <code className="font-mono text-xs text-ink truncate">
                {cSnippet}
              </code>
              <button
                type="button"
                onClick={() => copyToClipboard('c', cSnippet)}
                aria-label="Copy C Macro definition"
                className="shrink-0 px-2.5 py-1 font-mono text-xs rounded-[var(--radius-control)] border border-border bg-surface text-ink hover:border-ink focus-visible:outline-accent"
              >
                {copiedFormat === 'c' ? 'Copied!' : 'Copy C'}
              </button>
            </div>

            {/* Rust Constant */}
            <div className="border border-border rounded-[var(--radius-control)] p-3 bg-surface flex items-center justify-between gap-2">
              <code className="font-mono text-xs text-ink truncate">
                {rustSnippet}
              </code>
              <button
                type="button"
                onClick={() => copyToClipboard('rust', rustSnippet)}
                aria-label="Copy Rust Constant definition"
                className="shrink-0 px-2.5 py-1 font-mono text-xs rounded-[var(--radius-control)] border border-border bg-surface text-ink hover:border-ink focus-visible:outline-accent"
              >
                {copiedFormat === 'rust' ? 'Copied!' : 'Copy Rust'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default CodeWorkbench;
