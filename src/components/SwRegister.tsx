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
      !("serviceWorker" in navigator)
    ) {
      return;
    }

    // In local development, unregister any existing service worker and clear caches to avoid stale dev chunks
    if (
      process.env.NODE_ENV !== "production" ||
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1"
    ) {
      navigator.serviceWorker.getRegistrations().then((registrations) => {
        for (const reg of registrations) {
          reg.unregister();
        }
      });
      if ("caches" in window) {
        caches.keys().then((names) => {
          for (const name of names) {
            caches.delete(name);
          }
        });
      }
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
