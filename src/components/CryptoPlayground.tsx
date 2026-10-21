"use client";

import React, { useState, useRef, useId, useMemo } from "react";
import securityLabsData from "@/content/security-labs.json";

export interface SecurityStep {
  step: number;
  title: string;
  actor: string;
}

export interface SecurityLab {
  id: string;
  title: string;
  hardwareComponent: string;
  description: string;
  defaultSecretHex?: string;
  defaultNonce?: string;
  steps?: SecurityStep[];
  plaintextSample?: string;
  simulatedCiphertextHex?: string;
  hardeningTips?: string[];
}

interface HardeningItem {
  id: string;
  efuseFlag: string;
  title: string;
  detail: string;
}

const HARDENING_CHECKLIST: HardeningItem[] = [
  {
    id: "flash-crypt-cnt",
    efuseFlag: "FLASH_CRYPT_CNT = 0x7F",
    title: "Permanently burn eFuse FLASH_CRYPT_CNT to prohibit flash decryption.",
    detail: "Prevents runtime plaintext override or re-flashing over SPI lines.",
  },
  {
    id: "dis-pad-jtag",
    efuseFlag: "EFUSE_DIS_PAD_JTAG = 1",
    title: "Disable JTAG hardware debugging interface via EFUSE_DIS_PAD_JTAG.",
    detail: "Blocks physical boundary scan and CPU halt memory extraction.",
  },
  {
    id: "secure-boot-v2",
    efuseFlag: "ABS_DONE_1 = 1",
    title: "Enable Secure Boot v2 with RSA-3072 signature verification.",
    detail: "Verifies second-stage bootloader and application binary RSA-PSS signatures at reset.",
  },
  {
    id: "uart-dl-disable",
    efuseFlag: "UART_DOWNLOAD_DIS = 1",
    title: "Disable ROM UART bootloader download mode in production.",
    detail: "Prevents attackers from dumping or overwriting flash via exposed TX/RX pads.",
  },
];

function computeSimulatedHmacSha256(secretHex: string, nonceHex: string): string {
  const cleanSecret = secretHex.trim().toLowerCase() || "00";
  const cleanNonce = nonceHex.trim().toLowerCase() || "00";
  const payload = `${cleanSecret}:${cleanNonce}:ATECC608B_HMAC_SHA256`;

  const state = new Uint32Array([
    0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
    0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
  ]);

  for (let round = 0; round < 4; round++) {
    for (let i = 0; i < payload.length; i++) {
      const code = payload.charCodeAt(i);
      const idx = (i + round) & 7;
      let val = state[idx] ^ (code * 0x01000193 + i + round * 31);
      val = ((val << 13) | (val >>> 19)) ^ state[(idx + 3) & 7];
      val = Math.imul(val ^ (val >>> 15), 0x85ebca6b);
      val = Math.imul(val ^ (val >>> 13), 0xc2b2ae35);
      state[idx] = (val ^ (val >>> 16)) >>> 0;
    }
  }

  return Array.from(state)
    .map((word) => word.toString(16).padStart(8, "0"))
    .join("");
}

function flipSingleBitHex(hexStr: string): string {
  const cleaned = hexStr.trim().toLowerCase();
  if (!cleaned) return "1";
  const lastChar = cleaned.slice(-1);
  const parsed = parseInt(lastChar, 16);
  const flipped = Number.isNaN(parsed) ? 1 : parsed ^ 0x1;
  return cleaned.slice(0, -1) + flipped.toString(16);
}

function formatPlaintextAsHexBytes(sample: string): string {
  return Array.from(sample)
    .slice(0, 24)
    .map((ch) => ch.charCodeAt(0).toString(16).padStart(2, "0"))
    .join(" ");
}

