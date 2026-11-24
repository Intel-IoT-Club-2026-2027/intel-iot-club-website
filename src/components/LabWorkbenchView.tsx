"use client";

import { ErrorBoundary } from "@/src/components/ErrorBoundary";

import React, { useState, useSyncExternalStore, useRef, useCallback } from "react";
import dynamic from "next/dynamic";

const PowerBudgetCalculator = dynamic(
  () => import("@/src/components/PowerBudgetCalculator").then((m) => m.PowerBudgetCalculator),
  { ssr: false }
);
import {
  LabInventoryGrid,
  type HardwareItem,
  type ProjectReference,
} from "./LabInventoryGrid";

const LabKitConfigurator = dynamic(
  () => import("./LabKitConfigurator").then((m) => m.LabKitConfigurator),
  { ssr: false }
);
import { LabActiveLoans } from "./LabActiveLoans";
import { LabLoanModal, type LabLoanRecord, LAB_LOANS_STORAGE_KEY } from "./LabLoanModal";

export type LabTabId = "inventory" | "power-budget" | "kits";

interface LabTab {
  id: LabTabId;
  label: string;
  badge?: string;
  description: string;
}

const LAB_TABS: LabTab[] = [
  {
    id: "inventory",
    label: "Equipment Inventory",
    badge: "Catalog",
    description: "Physical microcontrollers, compute modules, sensor packages, and test instruments.",
  },
  {
    id: "power-budget",
    label: "Power Budget & Battery Life",
    badge: "Interactive",
    description: "Multi-state power profiling engine and battery longevity workbench for edge IoT nodes.",
  },
  {
    id: "kits",
    label: "Starter Kits & Loans",
    badge: "Operations",
    description: "Hardware inventory tracking, lab bench checkout workflow, and starter component kit configurator.",
  },
];

export interface LabWorkbenchViewProps {
  inventory?: HardwareItem[];
  items?: HardwareItem[];
  projectsList?: ProjectReference[];
  projects?: ProjectReference[];
}

// External store subscription for localStorage under LAB_LOANS_STORAGE_KEY
const listeners = new Set<() => void>();
let cachedRaw: string | null = null;
let cachedLoans: LabLoanRecord[] = [];
const EMPTY_LOANS: LabLoanRecord[] = [];

function emitChange() {
  for (const listener of listeners) {
    listener();
  }
}

function parseLoans(raw: string | null): LabLoanRecord[] {
  if (!raw) return EMPTY_LOANS;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : EMPTY_LOANS;
  } catch {
    return EMPTY_LOANS;
  }
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  const handleStorage = (event: StorageEvent) => {
    if (event.key === LAB_LOANS_STORAGE_KEY) {
      cachedRaw = event.newValue;
      cachedLoans = parseLoans(cachedRaw);
      callback();
    }
  };
  window.addEventListener("storage", handleStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", handleStorage);
  };
}

function getSnapshot(): LabLoanRecord[] {
  if (typeof window === "undefined") {
    return EMPTY_LOANS;
  }
  try {
    const currentRaw = window.localStorage.getItem(LAB_LOANS_STORAGE_KEY);
    if (currentRaw !== cachedRaw) {
      cachedRaw = currentRaw;
      cachedLoans = parseLoans(currentRaw);
    }
  } catch {
    return cachedLoans;
  }
  return cachedLoans;
}

function getServerSnapshot(): LabLoanRecord[] {
  return EMPTY_LOANS;
}

function persistLoans(updated: LabLoanRecord[]) {
  cachedLoans = updated;
  try {
    cachedRaw = JSON.stringify(updated);
    window.localStorage.setItem(LAB_LOANS_STORAGE_KEY, cachedRaw);
  } catch {
    // LocalStorage write error fallback
  }
  emitChange();
}

