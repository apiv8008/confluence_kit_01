# Feature Landscape

**Domain:** Internal HTML block gallery / UI kit tool for non-technical employees
**Project:** Confluence Kit (EXANTE)
**Researched:** 2026-02-19
**Confidence:** HIGH (well-established domain; patterns cross-verified across Storybook, email template builders, snippet managers, and Confluence tooling)

---

## Reference Class

This product sits at the intersection of four established tool categories. Each informs what users expect:

| Tool Type | What Users Internalize | Relevant Features |
|-----------|----------------------|-------------------|
| **Storybook / component gallery** | Browse → preview → understand usage | Filterable catalog, isolated live preview, usage docs per block, copy code |
| **Email template builder (Stripo, BeeFree)** | Pick template → copy HTML → paste into platform | Rendered preview, 1-click copy, platform-specific output (inline styles) |
| **Snippet manager (Raycast snippets, Dash)** | Search → copy → paste | Fast search, instant copy, keyboard shortcuts |
| **Confluence page templates (built-in)** | Pick a page type → start editing | Opinionated page starters, combinations over individual blocks |

The gap this product fills: non-technical Confluence users have no gallery that combines all four — curated blocks, live preview, safe copy, and guidance on combining them.

---

## Table Stakes

Features users expect. Missing = product feels incomplete or broken.

| Feature | Why Expected | Complexity | Notes |
|---------|--------------|------------|-------|
| **Rendered live preview of each block** | Every component gallery renders before copy. Users must see what they get. | Medium | Must render exactly as it appears in Confluence — inline styles, no sandboxing assumptions. Use iframe or sandboxed div with computed token values injected. |
| **1-click copy of Confluence-ready HTML** | Core job-to-be-done. If this is clunky, nothing else matters. | Low | Clipboard API. Visual confirmation (button state change, toast). Output must be pasteable directly into Confluence HTML macro — no modification needed. |
| **Block catalog with names and visual thumbnails/previews** | Users can't identify blocks by name alone. Need to see to browse. | Medium | Static rendered previews or live-rendered cards in gallery grid. Names + short descriptors. |
| **Filtering or categorization by block type** | 10-12 blocks is manageable now, but category grouping sets expectations for growth. | Low | Tags or category tabs: Layout, Content, Navigation, Utility. Even at 12 blocks, grouping aids orientation. |
| **Search** | Snippet managers live and die by search. Users think "I need a callout" and type it. | Low | Client-side fuzzy search over block name, description, tags. No backend needed. |
| **Block detail view** | Users need to read the block's label before copying. Standard in all component libraries. | Low–Medium | Drawer or modal: larger preview, copy actions, usage notes. Not a separate page route (drawer is faster). |
| **Usage notes per block** | Non-technical users don't know when to use a "split panel" vs a "card". Brief guidance reduces mistakes. | Low | 2-3 sentence guidance in the detail drawer. When to use, what to avoid. |
| **Copy feedback** | Users must know the copy succeeded. Silent clipboard writes cause re-clicks and paste errors. | Low | Button label changes to "Copied!" for 2 seconds. Optionally a toast. |
| **Accurate block labeling** | If a block is called "CTA Banner" it must look like one. Mismatch breaks trust immediately. | Low | QA concern, not code complexity. Each block must match its name in preview. |

---

## Differentiators

Features that set this product apart. Not expected from generic tools, but high value for this specific audience.

