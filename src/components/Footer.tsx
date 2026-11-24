import React from "react";
import { DiagnosticsTrigger } from "./DiagnosticsTrigger";
import Link from "next/link";
import { SocialLinks } from "./SocialLinks";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-border mt-24">
      <div
        className="mx-auto px-6 py-12 max-w-[var(--container-max)]"
      >
        <div className="flex flex-col gap-y-6 sm:flex-row sm:justify-between sm:items-start">
          {/* Left: club identity */}
          <div className="flex flex-col gap-y-2">
            <p className="text-sm font-medium text-ink">Intel IoT Club</p>
            <p className="text-xs text-muted">
              Amrita Vishwa Vidyapeetham, Coimbatore
            </p>
            {/* Social Links Component Added Here */}
            <div className="mt-2">
              <SocialLinks />
            </div>
          </div>

          {/* Right: text links only */}
          <nav aria-label="Footer navigation">
            <ul role="list" className="flex flex-wrap gap-x-6 gap-y-2">
              <li>
                <Link
                  href="/projects"
                  className="text-xs text-muted hover:text-accent transition-colors duration-[var(--dur-fast)] underline decoration-transparent hover:decoration-accent decoration-1 underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-[var(--radius-control)]"
                >
                  Projects
                </Link>
              </li>
              <li>
                <Link
                  href="/events"
                  className="text-xs text-muted hover:text-accent transition-colors duration-[var(--dur-fast)] underline decoration-transparent hover:decoration-accent decoration-1 underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-[var(--radius-control)]"
                >
                  Events
                </Link>
              </li>
              <li>
                <Link
                  href="/wings"
                  className="text-xs text-muted hover:text-accent transition-colors duration-[var(--dur-fast)] underline decoration-transparent hover:decoration-accent decoration-1 underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-[var(--radius-control)]"
                >
                  Wings
                </Link>
              </li>
              <li>
                <Link
                  href="/lab"
                  className="text-xs text-muted hover:text-accent transition-colors duration-[var(--dur-fast)] underline decoration-transparent hover:decoration-accent decoration-1 underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-[var(--radius-control)]"
                >
                  Lab
                </Link>
              </li>
              <li>
                <Link
                  href="/team"
                  className="text-xs text-muted hover:text-accent transition-colors duration-[var(--dur-fast)] underline decoration-transparent hover:decoration-accent decoration-1 underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-[var(--radius-control)]"
                >
                  Team
                </Link>
              </li>
              <li>
                <a
                  href="https://github.com/Intel-IoT-Club-2026-2027"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-muted hover:text-accent transition-colors duration-[var(--dur-fast)] underline decoration-transparent hover:decoration-accent decoration-1 underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-[var(--radius-control)]"
                >
                  GitHub org
                </a>
              </li>
            </ul>
          </nav>
        </div>

        {/* Divider */}
        <hr className="border-border my-6" />

        <DiagnosticsTrigger />

        {/* Disclaimer */}
        <p className="text-xs text-muted max-w-prose leading-relaxed">
          Intel IoT Club is a student community at Amrita Vishwa
          Vidyapeetham. &copy; {year}.
        </p>
      </div>
    </footer>
  );
}