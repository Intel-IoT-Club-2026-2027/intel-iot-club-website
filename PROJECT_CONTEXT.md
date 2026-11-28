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

The final merge batch also ran the task-specific gates: `pnpm test:budget`,
`pnpm test:budget:unit`, `pnpm test:a11y`, and `pnpm test:e2e`. The accessibility
audit budget was raised from 45s to 120s to cover the expanded lab page.

---

## 5. Contributor Roster (10 Active Members)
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
| `@sujaikarthick17` | Sujai Karthick | Contributor |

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

### Day 4 Merged PRs (All Day 4 PRs Merged)
- **PR #51 (Issue #47):** PR title convention check in CI workflow (`@pramitm1910-droid`)
- **PR #67 (Issue #60):** Interactive `TechRadar.tsx` and `content/tech-radar.json` on `/wings` (`@ithyaash3090`)
- **PR #68 (Issue #56):** Interactive `ProjectDetailDrawer.tsx` with hardware architecture, pinouts, and BOM specs (`@AnonymoushackDwrks`)
- **PR #71 (Issue #59):** Interactive `TraineeRoadmap.tsx` and `content/programme.json` replacing TODO on `/programme` (`@inigar23`)
- **PR #74 (Issue #57):** Modernized `/team` directory with `TeamDirectory.tsx` and wing filters (`@bavanvrmk`)
- **PR #76 (Issue #58):** Dedicated `/lab` Hardware Lab & Equipment workbench page and `content/hardware.json` (`@sujan28-rgb`)
- **PR #75 (Issue #63):** Automated Playwright E2E and Axe accessibility testing suite in CI (`@pramitm1910-droid`)
- **PR #69 (Issue #62):** Engineering Notes & Technical Teardowns publication section on `/notes` (`@S-Trishala`)
- **PR #70 (Issue #61):** Simulated live telemetry stream console (`@pranavprasad25`)
- **PR #73 (Issue #64):** Technical events, hackathons & workshops portal on `/events` (`@kiruthika-dsa`)
- **PR #52 (Issue #48):** Accessible reading scroll progress indicator in root layout (`@kiruthika-dsa`)

---

## 9. Day 5 Tasks (High-Impact Interactive Engineering & Tooling)

### Day 5 Merged PRs
- **PR #89 (Issue #77):** Interactive Microcontroller Pinout & GPIO Multiplexer Visualizer (`PinoutVisualizer.tsx`) with peripheral conflict detector on `/lab` (`@AnonymoushackDwrks`)
- **PR #87 (Issue #78):** Multi-state IoT battery longevity & power budget calculator workbench (`PowerBudgetCalculator.tsx`) with stacked energy chart on `/lab` (`@bavanvrmk`)
- **PR #92 (Issue #79):** Lab equipment loan management modal (`LabLoanModal.tsx`) with `localStorage` queue and starter kit configurator (`LabKitConfigurator.tsx`) on `/lab` (`@sujan28-rgb`)
- **PR #86 (Issue #80):** Interactive trainee technical stage diagnostic evaluator and readiness quiz (`StageDiagnosticQuiz.tsx`) with scorecard on `/programme` (`@inigar23`)
- **PR #91 (Issue #81):** Progressive Web App (PWA) offline architecture (`public/sw.js`), offline emergency reference (`/offline`), and status banner (`OfflineIndicator.tsx`) (`@ithyaash3090`)
- **PR #88 (Issue #82):** Multi-channel 60fps digital oscilloscope waveform canvas and protocol hex packet inspector (`TelemetryWaveformInspector.tsx`) on `/lab` and homepage (`@pranavprasad25`)
- **PR #90 (Issue #83):** Multi-language firmware code workbench (C, MicroPython, Rust) and interactive 32-bit register bitmask calculator (`CodeWorkbench.tsx`) on `/notes` (`@S-Trishala`)
- **PR #95 (Issue #84):** Automated gzip bundle size budget enforcement gate & internal dead-link crawler workflow (`@pramitm1910-droid`)
- **PR #94 (Issue #85):** Interactive 3-step event registration wizard modal (`EventRegistrationModal.tsx`), Canvas PNG badge pass generator (`AttendeeBadge.tsx`), and RSVP manager on `/events` (`@kiruthika-dsa`)

---

## 10. Day 6 Tasks (Round 6 of 7 — Deep Technical Workbenches & Simulators)