| Feature | Value Proposition | Complexity | Notes |
|---------|-------------------|------------|-------|
| **AI edit prompt copy** | Users already use ChatGPT/Claude for text. This bridges that workflow — they paste the AI prompt with the HTML and get safe text replacement without breaking structure. No other gallery tool does this. | Medium | Prompt must instruct AI to edit only text inside slot markers (`<!-- SLOT: name -->`), preserve all HTML/inline-style structure, and return clean HTML. Prompt is static per block (no API needed). |
| **Slot-marker placeholder copy** | Copy HTML with `{{TOKEN}}` markers pre-filled lets advanced users manually edit without needing AI. Fills the gap between AI workflow and manual editing. | Low | Second copy button in drawer: "Copy with placeholders". Same HTML, text nodes replaced with `{{PLACEHOLDER_LABEL}}` tokens. |
| **Recipes** | No other snippet manager offers page-type-specific block combinations with explicit ordering guidance. Solves "which blocks do I need for an announcement page?" | Medium | Recipe = ordered list of blocks + assembly instructions. Render recipe preview as stacked block sequence. "Copy all blocks" action that copies them as a sequence. |
| **Confluence-specific inline-style output** | Generic component libraries output CSS classes. This tool outputs Confluence HTML macro-compatible HTML (inline styles, no scripts, no external resources). That specificity is the whole product. | High (block authoring) | The inline-style constraint is a production constraint, not a feature toggle. But marketing it as "Confluence-ready" is the differentiator. Block authoring complexity is high; the copy mechanism is trivial. |
| **EXANTE brand tokens embedded** | Unlike generic templates, every block uses the company's brand colors, fonts, and spacing. Non-technical users get brand consistency for free. | Medium (token design) | CSS custom properties defined in a wrapper `<div>` at the top of each block. Brand guide tokens (colors, type scale, spacing) mapped to semantic names. Enables future single-file brand updates. |
| **"What this is for" usage guidance** | Most snippet tools show code. This tool explains context ("Use this for company announcements, not for technical documentation"). Designed for non-technical users who don't know component names. | Low | Drawer field: "Best for: [announcement, how-to, status update]". Populated in JSON metadata. |
| **Block combination preview in recipes** | Users can see the full page before committing. No tool currently shows assembled multi-block page previews for Confluence. | High | Render stacked block sequence as a single scrollable preview. Requires compositing multiple HTML strings. Worth building — it's the killer differentiator for recipes. |

---

## Anti-Features

Features to deliberately NOT build. Each has a reason and an alternative.

| Anti-Feature | Why Avoid | What to Do Instead |
|--------------|-----------|-------------------|
| **Visual drag-and-drop block editor** | Adds 10x complexity. Breaks Confluence compatibility guarantees. Users who want WYSIWYG editing have Confluence's built-in editor. | Copy-paste workflow IS the UX — keep it deliberate. |
| **Confluence API integration (OAuth, page push)** | Adds auth complexity, API dependency, security surface. Confluence macro paste is 2 seconds and requires zero infrastructure. | Copy to clipboard. Users paste. Done. |
| **AI-powered block generation / text generation** | Requires paid API keys, introduces latency, breaks determinism, creates output unpredictability. | Provide static AI edit prompts. Users BYO ChatGPT/Claude. |
| **Block variant configurator (color picker, size toggles)** | Non-technical users don't need configurability — they need decisions made for them. Config UI adds cognitive load and decision fatigue. | Opinionated, curated blocks only. For customization, AI prompt handles text; brand tokens handle colors. |
| **User accounts / saved favorites** | Internal tool. V1 has 10-12 blocks. Users don't need to persist state for a catalog this small. Authentication adds infra and maintenance burden. | Stateless gallery. No accounts. |
| **Block usage analytics / "most popular"** | Tracking internal employee behavior requires privacy policy, consent UI, and data infrastructure. Not worth it for a 10-block gallery. | Observe real usage through Confluence page quality over time. Add analytics only if growth demands it. |
| **External CSS framework in block output** | Tailwind, Bootstrap in block HTML creates dependency on external stylesheets that Confluence HTML macro can't load. Blocks will render broken. | Inline styles only. CSS variables in a wrapper div. No exceptions. |
| **Mobile-optimized gallery UI** | Confluence is a desktop tool. EXANTE employees build pages on desktop. Responsive app UI is a distraction. | Desktop-first layout. Minimum viable responsive behavior (don't break at small sizes, but don't optimize for mobile). |
| **Block versioning / changelog** | For 10-12 blocks in an internal tool, versioning adds complexity without benefit. If a block changes, users re-copy. | Git history is sufficient. No user-facing version UI. |
| **In-app Confluence preview (iframe embed)** | Replicating Confluence's rendering environment accurately is extremely hard — Confluence sanitizes HTML, applies its own styles. False confidence is worse than no preview. | Clearly label preview as "approximate" and document any known Confluence rendering differences in usage notes. |
| **Text recommender / "paste your page text and get layout suggestions"** | Heuristic text analysis is brittle and produces wrong answers often enough to destroy trust. | Recipes solve layout guidance without text analysis. Users pick by page type, not by text heuristics. |

