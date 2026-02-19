# Project State

## Project Reference

See: .planning/PROJECT.md (updated 2026-02-19)

**Core value:** Non-technical employees can build professional-looking Confluence pages in minutes — without design skills, without asking anyone for help, and without breaking anything.
**Current focus:** Phase 1 — Foundation

## Current Position

Phase: 1 of 6 (Foundation)
Plan: 3 of 4 in current phase
Status: In progress
Last activity: 2026-02-19 — Plan 01-03 complete: 3 blocks tokenized with CSS var() system (card-v3, footer, steps)

Progress: [███░░░░░░░] 12%

## Performance Metrics

**Velocity:**
- Total plans completed: 3
- Average duration: 4 min
- Total execution time: 0.22 hours

**By Phase:**

| Phase | Plans | Total | Avg/Plan |
|-------|-------|-------|----------|
| 01-foundation | 3/4 | 13 min | 4 min |

**Recent Trend:**
- Last 5 plans: 01-01 (8 min), 01-02 (2 min), 01-03 (3 min)
- Trend: -

*Updated after each plan completion*

## Accumulated Context

### Decisions

Decisions are logged in PROJECT.md Key Decisions table.
Recent decisions affecting current work:

- Vite + React over Next.js (static SPA, no SSR needed)
- Raw HTML + metadata over JSON render pipeline (simpler authoring and debugging)
- iframe srcdoc isolation is mandatory from day one (style bleed is structural — wrong from the start means reworking all preview components)
- CSS var() must be resolved to static values at copy time (Confluence sanitizer strips var() in inline styles)
- [01-01] Tailwind CSS v3 (not v4) — plan specifies tailwind.config.js pattern; v4 has CSS-first config incompatible
- [01-01] import.meta.glob uses query: '?raw' with import: 'default' and eager: true (Vite 5 current API, not deprecated as: 'raw')
- [01-01] Two-layer token architecture: SHARED_TOKENS merged with theme.tokens at render/copy time
- [01-02] sandbox="allow-same-origin" only on BlockPreview iframe — no allow-scripts, blocks never execute JS
- [01-02] Missing token warning strategy: console.warn + preserve original var() to keep output visible while flagging authoring errors
- [01-02] Copy handler builds HTML synchronously before async copyToClipboard() — required for clipboard API gesture timing
- [Phase 01-03]: Token definitions on outermost wrapper div as inline CSS custom properties — keeps blocks self-contained for iframe srcdoc isolation
- [Phase 01-03]: font-size, font-weight, margin-bottom, and emphasis colors stay hardcoded in blocks — fixed design decisions not part of the theme token system

### Pending Todos

None yet.

### Blockers/Concerns

- **Phase 1 (Critical):** Confluence HTML macro behavior must be validated against the actual EXANTE Confluence Cloud tenant — CSS var() stripping, HTML comment preservation, and CSS property safe subset all need live instance testing before building on top of them
- **Phase 1 (Critical):** HTML comment slot markers (`<!-- slot:name -->`) may be stripped by Confluence sanitizer — validate before building the full slot system in Phase 3; fallback is `data-slot` attributes
- **Stack:** All library versions (shadcn/ui, sonner, DOMPurify, fuse.js, Vitest) are marked [VERIFY] — confirm against npm before installing

## Session Continuity

Last session: 2026-02-19
Stopped at: Completed 01-03-PLAN.md — 3 blocks tokenized with CSS var() system (card-v3-technology-team, footer-two-column-cards, how-it-works-steps)
Resume file: None
