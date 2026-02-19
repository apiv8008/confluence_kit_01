# Project Research Summary

**Project:** Confluence Kit — Internal HTML Block Gallery
**Domain:** Static HTML block gallery / internal developer tool for non-technical Confluence users
**Researched:** 2026-02-19
**Confidence:** MEDIUM-HIGH (strong architectural signal; Confluence HTML macro behavior needs live validation)

## Executive Summary

Confluence Kit is a read-only internal tool — a curated gallery of pre-built, brand-compliant HTML blocks that EXANTE employees can preview, understand, and copy directly into Confluence HTML macros. The product sits at the intersection of component library browsers (Storybook), email template builders (Stripo/BeeFree), and snippet managers (Raycast). The recommended implementation is a fully static Vite + React + TypeScript SPA with no server, no database, and no authentication: block HTML lives as `.html` files in the repo, imported at build time via Vite's `?raw` mechanism, with metadata in paired `.json` files. The app is a read-only browser — no editing, no accounts, no WYSIWYG.

The key architectural decision is iframe isolation for HTML preview. Block HTML must never touch the React app's DOM directly — sandboxed `<iframe srcdoc>` rendering is mandatory from day one to prevent style bleed and match Confluence's own sandboxed rendering. The copy mechanism resolves CSS variable tokens to their static computed values before writing to clipboard, because Confluence's HTML sanitizer strips `var()` references in inline styles. This token resolution strategy — variables in the gallery preview, resolved static values in the clipboard output — is the most important cross-cutting technical constraint in the project.

The highest risk area is Confluence HTML macro compatibility. Certain CSS properties (`position: fixed`, `animation`, `box-shadow`, external fonts, `filter`) are stripped by Confluence's sanitizer, and the behavior differs between Cloud and Server instances. No block should be considered ship-ready until it has been tested in an actual Confluence HTML macro. This Confluence validation step must be built into the block authoring process from the first block, not treated as a QA step at the end. The second significant risk is HTML comment stripping: the slot marker system for AI prompt editing (`<!-- slot:name -->`) may not survive Confluence's sanitizer — this must be validated on a live instance before the slot system is implemented.

## Key Findings

### Recommended Stack

