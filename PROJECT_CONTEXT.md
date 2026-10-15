# PROJECT CONTEXT & AGENT HANDOVER GUIDE

> **Project:** Intel IoT Club Official Website  
> **Repository:** `Intel-IoT-Club-2026-2027/intel-iot-club-website`  
> **GitHub URL:** https://github.com/Intel-IoT-Club-2026-2027/intel-iot-club-website  
> **Target Deployment:** Next.js on Vercel (`https://intel-iot-club.vercel.app`)  
> **Working Directory:** `d:\Documents\iot_club\club-website`  
> **Host OS:** Windows (PowerShell)  
> **GitHub CLI Path:** `C:\Program Files\GitHub CLI\gh.exe`  
> **Lead / Authenticated User:** `@poornachandran2006`

---

## 1. Project Purpose & Community
The official website for **Intel IoT Club** at **Amrita Vishwa Vidyapeetham, Coimbatore**. The club operates across three specialist technical wings:
1. **AI & Software**: Agentic AI, high-throughput backend infrastructure, developer tooling, web architecture.
2. **Physical AI**: Embedded systems, robotics (ROS2), TinyML/edge neural networks, cyber-physical sensor systems.
3. **PR**: Technical hackathons, industrial sponsorships, engineering teardowns, community outreach.

---

## 2. Technical Stack & Architecture
- **Framework:** Next.js 16 (App Router with Turbopack, static pre-rendering)
- **Runtime & Tools:** Node.js 22, `pnpm`
- **Language:** TypeScript 5 (Strict Mode enabled)
- **Styling:** Tailwind CSS v4 (`@import "tailwindcss"; @import "../styles/tokens.css";`)
- **Animations:** `framer-motion` (Strict compliance with `prefers-reduced-motion`)
- **Fonts:** `DM Serif Display` (Headings) and `DM Sans` (Body) via `next/font/google`
- **SEO & Social:** Programmatic `sitemap.ts`, `robots.ts`, dynamic `opengraph-image.tsx`, and Schema.org JSON-LD structured data (`StructuredData.tsx`).

---

## 3. Strict Design Rules & Guidelines (Authoritative: CLAUDE.md)
All code written or reviewed **must strictly adhere** to `src/styles/tokens.css` and `CLAUDE.md`:

### Palette Tokens
| Token | CSS Variable | Hex | Purpose |
| :--- | :--- | :--- | :--- |
| Background | `--bg` | `#0E1117` | Dark slate page background |
| Surface | `--surface` | `#161B24` | Panels, navigation, drawers, inputs |
| Border | `--border` | `#222C3C` | 1px dividers and rules |
| Ink | `--ink` | `#F0EDE6` | Warm off-white primary text |
| Muted | `--muted` | `#8A96A8` | Secondary text, labels, metadata |
| Accent | `--accent` | `#4A9EBF` | Steel blue — links, CTAs, focus rings |
| Accent Dim | `--accent-dim` | `#1E3A4A` | Low opacity hover backgrounds |

### The AI Blocklist (Zero Tolerance)
- ❌ **No purple, indigo, or violet gradients** (no gradient text).
- ❌ **No card glow blobs, blur drops, or glassmorphism**.
- ❌ **No generic 3-card rounded grids with drop shadows**.
- ❌ **No emojis used as icons** (use vector SVGs with `currentColor`).
- ❌ **No fake stats, fake testimonials, or placeholder names passed as real**.
- ❌ **No hardcoded hex codes** in components (all colors trace to `tokens.css`).
- ❌ **No nested `<main>` tags**; interactive elements must have visible focus rings (`focus-visible:outline-accent`).

---

## 4. Verification & Quality Gates
Before any pull request is merged into `main`, all four commands **must pass with zero errors and zero warnings**:

```bash
pnpm lint         # ESLint check
pnpm typecheck    # TypeScript strict check (tsc --noEmit)
pnpm verify:docs  # Markdown structure, local relative links, and spelling check
pnpm build        # Production Next.js build (12+ routes prerendered)
```

---

## 5. Contributor Roster (9 Active Members)
| GitHub Username | Name / Handle | Wing / Role |
| :--- | :--- | :--- |
| `@bavanvrmk` | Bavan Vijaya Raja M K | Contributor |
| `@inigar23` | Ragini | Contributor |
| `@AnonymoushackDwrks` | Dwaragesh | Contributor |
| `@ithyaash3090` | Ithyaash | Contributor |
| `@sujan28-rgb` | Sujan | Contributor |
| `@pranavprasad25` | Pranav Prasad | Contributor |
| `@S-Trishala` | Trishala | Contributor |
| `@pramitm1910-droid` | Pramit M | Contributor |
| `@kiruthika-dsa` | Kiruthika | Contributor |

