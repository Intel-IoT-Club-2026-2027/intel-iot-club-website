# Intel IoT Club website

Public marketing and information website for Intel IoT Club at Amrita Vishwa Vidyapeetham, Coimbatore.

Built with Next.js 16, Tailwind CSS v4, Framer Motion, and pnpm.

---

## Setup in 5 commands

```bash
git clone https://github.com/Intel-IoT-Club-2026-2027/intel-iot-club-website
cd intel-iot-club-website
pnpm install
pnpm dev
# open http://localhost:3000
```

## Other commands

```bash
pnpm build      # production build
pnpm lint       # eslint
pnpm typecheck  # typescript strict check
```

## Project structure

```
src/
  app/          — Next.js App Router pages
  components/   — Shared components (Header, Footer, RuleList, etc.)
  styles/       — tokens.css (all design values)
content/
  projects.json — real project data
  wings.json    — wing data
public/         — static assets (photos go here when ready)
CLAUDE.md       — design rules for contributors
```

## Design system

All colours, fonts and spacing are defined as CSS variables in `src/styles/tokens.css`.
**Never hard-code hex values in components.** See `CLAUDE.md` for the full design guide.

## Contributing

1. Read `CLAUDE.md` fully before touching any component.
2. Open an issue using the task template in `.github/ISSUE_TEMPLATE/task.yml`.
3. Open a PR using the template in `.github/pull_request_template.md`.
4. All checklist items in the PR template must pass before merge.

---

Intel IoT Club is a student community at Amrita Vishwa Vidyapeetham. Not affiliated with Intel Corporation.