export function LabWorkbenchView({
  inventory,
  items,
  projectsList,
  projects,
}: LabWorkbenchViewProps) {
  const hardwareItems = inventory ?? items ?? [];
  const projectsData = projectsList ?? projects ?? [];

  const [activeTab, setActiveTab] = useState<LabTabId>("inventory");

  // Synchronized loans queue state from localStorage via useSyncExternalStore
  const loans = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  // Modal State
  const [isLoanModalOpen, setIsLoanModalOpen] = useState(false);
  const [modalPreselectedItems, setModalPreselectedItems] = useState<HardwareItem[]>([]);
  const triggerElementRef = useRef<HTMLElement | null>(null);

  const handleLoanCreated = useCallback((newLoan: LabLoanRecord) => {
    const current = getSnapshot();
    const updated = [newLoan, ...current.filter((l) => l.id !== newLoan.id)];
    persistLoans(updated);
  }, []);

  const handleMarkReturned = useCallback((loanId: string) => {
    const current = getSnapshot();
    const updated = current.map((loan) => {
      if (loan.id === loanId) {
        return {
          ...loan,
          status: "Returned" as const,
          returnedAt: new Date().toISOString(),
        };
      }
      return loan;
    });
    persistLoans(updated);
  }, []);

  const handleClearReturned = useCallback(() => {
    const current = getSnapshot();
    const remaining = current.filter((l) => l.status !== "Returned");
    persistLoans(remaining);
  }, []);

  const handleOpenLoanForSingleItem = useCallback((item: HardwareItem) => {
    triggerElementRef.current = document.activeElement as HTMLElement | null;
    setModalPreselectedItems([item]);
    setIsLoanModalOpen(true);
  }, []);

  const handleOpenLoanForKit = useCallback((kitItems: HardwareItem[]) => {
    triggerElementRef.current = document.activeElement as HTMLElement | null;
    setModalPreselectedItems(kitItems);
    setIsLoanModalOpen(true);
  }, []);

  const handleOpenEmptyLoanModal = useCallback(() => {
    triggerElementRef.current = document.activeElement as HTMLElement | null;
    setModalPreselectedItems([]);
    setIsLoanModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setIsLoanModalOpen(false);
    if (triggerElementRef.current) {
      triggerElementRef.current.focus();
      triggerElementRef.current = null;
    }
  }, []);

  // Telemetry Metrics
  const totalUnits = hardwareItems.length;
  const inDeploymentCount = hardwareItems.filter((i) => i.availability === "In Deployment").length;
  const availableCount = hardwareItems.filter((i) => i.availability === "Available in Lab").length;
  const activeLoansCount = loans.filter(
    (l) => l.status === "Active Loan" || l.status === "Pending Approval"
  ).length;

  return (
    <div className="space-y-10">
      {/* Workbench Status Telemetry Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-surface border border-border rounded-[var(--radius-panel)] max-w-3xl">
        <div>
          <span className="block font-mono text-[11px] text-muted">
            Cataloged units
          </span>
          <span className="font-mono text-lg font-medium text-ink">
            {totalUnits}
          </span>
        </div>
        <div>
          <span className="block font-mono text-[11px] text-muted">
            Available for builds
          </span>
          <span className="font-mono text-lg font-medium text-accent">
            {availableCount}
          </span>
        </div>
        <div>
          <span className="block font-mono text-[11px] text-muted">
            Active in field
          </span>
          <span className="font-mono text-lg font-medium text-ink">
            {inDeploymentCount}
          </span>
        </div>
        <div>
          <span className="block font-mono text-[11px] text-muted">
            My active loans
          </span>
          <span className="font-mono text-lg font-medium text-accent">
            {activeLoansCount}
          </span>
        </div>
      </div>

      {/* Lab Module Navigation Tabs */}
      <div>
        <div
          role="tablist"
          aria-label="Lab workbenches and modules"
          className="flex flex-wrap gap-2 p-1.5 bg-surface border border-border rounded-[var(--radius-panel)]"
        >
          {LAB_TABS.map((tab) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                id={`lab-tab-${tab.id}`}
                aria-selected={isSelected}
                aria-controls={`lab-panel-${tab.id}`}
                onClick={() => setActiveTab(tab.id)}
                className={[
                  "flex items-center gap-2 text-xs font-mono px-3.5 py-2 rounded-[var(--radius-control)] border transition-all duration-[var(--dur-fast)] cursor-pointer",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent",
                  isSelected
                    ? "bg-bg text-ink border-accent font-medium shadow-sm"
                    : "bg-transparent text-muted border-transparent hover:text-ink hover:bg-surface/60",
                ].join(" ")}
              >
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    className={[
                      "text-[10px] px-1.5 py-0.2 rounded border font-mono",
                      isSelected
                        ? "bg-accent-dim text-ink border-accent/40"
                        : "bg-surface text-muted border-border",
                    ].join(" ")}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tab Panels */}
      <div>
        {/* Tab 1: Equipment Inventory */}
        {activeTab === "inventory" && (
          <section
            role="tabpanel"
            id="lab-panel-inventory"
            aria-labelledby="lab-tab-inventory"
            className="space-y-6"
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono text-xs text-accent">04.1 inventory</span>
                  <span className="font-mono text-xs text-muted">/ equipment catalog</span>
                </div>
                <h2 className="font-display text-2xl text-ink">
                  Hardware directory &amp; checkout
                </h2>
              </div>
              <span className="text-xs font-mono text-muted">
                Click &ldquo;Request Loan&rdquo; on any unit to initiate reservation
              </span>
            </div>

            <LabInventoryGrid
              items={hardwareItems}
              projects={projectsData}
              onRequestLoan={handleOpenLoanForSingleItem}
            />
          </section>
        )}

        {/* Tab 2: Power Budget Calculator */}
        {activeTab === "power-budget" && (
          <section
            role="tabpanel"
            id="lab-panel-power-budget"
            aria-labelledby="lab-tab-power-budget"
          >
            <ErrorBoundary workbenchName="Power Budget Calculator"><PowerBudgetCalculator /></ErrorBoundary>
          </section>
        )}

        {/* Tab 3: Starter Kits & Loans */}
        {activeTab === "kits" && (
          <section
            role="tabpanel"
            id="lab-panel-kits"
            aria-labelledby="lab-tab-kits"
            className="space-y-10"
          >
            {/* Guided Starter Kit Configurator */}
            <ErrorBoundary workbenchName="Lab Kit Configurator"><LabKitConfigurator
              inventory={hardwareItems}
              onRequestKitLoan={handleOpenLoanForKit}
              onRequestSingleLoan={handleOpenLoanForSingleItem}
            /></ErrorBoundary>

            {/* Local Active Loans Status Queue */}
            <LabActiveLoans
              loans={loans}
              onMarkReturned={handleMarkReturned}
              onClearReturned={handleClearReturned}
              onOpenNewLoanModal={handleOpenEmptyLoanModal}
            />
          </section>
        )}
      </div>

      {/* Equipment Loan Modal Dialog */}
      <LabLoanModal
        isOpen={isLoanModalOpen}
        onClose={handleCloseModal}
        preselectedItems={modalPreselectedItems}
        availableInventory={hardwareItems}
        onLoanCreated={handleLoanCreated}
      />
    </div>
  );
}
