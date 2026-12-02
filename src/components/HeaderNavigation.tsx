"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";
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
  const activeSectionRef = useRef("home");
  const pathname = usePathname();
  const router = useRouter();
  const returnSection = !homepage
    ? homeNavigation.find((item) => "route" in item && item.route === pathname)
    : undefined;

  useEffect(() => {
    activeSectionRef.current = activeSection;
  }, [activeSection]);

  useEffect(() => {
    // Restore exact checkpoint scroll position after returning via Previous button
    try {
      const savedScroll = sessionStorage.getItem("intel-club:restore-scroll");
      if (savedScroll !== null) {
        sessionStorage.removeItem("intel-club:restore-scroll");
        const targetY = Number(savedScroll);
        if (Number.isFinite(targetY) && targetY >= 0) {
          let attempts = 0;
          const restore = () => {
            window.scrollTo({ top: targetY, behavior: "instant" });
            attempts += 1;
            if (Math.abs(window.scrollY - targetY) > 4 && attempts < 12) {
              requestAnimationFrame(restore);
            }
          };
          requestAnimationFrame(restore);
        }
      }
    } catch {
      // Ignore storage access errors in restricted contexts
    }

    const recordCheckpoint = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
        return;
      }
      const target = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!(target instanceof HTMLAnchorElement)) return;
      if ((target.target && target.target !== "_self") || target.hasAttribute("download")) {
        return;
      }

      let dest: URL;
      try {
        dest = new URL(target.href, window.location.href);
      } catch {
        return;
      }
      if (dest.origin !== window.location.origin) return;

      // Skip in-page anchor jumps on the current route so Previous returns across routes cleanly,
      // and record route-level checkpoints with the active homepage section + scrollY.
      const destKey = `${dest.pathname}${dest.hash}`;
      const currentRawKey = `${window.location.pathname}${window.location.hash}`;
      if (dest.pathname === window.location.pathname) {
        return;
      }
      if (destKey === currentRawKey) return;

      const getActiveHomeSection = () => {
        const clickedSection = target.closest<HTMLElement>("[data-home-section]")?.dataset.homeSection;
        if (clickedSection) return clickedSection;
        const headerBottom = headerRef.current?.getBoundingClientRect().bottom ?? 70;
        const sections = [...document.querySelectorAll<HTMLElement>("[data-home-section]")];
        const current = sections.findLast(
          (section) => section.getBoundingClientRect().top <= headerBottom + 24,
        );
        return (
          current?.dataset.homeSection ||
          activeSectionRef.current ||
          (window.location.hash ? window.location.hash.slice(1) : "home")
        );
      };

      const checkpointUrl =
        window.location.pathname === "/"
          ? `/#${getActiveHomeSection()}`
          : currentRawKey;

      try {
        sessionStorage.removeItem("intel-club:restore-scroll");
        const raw = sessionStorage.getItem("intel-club:checkpoints");
        const parsed = raw ? (JSON.parse(raw) as { url: string; scrollY: number }[]) : [];
        const stack = Array.isArray(parsed) ? parsed : [];
        const top = stack[stack.length - 1];
        if (!top || top.url !== checkpointUrl || Math.abs(top.scrollY - window.scrollY) > 48) {
          stack.push({ url: checkpointUrl, scrollY: Math.round(window.scrollY) });
          sessionStorage.setItem("intel-club:checkpoints", JSON.stringify(stack.slice(-30)));
        }
      } catch {
        // Ignore storage errors
      }
    };

    document.addEventListener("click", recordCheckpoint, { capture: true });
    return () => document.removeEventListener("click", recordCheckpoint, { capture: true });
  }, [pathname]);

  const handlePreviousCheckpoint = () => {
    setMenuOpen(false);
    try {
      const raw = sessionStorage.getItem("intel-club:checkpoints");
      const parsed = raw ? (JSON.parse(raw) as { url: string; scrollY: number }[]) : [];
      const stack = Array.isArray(parsed) ? parsed : [];
      const currentPath = window.location.pathname;
      const currentKey = `${currentPath}${window.location.hash}`;

      while (stack.length > 0) {
        const last = stack.pop()!;
        if (!last || !last.url) continue;
        let lastPath = "";
        try {
          lastPath = new URL(last.url, window.location.origin).pathname;
        } catch {
          continue;
        }
        const sameRouteAsCurrent =
          last.url === currentKey || (lastPath !== "/" && lastPath === currentPath);
        if (!sameRouteAsCurrent) {
          sessionStorage.setItem("intel-club:checkpoints", JSON.stringify(stack));
          if (typeof last.scrollY === "number" && last.scrollY > 0 && !last.url.startsWith("/#")) {
            sessionStorage.setItem("intel-club:restore-scroll", String(last.scrollY));
          }
          router.push(last.url);
          return;
        }
      }
      sessionStorage.removeItem("intel-club:checkpoints");
    } catch {
      // Fallback below
    }

    router.push(returnSection && returnSection.id !== "home" ? `/#${returnSection.id}` : "/");
  };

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
        activeSectionRef.current = nextId;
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
      if (top >= innerHeight || top < headerHeight - 1) {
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

  const previousButton = !homepage && (
    <button
      type="button"
      onClick={handlePreviousCheckpoint}
      className={`club-nav__previous inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--bg-surface)] px-3 py-1.5 text-xs font-[var(--font-mono)] font-medium text-[var(--text-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent-dark)] transition-colors duration-200 cursor-pointer ${focus}`}
    >
      <ArrowLeft size={13} aria-hidden="true" />
      <span>Previous</span>
    </button>
  );

  return (
    <header ref={headerRef} className="club-nav sticky top-0 z-50">
      <ScrollProgressBar />
      <div className="club-nav__shell">
        {logoLink}
        <nav aria-label="Primary navigation" className={homepage ? "hidden lg:block" : "hidden md:block"}>
          <ul ref={desktopLinksRef} role="list" className="club-nav__links flex items-center gap-2 xl:gap-3">
            {renderLinks(false)}
            {previousButton && <li className="border-l border-border pl-3">{previousButton}</li>}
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
            {previousButton && <li className="px-5 py-3">{previousButton}</li>}
          </ul>
        </nav>
      </div>
    </header>
  );
}
