import Link from "next/link";
import { SocialLinks } from "@/src/components/SocialLinks";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-border mt-24">
      <div className="mx-auto px-6 py-12 max-w-[var(--container-max)]">
        <div className="flex flex-col gap-y-6 sm:flex-row sm:justify-between sm:items-start">
          {/* Left: club identity */}
          <div className="flex flex-col gap-y-2">
            <p className="font-display text-ink text-base">Intel IoT Club</p>
            <p className="text-xs text-muted">
              Amrita Vishwa Vidyapeetham, Coimbatore
            </p>
            {/* Social Links Component */}
            <div className="mt-2">
              <SocialLinks />
            </div>
          </div>

          {/* Navigation links */}
          <nav aria-label="Footer navigation">
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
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
                  href="/programme"
                  className="text-xs text-muted hover:text-accent transition-colors duration-[var(--dur-fast)] underline decoration-transparent hover:decoration-accent decoration-1 underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-[var(--radius-control)]"
                >
                  Programme
                </Link>
              </li>
              <li>
                <Link
                  href="/notes"
                  className="text-xs text-muted hover:text-accent transition-colors duration-[var(--dur-fast)] underline decoration-transparent hover:decoration-accent decoration-1 underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-[var(--radius-control)]"
                >
                  Notes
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
                <Link
                  href="/join"
                  className="text-xs text-muted hover:text-accent transition-colors duration-[var(--dur-fast)] underline decoration-transparent hover:decoration-accent decoration-1 underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent rounded-[var(--radius-control)]"
                >
                  Join
                </Link>
              </li>
            </ul>
          </nav>
        </div>

        {/* Disclaimer */}
        <p className="text-xs text-muted max-w-prose leading-relaxed mt-8">
          Intel IoT Club is a student community at Amrita Vishwa Vidyapeetham. &copy; {year}.
        </p>
      </div>
    </footer>
  );
}

export default Footer;