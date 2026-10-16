"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import type { HardwareItem } from "./LabInventoryGrid";

export interface LabLoanRecord {
  id: string;
  fullName: string;
  rollNumber: string;
  wing: "AI & Software" | "Physical AI" | "PR";
  itemIds: string[];
  itemNames: string[];
  projectTitle: string;
  justification: string;
  requestDate: string;
  expectedReturnDate: string;
  status: "Pending Approval" | "Active Loan" | "Returned";
  returnedAt?: string;
}

export const LAB_LOANS_STORAGE_KEY = "intel_iot_lab_loans";

interface LabLoanModalProps {
  isOpen: boolean;
  onClose: () => void;
  preselectedItems: HardwareItem[];
  availableInventory: HardwareItem[];
  onLoanCreated: (loan: LabLoanRecord) => void;
}

function LabLoanModalDialog({
  onClose,
  preselectedItems,
  availableInventory,
  onLoanCreated,
}: Omit<LabLoanModalProps, "isOpen">) {
  const modalRef = useRef<HTMLDivElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  // Form State initialized from props
  const [selectedItems, setSelectedItems] = useState<HardwareItem[]>(() => preselectedItems);
  const [fullName, setFullName] = useState("");
  const [rollNumber, setRollNumber] = useState("");
  const [wing, setWing] = useState<"AI & Software" | "Physical AI" | "PR">("Physical AI");
  const [expectedReturnDate, setExpectedReturnDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().split("T")[0];
  });
  const [projectTitle, setProjectTitle] = useState("");
  const [justification, setJustification] = useState("");
  const [esdAgreed, setEsdAgreed] = useState(false);
  const [itemToAdd, setItemToAdd] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Compute date limits: tomorrow to 14 days from now
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const minDate = tomorrow.toISOString().split("T")[0];

  const maxReturnDate = new Date(today);
  maxReturnDate.setDate(maxReturnDate.getDate() + 14);
  const maxDate = maxReturnDate.toISOString().split("T")[0];

  // Manage focus: capture activeElement on mount, restore on unmount
  useEffect(() => {
    previousFocusRef.current = document.activeElement as HTMLElement | null;
    const timer = setTimeout(() => {
      const firstInput = modalRef.current?.querySelector<HTMLElement>(
        'input, select, textarea, button:not([aria-label="Close dialog"])'
      );
      firstInput?.focus();
    }, 50);

    return () => {
      clearTimeout(timer);
      if (previousFocusRef.current) {
        previousFocusRef.current.focus();
        previousFocusRef.current = null;
      }
    };
  }, []);

  // Body scroll lock on mount, restore on unmount
  useEffect(() => {
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, []);

  // Escape key listener
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  // Focus trap Tab navigation
  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key !== "Tab" || !modalRef.current) return;

    const focusable = modalRef.current.querySelectorAll<HTMLElement>(
      'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"]), input:not([disabled]), textarea:not([disabled]), select:not([disabled])'
    );
    if (focusable.length === 0) {
      e.preventDefault();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];

    if (e.shiftKey) {
      if (document.activeElement === first || document.activeElement === modalRef.current) {
        e.preventDefault();
        last.focus();
      }
    } else {
      if (document.activeElement === last || document.activeElement === modalRef.current) {
        e.preventDefault();
        first.focus();
      }
    }
  }, []);

  const handleRemoveItem = (id: string) => {
    setSelectedItems((prev) => prev.filter((i) => i.id !== id));
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemToAdd) return;
    const found = availableInventory.find((i) => i.id === itemToAdd);
    if (found && !selectedItems.some((i) => i.id === found.id)) {
      setSelectedItems((prev) => [...prev, found]);
    }
    setItemToAdd("");
  };

  const validateForm = () => {
    const newErrors: Record<string, string> = {};

    if (!fullName.trim() || fullName.trim().length < 2) {
      newErrors.fullName = "Please enter your full name (minimum 2 characters).";
    }

    if (!rollNumber.trim()) {
      newErrors.rollNumber = "Please enter your college ID or roll number.";
    }

    if (selectedItems.length === 0) {
      newErrors.items = "At least one equipment unit or tool must be selected.";
    }

    if (!expectedReturnDate) {
      newErrors.expectedReturnDate = "Please choose an expected return date.";
    } else {
      const selected = new Date(expectedReturnDate);
      const min = new Date(minDate);
      const max = new Date(maxDate);
      if (selected < min || selected > max) {
        newErrors.expectedReturnDate = "Return date must be between tomorrow and 14 days from today.";
      }
    }

    if (!projectTitle.trim()) {
      newErrors.projectTitle = "Please provide the project or module title.";
    }

    if (!justification.trim() || justification.trim().length < 10) {
      newErrors.justification = "Please detail your technical justification (minimum 10 characters).";
    }

    if (!esdAgreed) {
      newErrors.esd = "You must confirm adherence to lab ESD and workbench safety rules.";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) return;

    const newLoan: LabLoanRecord = {
      id: `loan-${Date.now()}`,
      fullName: fullName.trim(),
      rollNumber: rollNumber.trim().toUpperCase(),
      wing,
      itemIds: selectedItems.map((i) => i.id),
      itemNames: selectedItems.map((i) => i.name),
      projectTitle: projectTitle.trim(),
      justification: justification.trim(),
      requestDate: new Date().toISOString(),
      expectedReturnDate,
      status: "Active Loan",
    };

    onLoanCreated(newLoan);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="loan-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 overflow-y-auto"
      onKeyDown={handleKeyDown}
    >
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-bg/80 backdrop-blur-xs transition-opacity duration-[var(--dur-fast)]"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Surface */}
      <div
        ref={modalRef}
        tabIndex={-1}
        className="relative w-full max-w-2xl bg-surface border border-border rounded-[var(--radius-panel)] p-6 sm:p-8 shadow-2xl my-8 max-h-[90vh] overflow-y-auto focus:outline-none"
      >
        {/* Modal Header */}
        <div className="flex items-start justify-between border-b border-border pb-4 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <span className="font-mono text-xs text-accent">04.1 workbench</span>
              <span className="font-mono text-xs text-muted">/ equipment loan dispatch</span>
            </div>
            <h2 id="loan-modal-title" className="font-display text-2xl text-ink">
              Request equipment loan &amp; reservation
            </h2>
            <p className="text-xs font-mono text-muted mt-1">
              Check out microcontrollers, test bench instruments, or sensor modules for club project prototyping.
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="text-muted hover:text-ink border border-border hover:border-muted p-1.5 rounded-[var(--radius-control)] bg-bg/50 transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent"
          >
            <svg
              className="w-4 h-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Loan Request Form */}
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          {/* Selected Equipment Roster */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="block text-xs font-mono text-ink">
                Requested equipment &amp; instruments ({selectedItems.length})
              </label>
              {errors.items && (
                <span role="alert" className="text-xs font-mono text-accent">
                  {errors.items}
                </span>
              )}
            </div>

            {selectedItems.length === 0 ? (
              <div className="p-4 border border-dashed border-border rounded-[var(--radius-control)] bg-bg/50 text-center text-xs font-mono text-muted">
                No equipment items selected yet. Choose an instrument below or launch the Starter Kit Configurator.
              </div>
            ) : (
              <div className="space-y-2 mb-3">
                {selectedItems.map((item) => {
                  const isLabOnly = item.availability === "Lab Use Only";
                  return (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-2.5 bg-bg border border-border rounded-[var(--radius-control)] text-xs font-mono"
                    >
                      <div className="flex items-center gap-2 overflow-hidden">
                        <span className="w-1.5 h-1.5 rounded-full bg-accent shrink-0" aria-hidden="true" />
                        <span className="text-ink truncate font-medium">{item.name}</span>
                        {isLabOnly && (
                          <span className="text-xs font-mono bg-surface text-accent px-1.5 py-0.5 rounded-[var(--radius-control)] shrink-0 border border-accent">
                            In-Lab Bench Only
                          </span>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemoveItem(item.id)}
                        aria-label={`Remove ${item.name} from loan`}
                        className="text-muted hover:text-ink px-2 py-0.5 text-xs transition-colors duration-[var(--dur-fast)] rounded-[var(--radius-control)] hover:bg-surface"
                      >
                        Remove
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Quick Add Additional Item Dropdown */}
            <div className="flex items-center gap-2 mt-2">
              <select
                value={itemToAdd}
                onChange={(e) => setItemToAdd(e.target.value)}
                aria-label="Add additional equipment from inventory"
                className="w-full bg-bg border border-border px-3 py-1.5 text-xs font-mono text-ink rounded-[var(--radius-control)] focus:border-accent focus:outline-none"
              >
                <option value="">+ Add additional equipment item...</option>
                {availableInventory
                  .filter((item) => !selectedItems.some((sel) => sel.id === item.id))
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name} ({item.category}) — {item.availability}
                    </option>
                  ))}
              </select>

              <button
                type="button"
                onClick={handleAddItem}
                disabled={!itemToAdd}
                className="px-3 py-1.5 text-xs font-mono border border-border rounded-[var(--radius-control)] bg-surface text-ink hover:border-accent disabled:opacity-40 disabled:cursor-not-allowed transition-colors duration-[var(--dur-fast)] shrink-0"
              >
                Add
              </button>
            </div>
          </div>

          {/* Member Credentials Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="loan-fullname" className="block text-xs font-mono text-ink mb-1.5">
                Member Full Name <span className="text-accent">*</span>
              </label>
              <input
                id="loan-fullname"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Sujan M"
                aria-invalid={Boolean(errors.fullName)}
                aria-describedby={errors.fullName ? "error-fullname" : undefined}
                className="w-full bg-bg border border-border px-3 py-2 text-xs font-mono text-ink placeholder:text-muted/60 rounded-[var(--radius-control)] focus:border-accent focus:outline-none"
              />
              {errors.fullName && (
                <p id="error-fullname" role="alert" className="text-[11px] font-mono text-accent mt-1">
                  {errors.fullName}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="loan-rollno" className="block text-xs font-mono text-ink mb-1.5">
                College ID / Roll Number <span className="text-accent">*</span>
              </label>
              <input
                id="loan-rollno"
                type="text"
                value={rollNumber}
                onChange={(e) => setRollNumber(e.target.value)}
                placeholder="e.g. CB.EN.U4AIE23001"
                aria-invalid={Boolean(errors.rollNumber)}
                aria-describedby={errors.rollNumber ? "error-rollno" : undefined}
                className="w-full bg-bg border border-border px-3 py-2 text-xs font-mono text-ink placeholder:text-muted/60 rounded-[var(--radius-control)] focus:border-accent focus:outline-none uppercase"
              />
              {errors.rollNumber && (
                <p id="error-rollno" role="alert" className="text-[11px] font-mono text-accent mt-1">
                  {errors.rollNumber}
                </p>
              )}
            </div>
          </div>

          {/* Wing & Return Date Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="loan-wing" className="block text-xs font-mono text-ink mb-1.5">
                Technical Wing Affiliation <span className="text-accent">*</span>
              </label>
              <select
                id="loan-wing"
                value={wing}
                onChange={(e) => setWing(e.target.value as "AI & Software" | "Physical AI" | "PR")}
                className="w-full bg-bg border border-border px-3 py-2 text-xs font-mono text-ink rounded-[var(--radius-control)] focus:border-accent focus:outline-none"
              >
                <option value="Physical AI">Physical AI (Embedded, Robotics, TinyML)</option>
                <option value="AI & Software">AI &amp; Software (Edge AI, Web, Cloud)</option>
                <option value="PR">PR (Hackathons, Workshops, Media)</option>
              </select>
            </div>

            <div>
              <label htmlFor="loan-returndate" className="block text-xs font-mono text-ink mb-1.5">
                Expected Return Date (Max 14 Days) <span className="text-accent">*</span>
              </label>
              <input
                id="loan-returndate"
                type="date"
                min={minDate}
                max={maxDate}
                value={expectedReturnDate}
                onChange={(e) => setExpectedReturnDate(e.target.value)}
                aria-invalid={Boolean(errors.expectedReturnDate)}
                aria-describedby={errors.expectedReturnDate ? "error-returndate" : undefined}
                className="w-full bg-bg border border-border px-3 py-2 text-xs font-mono text-ink rounded-[var(--radius-control)] focus:border-accent focus:outline-none"
              />
              {errors.expectedReturnDate ? (
                <p id="error-returndate" role="alert" className="text-[11px] font-mono text-accent mt-1">
                  {errors.expectedReturnDate}
                </p>
              ) : (
                <p className="text-[10px] font-mono text-muted mt-1">
                  14-day loan limit applies. Bench instruments remain inside the lab room.
                </p>
              )}
            </div>
          </div>

          {/* Project Title */}
          <div>
            <label htmlFor="loan-project" className="block text-xs font-mono text-ink mb-1.5">
              Project / Module Title <span className="text-accent">*</span>
            </label>
            <input
              id="loan-project"
              type="text"
              value={projectTitle}
              onChange={(e) => setProjectTitle(e.target.value)}
              placeholder="e.g. Smart Grocery Basket / Sub-GHz LoRaWAN Node"
              aria-invalid={Boolean(errors.projectTitle)}
              aria-describedby={errors.projectTitle ? "error-project" : undefined}
              className="w-full bg-bg border border-border px-3 py-2 text-xs font-mono text-ink placeholder:text-muted/60 rounded-[var(--radius-control)] focus:border-accent focus:outline-none"
            />
            {errors.projectTitle && (
              <p id="error-project" role="alert" className="text-[11px] font-mono text-accent mt-1">
                {errors.projectTitle}
              </p>
            )}
          </div>

          {/* Technical Justification */}
          <div>
            <label htmlFor="loan-justification" className="block text-xs font-mono text-ink mb-1.5">
              Technical Justification &amp; Circuit Scope <span className="text-accent">*</span>
            </label>
            <textarea
              id="loan-justification"
              rows={3}
              value={justification}
              onChange={(e) => setJustification(e.target.value)}
              placeholder="Explain how this equipment will be used in your hardware build, tests, or telemetry pipeline..."
              aria-invalid={Boolean(errors.justification)}
              aria-describedby={errors.justification ? "error-justification" : undefined}
              className="w-full bg-bg border border-border px-3 py-2 text-xs font-mono text-ink placeholder:text-muted/60 rounded-[var(--radius-control)] focus:border-accent focus:outline-none"
            />
            {errors.justification && (
              <p id="error-justification" role="alert" className="text-[11px] font-mono text-accent mt-1">
                {errors.justification}
              </p>
            )}
          </div>

          {/* ESD & Safety Agreement Checkbox */}
          <div className="p-3 bg-bg border border-border rounded-[var(--radius-control)]">
            <div className="flex items-start gap-3">
              <input
                id="loan-esd"
                type="checkbox"
                checked={esdAgreed}
                onChange={(e) => setEsdAgreed(e.target.checked)}
                aria-invalid={Boolean(errors.esd)}
                aria-describedby={errors.esd ? "error-esd" : undefined}
                className="mt-0.5 rounded-[var(--radius-control)] border-border text-accent focus:ring-accent accent-accent cursor-pointer"
              />
              <label htmlFor="loan-esd" className="text-xs font-mono text-ink leading-relaxed cursor-pointer">
                I agree to adhere to ESD wrist strap and bench safety rules. I acknowledge that instruments must be handled according to voltage ratings and returned clean.
              </label>
            </div>
            {errors.esd && (
              <p id="error-esd" role="alert" className="text-[11px] font-mono text-accent mt-1.5 pl-7">
                {errors.esd}
              </p>
            )}
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-mono text-muted hover:text-ink border border-border hover:border-muted rounded-[var(--radius-control)] transition-colors duration-[var(--dur-fast)]"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="px-5 py-2 text-xs font-mono text-bg bg-accent hover:bg-accent/90 rounded-[var(--radius-control)] transition-colors duration-[var(--dur-fast)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent font-medium cursor-pointer"
            >
              Submit loan request
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function LabLoanModal(props: LabLoanModalProps) {
  if (!props.isOpen) return null;
  // Key the dialog by timestamp or preselected items so its form initializes cleanly
  const modalKey = props.preselectedItems.map((i) => i.id).join("-") || "empty";
  return <LabLoanModalDialog key={modalKey} {...props} />;
}
