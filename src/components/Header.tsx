import Link from "next/link";
import Image from "next/image";
import { HeaderNavigation } from "./HeaderNavigation";

const NAV_LINKS = [
  { href: "/projects", label: "Projects" },
  { href: "/events", label: "Events" },
  { href: "/wings", label: "Wings" },
  { href: "/lab", label: "Lab" },
  { href: "/notes", label: "Notes" },
  { href: "/programme", label: "Programme" },
  { href: "/team", label: "Team" },
  { href: "/join", label: "Join" },
] as const;

export function Header() {
  return (
    <HeaderNavigation
      navLinks={NAV_LINKS}
      logoLink={
        <Link
          href="/"
          className={[
            "flex items-center",
            "hover:opacity-85 transition-opacity duration-200",
            "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] rounded-[var(--radius-sm)]",
          ].join(" ")}
        >
          <Image
            src="/logo.jpeg"
            alt="Intel IoT Club Logo"
            width={158}
            height={36}
            loading="eager"
            fetchPriority="high"
            className="h-9 max-h-[36px] w-auto object-contain"
          />
        </Link>
      }
    />
  );
}
