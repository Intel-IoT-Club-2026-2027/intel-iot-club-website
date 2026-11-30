import Link from "next/link";

const ROUTE_LABELS: Record<string, string> = {
  projects: "Projects",
  wings: "Wings",
  lab: "Lab",
  programme: "Programme",
  team: "Team",
  join: "Join",
  contact: "Contact",
  events: "Events",
  verify: "Verify",
  notes: "Notes",
  offline: "Offline",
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
  pathname: string;
  className?: string;
  customLabels?: Record<string, string>;
}

export function Breadcrumbs({ pathname, className = "mb-5", customLabels }: BreadcrumbsProps) {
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
      <ol
        role="list"
        className="flex items-center flex-wrap gap-2 font-[var(--font-mono)] text-[12px] leading-[16px] text-[var(--text-secondary)]"
      >
        <li className="flex items-center">
          <Link
            href="/"
            className="text-[var(--text-secondary)] hover:text-[var(--accent)] focus-visible:outline-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 rounded-[var(--radius-sm)] transition-colors duration-200"
          >
            Home
          </Link>
        </li>
        {breadcrumbs.map((crumb) => (
          <li key={crumb.href} className="flex items-center gap-2">
            <span aria-hidden="true" className="text-[var(--text-secondary)] select-none">
              ›
            </span>
            {crumb.isCurrent ? (
              <span
                aria-current="page"
                className="text-[var(--text-primary)] font-medium"
              >
                {crumb.label}
              </span>
            ) : (
              <Link
                href={crumb.href}
                className="text-[var(--text-secondary)] hover:text-[var(--accent)] focus-visible:outline-[var(--accent)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 rounded-[var(--radius-sm)] transition-colors duration-200"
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
