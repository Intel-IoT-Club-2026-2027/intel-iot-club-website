import Image from "next/image";
import { HeaderNavigation } from "./HeaderNavigation";
import { homeNavigation } from "@/src/lib/home-navigation";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/projects", label: "Projects" },
  { href: "/events", label: "Events" },
  { href: "/wings", label: "Wings" },
  { href: "/#programme", label: "Programme" },
  { href: "/team", label: "Team" },
  { href: "/join", label: "Join" },
] as const;

export function Header({ homepage = false }: { homepage?: boolean }) {
  return (
    <HeaderNavigation
      homepage={homepage}
      navLinks={homepage
        ? homeNavigation.map(({ id, label }) => ({ href: `/#${id}`, label, sectionId: id }))
        : NAV_LINKS}
      logoLink={
        // eslint-disable-next-line @next/next/no-html-link-for-pages -- The homepage entrance needs a fresh document.
        <a
          href="/"
          className={[
            "flex items-center",
            "hover:opacity-85 transition-opacity duration-200",
            "focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--accent)] rounded-[var(--radius-sm)]",
          ].join(" ")}
        >
          <Image
            src="/club-logo.jpg"
            alt="Intel IoT Club Logo"
            width={200}
            height={200}
            loading="eager"
            fetchPriority="high"
            className="h-9 w-[158px] object-cover object-[center_53%]"
          />
        </a>
      }
    />
  );
}
