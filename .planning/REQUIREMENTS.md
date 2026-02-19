# Requirements: Confluence Kit

**Defined:** 2026-02-19
**Core Value:** Non-technical employees can build professional-looking Confluence pages in minutes — without design skills, without asking anyone for help, and without breaking anything.

## v1 Requirements

Requirements for initial release. Each maps to roadmap phases.

### Foundation

- [x] **FOUN-01**: Block HTML renders in isolated iframe preview without affecting app UI styles
- [x] **FOUN-02**: CSS variable token system defines brand colors, spacing, typography, and radii in block wrapper
- [x] **FOUN-03**: Copy-to-clipboard resolves all CSS `var()` references to static computed values (hex colors, px values) for Confluence compatibility
- [x] **FOUN-04**: Block data pipeline auto-discovers block HTML + JSON metadata files from repo directory
- [x] **FOUN-05**: Confluence-safe CSS subset is documented and enforced (no animation, box-shadow, position:fixed, filter, external fonts)

### Gallery

- [ ] **GALL-01**: User can browse blocks in a grid gallery with live rendered thumbnails (iframe previews)
- [ ] **GALL-02**: User can filter blocks by category using multi-select (Cards, Callouts, CTAs, Split Panels, Headers, Footers, Steps/Lists, Dividers)
- [ ] **GALL-03**: User can sort blocks (alphabetical, newest)
- [ ] **GALL-04**: Each block card shows name, category badge, and "best for" usage hint

### Block Detail

- [ ] **DETL-01**: User can click a block to open a slide-in drawer with full-size live preview
- [ ] **DETL-02**: Drawer shows usage notes explaining where the block works best and any Confluence caveats
- [ ] **DETL-03**: Drawer groups all copy actions together with clear labels

### Copy Actions

- [ ] **COPY-01**: User can copy Confluence-ready HTML (inline styles, resolved CSS variables, no scripts, no external assets) with one click
- [ ] **COPY-02**: User can copy placeholder HTML with `{{TOKEN}}` markers replacing slot text for manual editing
- [ ] **COPY-03**: User can copy a structured AI edit prompt that instructs ChatGPT/Claude to only replace text inside slot markers without modifying HTML or styles
- [ ] **COPY-04**: Copy actions show immediate visual feedback (button state change + toast notification)
- [ ] **COPY-05**: Inline "How to paste in Confluence" step-by-step guide appears at copy confirmation

### Block Authoring

- [ ] **BLOK-01**: 10-12 polished blocks covering: cards, callouts, CTAs, split panels, headers/hero, footers, steps/numbered lists, FAQ (stacked Q/A), dividers/section titles
- [ ] **BLOK-02**: Every block uses inline styles only with CSS variable tokens in a wrapper div
- [ ] **BLOK-03**: Every block includes HTML comment slot markers (`<!-- slot:name -->...<!-- /slot:name -->`) for safe AI text editing
- [ ] **BLOK-04**: Every block has JSON metadata: name, slug, category, description, "best for" hint, keywords
- [ ] **BLOK-05**: Every block is validated in a live Confluence HTML macro before being considered done

### Recipes

- [ ] **RECP-01**: User can browse curated recipes for common page types (minimum 3: Announcement, Process Doc, Project Page)
- [ ] **RECP-02**: Each recipe shows an ordered list of recommended blocks with mini previews
- [ ] **RECP-03**: User can copy individual block HTML from within a recipe
- [ ] **RECP-04**: User can copy all blocks in a recipe as concatenated HTML with section comments

### Polish

- [ ] **POLS-01**: App UI feels like a premium internal tool (clean typography, consistent spacing, strong hierarchy, refined borders)
- [ ] **POLS-02**: Empty states are handled (no results, empty category)
- [ ] **POLS-03**: Iframe previews show loading skeletons while rendering
- [ ] **POLS-04**: Keyboard accessible (Escape closes drawer, focus management)

## v2 Requirements

Deferred to future release. Tracked but not in current roadmap.

### Search

- **SRCH-01**: User can search blocks by name and keywords with fuzzy matching
- **SRCH-02**: Search results highlight matching terms

### Enhanced Preview

- **PREV-01**: User can adjust preview width to simulate different Confluence page widths
- **PREV-02**: Recipe page shows full stacked visual preview of all blocks combined

### Analytics

- **ANLT-01**: Sort by "most used" based on actual copy frequency
- **ANLT-02**: Usage analytics dashboard for block popularity

### Additional Blocks

- **ADDL-01**: Expand block set beyond 12 based on usage feedback
- **ADDL-02**: Block variant system (e.g., Card: Simple, Card: Stacked Lists, Card: Image)

## Out of Scope

| Feature | Reason |
|---------|--------|
| Confluence API integration | Not needed for copy-paste workflow; adds OAuth complexity |
| AI-powered page generation | Must be deterministic — no paid AI APIs, no token costs |
| Text-paste recommender | Heuristic analysis is brittle — recipes solve discovery better |
| Mobile optimization | Internal desktop tool — employees use Confluence on desktop |
| External CSS in block output | Must be standalone inline-style HTML for Confluence HTML macro |
| Database | JSON files in repo sufficient for V1 block count |
| User accounts / auth | Internal tool with no personalization needs in V1 |
| Drag-and-drop page builder | Over-engineered for copy-paste workflow |
| Block variant configurator | Complexity not justified at 10-12 blocks |
| WYSIWYG block editing | Blocks are pre-built — editing happens in Confluence or via AI prompt |

## Traceability

Which phases cover which requirements. Updated during roadmap creation.

| Requirement | Phase | Status |
|-------------|-------|--------|
| FOUN-01 | Phase 1 | Complete |
| FOUN-02 | Phase 1 | Complete |
| FOUN-03 | Phase 1 | Complete |
| FOUN-04 | Phase 1 | Complete |
| FOUN-05 | Phase 1 | Complete |
| GALL-01 | Phase 2 | Pending |
| GALL-02 | Phase 2 | Pending |
| GALL-03 | Phase 2 | Pending |
| GALL-04 | Phase 2 | Pending |
| DETL-01 | Phase 4 | Pending |
| DETL-02 | Phase 4 | Pending |
| DETL-03 | Phase 4 | Pending |
| COPY-01 | Phase 4 | Pending |
| COPY-02 | Phase 4 | Pending |
| COPY-03 | Phase 4 | Pending |
| COPY-04 | Phase 4 | Pending |
| COPY-05 | Phase 4 | Pending |
| BLOK-01 | Phase 3 | Pending |
| BLOK-02 | Phase 3 | Pending |
| BLOK-03 | Phase 3 | Pending |
| BLOK-04 | Phase 3 | Pending |
| BLOK-05 | Phase 3 | Pending |
| RECP-01 | Phase 5 | Pending |
| RECP-02 | Phase 5 | Pending |
| RECP-03 | Phase 5 | Pending |
| RECP-04 | Phase 5 | Pending |
| POLS-01 | Phase 6 | Pending |
| POLS-02 | Phase 6 | Pending |
| POLS-03 | Phase 6 | Pending |
| POLS-04 | Phase 6 | Pending |

**Coverage:**
- v1 requirements: 30 total
- Mapped to phases: 30
- Unmapped: 0

---
*Requirements defined: 2026-02-19*
*Last updated: 2026-02-19 after roadmap creation*
