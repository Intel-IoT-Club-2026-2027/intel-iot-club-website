"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";

interface ShortcutItem {
  keys: string[];
  description: string;
}

const SHORTCUT_GROUPS: { category: string; shortcuts: ShortcutItem[] }[] = [
  {
    category: "General",
    shortcuts: [{ keys: ["?"], description: "Toggle keyboard shortcuts help" }],
  },
  {
    category: "Navigation (press g then key)",
    shortcuts: [
      { keys: ["g", "h"], description: "Navigate to Home (/)" },
      { keys: ["g", "p"], description: "Navigate to Projects (/projects)" },
      { keys: ["g", "w"], description: "Navigate to Wings (/wings)" },
      { keys: ["g", "l"], description: "Navigate to Lab (/lab)" },
      { keys: ["g", "t"], description: "Navigate to Team (/team)" },
      { keys: ["g", "j"], description: "Navigate to Join (/join)" },
      { keys: ["g", "c"], description: "Navigate to Contact (/contact)" },
    ],
  },
];

export function KeyboardShortcutsModal() {
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();
  const lastKeyRef = useRef<{ key: string; time: number } | null>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const closeModal = useCallback(() => {
    setIsOpen(false);
    if (previousActiveElement.current) {
      previousActiveElement.current.focus();
    }
  }, []);

  const openModal = useCallback(() => {
    previousActiveElement.current = document.activeElement as HTMLElement;
    setIsOpen(true);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (e.key === "Escape" && isOpen) {
        e.preventDefault();
        closeModal();
        return;
      }

      if (e.key === "?") {
        e.preventDefault();
        if (isOpen) {
          closeModal();
        } else {
          openModal();
        }
        return;
      }

      if (isOpen) {
        return;
      }

      const now = Date.now();
      const last = lastKeyRef.current;

      if (last && last.key.toLowerCase() === "g" && now - last.time < 1000) {
        const key = e.key.toLowerCase();
        let destination = "";

        switch (key) {
          case "h":
            destination = "/";
            break;
          case "p":
            destination = "/projects";
            break;
          case "w":
            destination = "/wings";
            break;
          case "l":
            destination = "/lab";
            break;
          case "t":
            destination = "/team";
            break;
          case "j":
            destination = "/join";
            break;
          case "c":
            destination = "/contact";
            break;
          default:
            break;
        }

        if (destination) {
          e.preventDefault();
          lastKeyRef.current = null;
          router.push(destination);
          return;
        }
      }

      if (e.key.toLowerCase() === "g" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        lastKeyRef.current = { key: "g", time: now };
      } else {
        lastKeyRef.current = null;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, closeModal, openModal, router]);

  useEffect(() => {
    if (!isOpen) return;

    closeButtonRef.current?.focus();

    const handleFocusTrap = (e: KeyboardEvent) => {
      if (e.key !== "Tab" || !dialogRef.current) return;

      const focusableElements = dialogRef.current.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (focusableElements.length === 0) return;

      const firstElement = focusableElements[0];
      const lastElement = focusableElements[focusableElements.length - 1];

      if (e.shiftKey && document.activeElement === firstElement) {
        e.preventDefault();
        lastElement.focus();
      } else if (!e.shiftKey && document.activeElement === lastElement) {
        e.preventDefault();
        firstElement.focus();
      }
    };

    window.addEventListener("keydown", handleFocusTrap);
    return () => window.removeEventListener("keydown", handleFocusTrap);
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-bg/80 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) closeModal();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="shortcuts-title"
        className="w-full max-w-lg bg-surface border border-border rounded-[var(--radius-panel)] p-6 shadow-2xl transition-all motion-reduce:transition-none"
      >
        <div className="flex items-center justify-between pb-4 mb-4 border-b border-border">
          <h2
            id="shortcuts-title"
            className="font-display text-ink text-lg tracking-tight"
          >
            Keyboard Shortcuts
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={closeModal}
            className="inline-flex items-center justify-center text-muted hover:text-ink p-1 rounded-[var(--radius-control)] border border-transparent hover:border-border transition-colors duration-[var(--dur-fast)] focus-visible:outline-accent"
            aria-label="Close shortcuts modal"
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

        <div className="flex flex-col gap-6">
          {SHORTCUT_GROUPS.map((group) => (
            <div key={group.category} className="flex flex-col gap-2.5">
              <span className="text-xs font-mono uppercase tracking-wider text-muted">
                {group.category}
              </span>
              <ul className="flex flex-col gap-2">
                {group.shortcuts.map((shortcut) => (
                  <li
                    key={shortcut.description}
                    className="flex items-center justify-between text-sm py-1"
                  >
                    <span className="text-muted">{shortcut.description}</span>
                    <div className="flex items-center gap-1">
                      {shortcut.keys.map((k, idx) => (
                        <span key={idx} className="flex items-center gap-1">
                          <kbd className="font-mono text-xs px-2 py-0.5 border border-border rounded-[var(--radius-control)] bg-bg text-ink">
                            {k}
                          </kbd>
                          {idx < shortcut.keys.length - 1 && (
                            <span className="text-xs text-muted font-mono">
                              then
                            </span>
                          )}
                        </span>
                      ))}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-6 pt-3 border-t border-border flex items-center justify-between text-xs text-muted">
          <span>
            Press{" "}
            <kbd className="font-mono text-xs px-2 py-0.5 border border-border rounded-[var(--radius-control)] bg-bg text-ink">
              Esc
            </kbd>{" "}
            to close
          </span>
          <span>
            Press{" "}
            <kbd className="font-mono text-xs px-2 py-0.5 border border-border rounded-[var(--radius-control)] bg-bg text-ink">
              ?
            </kbd>{" "}
            to toggle
          </span>
        </div>
      </div>
    </div>
  );
}