The core stack (Vite, React 18, TypeScript 5, Tailwind CSS 3) is already decided. Supporting libraries should be kept lean. shadcn/ui is the clear choice for UI primitives — it copies components into the project (no runtime dependency, full ownership) and ships exactly the components needed: Drawer, Dialog, Command palette, Tooltip. Sonner handles toast notifications (shadcn/ui's own recommendation). The native Clipboard API handles copy operations with no library. Fuse.js handles fuzzy search over the small block dataset. All versions carry a [VERIFY] flag as external research tools were unavailable — confirm against npm before committing to package.json.

**Core technologies:**
- shadcn/ui (via CLI): UI component system — Radix-based, Tailwind-aligned, full ownership, ships Drawer + Command
- sonner ~1.x: Toast notifications — shadcn/ui recommended, tiny bundle, zero config
- DOMPurify ~3.x: HTML sanitization — industry standard used by Atlassian itself
- fuse.js ~7.x: Client-side fuzzy search — correct scale for 10-100 blocks, minimal config
- sandboxed iframe (native): Block HTML preview — no library, complete style isolation
- Native Clipboard API: Copy to clipboard — no wrapper library needed for a modern internal tool
- Vitest: Testing — native to Vite ecosystem, needed for sanitization and clipboard utility tests
- React Router v6 (optional): Routing — only if gallery and recipes are on distinct routes; skip if tabs suffice

**What NOT to install:** react-hot-toast, clipboard/copy-to-clipboard wrappers, sanitize-html, framer-motion, react-query, zustand, styled-components. See STACK.md for full exclusion rationale.

### Expected Features

The feature set is well-understood from established reference categories. The critical path runs: design tokens -> block authoring -> JSON metadata schema -> gallery catalog -> detail drawer -> copy actions -> recipes.

**Must have (table stakes):**
- Rendered live preview in gallery grid — users must see before they copy
- Block detail drawer — larger preview, usage notes, copy actions grouped together
- 1-click copy of Confluence-ready HTML — the core job; must produce HTML pasteable directly into a Confluence HTML macro with zero modification
- Copy AI edit prompt — primary differentiator; no other gallery tool bridges this workflow
- Search + category filtering — users think "I need a callout" and type it
- Usage notes per block — non-technical users need guidance, not just code
- Copy feedback (button state + toast) — silent clipboard writes cause re-clicks and paste errors

**Should have (differentiators):**
- Slot-marker system with placeholder copy (`{{TOKEN}}` variant) — bridges AI workflow and manual editing
- Recipes (3 page types minimum: announcements, process docs, project pages) — solves "which blocks for this page type?" with no equivalent elsewhere
- EXANTE brand tokens embedded — brand consistency for free; distinguishes this from generic templates
- "Best for" metadata per block — "Use for announcements, not technical documentation"

**Defer to v2+:**
- Copy with slot placeholders (users can edit raw HTML directly in V1)
- Recipe block-combination visual preview (stacked multi-block preview) — high value, high complexity; recipes work as ordered block lists in V1
- URL-encoded filter state for bookmarking
- IntersectionObserver lazy rendering for iframe thumbnails (only needed at 50+ blocks)

**Hard no (anti-features):**
- Drag-and-drop block editor, Confluence API integration, AI-powered generation, block variant configurator, user accounts, analytics, external CSS frameworks in block output

### Architecture Approach

The architecture is a flat 7-layer SPA: data files -> data access hooks -> gallery UI -> block preview (iframe) -> block drawer + copy actions -> recipes -> app shell. No server, no global state store, no build-time screenshot pipeline. Block HTML files imported as raw strings via Vite `?raw`, paired with JSON metadata; `import.meta.glob` auto-discovers all blocks so adding a file adds a block. Filter/search/sort state lives in `GalleryPage` only — not in a global store. Recipe data references blocks by slug, not by duplicating HTML, so block updates propagate automatically.

**Major components:**
1. Data layer (`data/blocks/*.html + *.json`, `data/recipes/*.json`, `data/tokens.json`) — single source of truth for all block HTML, metadata, and design tokens
2. `BlockPreview` (iframe srcdoc) — shared isolation component used in gallery cards, drawer, and recipe entries; the most technically risky component, must be built and validated first
3. `GalleryPage` + `BlockGrid` + `BlockCard` — catalog browser with filter/search/sort, scaled iframe thumbnails via CSS `transform: scale()`
4. `BlockDrawer` + `CopyActions` — slide-in detail panel with three copy variants (raw HTML, placeholder HTML, AI prompt) built on `useClipboard` hook
5. `RecipesPage` + `RecipeDetail` — page-type recipes as ordered slug-referenced block lists with per-block mini previews and copy actions
6. `lib/` utilities — `clipboard.ts` (copy variant builder), `slot-utils.ts` (slot parsing + placeholder replacement), `html-utils.ts` (iframe wrapping + token injection)

### Critical Pitfalls

1. **CSS `var()` references stripped in Confluence inline styles** — Resolve all CSS variables to static computed values at copy time. The token variable system serves the gallery preview only; clipboard output must have resolved hex/px values. Validate on a live Confluence instance with the first block before building all others.

2. **Confluence CSS property sanitization** — Restrict all block CSS to a documented safe subset (flex, grid, padding, margin, border, border-radius, background-color, color, font-size, font-weight, line-height, text-align, width, max-width, gap, align-items, justify-content). Never use animation, transition, position:fixed/sticky, box-shadow, filter, clip-path, z-index, external fonts. Define this safe subset in a BLOCK_AUTHORING_GUIDE before any block is written.

3. **Style bleed from block HTML into app UI** — Render ALL block HTML in sandboxed `<iframe srcdoc sandbox="allow-same-origin">`. Never use `dangerouslySetInnerHTML` for block preview. This is a structural decision — wrong from the start means reworking all preview components.

4. **Clipboard API silent failure** — Always call `navigator.clipboard.writeText()` directly in the click handler (never after an `await`). Implement `execCommand('copy')` fallback for HTTP dev environment. Always show explicit visual success feedback.

5. **HTML comment slot markers stripped by Confluence** — Test comment preservation in a live Confluence instance BEFORE building the slot/AI-prompt system. If comments are stripped, fall back to `data-slot="name"` attributes on text-containing elements. Do not build the full slot system without first validating the marker mechanism.

## Implications for Roadmap

Based on the feature dependency graph and pitfall phase warnings, the build must follow a strict dependency order. The architecture file provides a 7-phase build sequence that directly maps to roadmap phases.

### Phase 1: Foundation — Tokens, Block Data Pipeline, Preview Isolation

**Rationale:** Everything else depends on this. Block HTML rendering in isolation (iframe) and the token/copy strategy must be proven before building any UI on top. The three most critical pitfalls (CSS var() stripping, CSS sanitization, style bleed) are all resolved here. A mistake here requires reworking all subsequent phases.

**Delivers:** Working `BlockPreview` component (iframe srcdoc), token vocabulary definition, data pipeline (`import.meta.glob` assembling HTML + JSON per block), `useBlockData()` hook returning typed block objects, 2-3 placeholder blocks validated in a live Confluence HTML macro, `lib/clipboard.ts` with token resolution and `execCommand` fallback, `tokens.json` canonical vocabulary.

**Addresses:** Table stakes prerequisites (correct HTML output, working copy); EXANTE brand tokens embedded

**Avoids:** Pitfalls 1 (CSS var()), 2 (CSS sanitization), 3 (style bleed), 4 (clipboard failure), 9 (HTML in JSON), 12 (hardcoded colors)

**Research flag:** NEEDS LIVE CONFLUENCE VALIDATION — this phase cannot be completed without testing against an actual Confluence Cloud tenant.

### Phase 2: App Shell + Gallery Catalog

**Rationale:** With a working data pipeline and preview component, the browsable gallery is a direct assembly task using established patterns (CSS grid, filter/search with Fuse.js, useMemo derived state). No unknowns.

**Delivers:** `App.tsx` with React Router (two routes: `/` and `/recipes`), `AppShell` navigation, `GalleryPage` with `BlockGrid` + `BlockCard` (scaled iframe thumbnails), `FilterPanel` (category multi-select), `SearchBar` (fuse.js fuzzy), `SortControl`.

**Uses:** shadcn/ui components (Badge, Button, Tooltip), fuse.js, Tailwind CSS, React built-in state + useMemo

**Implements:** Gallery UI layer + data access hooks (useFilter, useSearch, useSort)

**Avoids:** Pitfall 7 (preview width constrained to 760px Confluence realistic minimum), Pitfall 11 (Tailwind class bleed — structurally avoided by iframe)

**Research flag:** Standard patterns — skip research-phase.

### Phase 3: Block Authoring — All 10-12 Blocks

**Rationale:** Block content is the product. The app is only as good as the blocks in it. Block authoring must happen after the pipeline is proven (Phase 1) and before the drawer (Phase 3 copy actions depend on finalized HTML). Each block must pass Confluence validation before merge.

**Delivers:** 10-12 production-ready blocks (HTML + JSON metadata + usage notes), each individually validated in a live Confluence HTML macro. BLOCK_AUTHORING_GUIDE.md documenting the safe CSS subset and token vocabulary.

**Addresses:** Table stakes (correct HTML output), EXANTE brand tokens embedded, "best for" metadata, slot markers (if validated in Phase 1)

**Avoids:** Pitfall 2 (CSS safe subset enforced), Pitfall 6 (token vocabulary enforced), Pitfall 7 (max-width: 100% on all blocks)

**Research flag:** Confluence validation required for each block. This is the highest-effort phase by volume. Consider a parallel track: UI dev and block authoring can run concurrently with Phase 2 app shell work.

### Phase 4: Block Drawer + Copy Actions

**Rationale:** The core user workflow — browse, click, preview in detail, copy. Depends on finalized blocks (Phase 3) and the working preview component (Phase 1). The three copy variants (raw HTML, placeholder, AI prompt) are the primary differentiators.

**Delivers:** `BlockDrawer` slide-in panel, `PreviewControls` (viewport width selector), `CopyActions` (three copy buttons with sonner toast feedback), `UsageNotes`, `SlotExplorer` (slot marker listing), `useClipboard` hook, `lib/slot-utils.ts`.

**Uses:** shadcn/ui Drawer (vaul-based), sonner, Native Clipboard API, cmdk

**Implements:** Block drawer layer + copy variant logic

**Avoids:** Pitfall 4 (clipboard fallback in place), Pitfall 5 (slot system only built if Phase 1 validated comments or data-attributes), Pitfall 10 (AI prompt delimited with `===BEGIN HTML===` / `===END HTML===`)

**Research flag:** Standard patterns for drawer and clipboard — skip research-phase. AI prompt template construction is low-complexity static string building.

### Phase 5: Recipes

**Rationale:** Recipes depend on finalized blocks (Phase 3) and the copy mechanism (Phase 4). They reference blocks by slug and reuse `BlockPreview` — no new architectural patterns. V1 recipes are ordered block lists with per-block mini previews and copy buttons; full stacked recipe preview is deferred.

**Delivers:** `RecipesPage`, `RecipeCard`, `RecipeDetail`, `RecipeBlockList`, `RecipeBlockEntry`, 3 recipe JSON definitions (announcement, process doc, project page), `useRecipeData()` hook.

**Implements:** Recipes layer (slug-based references, no HTML duplication)

**Avoids:** Pitfall 13 (test clipboard at recipe-size combined HTML strings)

**Research flag:** Standard patterns — skip research-phase.

### Phase 6: Polish + Non-Technical User Onboarding

**Rationale:** The copy workflow is useless if non-technical users can't find the Confluence HTML macro. Inline guidance at the copy confirmation step is essential before the first real user. Also covers empty states, error states, keyboard accessibility, and visual polish.

**Delivers:** Inline "How to paste in Confluence" step-by-step at copy confirmation, empty states (no search results, empty category), iframe loading skeleton, keyboard accessibility (Escape closes drawer, focus trap), copy button "Copied!" state transitions, final visual QA pass.

**Addresses:** Pitfall 8 (users don't know what an HTML macro is), table stakes copy feedback

**Research flag:** Standard patterns — skip research-phase.

### Phase Ordering Rationale

- Phase 1 cannot be skipped or deferred: style isolation and Confluence compatibility are structural decisions that cascade through all subsequent work
- Phases 2 and 3 can run in parallel: UI development (Phase 2) and block authoring (Phase 3) have no mutual dependency once the data pipeline is proven
- Phase 4 (drawer + copy) requires Phase 3 complete: copy actions must operate on production-quality HTML, not placeholder content
- Phase 5 (recipes) requires Phase 3 complete: recipe block references must resolve to real blocks
- Phase 6 can begin during Phase 4-5: polish and onboarding work can be threaded in without blocking functional work

### Research Flags

Phases needing deeper research or live validation:

- **Phase 1:** Confluence HTML macro CSS variable stripping, HTML comment preservation, CSS property safe subset — all require testing against the specific EXANTE Confluence Cloud tenant. No amount of documentation reading substitutes for live instance testing.
- **Phase 3:** Each block requires individual Confluence validation before being considered done. This is an ongoing validation process, not a one-time research step.

Phases with standard patterns (skip `/gsd:research-phase`):

- **Phase 2:** CSS grid gallery, fuse.js search, useMemo filter — textbook React patterns
- **Phase 4:** shadcn/ui Drawer, sonner toasts, Clipboard API — well-documented, shadcn/ui provides reference implementations
- **Phase 5:** Slug-based data references, recipe detail views — standard data modeling pattern
- **Phase 6:** Empty states, focus traps, keyboard nav — standard accessibility patterns

## Confidence Assessment

| Area | Confidence | Notes |
|------|------------|-------|
| Stack | MEDIUM | Core decisions are sound; all library versions tagged [VERIFY] because external research tools were unavailable. Confirm against npm before installing. |
| Features | HIGH | Well-established domain (component galleries, email builders, snippet managers); feature list derived from stable, mature UX patterns. Anti-features are clearly reasoned from project constraints. |
| Architecture | HIGH | iframe srcdoc isolation, Vite `?raw` imports, `import.meta.glob`, slug-based recipes — all well-documented, stable patterns used in production tools (Storybook, CodeSandbox). |
| Pitfalls | MEDIUM | Confluence HTML macro sanitization behavior is documented but known to vary between Cloud and Server versions and across Confluence releases. CSS property stripping list needs live instance validation. HTML comment stripping is assumed from general sanitizer behavior but not confirmed against EXANTE's specific tenant. |

**Overall confidence:** MEDIUM-HIGH

### Gaps to Address

- **Confluence CSS variable behavior (Critical):** Must test `var()` in inline styles on a live EXANTE Confluence HTML macro before committing to the token resolution strategy in Phase 1. If resolved automatically, the complexity of the copy function drops significantly.
- **HTML comment preservation (Critical):** Must test before building the slot/AI-prompt system in Phase 4. If comments are stripped, switch to `data-slot` attributes and adjust the AI prompt template accordingly.
- **CSS property safe subset (Critical):** The list of stripped properties in PITFALLS.md is based on community reports and documentation through 2024. Validate against the specific Confluence Cloud version at EXANTE — some properties listed as stripped may work, others not listed may be stripped.
- **Library versions (Moderate):** All versions in STACK.md are [VERIFY] tagged. Confirm shadcn/ui CLI current version, sonner version, DOMPurify v3, fuse.js v7, Vitest current version against npm before scaffolding.
- **React Router vs. tabs (Low):** If Recipes is a tab on the gallery page (not a distinct route), React Router is unnecessary complexity. Decide at Phase 2 start based on final UX direction.
- **iframe thumbnail performance at V1 scale (Low):** 10-12 simultaneous iframes should be fine; validate during Phase 2 that scaled iframe thumbnails don't cause unacceptable paint overhead on target machines.

## Sources

### Primary (HIGH confidence)
- MDN Web Docs: `navigator.clipboard` API, Permissions API, secure contexts — clipboard behavior and HTTPS requirements
- MDN Web Docs: `<iframe>` `srcdoc` and `sandbox` attributes — preview isolation pattern
- Vite official docs: `?raw` asset imports, `import.meta.glob` — block data pipeline pattern
- CSS Cascade W3C specification: `var()` resolution in inline styles — theoretical basis for the Confluence CSS variable pitfall

### Secondary (MEDIUM confidence)
- Atlassian Confluence HTML macro documentation (2024): CSS/HTML sanitization behavior, inline style support — Confluence compatibility constraints
- Atlassian Community forums (multiple threads through 2024): Community-confirmed list of stripped CSS properties in Confluence HTML macro
- shadcn/ui documentation (training data through January 2025): Component list, sonner recommendation, CLI-based installation model
- Storybook, CodeSandbox, Bit.dev architecture patterns: iframe isolation for component preview — cross-validated pattern

### Tertiary (LOW confidence, needs validation)
- HTML comment stripping in Confluence: Inferred from general sanitizer behavior and partial community reports; not confirmed against EXANTE Confluence Cloud tenant — validate before Phase 4
- Specific library versions (sonner, fuse.js, Radix, vaul, cmdk): Training data through January 2025; treat all as unverified until confirmed against npm

---
*Research completed: 2026-02-19*
*Ready for roadmap: yes*