export function CryptoPlayground() {
  const baseId = useId();
  const labs = securityLabsData as SecurityLab[];
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const [activeLabId, setActiveLabId] = useState<string>(
    labs[0]?.id ?? "challenge-response-hmac"
  );

  const activeLab = labs.find((lab) => lab.id === activeLabId) ?? labs[0];

  // Challenge-Response State
  const provisionedSecret =
    labs.find((lab) => lab.id === "challenge-response-hmac")?.defaultSecretHex ??
    "a4f891e23c7b415d89e211045b8e99aa";
  const [nonce, setNonce] = useState<string>(
    labs.find((lab) => lab.id === "challenge-response-hmac")?.defaultNonce ??
    "7f8b3c9a"
  );
  const [tamperKeyBit, setTamperKeyBit] = useState<boolean>(false);
  const [tamperSignatureBit, setTamperSignatureBit] = useState<boolean>(false);

  // Hardening Checklist State
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({
    "flash-crypt-cnt": true,
    "dis-pad-jtag": true,
    "secure-boot-v2": false,
    "uart-dl-disable": false,
  });

  const activeDeviceSecret = tamperKeyBit
    ? flipSingleBitHex(provisionedSecret)
    : provisionedSecret;

  const expectedServerSignature = computeSimulatedHmacSha256(
    provisionedSecret,
    nonce
  );

  const computedDeviceSignature = computeSimulatedHmacSha256(
    activeDeviceSecret,
    nonce
  );

  const wireSignature = tamperSignatureBit
    ? flipSingleBitHex(computedDeviceSignature)
    : computedDeviceSignature;

  const isHandshakeVerified = wireSignature === expectedServerSignature;

  const handleGenerateRandomNonce = () => {
    const randomBytes = new Uint8Array(8);
    if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
      window.crypto.getRandomValues(randomBytes);
    } else {
      for (let i = 0; i < 8; i++) {
        randomBytes[i] = Math.floor(Math.random() * 256);
      }
    }
    const nextNonce = Array.from(randomBytes)
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
    setNonce(nextNonce);
  };

  const handleToggleChecklist = (id: string) => {
    setCheckedItems((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleTabKeyDown = (e: React.KeyboardEvent, currentIndex: number) => {
    let nextIndex = currentIndex;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      nextIndex = (currentIndex + 1) % labs.length;
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      nextIndex = (currentIndex - 1 + labs.length) % labs.length;
    }

    if (nextIndex !== currentIndex) {
      setActiveLabId(labs[nextIndex].id);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  const readinessScore = useMemo(() => {
    const total = HARDENING_CHECKLIST.length;
    if (total === 0) return 0;
    const count = HARDENING_CHECKLIST.filter(
      (item) => checkedItems[item.id]
    ).length;
    return Math.round((count / total) * 100);
  }, [checkedItems]);

  return (
    <section
      aria-labelledby={`${baseId}-title`}
      className="rounded-[var(--radius-panel)] border border-border bg-surface p-4 sm:p-6"
    >
      {/* Component Header */}
      <div className="border-b border-border pb-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-accent">04 security lab</span>
            <span className="font-mono text-xs text-muted">/ cryptographic verification</span>
          </div>
          <span className="rounded-[var(--radius-control)] border border-border bg-bg px-2.5 py-1 font-mono text-xs text-muted">
            ATECC608B / AES-XTS-256 / eFuse
          </span>
        </div>
        <h2
          id={`${baseId}-title`}
          className="font-display text-xl sm:text-2xl text-ink leading-tight mb-2"
        >
          IoT hardware security and cryptographic verification playground
        </h2>
        <p className="text-sm text-muted max-w-[var(--measure)]">
          Walk through production IoT security protocols: zero-knowledge HMAC-SHA256
          challenge-response device authentication, SPI flash encryption inspection,
          and hardware eFuse hardening audits.
        </p>
      </div>

      {/* Security Lab Selector */}
      <div
        role="tablist"
        aria-label="Security lab selector"
        className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2"
      >
        {labs.map((lab, tabIdx) => {
          const isSelected = activeLabId === lab.id;
          return (
            <button
              key={lab.id}
              ref={(el) => {
                tabRefs.current[tabIdx] = el;
              }}
              id={`${baseId}-tab-${lab.id}`}
              role="tab"
              type="button"
              aria-selected={isSelected}
              aria-controls={`${baseId}-panel-${lab.id}`}
              tabIndex={isSelected ? 0 : -1}
              onClick={() => setActiveLabId(lab.id)}
              onKeyDown={(e) => handleTabKeyDown(e, tabIdx)}
              className={`rounded-[var(--radius-control)] border p-3.5 text-left transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent ${
                isSelected
                  ? "border-accent bg-accent-dim text-ink"
                  : "border-border bg-surface text-muted hover:border-ink hover:text-ink"
              }`}
            >
              <span className="block font-mono text-xs font-semibold text-ink">
                {lab.title}
              </span>
              <span
                className={`mt-1 block font-mono text-[11px] ${
                  isSelected ? "text-ink" : "text-muted"
                }`}
              >
                {lab.hardwareComponent}
              </span>
            </button>
          );
        })}
      </div>

      {/* Panel 1: HMAC-SHA256 Mutual Device Authentication */}
      {activeLab.id === "challenge-response-hmac" && (
        <div
          id={`${baseId}-panel-${activeLab.id}`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${activeLab.id}`}
          tabIndex={0}
          className="mt-6 space-y-6 focus-visible:outline-none"
        >
          <div className="rounded-[var(--radius-panel)] border border-border bg-bg p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-4">
              <div>
                <h3 className="font-mono text-sm font-semibold text-ink">
                  HMAC-SHA256 mutual device authentication
                </h3>
                <p className="mt-1 text-xs text-muted">
                  {activeLab.description}
                </p>
              </div>
              <button
                type="button"
                onClick={handleGenerateRandomNonce}
                className="rounded-[var(--radius-control)] border border-accent bg-accent-dim px-3.5 py-2 font-mono text-xs font-semibold text-ink transition-colors duration-[var(--dur-fast)] hover:bg-surface focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:translate-y-px"
              >
                Generate random cloud nonce
              </button>
            </div>

            {/* 3-Stage Interactive Handshake Pipeline */}
            <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
              {/* Stage 1: Cloud Nonce */}
              <div className="rounded-[var(--radius-control)] border border-border bg-surface p-4">
                <div className="flex items-center gap-2 text-accent">
                  <svg
                    className="h-4 w-4 shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"
                    />
                  </svg>
                  <span className="font-mono text-xs font-semibold text-ink">
                    1. Cloud generates nonce
                  </span>
                </div>
                <p className="mt-2 text-xs text-muted leading-relaxed">
                  Server generates an ephemeral challenge nonce so previously captured
                  packets cannot be replayed.
                </p>
                <div className="mt-3">
                  <label
                    htmlFor={`${baseId}-nonce-field`}
                    className="block font-mono text-[11px] uppercase text-muted"
                  >
                    Challenge nonce (hex):
                  </label>
                  <input
                    id={`${baseId}-nonce-field`}
                    type="text"
                    value={nonce}
                    onChange={(e) => setNonce(e.target.value)}
                    className="mt-1 w-full rounded-[var(--radius-control)] border border-border bg-bg px-2.5 py-1.5 font-mono text-xs text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  />
                </div>
              </div>

              {/* Stage 2: Device Secure Element */}
              <div className="rounded-[var(--radius-control)] border border-border bg-surface p-4">
                <div className="flex items-center gap-2 text-accent">
                  <svg
                    className="h-4 w-4 shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
                    <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                  </svg>
                  <span className="font-mono text-xs font-semibold text-ink">
                    2. Device secure element
                  </span>
                </div>
                <p className="mt-2 text-xs text-muted leading-relaxed">
                  Isolated from main CPU, hardware signs the nonce via{" "}
                  <code className="font-mono text-ink">
                    HMAC-SHA256(SecretKey, Nonce)
                  </code>
                  .
                </p>
                <div className="mt-3">
                  <span className="block font-mono text-[11px] uppercase text-muted">
                    Device root key (hardware slot 0):
                  </span>
                  <div className="mt-1 break-all rounded-[var(--radius-control)] border border-border bg-bg px-2.5 py-1.5 font-mono text-xs text-ink">
                    0x{activeDeviceSecret}
                  </div>
                  <button
                    type="button"
                    aria-pressed={tamperKeyBit}
                    onClick={() => setTamperKeyBit((prev) => !prev)}
                    className={`mt-2 w-full rounded-[var(--radius-control)] border px-2.5 py-1.5 font-mono text-xs transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:translate-y-px ${
                      tamperKeyBit
                        ? "border-accent bg-accent-dim font-semibold text-ink"
                        : "border-border bg-bg text-muted hover:border-ink hover:text-ink"
                    }`}
                  >
                    {tamperKeyBit
                      ? "Restore original device key"
                      : "Tamper 1 bit in secret key"}
                  </button>
                </div>
              </div>

              {/* Stage 3: Verification Check */}
              <div className="rounded-[var(--radius-control)] border border-border bg-surface p-4">
                <div className="flex items-center gap-2 text-accent">
                  <svg
                    className="h-4 w-4 shrink-0"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"
                    />
                  </svg>
                  <span className="font-mono text-xs font-semibold text-ink">
                    3. Verification check
                  </span>
                </div>
                <p className="mt-2 text-xs text-muted leading-relaxed">
                  Inspect the 256-bit signature returned to the cloud or inject a
                  single-bit fault on the bus:
                </p>
                <div className="mt-3">
                  <span className="block font-mono text-[11px] uppercase text-muted">
                    Transmitted digest (SHA256 MAC):
                  </span>
                  <div className="mt-1 break-all rounded-[var(--radius-control)] border border-border bg-bg px-2.5 py-1.5 font-mono text-xs text-ink">
                    0x{wireSignature}
                  </div>
                  <button
                    type="button"
                    aria-pressed={tamperSignatureBit}
                    onClick={() => setTamperSignatureBit((prev) => !prev)}
                    className={`mt-2 w-full rounded-[var(--radius-control)] border px-2.5 py-1.5 font-mono text-xs transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent active:translate-y-px ${
                      tamperSignatureBit
                        ? "border-accent bg-accent-dim font-semibold text-ink"
                        : "border-border bg-bg text-muted hover:border-ink hover:text-ink"
                    }`}
                  >
                    {tamperSignatureBit
                      ? "Restore valid signature digest"
                      : "Tamper 1 bit in signature"}
                  </button>
                </div>
              </div>
            </div>

            {/* Verification Verdict Banner */}
            <div
              role="status"
              aria-live="polite"
              className={`mt-5 rounded-[var(--radius-control)] border p-4 transition-colors duration-[var(--dur-fast)] ${
                isHandshakeVerified
                  ? "border-accent bg-surface"
                  : "border-border bg-surface"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <svg
                    className={`h-5 w-5 shrink-0 ${
                      isHandshakeVerified ? "text-accent" : "text-muted"
                    }`}
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    aria-hidden="true"
                  >
                    {isHandshakeVerified ? (
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                      />
                    ) : (
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
                      />
                    )}
                  </svg>
                  <span className="font-mono text-sm font-semibold text-ink">
                    {isHandshakeVerified
                      ? "VERIFIED: Handshake Accepted"
                      : "REJECTED: Signature Mismatch (Potential MITM Attack)"}
                  </span>
                </div>
                <span className="font-mono text-xs text-muted">
                  {isHandshakeVerified
                    ? "HMAC-SHA256 digest match"
                    : "Avalanche verification failure"}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2 border-t border-border pt-3 font-mono text-xs sm:grid-cols-2">
                <div className="min-w-0">
                  <span className="block text-[11px] text-muted">
                    Server expected digest:
                  </span>
                  <span className="block break-all text-ink">
                    0x{expectedServerSignature}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="block text-[11px] text-muted">
                    Received wire digest:
                  </span>
                  <span className="block break-all text-ink">
                    0x{wireSignature}
                  </span>
                </div>
              </div>
            </div>

            {/* Step-by-Step Protocol Flow */}
            {activeLab.steps && (
              <ol className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {activeLab.steps.map((stepObj) => (
                  <li
                    key={stepObj.step}
                    className="rounded-[var(--radius-control)] border border-border bg-surface p-3"
                  >
                    <span className="font-mono text-[11px] text-accent">
                      Step 0{stepObj.step} / {stepObj.actor}
                    </span>
                    <p className="mt-1 text-xs text-ink leading-relaxed">
                      {stepObj.title}
                    </p>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      )}

      {/* Panel 2: Flash Plaintext vs Ciphertext Comparison & Hardening Checklist */}
      {activeLab.id === "flash-encryption-xts" && (
        <div
          id={`${baseId}-panel-${activeLab.id}`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${activeLab.id}`}
          tabIndex={0}
          className="mt-6 space-y-6 focus-visible:outline-none"
        >
          {/* Split-Screen Plaintext vs Ciphertext Comparison Inspector */}
          <div className="rounded-[var(--radius-panel)] border border-border bg-bg p-4 sm:p-5">
            <h3 className="font-mono text-sm font-semibold text-ink">
              Hardware flash encryption and memory probing defense
            </h3>
            <p className="mt-1 text-xs text-muted">
              {activeLab.description}
            </p>

            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Left: Plaintext Firmware */}
              <div className="rounded-[var(--radius-control)] border border-border bg-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
                  <span className="font-mono text-xs font-semibold text-ink">
                    Plaintext firmware (unencrypted SPI flash)
                  </span>
                  <span className="rounded-[var(--radius-control)] border border-border bg-bg px-2 py-0.5 font-mono text-[11px] text-muted">
                    Vulnerable to SPI bus analyzer
                  </span>
                </div>
                <div className="mt-3 space-y-3 font-mono text-xs">
                  <div>
                    <span className="block text-[11px] text-muted">
                      Extracted ASCII symbols (0x40080000):
                    </span>
                    <pre className="mt-1 overflow-x-auto break-all rounded-[var(--radius-control)] border border-border bg-bg p-2.5 text-ink">
                      {activeLab.plaintextSample}
                    </pre>
                  </div>
                  <div>
                    <span className="block text-[11px] text-muted">
                      Raw SPI bus MISO hex dump:
                    </span>
                    <pre className="mt-1 overflow-x-auto break-all rounded-[var(--radius-control)] border border-border bg-bg p-2.5 text-muted">
                      {formatPlaintextAsHexBytes(activeLab.plaintextSample ?? "")}
                    </pre>
                  </div>
                </div>
              </div>

              {/* Right: AES-XTS 256 Ciphertext */}
              <div className="rounded-[var(--radius-control)] border border-accent bg-surface p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2.5">
                  <span className="font-mono text-xs font-semibold text-ink">
                    AES-XTS 256 ciphertext (hardware encrypted)
                  </span>
                  <span className="rounded-[var(--radius-control)] border border-accent bg-accent-dim px-2 py-0.5 font-mono text-[11px] text-ink">
                    Protected by hardware engine
                  </span>
                </div>
                <div className="mt-3 space-y-3 font-mono text-xs">
                  <div>
                    <span className="block text-[11px] text-muted">
                      External SPI flash sector readout:
                    </span>
                    <pre className="mt-1 overflow-x-auto break-all rounded-[var(--radius-control)] border border-border bg-bg p-2.5 text-ink">
                      {activeLab.simulatedCiphertextHex}
                    </pre>
                  </div>
                  <div className="rounded-[var(--radius-control)] border border-border bg-bg p-3 font-sans text-xs text-muted leading-relaxed">
                    <strong className="font-mono text-ink">
                      On-the-fly cache decryption:
                    </strong>{" "}
                    Hardware crypto engines decrypt flash blocks transparently inside
                    the CPU instruction cache (MMU/IRAM) during instruction fetch
                    using address-tweaked AES-XTS without ever writing the eFuse key
                    to system RAM.
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Hardware Hardening Checklist */}
          <div className="rounded-[var(--radius-panel)] border border-border bg-bg p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
              <div>
                <h3 className="font-mono text-sm font-semibold text-ink">
                  Interactive hardware hardening checklist
                </h3>
                <p className="mt-1 text-xs text-muted">
                  Toggle production deployment practices (eFuse burn, JTAG disable,
                  UART bootloader lock) to compute readiness.
                </p>
              </div>
              <div className="rounded-[var(--radius-control)] border border-accent bg-surface px-3.5 py-2 text-right font-mono">
                <span className="block text-[11px] uppercase text-muted">
                  Hardware security readiness score
                </span>
                <span className="text-lg font-bold text-ink">
                  {readinessScore}%
                </span>
              </div>
            </div>

            {/* Readiness Bar */}
            <div
              className="mt-3 h-2 w-full rounded-[var(--radius-control)] border border-border bg-surface overflow-hidden"
              aria-hidden="true"
            >
              <div
                className="h-full bg-accent transition-all duration-[var(--dur-base)]"
                style={{ width: `${readinessScore}%` }}
              />
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {HARDENING_CHECKLIST.map((item) => {
                const checked = !!checkedItems[item.id];
                const inputId = `${baseId}-check-${item.id}`;
                const descId = `${baseId}-desc-${item.id}`;
                return (
                  <div
                    key={item.id}
                    className={`rounded-[var(--radius-control)] border p-3.5 transition-colors duration-[var(--dur-fast)] ${
                      checked
                        ? "border-accent bg-surface"
                        : "border-border bg-surface hover:border-ink"
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <input
                        id={inputId}
                        type="checkbox"
                        checked={checked}
                        aria-describedby={descId}
                        onChange={() => handleToggleChecklist(item.id)}
                        className="mt-1 h-4 w-4 shrink-0 rounded-[var(--radius-control)] accent-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                      />
                      <div className="min-w-0 flex-1">
                        <label
                          htmlFor={inputId}
                          className="flex flex-wrap items-center justify-between gap-1 cursor-pointer"
                        >
                          <span className="font-mono text-xs font-semibold text-ink">
                            {item.efuseFlag}
                          </span>
                          <span
                            className={`rounded-[var(--radius-control)] px-1.5 py-0.5 font-mono text-[11px] ${
                              checked
                                ? "bg-accent-dim text-ink"
                                : "bg-bg text-muted border border-border"
                            }`}
                          >
                            {checked ? "BURNED" : "OPEN"}
                          </span>
                        </label>
                        <label
                          htmlFor={inputId}
                          className="mt-1 block text-xs font-medium text-ink cursor-pointer leading-snug"
                        >
                          {item.title}
                        </label>
                        <p
                          id={descId}
                          className="mt-1 text-[11px] text-muted leading-relaxed"
                        >
                          {item.detail}
                        </p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default CryptoPlayground;
