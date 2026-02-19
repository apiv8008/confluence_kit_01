---
phase: 01-foundation
plan: 02
subsystem: ui
tags: [react, typescript, iframe, clipboard, css-variables, token-resolution]

# Dependency graph
requires:
  - phase: 01-01
    provides: "SHARED_TOKENS, THEMES, TokenMap type, Block type, loadBlocks() pipeline from Plan 01"
provides:
  - "src/lib/html-utils.ts: buildTokenCss() and wrapForPreview() functions"
  - "src/components/preview/BlockPreview.tsx: sandboxed iframe component with autoHeight and thumbnail scale support"
  - "src/lib/clipboard.ts: resolveTokensToStatic(), buildConfluenceHtml(), copyToClipboard() pipeline"
  - "src/App.tsx: full dev test harness with theme switcher, per-block preview, and copy buttons"
affects: [01-03, 01-04, all subsequent phases using BlockPreview or copy pipeline]

# Tech tracking
tech-stack:
  added: []
  patterns:
    - "iframe srcdoc isolation: block HTML wrapped in complete HTML document via wrapForPreview(), rendered with sandbox='allow-same-origin'"
    - "CSS token injection into iframe: :root custom properties merged from SHARED_TOKENS + theme.tokens via buildTokenCss()"
    - "var() resolution at copy time: regex replacement converts all var(--token) to static hex/px/rgba values"
    - "autoHeight iframe: onLoad listener reads scrollHeight + 32px buffer, sets iframe height dynamically"
    - "thumbnail scale: CSS transform scale() + overflow:hidden container with expanded iframe width"
    - "srcdoc memoization: useMemo on [html, themeTokens] to avoid re-renders on unrelated parent updates"

key-files:
  created:
    - "src/lib/html-utils.ts"
    - "src/components/preview/BlockPreview.tsx"
    - "src/lib/clipboard.ts"
  modified:
    - "src/App.tsx"

key-decisions:
  - "sandbox='allow-same-origin' only — no allow-scripts to prevent block JS execution"
  - "Token warning strategy: console.warn on missing tokens and preserve original var() (don't silently break output)"
  - "Clipboard fallback via execCommand textarea — ensures copy works on HTTP dev server when navigator.clipboard unavailable"
  - "Copy handler builds HTML synchronously then calls copyToClipboard() async — matches plan's sync-first requirement for clipboard API timing"

patterns-established:
  - "Pattern: All block previews use BlockPreview with wrapForPreview() — never render block HTML directly in React"
  - "Pattern: Copy pipeline always resolves var() to static values via buildConfluenceHtml() before clipboard write"
  - "Pattern: Theme switching passes THEMES[id].tokens to BlockPreview.themeTokens — both preview and copy use same token merge logic"

requirements-completed: [FOUN-01, FOUN-03]

# Metrics
duration: 2min
completed: 2026-02-19
---

# Phase 01 Plan 02: iframe Preview and Clipboard Pipeline Summary

**Sandboxed iframe block preview with CSS token injection and var()-to-static clipboard resolution pipeline for Confluence-safe HTML output**

## Performance

- **Duration:** 2 min
- **Started:** 2026-02-19T01:18:48Z
- **Completed:** 2026-02-19T01:21:03Z
- **Tasks:** 2
- **Files modified:** 4 (3 created, 1 updated)

## Accomplishments

- BlockPreview renders arbitrary HTML in a sandboxed iframe — no scripts allowed, styles cannot leak to app UI
- SHARED_TOKENS merged with theme.tokens inject as :root CSS custom properties via wrapForPreview(), making all block var() references resolve in preview
- resolveTokensToStatic() uses regex to find and replace every var(--token) reference with static hex/px/rgba values before clipboard write
- buildConfluenceHtml() provides the single entry-point for copy: merge tokens, resolve var(), ready for Confluence paste
- Full dev test harness in App.tsx: theme switcher, per-block BlockPreview with autoHeight, "Copy HTML" button with "Copied!" feedback

## Task Commits

Each task was committed atomically:

1. **Task 1: Build html-utils and BlockPreview iframe component** - `3fd83d5` (feat)
2. **Task 2: Build clipboard copy pipeline with var() resolution** - `464ffc2` (feat)

## Files Created/Modified

- `src/lib/html-utils.ts` — buildTokenCss() and wrapForPreview(): token merging + iframe document generation
- `src/components/preview/BlockPreview.tsx` — sandboxed iframe with autoHeight (scrollHeight + 32px) and thumbnail scale modes; srcdoc memoized
- `src/lib/clipboard.ts` — resolveTokensToStatic(), buildConfluenceHtml(), copyToClipboard() with navigator.clipboard + execCommand fallback
- `src/App.tsx` — dev harness: loadBlocks(), theme switcher select, per-block preview and copy buttons, empty-state message

## Decisions Made

- **sandbox="allow-same-origin" only:** No allow-scripts — blocks must never execute JavaScript per plan specification.
- **Missing token warning:** console.warn + preserve original var() rather than silent replacement or throw. Keeps output visible while flagging authoring errors.
- **execCommand fallback:** Clipboard API requires HTTPS. During local `npm run dev` on HTTP, the execCommand textarea path ensures copy works without setup.
- **Sync HTML build in click handler:** resolvedHtml is built before calling copyToClipboard() (which is async) — required because clipboard write must be triggered synchronously from user gesture in some browsers.

## Deviations from Plan

None - plan executed exactly as written.

## Issues Encountered

None — TypeScript compilation and Vite production build both passed on first attempt with zero errors.

## User Setup Required

None - no external service configuration required.

## Next Phase Readiness

- BlockPreview is ready for use in Plans 03-04 when actual blocks are added to src/data/blocks/
- Copy pipeline is complete — Plans 03-04 only need to provide block.html content
- App.tsx dev harness will auto-populate once block folders are created
- No blockers for subsequent plans

---
*Phase: 01-foundation*
*Completed: 2026-02-19*
