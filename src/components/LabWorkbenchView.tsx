"use client";

import { useState, useSyncExternalStore, useRef, useCallback } from "react";
import { LabInventoryGrid, type HardwareItem, type ProjectReference } from "./LabInventoryGrid";
import { LabKitConfigurator } from "./LabKitConfigurator";
import { LabActiveLoans } from "./LabActiveLoans";
import { LabLoanModal, type LabLoanRecord, LAB_LOANS_STORAGE_KEY } from "./LabLoanModal";

interface LabWorkbenchViewProps {
  items: HardwareItem[];
  projects: ProjectReference[];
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

export function LabWorkbenchView({ items, projects }: LabWorkbenchViewProps) {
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
  const totalUnits = items.length;
  const inDeploymentCount = items.filter((i) => i.availability === "In Deployment").length;
  const availableCount = items.filter((i) => i.availability === "Available in Lab").length;
  const activeLoansCount = loans.filter(
    (l) => l.status === "Active Loan" || l.status === "Pending Approval"
  ).length;

  return (
    <div className="space-y-12">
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

      {/* Guided Starter Kit Configurator */}
      <LabKitConfigurator
        inventory={items}
        onRequestKitLoan={handleOpenLoanForKit}
        onRequestSingleLoan={handleOpenLoanForSingleItem}
      />

      {/* Local Active Loans Status Queue */}
      <LabActiveLoans
        loans={loans}
        onMarkReturned={handleMarkReturned}
        onClearReturned={handleClearReturned}
        onOpenNewLoanModal={handleOpenEmptyLoanModal}
      />

      {/* Full Equipment Workbench Inventory Grid */}
      <div>
        <div className="mb-6 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="font-mono text-xs text-accent">04.4 directory</span>
              <span className="font-mono text-xs text-muted">/ equipment inventory</span>
            </div>
            <h2 className="font-display text-2xl text-ink">
              Full equipment catalog
            </h2>
          </div>
          <span className="text-xs font-mono text-muted">
            Click &ldquo;Request Loan&rdquo; on any unit to initiate reservation
          </span>
        </div>

        <LabInventoryGrid
          items={items}
          projects={projects}
          onRequestLoan={handleOpenLoanForSingleItem}
        />
      </div>

      {/* Equipment Loan Modal Dialog */}
      <LabLoanModal
        isOpen={isLoanModalOpen}
        onClose={handleCloseModal}
        preselectedItems={modalPreselectedItems}
        availableInventory={items}
        onLoanCreated={handleLoanCreated}
      />
    </div>
  );
}
