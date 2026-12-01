"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { homeNavigation } from "@/src/lib/home-navigation";
import { ScrollProgressBar } from "./ScrollProgressBar";
import "./HeaderNavigation.css";

interface NavLinkItem {
  readonly href: string;
  readonly label: string;
  readonly sectionId?: string;
}

interface HeaderNavigationProps {
  logoLink: ReactNode;
  navLinks: readonly NavLinkItem[];
  homepage: boolean;
}

const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

export function HeaderNavigation({ logoLink, navLinks, homepage }: HeaderNavigationProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState("home");
  const headerRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const desktopLinksRef = useRef<HTMLUListElement>(null);
  const pathname = usePathname();
  const returnSection = !homepage
    ? homeNavigation.find((item) => "route" in item && item.route === pathname)
    : undefined;

  useEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const sections = homepage ? [...document.querySelectorAll<HTMLElement>("[data-home-section]")] : [];
    const root = document.documentElement;
    let bounds: { top: number; id: string }[] = [];
    let headerHeight = 0;
    let frame = 0;
    let activeId = "";

    const update = () => {
      frame = 0;
      const y = window.scrollY;
      header.toggleAttribute("data-compact", y > 36);
      if (homepage) {
        const current = bounds.findLast(section => section.top <= y + headerHeight + 24);
        const nextId = current?.id ?? "home";
        if (nextId !== activeId) {
          activeId = nextId;
          setActiveSection(nextId);
        }
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const measure = () => {
      headerHeight = header.offsetHeight;
      root.style.setProperty("--site-header-height", `${headerHeight}px`);
      const y = window.scrollY;
      bounds = sections.map(section => ({ top: section.getBoundingClientRect().top + y, id: section.dataset.homeSection! }));
      schedule();
    };

    measure();
    const resize = new ResizeObserver(measure);
    resize.observe(header);
    const main = document.querySelector("main");
    if (main) resize.observe(main);
    sections.forEach(section => resize.observe(section));
    // The browser normally handles fragments. Recover if the route arrived
    // before the anchor or its sticky header margin was available.
    const initialHash = location.hash;
    const initialTarget = sections.find(section => `#${section.id}` === initialHash);
    const fragmentFrame = requestAnimationFrame(() => {
      if (!initialTarget || location.hash !== initialHash) return;
      const { top } = initialTarget.getBoundingClientRect();
      if ((window.scrollY === 0 && top >= innerHeight) || (top >= -2 && top < headerHeight - 1)) {
        initialTarget.scrollIntoView({ behavior: "instant" });
      }
    });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", measure);

    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(fragmentFrame);
      resize.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", measure);
      root.style.removeProperty("--site-header-height");
    };
  }, [homepage]);

  useEffect(() => {
    const links = desktopLinksRef.current;
    if (!links) return;
    const moveIndicator = () => {
      const active = links.querySelector<HTMLAnchorElement>("a[aria-current]");
      links.toggleAttribute("data-active-link", Boolean(active && active.offsetWidth));
      if (!active) return;
      links.style.setProperty("--nav-active-x", `${active.offsetLeft}px`);
      links.style.setProperty("--nav-active-width", `${active.offsetWidth}px`);
    };
    moveIndicator();
    const resize = new ResizeObserver(moveIndicator);
    resize.observe(links);
    links.querySelectorAll("a").forEach(link => resize.observe(link));
    return () => resize.disconnect();
  }, [activeSection, pathname]);

  useEffect(() => {
    if (!menuOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        toggleRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [menuOpen]);

  const NavigationLink = homepage ? "a" : Link;

  function renderLinks(isMobile: boolean) {
    return navLinks.map(({ href, label, sectionId }, index) => {
      const isActive = homepage ? activeSection === sectionId : pathname === href;
      const isJoin = sectionId === "join" || href === "/join";
      const layout = isMobile ? "block px-5 py-3" : "inline-flex items-center px-1 py-2";
      return (
        <li key={href} style={isMobile ? { transitionDelay: menuOpen ? `${index * 32}ms` : undefined } : undefined}
          className={isMobile && isJoin ? "px-2 py-1" : undefined}>
          <NavigationLink
            href={href}
            aria-current={isActive ? homepage ? "location" : "page" : undefined}
            className={`club-nav__link ${isJoin ? "club-nav__join" : ""} ${layout} ${focus} text-sm font-medium rounded-[var(--radius-sm)]`}
          >
            {label}
          </NavigationLink>
        </li>
      );
    });
  }

  const returnLink = returnSection && (
    <Link href={`/#${returnSection.id}`} className={`text-sm text-accent underline underline-offset-4 ${focus}`}>
      Homepage {returnSection.label.toLowerCase()} section
    </Link>
  );

  return (
    <header ref={headerRef} className="club-nav sticky top-0 z-50">
      <ScrollProgressBar />
      <div className="club-nav__shell">
        {logoLink}
        <nav aria-label="Primary navigation" className={homepage ? "hidden lg:block" : "hidden md:block"}>
          <ul ref={desktopLinksRef} role="list" className="club-nav__links flex items-center gap-2 xl:gap-3">
            {renderLinks(false)}
            {returnLink && <li className="border-l border-border pl-3">{returnLink}</li>}
          </ul>
        </nav>

        <button
          ref={toggleRef}
          type="button"
          aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={menuOpen}
          aria-controls="mobile-nav"
          onClick={() => setMenuOpen((value) => !value)}
          className={`club-nav__toggle ${homepage ? "lg:hidden" : "md:hidden"} ${focus} flex size-10 shrink-0 flex-col items-center justify-center gap-[5px] rounded-[var(--radius-sm)]`}
        >
          <span className={`block h-px w-6 bg-ink transition-transform motion-reduce:transition-none ${menuOpen ? "translate-y-[6px] rotate-45" : ""}`} />
          <span className={`block h-px w-6 bg-ink ${menuOpen ? "opacity-0" : ""}`} />
          <span className={`block h-px w-6 bg-ink transition-transform motion-reduce:transition-none ${menuOpen ? "-translate-y-[6px] -rotate-45" : ""}`} />
        </button>
        <nav
          id="mobile-nav"
          aria-label="Mobile navigation"
          aria-hidden={!menuOpen}
          inert={!menuOpen}
          data-open={menuOpen}
          onClick={(event) => {
            const link = event.target instanceof Element && event.target.closest("a");
            if (!link) return;
            setMenuOpen(false);
            const section = homepage && document.getElementById(link.hash.slice(1));
            if (section instanceof HTMLElement) section.focus({ preventScroll: true });
            else toggleRef.current?.focus({ preventScroll: true });
          }}
          className={`club-nav__mobile ${homepage ? "lg:hidden" : "md:hidden"}`}
        >
          <ul role="list">
            {renderLinks(true)}
            {returnLink && <li className="px-5 py-3">{returnLink}</li>}
          </ul>
        </nav>
      </div>
    </header>
  );
}
