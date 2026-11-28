"use client";

import { useEffect, useState, useRef, useCallback, lazy, Suspense } from "react";
import { useRouter } from "next/navigation";

const KeyboardShortcutsDialog = lazy(() => import("./KeyboardShortcutsDialog"));

export function KeyboardShortcutsModal() {
  const [isOpen, setIsOpen] = useState(false);
  const router = useRouter();
  const lastKeyRef = useRef<{ key: string; time: number } | null>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);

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
          case "e":
            destination = "/events";
            break;
          case "w":
            destination = "/wings";
            break;
          case "l":
            destination = "/lab";
            break;
          case "n":
            destination = "/notes";
            break;
          case "m":
            destination = "/programme";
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

  return isOpen ? (
    <Suspense fallback={null}>
      <KeyboardShortcutsDialog closeModal={closeModal} />
    </Suspense>
  ) : null;
}
