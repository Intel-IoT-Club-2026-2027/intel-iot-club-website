import Link from "next/link";
import { getImageProps } from "next/image";
import { HeaderNavigation } from "./HeaderNavigation";

const NAV_LINKS = [
  { href: "/projects", label: "Projects" },
  { href: '/events', label: 'Events' },
  { href: "/wings", label: "Wings" },
  { href: "/lab", label: "Lab" },
  { href: "/programme", label: "Programme" },
  { href: "/team", label: "Team" },
  { href: "/join", label: "Join" },
] as const;

export function Header() {
  const { props } = getImageProps({
    src: "/logo.jpeg",
    alt: "Intel IoT Club Logo",
    width: 120,
    height: 40,
    className: "h-10 w-auto",
    style: { width: "auto" },
    loading: "eager",
    fetchPriority: "high",
  });

  // getImageProps preserves Next's optimized src/srcSet without image hydration.
  // eslint-disable-next-line @next/next/no-img-element
  const logo = <img {...props} alt={props.alt} />;

  return (
    <HeaderNavigation
      logoLink={
        <Link
          href="/"
          className={[
            "flex items-center",
            "hover:opacity-80 transition-opacity duration-[var(--dur-fast)]",
            "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent rounded-[var(--radius-control)]",
          ].join(" ")}
        >
          {logo}
        </Link>
      }
      desktopNav={
        <nav aria-label="Primary navigation" className="hidden md:block">
          <ul role="list" className="flex items-center gap-x-8">
            {NAV_LINKS.map(({ href, label }) => (
              <li key={href}>
                <Link
                  href={href}
                  className={[
                    "text-sm text-muted leading-none",
                    "underline decoration-transparent underline-offset-4 decoration-1",
                    "hover:text-ink hover:decoration-border",
                    "transition-all duration-[var(--dur-fast)]",
                    "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-accent rounded-[var(--radius-control)]",
                  ].join(" ")}
                >
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      }
      mobileLinks={
        <ul role="list" className="flex flex-col divide-y divide-border">
          {NAV_LINKS.map(({ href, label }) => (
            <li key={href}>
              <Link
                href={href}
                className={[
                  "block px-6 py-4 text-base text-ink",
                  "hover:text-accent hover:bg-accent-dim",
                  "transition-colors duration-[var(--dur-fast)]",
                  "focus-visible:outline focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-accent",
                ].join(" ")}
              >
                {label}
              </Link>
            </li>
          ))}
        </ul>
      }
    />
  );
}
