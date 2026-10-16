"use client";

import { useEffect } from "react";

/**
 * SwRegister
 * Mounts in RootLayout and registers the service worker /sw.js.
 * Handles update discovery lifecycle without intrusive disruptive popups.
 */
export function SwRegister() {
  useEffect(() => {
    if (
      typeof window === "undefined" ||
      !("serviceWorker" in navigator) ||
      process.env.NODE_ENV !== "production" &&
        !window.location.hostname.includes("localhost") &&
        !window.location.hostname.includes("127.0.0.1")
    ) {
      return;
    }

    const registerWorker = async () => {
      try {
        const registration = await navigator.serviceWorker.register("/sw.js", {
          scope: "/",
        });

        // Detect pending update
        registration.addEventListener("updatefound", () => {
          const installingWorker = registration.installing;
          if (!installingWorker) return;

          installingWorker.addEventListener("statechange", () => {
            if (
              installingWorker.state === "installed" &&
              navigator.serviceWorker.controller
            ) {
              // New content is available and will be used when all tabs close
              // Optionally dispatch an event or trigger a quiet refresh notification
              window.dispatchEvent(
                new CustomEvent("swUpdateAvailable", {
                  detail: { registration },
                })
              );
            }
          });
        });
      } catch {
        // Quietly catch registration errors (e.g. unsupported in private mode)
      }
    };

    if (document.readyState === "complete") {
      registerWorker();
    } else {
      window.addEventListener("load", registerWorker, { once: true });
    }
  }, []);

  return null;
}