---

## 6. Milestone Progress & History

### Day 1 Tasks (Foundations — All Merged)
- **PR #10:** Custom 404 page (`inigar23`)
- **PR #11:** Dynamic Open Graph preview image (`S-Trishala`)
- **PR #12:** Global Loading UI (`bavanvrmk`)
- **PR #13:** README setup & pnpm installation guide (`sujan28-rgb`)
- **PR #14:** Reusable ScrollToTop component (`AnonymoushackDwrks`)
- **PR #15:** Mobile nav drawer Escape key accessibility (`pranavprasad25`)
- **PR #16:** Programmatic `sitemap.ts` and `robots.ts` (`ithyaash3090`)
- **PR #17:** CI GitHub Actions workflow (`pramitm1910-droid`)
- **PR #19:** Skip to main content link & header safeguard (`kiruthika-dsa`)

### Day 2 Tasks (Features & Polishing — All Merged)
- **PR #30 (Issue #24):** Upgraded `/wings` page with asymmetric layout & floating side dock (`sujan28-rgb`)
- **PR #31 (Issue #22):** Status filter pills (`all`, `shipped`, `active`) for `/projects` (`AnonymoushackDwrks`)
- **PR #32 (Issue #27):** `scripts/verify-docs.mjs` deterministic markdown & spelling CI check (`pramitm1910-droid`)
- **PR #33 (Issue #21):** Accessible `FaqAccordion` component on `/join` (`inigar23`)
- **PR #34 (Issue #20):** Client-side `ContactForm` component for `/contact` (`bavanvrmk`)
- **PR #36 (Issue #26):** Reusable `CopyButton` with clipboard fallback & feedback (`S-Trishala`)
- **PR #37 (Issue #28):** `SocialLinks` component in `Footer.tsx` with accessible SVGs (`kiruthika-dsa`)
- **PR #38 (Issue #25):** Trainee `StageChecklist` component on `/programme` (`pranavprasad25`)
- **PR #39 (Issue #23):** Structured JSON-LD Schema (`Organization` & `WebSite`) in root layout (`ithyaash3090`)

---

## 7. Current State (Day 3 Active Phase)

### Day 3 Merged PRs (7 PRs Merged)
- **PR #49 (Issue #46):** Add `KeyboardShortcutsModal` component for quick chord navigation (`@S-Trishala`)
- **PR #50 (Issue #41):** Accessible `RecruitmentTimeline` component on `/join` with restored FAQs (`@inigar23`)
- **PR #53 (Issue #43):** Add programmatic `manifest.ts` and Web App PWA metadata (`@ithyaash3090`)
- **PR #54 (Issue #44):** Sync home page with `content/wings.json` and `content/projects.json` (`@sujan28-rgb`)
- **PR #55 (Issue #45):** Reusable accessible `Breadcrumbs` navigation component mounted across all subpages (`@pranavprasad25`)
- **PR #65 (Issue #40):** Structured `content/team.json` and modernized `/team` leadership directory (`@bavanvrmk`)
- **PR #66 (Issue #42):** Real-time `ProjectSearch` and status filter on `/projects` (`@AnonymoushackDwrks`)

### Day 3 Open PRs (Awaiting Contributor Revisions)
- **PR #51 (Issue #47):** `ci/validate-pr-title` by `@pramitm1910-droid` — Changes requested: revert `package.json` back to `"build": "next build"` (Turbopack) and allow scopes for `refactor`.
- **PR #52 (Issue #48):** `feat/scroll-progress-bar` by `@kiruthika-dsa` — Changes requested: add `aria-label="Reading progress"`, adjust styling to `h-[2px] z-50`, and add `motion-reduce:transition-none`.

---

## 8. Day 4 Tasks (High-Impact Technical Upgrades)

