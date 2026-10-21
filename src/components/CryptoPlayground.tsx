"use client";

import React, { useState, useId } from "react";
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

  const hmacLab =
    labs.find((lab) => lab.id === "challenge-response-hmac") ?? labs[0];
  const flashLab =
    labs.find((lab) => lab.id === "flash-encryption-xts") ?? labs[1];

  const [activeLabId, setActiveLabId] = useState<string>(
    hmacLab?.id ?? "challenge-response-hmac"
  );

  // Challenge-Response State
  const provisionedSecret =
    hmacLab?.defaultSecretHex ?? "a4f891e23c7b415d89e211045b8e99aa";
  const [nonce, setNonce] = useState<string>(
    hmacLab?.defaultNonce ?? "7f8b3c9a"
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

  const readinessScore = React.useMemo(() => {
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
      className="border border-[var(--border)] bg-[var(--surface)] p-4 sm:p-6"
    >
      {/* Component Header */}
      <div className="border-b border-[var(--border)] pb-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <span className="font-mono text-xs uppercase tracking-widest text-[var(--accent)]">
            05 hardware security sandbox
          </span>
          <span className="border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1 font-mono text-xs text-[var(--muted)]">
            ATECC608B · AES-XTS-256 · eFuse
          </span>
        </div>
        <h2
          id={`${baseId}-title`}
          className="font-display text-xl sm:text-2xl text-[var(--ink)] leading-tight mb-2"
        >
          IoT Hardware Security &amp; Cryptographic Verification Playground
        </h2>
        <p className="text-sm text-[var(--muted)] max-w-[var(--measure)]">
          Walk through production IoT security protocols: zero-knowledge HMAC-SHA256
          challenge-response device authentication, SPI flash encryption inspection,
          and hardware eFuse hardening audits.
        </p>
      </div>

      {/* Security Lab Selector */}
      <div
        role="tablist"
        aria-label="Security Lab Selector"
        className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2"
      >
        {labs.map((lab) => {
          const isSelected = activeLabId === lab.id;
          return (
            <button
              key={lab.id}
              id={`${baseId}-tab-${lab.id}`}
              role="tab"
              type="button"
              aria-selected={isSelected}
              aria-controls={`${baseId}-panel-${lab.id}`}
              onClick={() => setActiveLabId(lab.id)}
              className={`border p-3.5 text-left transition-colors ${
                isSelected
                  ? "border-[var(--accent)] bg-[var(--accent-dim)] text-[var(--ink)]"
                  : "border-[var(--border)] bg-[var(--bg)] text-[var(--muted)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
              }`}
            >
              <span className="block font-mono text-xs font-semibold text-[var(--ink)]">
                {lab.title}
              </span>
              <span className="mt-1 block font-mono text-[11px] text-[var(--muted)]">
                {lab.hardwareComponent}
              </span>
            </button>
          );
        })}
      </div>

      {/* Panel 1: HMAC-SHA256 Mutual Device Authentication */}
      {hmacLab && (
        <div
          id={`${baseId}-panel-${hmacLab.id}`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${hmacLab.id}`}
          hidden={activeLabId !== hmacLab.id}
          className="mt-6 space-y-6"
        >
          <div className="border border-[var(--border)] bg-[var(--bg)] p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-4">
              <div>
                <h3 className="font-mono text-sm font-semibold text-[var(--ink)]">
                  {hmacLab.title}
                </h3>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  {hmacLab.description}
                </p>
              </div>
              <button
                type="button"
                onClick={handleGenerateRandomNonce}
                className="border border-[var(--accent)] bg-[var(--accent-dim)] px-3.5 py-2 font-mono text-xs font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--surface)]"
              >
                Generate Random Cloud Nonce
              </button>
            </div>

            {/* 3-Stage Interactive Handshake Pipeline */}
            <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
              {/* Stage 1: Cloud Nonce */}
              <div className="border border-[var(--border)] bg-[var(--surface)] p-4">
                <div className="flex items-center gap-2 text-[var(--accent)]">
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
                  <span className="font-mono text-xs font-semibold uppercase">
                    1. Cloud Generates Nonce
                  </span>
                </div>
                <p className="mt-2 text-xs text-[var(--muted)]">
                  Server generates an ephemeral challenge Nonce so old captured
                  packets cannot be replayed.
                </p>
                <div className="mt-3">
                  <label
                    htmlFor={`${baseId}-nonce-field`}
                    className="block font-mono text-[11px] uppercase text-[var(--muted)]"
                  >
                    Challenge Nonce (Hex):
                  </label>
                  <input
                    id={`${baseId}-nonce-field`}
                    type="text"
                    value={nonce}
                    onChange={(e) => setNonce(e.target.value)}
                    className="mt-1 w-full border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink)] focus:border-[var(--accent)] focus:outline-none"
                  />
                </div>
              </div>

              {/* Stage 2: Device Secure Element */}
              <div className="border border-[var(--border)] bg-[var(--surface)] p-4">
                <div className="flex items-center gap-2 text-[var(--accent)]">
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
                  <span className="font-mono text-xs font-semibold uppercase">
                    2. Device Secure Element
                  </span>
                </div>
                <p className="mt-2 text-xs text-[var(--muted)]">
                  Isolated from main CPU, hardware signs the Nonce via{" "}
                  <code className="font-mono text-[var(--ink)]">
                    HMAC-SHA256(SecretKey, Nonce)
                  </code>
                  .
                </p>
                <div className="mt-3">
                  <span className="block font-mono text-[11px] uppercase text-[var(--muted)]">
                    Device Root Key (Hardware Slot 0):
                  </span>
                  <div className="mt-1 break-all border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink)]">
                    0x{activeDeviceSecret}
                  </div>
                  <button
                    type="button"
                    aria-pressed={tamperKeyBit}
                    onClick={() => setTamperKeyBit((prev) => !prev)}
                    className={`mt-2 w-full border px-2.5 py-1.5 font-mono text-xs transition-colors ${
                      tamperKeyBit
                        ? "border-[var(--ink)] bg-[var(--bg)] font-semibold text-[var(--ink)]"
                        : "border-[var(--border)] bg-[var(--bg)] text-[var(--muted)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {tamperKeyBit
                      ? "Restore Original Device Key"
                      : "Tamper 1 Bit in Secret Key"}
                  </button>
                </div>
              </div>

              {/* Stage 3: Verification Check */}
              <div className="border border-[var(--border)] bg-[var(--surface)] p-4">
                <div className="flex items-center gap-2 text-[var(--accent)]">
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
                  <span className="font-mono text-xs font-semibold uppercase">
                    3. Verification Check
                  </span>
                </div>
                <p className="mt-2 text-xs text-[var(--muted)]">
                  Inspect the 256-bit signature returned to the cloud or inject a
                  single-bit fault on the bus:
                </p>
                <div className="mt-3">
                  <span className="block font-mono text-[11px] uppercase text-[var(--muted)]">
                    Transmitted Digest (SHA256 MAC):
                  </span>
                  <div className="mt-1 break-all border border-[var(--border)] bg-[var(--bg)] px-2.5 py-1.5 font-mono text-xs text-[var(--ink)]">
                    0x{wireSignature}
                  </div>
                  <button
                    type="button"
                    aria-pressed={tamperSignatureBit}
                    onClick={() => setTamperSignatureBit((prev) => !prev)}
                    className={`mt-2 w-full border px-2.5 py-1.5 font-mono text-xs transition-colors ${
                      tamperSignatureBit
                        ? "border-[var(--ink)] bg-[var(--bg)] font-semibold text-[var(--ink)]"
                        : "border-[var(--border)] bg-[var(--bg)] text-[var(--muted)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {tamperSignatureBit
                      ? "Restore Valid Signature Digest"
                      : "Tamper 1 Bit in Signature"}
                  </button>
                </div>
              </div>
            </div>

            {/* Verification Verdict Banner */}
            <div
              role="status"
              aria-live="polite"
              className={`mt-5 border p-4 ${
                isHandshakeVerified
                  ? "border-[var(--accent)] bg-[var(--accent-dim)]"
                  : "border-[var(--border)] bg-[var(--surface)]"
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <svg
                    className="h-5 w-5 shrink-0 text-[var(--ink)]"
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
                  <span className="font-mono text-sm font-bold text-[var(--ink)]">
                    {isHandshakeVerified
                      ? "VERIFIED: Handshake Accepted"
                      : "REJECTED: Signature Mismatch (Potential MITM Attack)"}
                  </span>
                </div>
                <span className="font-mono text-xs text-[var(--muted)]">
                  {isHandshakeVerified
                    ? "HMAC-SHA256 Digest Match"
                    : "Avalanche Verification Failure"}
                </span>
              </div>

              <div className="mt-3 grid grid-cols-1 gap-2 border-t border-[var(--border)] pt-3 font-mono text-xs sm:grid-cols-2">
                <div className="min-w-0">
                  <span className="block text-[11px] text-[var(--muted)]">
                    Server Expected Digest:
                  </span>
                  <span className="block break-all text-[var(--ink)]">
                    0x{expectedServerSignature}
                  </span>
                </div>
                <div className="min-w-0">
                  <span className="block text-[11px] text-[var(--muted)]">
                    Received Wire Digest:
                  </span>
                  <span className="block break-all text-[var(--ink)]">
                    0x{wireSignature}
                  </span>
                </div>
              </div>
            </div>

            {/* Step-by-Step Protocol Flow */}
            {hmacLab.steps && (
              <ol className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
                {hmacLab.steps.map((stepObj) => (
                  <li
                    key={stepObj.step}
                    className="border border-[var(--border)] bg-[var(--surface)] p-3"
                  >
                    <span className="font-mono text-[11px] text-[var(--accent)]">
                      Step 0{stepObj.step} · {stepObj.actor}
                    </span>
                    <p className="mt-1 text-xs text-[var(--ink)]">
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
      {flashLab && (
        <div
          id={`${baseId}-panel-${flashLab.id}`}
          role="tabpanel"
          aria-labelledby={`${baseId}-tab-${flashLab.id}`}
          hidden={activeLabId !== flashLab.id}
          className="mt-6 space-y-6"
        >
          {/* Split-Screen Plaintext vs Ciphertext Comparison Inspector */}
          <div className="border border-[var(--border)] bg-[var(--bg)] p-4 sm:p-5">
            <h3 className="font-mono text-sm font-semibold text-[var(--ink)]">
              {flashLab.title}
            </h3>
            <p className="mt-1 text-xs text-[var(--muted)]">
              {flashLab.description}
            </p>

            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
              {/* Left: Plaintext Firmware */}
              <div className="border border-[var(--border)] bg-[var(--surface)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5">
                  <span className="font-mono text-xs font-semibold text-[var(--ink)]">
                    Plaintext Firmware (Unencrypted SPI Flash)
                  </span>
                  <span className="border border-[var(--border)] bg-[var(--bg)] px-2 py-0.5 font-mono text-[11px] text-[var(--muted)]">
                    Vulnerable to SPI Clip-On Bus Analyzer
                  </span>
                </div>
                <div className="mt-3 space-y-3 font-mono text-xs">
                  <div>
                    <span className="block text-[11px] text-[var(--muted)]">
                      Extracted ASCII Symbols (0x40080000):
                    </span>
                    <pre className="mt-1 overflow-x-auto border border-[var(--border)] bg-[var(--bg)] p-2.5 text-[var(--ink)]">
                      {flashLab.plaintextSample}
                    </pre>
                  </div>
                  <div>
                    <span className="block text-[11px] text-[var(--muted)]">
                      Raw SPI Bus MISO Hex Dump:
                    </span>
                    <pre className="mt-1 overflow-x-auto border border-[var(--border)] bg-[var(--bg)] p-2.5 text-[var(--muted)]">
                      {formatPlaintextAsHexBytes(flashLab.plaintextSample ?? "")}
                    </pre>
                  </div>
                </div>
              </div>

              {/* Right: AES-XTS 256 Ciphertext */}
              <div className="border border-[var(--accent)] bg-[var(--surface)] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border)] pb-2.5">
                  <span className="font-mono text-xs font-semibold text-[var(--ink)]">
                    AES-XTS 256 Ciphertext (Hardware Encrypted)
                  </span>
                  <span className="border border-[var(--accent)] bg-[var(--accent-dim)] px-2 py-0.5 font-mono text-[11px] text-[var(--ink)]">
                    Protected by Internal Hardware Engine
                  </span>
                </div>
                <div className="mt-3 space-y-3 font-mono text-xs">
                  <div>
                    <span className="block text-[11px] text-[var(--muted)]">
                      External SPI Flash Sector Readout:
                    </span>
                    <pre className="mt-1 overflow-x-auto border border-[var(--border)] bg-[var(--bg)] p-2.5 text-[var(--ink)]">
                      {flashLab.simulatedCiphertextHex}
                    </pre>
                  </div>
                  <div className="border border-[var(--border)] bg-[var(--bg)] p-3 font-sans text-xs text-[var(--muted)]">
                    <strong className="font-mono text-[var(--ink)]">
                      On-The-Fly Cache Decryption:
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
          <div className="border border-[var(--border)] bg-[var(--bg)] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
              <div>
                <h3 className="font-mono text-sm font-semibold text-[var(--ink)]">
                  Interactive Hardware Hardening Checklist
                </h3>
                <p className="mt-1 text-xs text-[var(--muted)]">
                  Toggle production deployment practices (eFuse burn, JTAG disable,
                  UART bootloader lock) to compute readiness.
                </p>
              </div>
              <div className="border border-[var(--accent)] bg-[var(--accent-dim)] px-3.5 py-2 text-right font-mono">
                <span className="block text-[11px] uppercase text-[var(--muted)]">
                  Hardware Security Readiness Score
                </span>
                <span className="text-lg font-bold text-[var(--ink)]">
                  {readinessScore}%
                </span>
              </div>
            </div>

            {/* Readiness Bar */}
            <div
              className="mt-3 h-2 w-full border border-[var(--border)] bg-[var(--surface)]"
              aria-hidden="true"
            >
              <div
                className="h-full bg-[var(--accent)] transition-all duration-200"
                style={{ width: `${readinessScore}%` }}
              />
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {HARDENING_CHECKLIST.map((item) => {
                const checked = !!checkedItems[item.id];
                return (
                  <label
                    key={item.id}
                    htmlFor={`${baseId}-check-${item.id}`}
                    className={`flex cursor-pointer items-start gap-3 border p-3.5 transition-colors ${
                      checked
                        ? "border-[var(--accent)] bg-[var(--accent-dim)]"
                        : "border-[var(--border)] bg-[var(--surface)] hover:border-[var(--ink)]"
                    }`}
                  >
                    <input
                      id={`${baseId}-check-${item.id}`}
                      type="checkbox"
                      checked={checked}
                      onChange={() => handleToggleChecklist(item.id)}
                      className="mt-1 h-4 w-4 shrink-0 accent-[var(--accent)]"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-1">
                        <span className="font-mono text-xs font-semibold text-[var(--ink)]">
                          {item.efuseFlag}
                        </span>
                        <span className="font-mono text-[11px] text-[var(--muted)]">
                          {checked ? "BURNED" : "OPEN"}
                        </span>
                      </div>
                      <p className="mt-1 text-xs font-medium text-[var(--ink)]">
                        {item.title}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--muted)]">
                        {item.detail}
                      </p>
                    </div>
                  </label>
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