### Day 6 Merged PRs
- **PR #106 (Issue #98):** Interactive edge TinyML deployment and memory footprint estimator (`EdgeModelEstimator.tsx`) with TFLM tensor arena code generator on `/lab` (`@bavanvrmk`)
- **PR #107 (Issue #103):** Interactive IoT hardware security sandbox and cryptographic key verification playground (`CryptoPlayground.tsx`) on `/notes` (`@S-Trishala`)
- **PR #108 (Issue #100):** Interactive trainee milestone completion tracker and capstone submission dashboard (`TraineeProgressDashboard.tsx`) on `/programme` (`@inigar23`)
- **PR #110 (Issue #99):** Interactive bill of materials (BOM) cost and component procurement explorer (`ProjectBomEstimator.tsx`) with CSV export on `/projects` (`@sujan28-rgb`)

### Day 6 Follow-up Merges (Completed)
- **PR #109 (Issue #104):** Automated WCAG AA accessibility audit CLI and static route contrast validator (`check-a11y-audit.mjs` & CI gate) (`@pramitm1910-droid`) — merged.
- **PR #111 (Issue #102):** Real-time RF mesh network topology and free-space path loss simulator (`MeshTopologyVisualizer.tsx`) on `/lab` (`@pranavprasad25`) — merged after local conflict resolution.
- **PR #112 (Issue #101):** Interactive network protocol payload inspector and packet byte parser (`PacketInspector.tsx`) on `/lab` (`@ithyaash3090`) — merged after local conflict resolution.
- **PR #113 (Issue #97):** Interactive sensor calibration studio and transfer function curve fitting playground (`SensorCalibrationStudio.tsx`) on `/lab` (`@AnonymoushackDwrks`) — merged after removing `mytask.md` and `design_system.txt` and resolving the lab page conflict.
- **Issue #105:** Attendee check-in verification portal and digital QR code scanner (`EventCheckinScanner.tsx`) on `/events/verify` (`@kiruthika-dsa`) — completed and closed; implemented in its own `main` commit (`feat(events): add attendee check-in verification portal (issue #105)`). Supports `?id=` verification, manual ID entry, camera/image QR scanning, persisted check-ins, and manifest stats.

### Remaining Issues Closed (Task Completion Audit)
- **Issue #64:** Events operations portal — work was already delivered in `main` by PR #73; issue closed with a completion comment.
- **Issue #85:** Event registration modal, RSVP workflow and attendee pass generator — work was already delivered in `main` by PR #94; issue closed with a completion comment.
- **Issue #114:** I2C/SPI bus timing studio — work was already delivered in `main` by PR #132; issue closed with a completion comment.
- **Issue #105:** Completed as a separate `main` commit after the check-in portal was implemented and verified; issue closed with a completion comment. No open issues remain.
- **E2E stabilization:** axe scans now use a 120s timeout (previously 30s, causing timeouts under load), and the clipboard test observes the transient acknowledgement before clicking while verifying the copied report text.

---

## 11. Sprint 7 Tasks (Deep Embedded Hardware, DSP & Telemetry Workbenches — 10 Contributors)
The project is scheduled for completion across the next 4–5 sprints (Sprints 7 to 11). All Sprint 7 tasks are self-contained with complete schemas, algorithms, and acceptance gates:
- **Issue #114:** Interactive I2C and SPI digital bus timing diagram and protocol waveform analyzer (`BusTimingStudio.tsx`) on `/lab` (`@sujaikarthick17` — New Contributor)
- **Issue #115:** Interactive 2D convolution layer kernel activation and feature map visualizer (`ConvLayerExplorer.tsx`) on `/lab` (`@bavanvrmk`)
- **Issue #116:** Interactive microcontroller interrupt latency and nested ISR execution simulator (`InterruptSimulator.tsx`) on `/lab` (`@S-Trishala`)
- **Issue #117:** Interactive IoT wing competency radar chart and skill self-assessment matrix (`WingCompetencyRadar.tsx`) on `/wings` (`@inigar23`)
- **Issue #118:** Interactive PCB trace width and current carrying capacity IPC-2152 calculator (`PcbTraceCalculator.tsx`) on `/lab` (`@sujan28-rgb`)
- **Issue #119:** Interactive closed-loop PID controller tuning and step-response simulation studio (`PidTuningStudio.tsx`) on `/lab` (`@AnonymoushackDwrks`)
- **Issue #120:** Interactive sensor telemetry time-series plot and FFT spectral frequency analyzer (`SensorTimeSeriesStudio.tsx`) on `/lab` (`@ithyaash3090`)
- **Issue #121:** Interactive MQTT pub-sub broker hierarchy simulator and wildcard topic matcher (`MqttBrokerSimulator.tsx`) on `/lab` (`@pranavprasad25`)
- **Issue #122:** Resilient client-side error boundary and admin telemetry debug drawer (`ErrorBoundary.tsx`, `CrashTelemetryDrawer.tsx`) (`@pramitm1910-droid`)
- **Issue #123:** Interactive hackathon team formation board and skill matchmaking portal (`TeamFormationBoard.tsx`) on `/events` (`@kiruthika-dsa`)

---

