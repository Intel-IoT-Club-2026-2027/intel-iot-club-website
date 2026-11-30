"use client";

import { useEffect, useRef, useCallback } from "react";
import Link from "next/link";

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

          {/* Bill of materials */}
          <DrawerSection title="Bill of materials">
            <div
              tabIndex={0}
              role="region"
              aria-label="Bill of materials"
              className="overflow-x-auto -mx-6 px-6 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
              <table className="w-full text-sm border-collapse">
                <thead>
                  <tr className="border-b border-border">
                    <th className="text-left text-muted font-normal py-2 pr-4">
                      Component
                    </th>
                    <th className="text-left text-muted font-normal py-2 pr-4">
                      Qty
                    </th>
                    <th className="text-left text-muted font-normal py-2">
                      Interface
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {specs.bom.map((entry, i) => (
                    <tr key={i} className="border-b border-border">
                      <td className="py-2 pr-4 text-ink">{entry.component}</td>
                      <td className="py-2 pr-4 text-muted">{entry.qty}</td>
                      <td className="py-2 text-muted">{entry.interface}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mt-3">
              <a
                href="#bom-explorer"
                onClick={onClose}
                className={[
                  "inline-flex items-center gap-1.5 text-xs text-accent underline",
                  "decoration-1 underline-offset-2 hover:decoration-2",
                  "transition-all duration-[var(--dur-fast)]",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent rounded-[var(--radius-control)]",
                ].join(" ")}
              >
                Explore batch procurement &amp; unit economics in BOM Explorer
              </a>
            </div>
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
