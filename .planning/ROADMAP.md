# Roadmap: Confluence Kit

## Overview

Six phases that build the Confluence Kit from the ground up. Phase 1 establishes the technical foundations that everything else depends on — iframe isolation, token system, clipboard pipeline, and live Confluence validation. Phase 2 assembles the browsable gallery using those foundations. Phase 3 authors all production blocks (can run in parallel with Phase 2 once the Phase 1 data pipeline is proven). Phase 4 builds the block detail drawer with all three copy actions — the core user workflow. Phase 5 adds curated recipes for common page types. Phase 6 applies polish and inline onboarding so non-technical users can succeed without guidance.

## Phases

**Phase Numbering:**
- Integer phases (1, 2, 3): Planned milestone work
- Decimal phases (2.1, 2.2): Urgent insertions (marked with INSERTED)

Decimal phases appear between their surrounding integers in numeric order.

- [ ] **Phase 1: Foundation** - Iframe isolation, token system, clipboard pipeline, and Confluence validation proven with placeholder blocks
- [ ] **Phase 2: Gallery** - Browsable block gallery with category filter, sort, and scaled iframe thumbnails
- [ ] **Phase 3: Block Authoring** - All 10-12 production blocks authored, slot-marked, and Confluence-validated
- [ ] **Phase 4: Block Drawer + Copy Actions** - Slide-in drawer with full preview and all three copy variants
- [ ] **Phase 5: Recipes** - Curated block combinations for Announcement, Process Doc, and Project Page types
- [ ] **Phase 6: Polish + Onboarding** - Empty states, loading skeletons, keyboard nav, inline paste guidance

## Phase Details

### Phase 1: Foundation
**Goal**: The technical core is proven — block HTML renders in isolation, the token system works, the clipboard produces Confluence-compatible output, and 5 production-quality placeholder blocks validate the full pipeline end-to-end
**Depends on**: Nothing (first phase)
**Requirements**: FOUN-01, FOUN-02, FOUN-03, FOUN-04, FOUN-05
**Success Criteria** (what must be TRUE):
  1. A block's HTML renders inside a sandboxed iframe without any of its styles leaking into the app UI
  2. CSS variable tokens (brand colors, spacing, typography) defined in the block wrapper apply correctly inside the iframe preview
  3. Copying a block produces HTML with all `var()` references resolved to static hex/px values that can be pasted into a Confluence HTML macro without errors
  4. Adding a new `.html` + `.json` file pair to the blocks directory automatically makes that block discoverable by the data pipeline (no manual registration)
  5. The safe CSS subset is documented and a placeholder block validates that blocked properties (animation, box-shadow, position:fixed, filter, external fonts) are absent
**Plans:** 4 plans

Plans:
- [ ] 01-01-PLAN.md — Scaffold project, TypeScript types, token system, data pipeline, CSS safety docs
- [ ] 01-02-PLAN.md — iframe BlockPreview component, clipboard copy pipeline with var() resolution
- [ ] 01-03-PLAN.md — Refactor 3 existing blocks (Card V3, Footer, Steps) with CSS variable tokens
- [ ] 01-04-PLAN.md — Create 2 new blocks (Callout, CTA Banner), integration validation, visual checkpoint

### Phase 2: Gallery
**Goal**: Employees can browse all available blocks in a grid, see live rendered thumbnails, filter by category, and sort — giving them enough information to decide which block to explore further
**Depends on**: Phase 1
**Requirements**: GALL-01, GALL-02, GALL-03, GALL-04
**Success Criteria** (what must be TRUE):
  1. User sees all blocks displayed as a grid of cards, each showing a live rendered thumbnail of the actual block HTML
  2. User can select one or more categories (Cards, Callouts, CTAs, Split Panels, Headers, Footers, Steps/Lists, Dividers) and the grid updates to show only matching blocks
  3. User can sort the grid alphabetically or by newest and the grid reorders immediately
  4. Each block card displays the block name, its category badge, and a "best for" usage hint without opening the drawer
**Plans**: TBD

