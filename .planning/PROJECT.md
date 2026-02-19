# Confluence Kit

## What This Is

An internal gallery app for EXANTE employees to browse, preview, and copy polished HTML blocks for Confluence pages. Instead of using ugly default Confluence formatting or asking a designer for help, employees pick from a curated set of production-ready HTML snippets, copy them into the Confluence HTML macro, and optionally use an AI edit prompt to safely replace text without breaking markup.

## Core Value

Non-technical employees can build professional-looking Confluence pages in minutes — without design skills, without asking anyone for help, and without breaking anything.

## Requirements

### Validated

(None yet — ship to validate)

### Active

- [ ] Block gallery with filtering, search, and preview
- [ ] Copy-to-clipboard for Confluence-ready HTML (inline styles, no scripts, no external assets)
- [ ] Copy placeholder HTML with {{TOKEN}} markers for manual editing
- [ ] Copy AI edit prompt (BYO ChatGPT/Claude) that protects HTML structure
- [ ] Curated recipes (recommended block combinations for common page types)
- [ ] Design token system (CSS variables) embedded in every block for centralized styling
- [ ] Text slot system (HTML comment markers) for safe AI text replacement
- [ ] 10-12 polished blocks covering: cards, callouts, CTAs, split panels, headers, footers, steps, FAQ, dividers
- [ ] Block detail drawer with live preview, copy actions, and usage notes
- [ ] EXANTE brand-aligned design tokens in blocks
- [ ] Polished app UI (premium internal tool feel, not default scaffolding)

### Out of Scope

- Confluence API integration (OAuth, page parsing, PDF ingestion) — not needed for copy-paste workflow
- AI-powered page generation — deterministic tool, no paid APIs
- Text-paste recommender / heuristic layout suggestion — brittle, recipes solve discovery
- Mobile optimization — internal desktop tool, employees use Confluence on desktop
- External CSS frameworks in block output — must be standalone inline-style HTML for Confluence HTML macro
- Database — JSON files in repo are sufficient for V1
- User accounts / analytics — internal tool, no tracking needed in V1

## Context

- **Current state:** Employees use default Confluence formatting. Pages look inconsistent and unprofessional. No self-serve way to get polished layouts.
- **Page types built most often:** Process docs (how-tos, guides), project pages (initiatives, status, release notes), announcements (company/team news).
- **Confluence HTML macro:** Blocks must be a single HTML snippet pasted into the HTML macro. Inline styles only, no scripts, no external assets. Some CSS features break in Confluence — blocks must be tested.
- **Existing work:** User has some hand-crafted HTML blocks to use as starting templates. Remaining blocks designed from scratch.
- **Brand:** EXANTE brand reference compiled in `.planning/BRAND.md`. Primary green `#085431`, teal accent `#0b7d5f`, navy `#1c3f5e`. Inter font. See BRAND.md for full token recommendations.
- **Block design quality bar:** Blocks must look like they were designed by a senior Figma designer — not boring corporate templates. Subtle gradients, custom-styled elements, thoughtful details, strong visual craft. The existing example blocks in `data/blocks/examples/` set the quality standard.
- **AI edit workflow:** Colleagues already use ChatGPT/Claude for text editing. The copy prompt feature protects HTML structure by instructing AI to only edit text within slot markers.

## Constraints

- **No paid AI APIs**: App must be fully deterministic — no token costs, no API keys
- **Confluence compatibility**: Block HTML must work inside Confluence HTML macro — inline styles only, no `<script>`, no external `<link>`, no external images
- **Standalone blocks**: Each block is self-contained with its own CSS variable definitions (no shared stylesheet dependency)
- **Tech stack**: Vite + React + TypeScript + Tailwind CSS (app UI only; blocks use inline styles)
- **Data storage**: JSON metadata + raw HTML strings in repo — no database
- **Deployment**: GitHub repo → imported to cloud development environment for build/deploy

## Key Decisions

| Decision | Rationale | Outcome |
|----------|-----------|---------|
| Vite + React over Next.js | Static gallery app needs no SSR, no API routes — Vite is lighter and faster | — Pending |
| Raw HTML + metadata over JSON render pipeline | Blocks are HTML — storing them directly is simpler to author, debug, and test in Confluence | — Pending |
| 10-12 blocks over 20+ | Quality over quantity — nail the core set, expand after real usage feedback | — Pending |
| Cut recommender from V1 | Heuristic text analysis is brittle — recipes already solve "which blocks do I need?" | — Pending |
| Recipes as V1 must-have | Non-technical users need guidance on combining blocks for common page types | — Pending |

---
*Last updated: 2026-02-19 after initialization*