### Day 4 Merged PRs
- **PR #51 (Issue #47):** PR title convention check in CI workflow (`@pramitm1910-droid`)
- **PR #67 (Issue #60):** Interactive `TechRadar.tsx` and `content/tech-radar.json` on `/wings` (`@ithyaash3090`)
- **PR #68 (Issue #56):** Interactive `ProjectDetailDrawer.tsx` with hardware architecture, pinouts, and BOM specs (`@AnonymoushackDwrks`)
- **PR #71 (Issue #59):** Interactive `TraineeRoadmap.tsx` and `content/programme.json` replacing TODO on `/programme` (`@inigar23`)
- **PR #74 (Issue #57):** Modernized `/team` directory with `TeamDirectory.tsx` and wing filters (`@bavanvrmk`)
- **PR #76 (Issue #58):** Dedicated `/lab` Hardware Lab & Equipment workbench page and `content/hardware.json` (`@sujan28-rgb`)
- **PR #75 (Issue #63):** Automated Playwright E2E and Axe accessibility testing suite in CI (`@pramitm1910-droid`)

### Day 4 PRs with Changes Requested
- **PR #69 (Issue #62):** `feature/issue-62-engineering-notes` by `@S-Trishala` — Changes requested: remove middle-dot `&bull;` delimiters in metadata.
- **PR #70 (Issue #61):** `feat/live-telemetry-stream` by `@pranavprasad25` — Changes requested: replace `bg-[#090C10]` with `bg-bg`, remove glow box shadows, and remove middle dots.
- **PR #73 (Issue #64):** `feat/events-portal` by `@kiruthika-dsa` — Changes requested: remove emojis (📅, 📍), fix undefined tokens (`var(--ink-muted)` and `var(--radius-card)`).
- **PR #52 (Issue #48):** `feat/scroll-progress-bar` by `@kiruthika-dsa` — Changes requested: add `aria-label="Reading progress"`, adjust styling to `h-[2px] z-50`, and add `motion-reduce:transition-none`.

---

## 9. Day 5 Tasks (High-Impact Interactive Engineering & Tooling)

| Issue | Assignee | Component / Feature | Scope |
| :--- | :--- | :--- | :--- |
| **#77** | `@AnonymoushackDwrks` | PinoutVisualizer | Interactive Microcontroller Pinout and GPIO Multiplexing Visualizer with peripheral conflict detector on `/lab` |
| **#78** | `@bavanvrmk` | PowerBudgetCalculator | Multi-state IoT battery longevity and power budget calculator workbench with stacked energy chart on `/lab` |
| **#79** | `@sujan28-rgb` | LabLoanModal and LabKitConfigurator | Lab equipment loan management modal with localStorage queue and guided hardware starter kit configurator on `/lab` |
| **#80** | `@inigar23` | StageDiagnosticQuiz | Interactive trainee technical stage diagnostic evaluator and readiness quiz with scorecard on `/programme` |
| **#81** | `@ithyaash3090` | PWA Offline Engine | Progressive Web App offline architecture, custom service worker caching, and emergency lab cheat sheet |
| **#82** | `@pranavprasad25` | TelemetryWaveformInspector | Multi-channel digital oscilloscope waveform canvas (60fps requestAnimationFrame) and protocol hex packet inspector |
| **#83** | `@S-Trishala` | CodeWorkbench | Firmware code workbench with multi-language tabs (C, MicroPython, Rust) and interactive 32-bit register bitmask calculator on `/notes` |
| **#84** | `@pramitm1910-droid` | Bundle Budget & Dead-Link CI | Automated bundle size budget enforcement gate and internal dead-link crawler in GitHub Actions |
| **#85** | `@kiruthika-dsa` | EventRegistrationModal & AttendeeBadge | Interactive event registration wizard, RSVP persistence, and digital attendee pass generator with QR code on `/events` |

---

## 10. Review & Merge Protocol for New Chats
When asked to check, review, or merge PRs:
1. Fetch latest changes: `git fetch origin`.
2. Inspect PR list: `& "C:\Program Files\GitHub CLI\gh.exe" pr list --state open`.
3. Check PR diffs against `main`: `git diff origin/main...origin/<branch>`.
4. Enforce `CLAUDE.md` design system rules (zero hardcoded hex, no blocklisted patterns).
5. Merge locally on a test branch first, resolve any overlap, and verify:
   ```powershell
   pnpm lint
   pnpm typecheck
   pnpm verify:docs
   pnpm build
   ```
6. Merge PRs on GitHub: `& "C:\Program Files\GitHub CLI\gh.exe" pr merge <PR_NUMBER> --merge`.
7. Pull `main` into local repository and confirm working tree is clean.

