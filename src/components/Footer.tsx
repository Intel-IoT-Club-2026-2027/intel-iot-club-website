import React from "react";
import { DiagnosticsTrigger } from "./DiagnosticsTrigger";
import Link from "next/link";
import { SocialLinks } from "./SocialLinks";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-[var(--bg-dark)] text-[var(--text-inverse)] border-t border-white/10 mt-24">
      <div className="mx-auto px-6 py-12 max-w-[var(--container-max)]">
        <div className="flex flex-col gap-y-6 sm:flex-row sm:justify-between sm:items-start">
          {/* Left: club identity */}
          <div className="flex flex-col gap-y-2">
            <p className="text-sm font-semibold text-[var(--text-inverse)] font-[var(--font-heading)]">
              Intel IoT Club
            </p>
            <p className="text-xs text-[var(--text-muted)]">
              Amrita Vishwa Vidyapeetham, Coimbatore
            </p>
            {/* Social Links Component Added Here */}
            <div className="mt-2 [&_a]:text-[var(--text-muted)] [&_a:hover]:text-[var(--accent)]">
              <SocialLinks />
            </div>
          </div>

          {/* Right: text links only */}
          <nav aria-label="Footer navigation">
            <ul role="list" className="flex flex-wrap gap-x-6 gap-y-2">
              <li>
                <Link
                  href="/projects"
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors duration-200 underline decoration-transparent hover:decoration-[var(--accent)] decoration-1 underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-[var(--radius-sm)]"
                >
                  Projects
                </Link>
              </li>
              <li>
                <Link
                  href="/events"
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors duration-200 underline decoration-transparent hover:decoration-[var(--accent)] decoration-1 underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-[var(--radius-sm)]"
                >
                  Events
                </Link>
              </li>
              <li>
                <Link
                  href="/wings"
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors duration-200 underline decoration-transparent hover:decoration-[var(--accent)] decoration-1 underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-[var(--radius-sm)]"
                >
                  Wings
                </Link>
              </li>
              <li>
                <Link
                  href="/lab"
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors duration-200 underline decoration-transparent hover:decoration-[var(--accent)] decoration-1 underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-[var(--radius-sm)]"
                >
                  Lab
                </Link>
              </li>
              <li>
                <Link
                  href="/notes"
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors duration-200 underline decoration-transparent hover:decoration-[var(--accent)] decoration-1 underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-[var(--radius-sm)]"
                >
                  Notes
                </Link>
              </li>
              <li>
                <Link
                  href="/programme"
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors duration-200 underline decoration-transparent hover:decoration-[var(--accent)] decoration-1 underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-[var(--radius-sm)]"
                >
                  Programme
                </Link>
              </li>
              <li>
                <Link
                  href="/team"
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors duration-200 underline decoration-transparent hover:decoration-[var(--accent)] decoration-1 underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-[var(--radius-sm)]"
                >
                  Team
                </Link>
              </li>
              <li>
                <Link
                  href="/join"
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors duration-200 underline decoration-transparent hover:decoration-[var(--accent)] decoration-1 underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-[var(--radius-sm)]"
                >
                  Join
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors duration-200 underline decoration-transparent hover:decoration-[var(--accent)] decoration-1 underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-[var(--radius-sm)]"
                >
                  Contact
                </Link>
              </li>
              <li>
                <a
                  href="https://github.com/Intel-IoT-Club-2026-2027"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors duration-200 underline decoration-transparent hover:decoration-[var(--accent)] decoration-1 underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent)] rounded-[var(--radius-sm)]"
                >
                  GitHub org
                </a>
              </li>
            </ul>
          </nav>
        </div>

        {/* Divider */}
        <hr className="border-white/10 my-6" />

        <DiagnosticsTrigger />

        {/* Disclaimer */}
        <p className="text-xs text-[var(--text-muted)] max-w-prose leading-relaxed">
          Intel IoT Club is a student community at Amrita Vishwa
          Vidyapeetham. &copy; {year}.
        </p>
      </div>
    </footer>
  );
}