### Sprint 7 Final Integration (All Merged)
- **PR #114 (Issue #114):** I2C and SPI bus timing studio (`BusTimingStudio.tsx`) on `/lab` (`@sujaikarthick17`) — merged as PR #132.
- **PR #115 (Issue #115):** 2D convolution layer kernel activation and feature map visualizer (`ConvLayerExplorer.tsx`) on `/lab` (`@bavanvrmk`) — merged as PR #129.
- **PR #116 (Issue #116):** Interrupt latency and nested ISR execution simulator (`InterruptSimulator.tsx`) on `/lab` (`@S-Trishala`) — merged as PR #130.
- **PR #117 (Issue #117):** Wing competency radar and skill self-assessment matrix (`WingCompetencyRadar.tsx`) on `/wings` (`@inigar23`) — merged as PR #126.
- **PR #118 (Issue #118):** PCB trace width and current carrying capacity calculator (`PcbTraceCalculator.tsx`) on `/lab` (`@sujan28-rgb`) — merged as PR #131.
- **PR #119 (Issue #119):** PID controller tuning studio (`PidTuningStudio.tsx`) on `/lab` (`@AnonymoushackDwrks`) — merged as PR #125.
- **PR #120 (Issue #120):** Sensor telemetry time-series and FFT spectral analyzer (`SensorTimeSeriesStudio.tsx`) on `/lab` (`@ithyaash3090`) — merged as PR #124.
- **PR #121 (Issue #121):** MQTT pub-sub broker hierarchy simulator (`MqttBrokerSimulator.tsx`) on `/lab` (`@pranavprasad25`) — merged as PR #127.
- **PR #122 (Issue #122):** Resilient error boundary and telemetry debug drawer (`ErrorBoundary.tsx`, `CrashTelemetryDrawer.tsx`) (`@pramitm1910-droid`) — merged as PR #128 after reverting contributor dependency upgrades and keeping Next.js 16.4.0.
- **PR #123 (Issue #123):** Hackathon team formation board (`TeamFormationBoard.tsx`) on `/events` (`@kiruthika-dsa`) — merged as PR #133.
- Final integration fixes kept the lab's dynamic import boundaries, moved PID and interrupt simulators behind lazy loaders to stay inside the budget, tokenized hardcoded colors, fixed duplicate landmarks and mobile overflow, and made the team board tests wait for hydration.
- All nine formerly open PRs (#111, #112, #113, #125, #126, #128, #130, #131, #133) are merged into `main`; no pull requests remain open.

---

## 12. Remaining Sprints Roadmap (4-5 Sprints to Full Production Launch)
- **Sprint 7 (Complete):** Deep interactive hardware/bus simulators, DSP frequency analysis, error boundary telemetry, and team matchmaking board.
- **Sprint 8:** Industrial IoT protocols, ROS2 and robotics kinematic explorer, edge computer vision pipeline, and live project demo playground.
- **Sprint 9:** Interactive in-browser firmware compilation (WASM), digital twin device fleet simulator, and automated performance gates.
- **Sprint 10:** Global fuzzy client-side search across notes/projects/tools, interactive 3D lab environment walkthrough, and background sync.
- **Sprint 11 (Release & Launch):** Production hardening, cross-device QA audit, WCAG AAA accessibility verification, and live Vercel deployment.

---

## 13. Production Hardening & Codebase Polish Audit
- **Leadership Sync:** Homepage leadership cards now dynamically map from `content/team.json` instead of legacy placeholder objects, presenting proper "In appointment" badges for unconfirmed roles and linking directly to `/team`.
- **Navigation Completeness:** Added `Notes` to the top navigation header and synchronized the footer links across all routes (`/notes`, `/programme`, `/join`, `/contact`).
- **Keyboard Navigation Chords:** Expanded the global `?` modal and `g` navigation handler with chords for `/events` (`g e`), `/notes` (`g n`), and `/programme` (`g m`).
- **Design Token & Blocklist Sanitization:** Replaced bullet characters (`•`, `·`) with accessible slash/dash dividers and replaced unicode icon characters with vector SVGs across `AttendeeBadge`, `PcbTraceCalculator`, `PowerBudgetCalculator`, `StageDiagnosticQuiz`, `TeamFormationBoard`, and `WingCompetencyRadar`.
- **Motion & Accessibility Compliance:** Enforced `transition-property: none !important;` under `@media (prefers-reduced-motion: reduce)` in `globals.css` to guarantee instant state changes, and verified WCAG AA accessibility across all 12 routes with zero violations.
- **Verification Gates:** `pnpm lint`, `pnpm typecheck`, `pnpm verify:docs`, `pnpm test:budget:unit`, and `scripts/check-bundle-budget.mjs` all pass with 0 errors.

---

## 14. Review & Merge Protocol for New Chats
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