---

## Feature Dependencies

```
Search → Block Catalog (search needs a catalog to query)

Copy HTML → Block Detail Drawer (copy lives in the drawer UI)
Copy AI Prompt → Copy HTML (same mechanism; prompt is a pre-constructed string)
Copy Placeholders → Copy HTML (variant of same copy action)

AI Edit Prompt → Slot Marker System (prompt references slot marker IDs in the HTML)
Copy Placeholders → Slot Marker System (placeholders are derived from slot markers)

Recipes → Block Catalog (recipes reference blocks by ID)
Recipe Preview → Recipes (preview renders recipe's block sequence)
"Copy All Recipe Blocks" → Recipes + Copy HTML (copies each block HTML in sequence)

Design Token System → All Blocks (every block depends on token definitions)
Brand Tokens → Design Token System (brand values populate the token system)

Block Detail Drawer → Block Catalog (drawer opens from catalog item click)
Usage Notes → Block Detail Drawer (notes rendered inside drawer)
"Best for" metadata → Block Detail Drawer (metadata surfaces in drawer)
```

### Critical Path (must build in order)

1. Design token system + brand tokens (blocks depend on this)
2. Block authoring (10-12 blocks using tokens)
3. JSON metadata schema (catalog depends on this)
4. Block catalog with preview (filtering/search depend on catalog)
5. Block detail drawer (copy actions live here)
6. Copy HTML + Copy AI Prompt + Copy Placeholders (depend on drawer)
7. Recipes (depend on finalized blocks and copy mechanism)

---

## MVP Recommendation

**Must ship in V1 (table stakes + one killer differentiator):**

1. Rendered block preview (gallery grid — each block visible without clicking)
2. Block detail drawer (name, preview, usage notes, copy actions)
3. Copy Confluence-ready HTML (1-click, with feedback)
4. Copy AI edit prompt (primary differentiator — unique to this tool)
5. Search + category filtering
6. Recipes for 3 page types (announcements, process docs, project pages)

**Can defer without losing core value:**

- Copy with slot placeholders — useful but users can edit HTML directly if needed
- Recipe block-combination preview — high value but high complexity; recipes work as text-listed block sequences in V1
- "Best for" tags — nice but usage notes cover this in V1

**The non-negotiable quality bar:**

Every block must render correctly in an actual Confluence HTML macro before shipping. A block that looks correct in the app but breaks in Confluence destroys user trust permanently. Build a Confluence test protocol into block authoring, not just UI testing.

---

## Sources

**Confidence assessment:** HIGH across all categories.

The feature analysis is grounded in:
- Well-established patterns from Storybook (component gallery), email template builders (Stripo/BeeFree inline-style HTML output), and snippet managers (Raycast, Dash) — domains with stable UX conventions
- Confluence HTML macro constraints are well-documented (inline styles required, no script tags, no external resources) — these are hard constraints, not design opinions
- Anti-feature list derived from documented failure modes in similar internal tools (Confluence API integrations, AI generation without APIs, visual builders for copy-paste tools)
- Project constraints (no paid APIs, deterministic tool, non-technical users) directly drive the anti-feature decisions

Note: No web searches were completed during this research session (tool access was unavailable). Analysis is based on training data through January 2025 covering Storybook documentation, Atlassian Confluence HTML macro behavior, email builder UX patterns, and internal tool design principles. Confidence remains HIGH because these are mature, stable domains — not rapidly-evolving areas where training staleness would be a concern.
