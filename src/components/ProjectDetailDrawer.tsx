"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useUsdInrRate } from "@/src/hooks/useUsdInrRate";

/* ── Types ─────────────────────────────────────────────────────────── */

export interface BomEntry {
  component: string;
  qty: number;
  interface: string;
}

export interface PinoutEntry {
  pin: string;
  connection: string;
  notes: string;
}

export interface ProjectSpecs {
  architecture: string;
  microcontroller: string;
  sensorsAndICs?: string;
  communicationProtocol?: string;
  operatingVoltage: string;
  sensorSamplingRate: string;
  wirelessStack: string;
  firmwareStack: string[];
  bom: BomEntry[];
  pinout: PinoutEntry[];
  links: {
    github: string | null;
    demo: string | null;
    schematic: string | null;
  };
}

export interface DetailProject {
  id: string;
  title: string;
  tagline: string;
  description: string;
  stack: string[];
  status: string;
  github: string;
  image?: string | null;
  specs: ProjectSpecs;
}

interface ProjectDetailDrawerProps {
  project: DetailProject | null;
  onClose: () => void;
}

/* ── Component ─────────────────────────────────────────────────────── */

export function ProjectDetailDrawer({
  project,
  onClose,
}: ProjectDetailDrawerProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  /* Interactive BOM state */
  const [bomCurrency, setBomCurrency] = useState<"INR" | "USD">("INR");
  const [bomMultiplier, setBomMultiplier] = useState<number>(1);
  const [bomInterfaceFilter, setBomInterfaceFilter] = useState<string>("All");
  const { rate: liveUsdRate, isLive: isRateLive } = useUsdInrRate();

  /* Manage focus: store opener element, focus panel on open, restore on close */
  useEffect(() => {
    if (project) {
      if (!previousFocusRef.current) {
        previousFocusRef.current = document.activeElement as HTMLElement | null;
      }
      const timer = setTimeout(() => {
        panelRef.current?.focus();
      }, 0);
      return () => {
        clearTimeout(timer);
      };
    } else {
      if (previousFocusRef.current) {
        previousFocusRef.current.focus();
        previousFocusRef.current = null;
      }
    }
  }, [project]);

  /* Restore focus if component unmounts while open */
  useEffect(() => {
    return () => {
      if (previousFocusRef.current) {
        previousFocusRef.current.focus();
        previousFocusRef.current = null;
      }
    };
  }, []);

  /* Escape key to dismiss */
  useEffect(() => {
    if (!project) return;
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [project, onClose]);

  /* Focus trap for Tab and Shift+Tab */
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key !== "Tab" || !panelRef.current) return;

      const focusable = panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"]), input:not([disabled]), textarea:not([disabled]), select:not([disabled])'
      );
      if (focusable.length === 0) {
        e.preventDefault();
        return;
      }

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey) {
        if (
          document.activeElement === first ||
          document.activeElement === panelRef.current
        ) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    },
    []
  );

  /* Lock body scroll while open */
  useEffect(() => {
    if (!project) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [project]);

  if (!project) return null;

  const { specs } = project;
  const actionLinks = [
    specs.links.github ? { label: "GitHub", url: specs.links.github } : null,
    specs.links.demo ? { label: "Demo", url: specs.links.demo } : null,
    specs.links.schematic
      ? { label: "Schematic", url: specs.links.schematic }
      : null,
  ].filter(Boolean) as { label: string; url: string }[];

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="presentation"
    >
      {/* Backdrop overlay */}
      <div
        className="absolute inset-0 bg-bg/80 backdrop-blur-none cursor-pointer modal-backdrop-animate"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer panel */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="drawer-title"
        tabIndex={-1}
        onKeyDown={handleKeyDown}
        className={[
          "relative bg-surface border-l border-border text-ink",
          "max-w-xl w-full h-full overflow-y-auto",
          "drawer-slide-in",
          "focus-visible:outline-none",
        ].join(" ")}
      >
        {/* Header */}
        <div className="sticky top-0 bg-surface border-b border-border px-6 py-4 flex items-start justify-between gap-4 z-10">
          <div className="min-w-0">
            <h2
              id="drawer-title"
              className="font-display text-ink text-[length:var(--text-h3)] leading-tight"
            >
              {project.title}
            </h2>
            <p className="text-muted text-sm mt-1 leading-snug">
              {project.tagline}
            </p>
          </div>
          <button
            id="drawer-close"
            type="button"
            aria-label="Close drawer"
            onClick={onClose}
            className={[
              "shrink-0 mt-1 px-2.5 py-1 text-sm text-muted",
              "border border-border rounded-[var(--radius-control)]",
              "cursor-pointer",
              "hover:text-ink hover:border-accent",
              "transition-colors duration-[var(--dur-fast)]",
              "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
            ].join(" ")}
          >
            Close
          </button>
        </div>

        {/* Content */}
        <div className="px-6 py-6 space-y-8">
          {/* Overview */}
          <DrawerSection title="Overview">
            <p className="text-sm text-muted leading-relaxed">
              {project.description}
            </p>
          </DrawerSection>

          {/* System architecture */}
          <DrawerSection title="System architecture">
            <p className="text-sm text-muted leading-relaxed font-mono bg-bg/40 p-3 border border-border rounded-[var(--radius-control)]">
              {specs.architecture}
            </p>
          </DrawerSection>

          {/* Hardware spec sheet */}
          <DrawerSection title="Hardware spec sheet">
            <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 text-sm">
              <SpecRow label="Microcontroller" value={specs.microcontroller} />
              {specs.sensorsAndICs && (
                <SpecRow label="Sensors & ICs" value={specs.sensorsAndICs} />
              )}
              {specs.communicationProtocol && (
                <SpecRow
                  label="Communication"
                  value={specs.communicationProtocol}
                />
              )}
              <SpecRow label="Operating voltage" value={specs.operatingVoltage} />
              <SpecRow label="Sampling rate" value={specs.sensorSamplingRate} />
              <SpecRow label="Wireless stack" value={specs.wirelessStack} />
              <SpecRow
                label="Firmware stack"
                value={specs.firmwareStack.join(", ")}
              />
            </dl>
          </DrawerSection>

          {/* Tech stack badges */}
          <DrawerSection title="Tech stack">
            <div className="flex flex-wrap gap-2">
              {project.stack.map((tech) => (
                <span
                  key={tech}
                  className="text-xs bg-surface text-accent px-2 py-0.5 rounded-[var(--radius-control)] border border-border"
                >
                  {tech}
                </span>
              ))}
            </div>
          </DrawerSection>

          {/* Bill of materials — Interactive Explorer */}
          <DrawerSection title="Bill of Materials & Component Explorer">
            {(() => {
              const discount = bomMultiplier === 20 ? 0.78 : bomMultiplier === 5 ? 0.90 : 1.0;
              const usdRate = liveUsdRate;

              const getEstimatedPriceInr = (name: string): number => {
                const n = name.toLowerCase();
                if (n.includes("esp32")) return 350;
                if (n.includes("barcode") || n.includes("gm65")) return 850;
                if (n.includes("oled") || n.includes("ssd1306")) return 180;
                if (n.includes("solenoid")) return 260;
                if (n.includes("mosfet")) return 65;
                if (n.includes("regulator") || n.includes("7805")) return 25;
                if (n.includes("power") || n.includes("supply")) return 140;
                if (n.includes("sensor")) return 195;
                if (n.includes("breadboard") || n.includes("jumper")) return 45;
                return 80;
              };

              const allInterfaces = ["All", ...Array.from(new Set(specs.bom.map((b) => b.interface)))];
              const filteredBom = specs.bom.filter(
                (b) => bomInterfaceFilter === "All" || b.interface === bomInterfaceFilter
              );

              const totalInr = specs.bom.reduce(
                (sum, item) => sum + getEstimatedPriceInr(item.component) * item.qty * bomMultiplier * discount,
                0
              );

              const formatCost = (inrVal: number) => {
                if (bomCurrency === "USD") {
                  return `$${(inrVal / usdRate).toFixed(2)}`;
                }
                return `₹${Math.round(inrVal).toLocaleString("en-IN")}`;
              };

              return (
                <div className="space-y-4">
                  {/* Controls: Currency & Batch Multiplier */}
                  <div className="flex flex-wrap items-center justify-between gap-3 p-3 bg-[var(--bg-page)] rounded-[var(--radius-sm)] border border-[var(--border)] text-xs font-[var(--font-mono)]">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[var(--text-secondary)]">Batch:</span>
                      {[
                        { label: "1x Unit", val: 1 },
                        { label: "5x Cohort", val: 5 },
                        { label: "20x Lab Run", val: 20 },
                      ].map((t) => (
                        <button
                          key={t.val}
                          type="button"
                          onClick={() => setBomMultiplier(t.val)}
                          className={`px-2 py-0.5 rounded-[2px] transition-colors cursor-pointer ${
                            bomMultiplier === t.val
                              ? "bg-[var(--accent)] text-white font-semibold"
                              : "bg-white text-[var(--text-secondary)] border border-[var(--border)] hover:border-[var(--accent)]"
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex items-center gap-2">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setBomCurrency("INR")}
                          className={`px-2 py-0.5 rounded-[2px] transition-colors cursor-pointer ${
                            bomCurrency === "INR"
                              ? "bg-[var(--accent)] text-white font-semibold"
                              : "bg-white text-[var(--text-secondary)] border border-[var(--border)]"
                          }`}
                        >
                          INR ₹
                        </button>
                        <button
                          type="button"
                          onClick={() => setBomCurrency("USD")}
                          className={`px-2 py-0.5 rounded-[2px] transition-colors cursor-pointer ${
                            bomCurrency === "USD"
                              ? "bg-[var(--accent)] text-white font-semibold"
                              : "bg-white text-[var(--text-secondary)] border border-[var(--border)]"
                          }`}
                        >
                          USD $
                        </button>
                      </div>
                      <span className="text-[10px] text-[var(--text-secondary)] hidden sm:inline" title="Daily live market rate">
                        1$ = ₹{usdRate.toFixed(2)}{isRateLive ? " (Live)" : ""}
                      </span>
                    </div>
                  </div>

                  {/* Estimated Cost Summary Card */}
                  <div className="flex items-center justify-between p-3.5 bg-cyan-50/50 border border-[var(--accent)]/30 rounded-[var(--radius-sm)]">
                    <div>
                      <span className="text-[11px] font-[var(--font-mono)] text-[var(--text-secondary)] block">
                        Estimated Build Cost ({bomMultiplier}x units)
                      </span>
                      <span className="text-xl font-bold font-[var(--font-mono)] text-[var(--accent)]">
                        {formatCost(totalInr)}
                      </span>
                    </div>
                    {bomMultiplier > 1 && (
                      <span className="text-[10px] font-[var(--font-mono)] font-semibold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-200">
                        {bomMultiplier === 20 ? "22% volume discount" : "10% volume discount"} applied
                      </span>
                    )}
                  </div>

                  {/* Interface filter tabs */}
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] font-[var(--font-mono)] text-[var(--text-secondary)] mr-1">Filter:</span>
                    {allInterfaces.map((iface) => (
                      <button
                        key={iface}
                        type="button"
                        onClick={() => setBomInterfaceFilter(iface)}
                        className={`text-[11px] font-[var(--font-mono)] px-2 py-0.5 rounded-[var(--radius-sm)] transition-colors cursor-pointer ${
                          bomInterfaceFilter === iface
                            ? "bg-[var(--accent-light)] text-[var(--accent-dark)] border border-[var(--accent)] font-semibold"
                            : "bg-[var(--bg-page)] text-[var(--text-secondary)] border border-[var(--border)] hover:border-[var(--accent)]"
                        }`}
                      >
                        {iface}
                      </button>
                    ))}
                  </div>

                  {/* Interactive Table */}
                  <div
                    tabIndex={0}
                    role="region"
                    aria-label="Bill of materials"
                    className="overflow-x-auto -mx-6 px-6 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                  >
                    <table className="w-full text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-[var(--border)] text-[var(--text-secondary)]">
                          <th className="text-left font-medium py-2 pr-3">Component</th>
                          <th className="text-center font-medium py-2 px-2">Qty</th>
                          <th className="text-left font-medium py-2 px-2">Interface</th>
                          <th className="text-right font-medium py-2 pl-3">Est. Cost</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--border)]">
                        {filteredBom.map((entry, i) => {
                          const unitPrice = getEstimatedPriceInr(entry.component);
                          const totalLineInr = unitPrice * entry.qty * bomMultiplier * discount;
                          return (
                            <tr key={i} className="hover:bg-[var(--bg-page)] transition-colors">
                              <td className="py-2.5 pr-3 text-[var(--text-primary)] font-medium">
                                <div>{entry.component}</div>
                                <span className="text-[10px] font-[var(--font-mono)] text-emerald-600">
                                  ✓ In Stock / Lab Shelf
                                </span>
                              </td>
                              <td className="py-2.5 px-2 text-center text-[var(--text-secondary)] font-[var(--font-mono)]">
                                {entry.qty * bomMultiplier}
                              </td>
                              <td className="py-2.5 px-2 text-[var(--text-secondary)] font-[var(--font-mono)]">
                                <span className="px-1.5 py-0.5 rounded bg-[var(--bg-page)] border border-[var(--border)]">
                                  {entry.interface}
                                </span>
                              </td>
                              <td className="py-2.5 pl-3 text-right text-[var(--text-primary)] font-[var(--font-mono)] font-semibold">
                                {formatCost(totalLineInr)}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  <div className="pt-2">
                    <a
                      href="#bom-explorer"
                      onClick={onClose}
                      className="inline-flex items-center gap-1.5 text-xs text-[var(--accent)] hover:text-[var(--accent-hover)] underline decoration-1 underline-offset-2 hover:decoration-2 font-medium focus-visible:outline-2 focus-visible:outline-[var(--accent)] rounded-[var(--radius-sm)]"
                    >
                      Open Full Batch Procurement &amp; Supplier Matrix in BOM Explorer ↓
                    </a>
                  </div>
                </div>
              );
            })()}
          </DrawerSection>

          {/* Pinout connections */}
          <DrawerSection title="Pinout connections">
            <div
              tabIndex={0}
              role="region"
              aria-label="Pinout connections"
              className="overflow-x-auto -mx-6 px-6 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left text-muted font-normal py-2 pr-4">
                      Pin
                    </th>
                    <th className="text-left text-muted font-normal py-2 pr-4">
                      Connection
                    </th>
                    <th className="text-left text-muted font-normal py-2">
                      Notes
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {specs.pinout.map((entry, i) => (
                    <tr key={i} className="border-b border-border">
                      <td className="py-2 pr-4 text-ink font-mono text-xs">
                        {entry.pin}
                      </td>
                      <td className="py-2 pr-4 text-ink">{entry.connection}</td>
                      <td className="py-2 text-muted">{entry.notes}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-3">
              <Link
                href="/lab#pinout-workbench"
                onClick={onClose}
                className={[
                  "inline-flex items-center gap-1.5 text-xs text-accent underline",
                  "decoration-1 underline-offset-2 hover:decoration-2",
                  "transition-all duration-[var(--dur-fast)]",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent rounded-[var(--radius-control)]",
                ].join(" ")}
              >
                Inspect alternate pins in Pinout Visualizer
              </Link>
            </div>
          </DrawerSection>

          {/* Live action links */}
          {actionLinks.length > 0 && (
            <DrawerSection title="Links">
              <div className="flex flex-wrap gap-4">
                {actionLinks.map((link) => (
                  <a
                    key={link.label}
                    href={link.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={[
                      "text-sm text-accent underline",
                      "decoration-1 underline-offset-2",
                      "hover:decoration-2",
                      "transition-all duration-[var(--dur-fast)]",
                      "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-[var(--radius-control)]",
                    ].join(" ")}
                  >
                    {link.label}
                  </a>
                ))}
              </div>
            </DrawerSection>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Sub-components ────────────────────────────────────────────────── */

function DrawerSection({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h3 className="text-xs text-muted mb-3 tracking-wide">{title}</h3>
      {children}
    </section>
  );
}

function SpecRow({ label, value }: { label: string; value: string }) {
  return (
    <>
      <dt className="text-muted">{label}</dt>
      <dd className="text-ink">{value}</dd>
    </>
  );
}
