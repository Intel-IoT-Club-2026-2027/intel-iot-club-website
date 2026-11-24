# Intel IoT Club website

Welcome! 👋 This is the public marketing and information website for **Intel IoT Club** at Amrita Vishwa Vidyapeetham, Coimbatore.

Built with **Next.js 16**, **Tailwind CSS v4**, native CSS animations, and **pnpm**.

Whether you're a first-time contributor or a returning member, this guide will walk you through getting the project running on your machine in just a few minutes.

---

## Prerequisites

Before you start, make sure you have the following installed on your machine:

| Tool | Minimum version | Download |
|------|----------------|----------|
| **Node.js** | `>= 20.x` | [nodejs.org](https://nodejs.org/) (LTS recommended) |
| **Git** | any recent version | [git-scm.com](https://git-scm.com/downloads) |
| **pnpm** | `>= 11.x` | See install step below |

> **Why pnpm?** This project uses [pnpm](https://pnpm.io/) as its package manager — **not npm or yarn**. pnpm is faster, uses less disk space, and enforces a strict `node_modules` layout. The lockfile (`pnpm-lock.yaml`) is committed to the repo, so all contributors get identical dependencies.

### Install pnpm

This project pins **pnpm 11.10.0** via the `packageManager` field in `package.json`.

**Option A — Corepack (recommended)**

Node.js 20+ ships with [Corepack](https://nodejs.org/api/corepack.html), which automatically installs the correct pnpm version for you:

```bash
corepack enable
corepack prepare          # downloads pnpm 11.10.0 automatically
```

**Option B — macOS & Linux install**

Using standalone curl script:

```bash
curl -fsSL https://get.pnpm.io/install.sh | sh -
```

Using Homebrew (macOS / Linux):

```bash
brew install pnpm
```

**Option C — Global npm install**

If you prefer installing via npm:

```bash
npm i -g pnpm
```

Either way, verify pnpm is available:

```bash
pnpm --version
```

You should see `11.x.x` or higher.

---

## Getting started

### 1. Clone the repository

```bash
git clone https://github.com/Intel-IoT-Club-2026-2027/intel-iot-club-website.git
cd intel-iot-club-website
```

### 2. Install dependencies

```bash
pnpm install
```

This reads `pnpm-lock.yaml` and installs exact versions of every dependency.

### 3. Start the dev server

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. The page auto-reloads when you edit any file.

### 4. Verify everything works

Run the full check suite to confirm your setup is clean:

```bash
pnpm lint         # ESLint
pnpm typecheck    # TypeScript strict check (tsc --noEmit)
pnpm build        # Production build — must pass with zero errors
pnpm verify:docs  # markdown, local links, and spelling
```

All four commands must pass before you open a pull request.

---

## Project structure

```
intel-iot-club-website/
├── src/
│   ├── app/              Next.js App Router pages
│   │   ├── layout.tsx    Root layout (fonts, metadata)
│   │   ├── page.tsx      Homepage
│   │   ├── projects/     /projects page
│   │   ├── wings/        /wings page
│   │   ├── lab/          /lab page
│   │   ├── team/         /team page
│   │   ├── programme/    /programme page
│   │   ├── join/         /join page
│   │   └── contact/      /contact page
│   ├── components/       Shared components (Header, Footer, RuleList, etc.)
│   └── styles/
│       └── tokens.css    All design tokens (colours, fonts, spacing)
├── content/
│   ├── hardware.json     Hardware lab & equipment data
│   ├── projects.json     Project data
│   └── wings.json        Wing data
├── public/               Static assets (logo, images)
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   └── task.yml      Issue template for new tasks
│   └── pull_request_template.md
├── CLAUDE.md             Design rules & contributor guide
├── AGENTS.md             Agent-specific instructions
├── package.json
├── pnpm-lock.yaml        Lockfile — always commit changes to this
├── pnpm-workspace.yaml   Workspace configuration
├── next.config.ts
├── tsconfig.json
└── eslint.config.mjs
```

---

## Design system

All colours, fonts, and spacing are defined as CSS custom properties in `src/styles/tokens.css`. **Never hard-code hex values in components.** Read [`CLAUDE.md`](CLAUDE.md) for the full design guide, including the palette, typography rules, animation tokens, and the AI-made blocklist.

---

## Contributing

We welcome contributions from all club members — whether it's fixing a typo, building a new page, or reporting a bug. Here's the workflow:

### Step 1 — Read the design guide

Read [`CLAUDE.md`](CLAUDE.md) in full before touching any component. It's the single source of truth for how this project should look and feel. It covers:

- The **colour palette** and typography rules
- The **AI-made blocklist** — common patterns to avoid
- **Animation rules** — what's allowed and what's banned
- **Code quality** expectations (semantic HTML, accessibility, responsive design)

> [!TIP]
> If you're using an AI coding assistant (Copilot, Claude, etc.), point it at `CLAUDE.md` so it follows the same rules.

### Step 2 — Open an issue

Before writing code, open an issue so the team knows what you're working on and can give early feedback.

1. Go to the **Issues** tab on GitHub
2. Click **New issue** → select the **Task** template
3. Fill in the required fields:
   - **Summary** — one sentence describing the work
   - **Area** — pick the affected area (component, page, design system, etc.)
   - **Detail** — what exactly needs to change and why
   - **Definition of done** — how you'll know the task is complete

Use the same **Task** template for both **new features** and **bug reports** — just describe the bug in the Detail field and what "fixed" looks like in Definition of done.

> The template lives at [`.github/ISSUE_TEMPLATE/task.yml`](.github/ISSUE_TEMPLATE/task.yml) if you're curious about the fields.

### Step 3 — Create a branch and make your changes

```bash
git checkout -b your-branch-name
```

Keep commits focused and descriptive. One logical change per commit is ideal.

### Step 4 — Run checks before pushing

All four commands **must** pass before you open a pull request:

```bash
pnpm lint         # ESLint — catches code quality issues
pnpm typecheck    # TypeScript strict mode (tsc --noEmit)
pnpm build        # Production build — zero errors and zero warnings
pnpm verify:docs  # markdown, local links, and spelling
```

### Step 5 — Open a pull request

1. Push your branch and open a PR on GitHub
2. The PR template ([`.github/pull_request_template.md`](.github/pull_request_template.md)) will auto-fill — go through every checklist item:
   - Lint, typecheck, and build all pass
   - No hardcoded hex — all colours from `tokens.css`
   - No items from the AI-made blocklist
   - Keyboard accessible with visible focus rings
   - Works at 360px width, no horizontal scroll
   - `prefers-reduced-motion` respected
3. Add screenshots for any UI changes (mobile, tablet, desktop)
4. Link the related issue with `Closes #<issue-number>`

---

## Useful links

- [Next.js docs](https://nextjs.org/docs)
- [Tailwind CSS v4 docs](https://tailwindcss.com/docs)
- [pnpm docs](https://pnpm.io)

---

## Need help?

Stuck on setup? Not sure where a change should go? Open a [GitHub Discussion](https://github.com/Intel-IoT-Club-2026-2027/intel-iot-club-website/discussions) or reach out to any team member. No question is too small — we'd rather help you get unblocked than have you stuck in silence.

---

<sub>Intel IoT Club is a student community at Amrita Vishwa Vidyapeetham. Not affiliated with Intel Corporation.</sub>

## End-to-end and accessibility tests

Install dependencies and Chromium, then build the production app before testing:

```bash
pnpm install
pnpm exec playwright install --with-deps chromium
pnpm build
pnpm test:e2e
```

Playwright starts and stops `next start` on port 3000 automatically; leave that
port free. Rebuild after app changes so tests use the latest production code.
Tests cover all 11 site routes, internal header/footer navigation, mobile
overflow at 360px, and Axe accessibility audits in desktop and mobile Chromium.
Mobile checks also open the navigation drawer. External services and email links
are not requested by the internal navigation tests.

The existing mobile and desktop interaction tests block serious and critical violations, including WCAG 2.1
A/AA and Axe best-practice rules. Full audit results are attached to the report;
automated checks do not replace manual keyboard and screen-reader testing.

CI runs this suite after the production build on pull requests to `main`.
Reports, failure screenshots, and traces are uploaded as the `playwright-report`
artifact. To inspect a local HTML report:

```bash
pnpm exec playwright show-report playwright-report/e2e
```

## JavaScript budgets and internal links

After a production build, enforce the JavaScript limits with:

```bash
pnpm build
pnpm test:budget
pnpm test:budget:unit
pnpm test:e2e
```

The analyzer uses only Node standard libraries. Limits are **200 kB shared**, **250 kB total first-load JavaScript per route**,
and **50 kB page-specific initial JavaScript per route**. All three use
`gzipSync(fileBuffer).length` with Node’s default compression settings and
1 kB = 1,024 bytes, following the task owner’s convention (technically KiB).
These measure compressed JavaScript payload size, not raw disk size or HTTP headers.
Total first load includes shared and page-specific chunks once each. Each chunk is compressed separately (matching separate HTTP
resources), deduplicated per page, and counted once. Shared means the intersection
of initial scripts across every public page. A chunk used by only some pages is
charged to each of those pages. Legacy `nomodule` scripts, deferred chunks, CSS,
source maps, and server code are not part of this modern-browser initial-JS budget.
This does not measure Core Web Vitals or total JavaScript loaded after interaction.

For this Next.js App Router/Turbopack build, the analyzer validates the root build
manifest against script references in prerendered HTML and discovers pages from
the app-paths manifest. Missing chunks, malformed manifests, empty page sets, and
unsupported non-prerendered/dynamic pages fail explicitly rather than passing with
zero sizes. Future dynamic routes require extending this accounting first.

The terminal displays a summary table (coloured when attached to a terminal).
GitHub Actions receives the same table in its step summary. Exceeding any limit
returns exit code 1; limits are not automatically raised for the existing build.
`pnpm test:budget:unit` uses isolated fixtures and needs no browser or server.

The `performance-budget` CI job downloads the production-build artifact from
`quality-checks` and runs the analyzer without additional dependencies. The build
artifact includes only manifests, rendered HTML, and browser static assets.

The browser suite also checks all internal anchors rendered on the pages in
`tests/routes.ts`, including mobile navigation and expanded project details.
It resolves relative links, checks HTTP 200 destinations, and validates decoded
fragment IDs on their destination pages. External websites, email, and telephone
links are excluded. Reports identify both the source page and broken destination.

## Automated accessibility gate

After `pnpm build`, run `pnpm test:a11y` or
`node scripts/check-a11y-audit.mjs`. Both start a production server automatically
and audit all 11 routes in `tests/routes.ts` with headless Chromium. To audit an
already running development or production server, use:

```bash
node scripts/check-a11y-audit.mjs --base-url http://127.0.0.1:3000
```

The dedicated audit fails on **any** reported violation, including minor and
moderate issues. It covers WCAG 2.1 A/AA and axe best practices, explicitly enables
duplicate-ID detection, and requires 4.5:1 text contrast even for large text
(stricter than WCAG AA). The existing desktop and mobile-menu checks also remain.
The audit has a 120-second execution budget, uses two workers, and does not retry.

The CLI prints a Markdown table with route-level severity counts, selectors, and
rule help URLs. In CI it also appends to `GITHUB_STEP_SUMMARY`. A failed audit,
missing page, browser/server error, or exceeded time budget returns a nonzero
exit code. Full axe results, including checks requiring manual review, are
attached to the Playwright report in `playwright-report/a11y` (the general suite
uses `playwright-report/e2e`, so the CI steps preserve both reports). Automated checks cannot certify complete
WCAG compliance; keyboard and screen-reader review is still needed.

CI runs the dedicated accessibility step after building and installing Chromium,
then runs the remaining browser tests. Regression fixtures verify that the audit
actually detects the required rules, including duplicate IDs and large-text
contrast failures.

## Workbench recovery and local diagnostics

Interactive workbenches have individual client error boundaries. A rendering error
shows an inline recovery panel while the surrounding page stays available. Reset
remounts that tool and discards its unsaved component state; it does not delete
saved browser data. Event-handler, timer, and asynchronous errors need explicit
handling by their owning tool; React boundaries do not catch those errors.

Open Application diagnostics from the footer or with `Ctrl+Shift+D`. Escape closes
it and returns focus to the opener. This is a local diagnostic tool, not an
authenticated admin area. Crash records remain in `sessionStorage` under
`intel_iot_crash_logs`, with an in-memory fallback when storage is unavailable.
The latest 20 distinct workbench/route/error-message combinations are retained;
repeated errors replace the previous matching record. Closing the browser tab
ends the stored session. No diagnostic data is uploaded.

The storage inspector displays app keys beginning with `intel_iot_` or
`intel-iot-club:`. Clear removes only the selected item and notifies existing
storage subscribers. Refresh updates the inspector after same-tab changes.
Exports include these saved values, which can include attendee personal data;
review the downloaded JSON before sharing it in an issue.

The synthetic error button is available only in development. Run recovery tests
on desktop and a 360px mobile viewport with:

```bash
pnpm exec playwright test --config=playwright.error-boundary.config.ts
```

After `pnpm build`, production drawer, storage, accessibility, and export tests
also run with `pnpm exec playwright test tests/error-boundary.spec.ts`.
Development-only crash tests are skipped in that production run.
The dedicated recovery config uses webpack with the same Tailwind loader as
Turbopack. The standard `pnpm build` command continues to use Turbopack.