### Phase 3: Block Authoring
**Goal**: All 10-12 production-quality blocks exist in the repo — each with inline styles, token variables, slot markers, JSON metadata, and a confirmed pass in a live Confluence HTML macro
**Depends on**: Phase 1
**Requirements**: BLOK-01, BLOK-02, BLOK-03, BLOK-04, BLOK-05
**Success Criteria** (what must be TRUE):
  1. At least 10 distinct blocks exist covering all specified types: cards, callouts, CTAs, split panels, headers/hero, footers, steps/numbered lists, FAQ stacked Q&A, dividers/section titles
  2. Every block uses only inline styles with CSS variable tokens in a wrapper div — no class-based styles, no external stylesheets
  3. Every block contains HTML comment slot markers (`<!-- slot:name -->...<!-- /slot:name -->`) on all user-editable text regions
  4. Every block has a paired JSON metadata file with name, slug, category, description, best-for hint, and keywords
  5. Every block has been copy-pasted into a live Confluence HTML macro and renders correctly without sanitization errors
**Plans**: TBD

### Phase 4: Block Drawer + Copy Actions
**Goal**: The complete core user workflow is functional — user clicks a block, sees a full-size live preview with usage guidance, and can copy Confluence-ready HTML, placeholder HTML with token markers, or an AI edit prompt with a single click
**Depends on**: Phase 2, Phase 3
**Requirements**: DETL-01, DETL-02, DETL-03, COPY-01, COPY-02, COPY-03, COPY-04, COPY-05
**Success Criteria** (what must be TRUE):
  1. Clicking a block card opens a slide-in drawer showing a full-size live preview of the block HTML
  2. The drawer shows usage notes explaining where the block works best and any known Confluence caveats
  3. All three copy actions are grouped together in the drawer with clear labels distinguishing their purpose
  4. Clicking "Copy HTML" writes Confluence-ready HTML (resolved CSS variables, no scripts, no external assets) to the clipboard
  5. Clicking "Copy with placeholders" writes HTML with `{{TOKEN}}` markers replacing slot text, ready for manual editing
  6. Clicking "Copy AI prompt" writes a structured prompt that instructs ChatGPT/Claude to replace only text inside slot markers without touching HTML or styles
  7. Each copy action shows a button state change and toast notification confirming the copy succeeded
  8. After any copy action, an inline step-by-step guide appears explaining how to paste the HTML into a Confluence HTML macro
**Plans**: TBD

### Phase 5: Recipes
**Goal**: Non-technical users who don't know which blocks to choose for a specific page type can follow curated recipe guides that recommend the right blocks in the right order, with copy actions for each block
**Depends on**: Phase 3, Phase 4
**Requirements**: RECP-01, RECP-02, RECP-03, RECP-04
**Success Criteria** (what must be TRUE):
  1. User can browse at least 3 recipes for common page types: Announcement, Process Doc, and Project Page
  2. Each recipe shows an ordered list of recommended blocks with a mini preview of each block's rendered HTML
  3. User can copy the Confluence-ready HTML for any individual block from within the recipe view
  4. User can copy all blocks in a recipe as a single concatenated HTML string with section comments separating each block
**Plans**: TBD

### Phase 6: Polish + Onboarding
**Goal**: The app feels like a premium internal tool with no rough edges — empty states are handled, previews load gracefully, keyboard navigation works, and non-technical users have enough inline guidance to succeed without any external help
**Depends on**: Phase 4, Phase 5
**Requirements**: POLS-01, POLS-02, POLS-03, POLS-04
**Success Criteria** (what must be TRUE):
  1. The app UI has consistent typography, spacing, hierarchy, and refined borders — it does not look like default scaffolding
  2. Searching or filtering to a zero-result state shows a clear empty state message rather than a blank grid
  3. Iframe block previews show a loading skeleton while the HTML is rendering, with no layout shift
  4. Pressing Escape closes the block drawer and focus returns to the previously focused block card
**Plans**: TBD

## Progress

**Execution Order:**
Phases execute in numeric order: 1 → 2 → 3 → 4 → 5 → 6
Note: Phase 2 and Phase 3 can run in parallel once Phase 1 is complete.

| Phase | Plans Complete | Status | Completed |
|-------|----------------|--------|-----------|
| 1. Foundation | 0/4 | Planning complete | - |
| 2. Gallery | 0/? | Not started | - |
| 3. Block Authoring | 0/? | Not started | - |
| 4. Block Drawer + Copy Actions | 0/? | Not started | - |
| 5. Recipes | 0/? | Not started | - |
| 6. Polish + Onboarding | 0/? | Not started | - |
