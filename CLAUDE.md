# CLAUDE.md — Intel IoT Club Website Contributor Guide

This file is the authoritative design reference for this codebase.
Read it before touching a component, especially if you are an AI assistant.

---

## Design system

All visual values live in `src/styles/tokens.css`. Never hard-code hex values in components.

### Palette

| Token         | Value     | Purpose                              |
|---------------|-----------|--------------------------------------|
| `--bg`        | `#0E1117` | Dark slate page background           |
| `--surface`   | `#161B24` | Panels, nav, slightly lighter        |
| `--border`    | `#222C3C` | Subtle dividers and rules            |
| `--ink`       | `#F0EDE6` | Warm off-white, primary text         |
| `--muted`     | `#8A96A8` | Secondary text, metadata             |
| `--accent`    | `#4A9EBF` | Steel blue — links, CTA, focus rings |
| `--accent-dim`| `#1E3A4A` | Accent at low opacity for hover bg   |

**No purple. No indigo. No gradients. No glow blobs.**

### Typography

- Display: **DM Serif Display** (via `next/font`)
- Body/UI: **DM Sans** (via `next/font`). Inter is banned.
- Headings: sentence case only. No ALL CAPS.
- Body: 17px, line-height 1.65, max 66ch per line.

### Layout

- Asymmetric grid: 24ch label column + wide content column.
- Separated by 1px rules (`--border`) and whitespace. No card grids with shadows.
- `border-radius`: 2px for controls, 4px for panels.

---

## The AI-made blocklist

Reject and redo anything that has:

- [ ] Purple/indigo/violet gradient or gradient text
- [ ] Pill badge above the headline in the hero
- [ ] Three identical rounded cards
- [ ] Floating glow blobs or glassmorphism
- [ ] Emoji used as icons or decorative elements
- [ ] All-caps tracked eyebrow labels above headings
- [ ] Middle-dot separated meta strings (A · B · C)
- [ ] `→` on every link or button
- [ ] Fade-and-slide-up entrance on every section
- [ ] Warm cream background with terracotta
- [ ] Fake stats, fake testimonials, placeholder names passed off as real

---

## Animation rules

### Tokens (defined in tokens.css)

| Token          | Value  | Usage                      |
|----------------|--------|----------------------------|
| `--dur-fast`   | 120ms  | Hover, press               |
| `--dur-base`   | 220ms  | Disclosure, focus          |
| `--dur-slow`   | 480ms  | Page transition            |
| `--dur-trace`  | 1600ms | Signal trace (fires once)  |

### Allowed

- Link underline: 1px → 2px on hover
- RuleList rows: hover shifts title to `--accent`, faint `--accent-dim` background
- Button press: 1px `translateY` down
- Row expand/collapse: height + opacity, `--dur-base`
- Signal trace: fires once on mount

### Banned

- Entrance animations on every section
- Parallax, tilt, magnetic buttons, cursor followers
- Looping background animations, particle fields, animated gradients
- Scroll hijacking
- Typing/typewriter effects
- Loading splash screens

**`prefers-reduced-motion: reduce` must be respected.** All non-essential animation becomes instant state change.

---

## Code quality

- TypeScript strict mode. No `any` without a comment.
- All colours, fonts, spacing from `tokens.css` — never hard-code hex.
- Semantic HTML first: `header`, `nav`, `main`, `section`, `ol`, `dl`, `figure`.
- Every interactive element keyboard accessible with a visible focus ring in `--accent`.
- Works at 360px and up. No horizontal scroll on mobile.
- `pnpm build` must pass with zero errors and zero warnings before merge.

---

## Commands

```bash
pnpm dev        # start dev server
pnpm build      # production build
pnpm lint       # eslint
pnpm typecheck  # tsc --noEmit
```
