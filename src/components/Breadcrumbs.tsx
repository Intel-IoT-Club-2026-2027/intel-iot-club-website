"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ROUTE_LABELS: Record<string, string> = {
  projects: "Projects",
  wings: "Wings",
  lab: "Lab",
  programme: "Programme",
  team: "Team",
  join: "Join",
  contact: "Contact",
};

function formatSegment(segment: string, customLabels?: Record<string, string>): string {
  if (customLabels && customLabels[segment]) {
    return customLabels[segment];
  }
  const lower = segment.toLowerCase();
  if (ROUTE_LABELS[lower]) {
    return ROUTE_LABELS[lower];
  }
  return segment
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

export interface BreadcrumbsProps {
  className?: string;
  customLabels?: Record<string, string>;
}

export function Breadcrumbs({ className = "mb-5", customLabels }: BreadcrumbsProps) {
  const pathname = usePathname();

  // If on homepage or pathname is empty, no breadcrumbs needed
  if (!pathname || pathname === "/") {
    return null;
  }

  const segments = pathname.split("/").filter(Boolean);
  if (segments.length === 0) {
    return null;
  }

  const breadcrumbs = segments.map((segment, index) => {
    const href = `/${segments.slice(0, index + 1).join("/")}`;
    const isCurrent = index === segments.length - 1;
    const label = formatSegment(segment, customLabels);

    return {
      href,
      label,
      isCurrent,
    };
  });

  return (
    <nav aria-label="Breadcrumbs" className={className}>
      <ol role="list" className="flex items-center flex-wrap gap-2 text-sm">
        <li className="flex items-center">
          <Link
            href="/"
            className="text-muted hover:text-accent focus-visible:outline-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 rounded-[var(--radius-control)] transition-colors duration-[var(--dur-fast)]"
          >
            Home
          </Link>
        </li>
        {breadcrumbs.map((crumb) => (
          <li key={crumb.href} className="flex items-center gap-2">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-3.5 h-3.5 text-muted/60 select-none shrink-0"
            >
              <line x1="16" y1="4" x2="8" y2="20" />
            </svg>
            {crumb.isCurrent ? (
              <span
                aria-current="page"
                className="text-ink font-medium"
              >
                {crumb.label}
              </span>
            ) : (
              <Link
                href={crumb.href}
                className="text-muted hover:text-accent focus-visible:outline-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 rounded-[var(--radius-control)] transition-colors duration-[var(--dur-fast)]"
              >
                {crumb.label}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export default Breadcrumbs;
