# Architecture Patterns

**Domain:** Static HTML block gallery / UI kit browser (internal tool)
**Project:** Confluence Kit
**Researched:** 2026-02-19
**Confidence:** HIGH — well-established patterns from component library tooling (Storybook, shadcn/ui, Tailwind UI)

---

## Recommended Architecture

### Overview

A single-page Vite + React + TypeScript app with no server and no database. All block data lives in the repo as files. The app is a read-only browser: users discover blocks, preview them in isolation, and copy HTML variants to their clipboard.

```
src/
  data/              # Block JSON metadata + raw HTML strings (source of truth)
  hooks/             # useFilter, useSearch, useClipboard, useBlockData
  components/
    gallery/         # GalleryPage, BlockGrid, BlockCard, FilterPanel, SearchBar, SortControl
    preview/         # BlockPreview (iframe), PreviewControls
    drawer/          # BlockDrawer, CopyActions, UsageNotes, SlotExplorer
    recipes/         # RecipesPage, RecipeCard, RecipeDetail, RecipeBlockList
    tokens/          # TokenBadge (display only)
    shared/          # Button, Badge, Tag, Tooltip, Kbd, Divider
  pages/             # GalleryPage, RecipesPage (route-level components)
  lib/               # clipboard.ts, html-utils.ts, token-utils.ts, slot-utils.ts
  types/             # block.ts, recipe.ts, token.ts
  App.tsx            # Router, layout shell
```

---

## Component Boundaries

### Layer 1: Data Layer (no React, pure files + types)

| Component | Responsibility | Communicates With |
|-----------|---------------|-------------------|
| `data/blocks/[slug].html` | Raw HTML string for each block — the canonical copy-to-clipboard source | Loaded at build time by Vite raw import |
| `data/blocks/[slug].json` | Block metadata: id, title, category[], tags[], description, tokens, slots, usage notes | Consumed by BlockDataProvider |
| `data/recipes/[slug].json` | Recipe metadata: id, title, description, ordered block[] refs, page type | Consumed by RecipesPage |
| `data/tokens.json` | Design token definitions (name, value, semantic purpose) | Consumed by TokenBadge, block previews |
| `src/types/block.ts` | TypeScript interfaces: Block, BlockMeta, SlotDefinition, TokenVar | All components that touch data |

**Key decision:** HTML files imported with `?raw` suffix in Vite (`import blockHtml from './hero.html?raw'`). This avoids a build step to inline HTML and keeps blocks editable as plain `.html` files. Metadata lives separately in `.json` so it's queryable without parsing HTML.

### Layer 2: Data Access (hooks)

| Hook | Responsibility | Communicates With |
|------|---------------|-------------------|
| `useBlockData()` | Returns all blocks (merged metadata + raw HTML). Computed once. | `GalleryPage`, `BlockDrawer` |
| `useFilter(blocks, filters)` | Multi-select category filtering — returns filtered block list | `GalleryPage` owns filter state, passes to this hook |
| `useSearch(blocks, query)` | Fuzzy string match on title + description + tags | `GalleryPage` owns search state |
| `useSort(blocks, sort)` | Sort by name, category, recency | `GalleryPage` owns sort state |
| `useClipboard()` | Wraps `navigator.clipboard.writeText`. Returns `{ copy, copied, error }` | `CopyActions` inside `BlockDrawer` |
| `useActiveBlock()` | URL-based or state-based selected block for drawer | `GalleryPage`, `BlockDrawer` |

**Key decision:** Filter, search, and sort state all live in `GalleryPage` — not in a global store. The gallery is the only consumer. No Redux/Zustand needed for V1. URL query params (`?category=cards&q=header`) are a v2 concern.

### Layer 3: Gallery UI

| Component | Responsibility | Communicates With |
|-----------|---------------|-------------------|
| `GalleryPage` | Owns filter/search/sort state. Derives filtered block list. Renders FilterPanel + SearchBar + BlockGrid. | Receives all blocks from `useBlockData()` |
| `FilterPanel` | Multi-select category chips. Calls `onFilterChange`. | Owned by GalleryPage |
| `SearchBar` | Controlled text input. Calls `onSearchChange`. | Owned by GalleryPage |
| `SortControl` | Dropdown/segmented. Calls `onSortChange`. | Owned by GalleryPage |
| `BlockGrid` | CSS grid of `BlockCard` components. Receives filtered block list. | Owned by GalleryPage |
| `BlockCard` | Thumbnail preview (static, scaled-down iframe or image), title, category badges. On click: opens drawer. | Inside BlockGrid |

**Key decision:** `BlockCard` shows a scaled iframe thumbnail (CSS `transform: scale(0.25)` inside a fixed-height container) not a screenshot image. This renders the actual HTML, stays up to date automatically, and requires no screenshot pipeline. The iframe uses `srcdoc` and `sandbox="allow-same-origin"` to prevent JavaScript execution.

### Layer 4: Block Preview

| Component | Responsibility | Communicates With |
|-----------|---------------|-------------------|
| `BlockPreview` | Renders block HTML in an isolated iframe using `srcdoc`. Wraps HTML with a minimal CSS reset and token variable injection. | Used in both `BlockCard` (thumbnail) and `BlockDrawer` (full preview) |
| `PreviewControls` | Width selector (mobile / tablet / desktop viewport widths). Updates iframe container width. | Lives inside `BlockDrawer` |

**Isolation strategy — iframe srcdoc (recommended over Shadow DOM):**

Use `<iframe srcdoc={wrappedHtml} sandbox="allow-same-origin" />`.

- **Why not Shadow DOM:** Shadow DOM provides style encapsulation but the host page's CSS can still bleed in via inherited properties. Constructing it from a raw HTML string requires `innerHTML` injection — unreliable for complex blocks with nested elements. Shadow DOM also doesn't isolate JavaScript (Confluence blocks must have no JS, but the app UI's React event system can still interfere).
- **Why iframe srcdoc:** Complete isolation — separate browsing context. Host app styles cannot reach block HTML. No JS in blocks means no sandbox escalation risk. `srcdoc` avoids a separate URL/server route. Resize via CSS container works cleanly.
- **Token injection:** Wrap the raw HTML before inserting into `srcdoc`:
  ```typescript
  function wrapForPreview(html: string, tokens: TokenMap): string {
    const cssVars = Object.entries(tokens)
      .map(([k, v]) => `  ${k}: ${v};`)
      .join('\n');
    return `<!DOCTYPE html>
  <html>
  <head>
    <style>
      :root { ${cssVars} }
      body { margin: 0; padding: 16px; }
    </style>
  </head>
  <body>${html}</body>
  </html>`;
  }
  ```
  This is how Storybook and Bit.dev handle component isolation in iframes.

**Confidence:** HIGH — `iframe srcdoc` pattern is well-established for HTML preview isolation.

### Layer 5: Block Drawer

| Component | Responsibility | Communicates With |
|-----------|---------------|-------------------|
| `BlockDrawer` | Slide-in panel. Shows full `BlockPreview`, `PreviewControls`, `CopyActions`, `UsageNotes`, `SlotExplorer`. | Triggered by `BlockCard` click via `useActiveBlock` |
| `CopyActions` | Three copy buttons: "Copy HTML", "Copy Placeholder HTML", "Copy AI Prompt". Each uses `useClipboard`. | Reads block data from drawer context |
| `UsageNotes` | Static markdown/text showing recommended usage context for the block. | Reads from block metadata |
| `SlotExplorer` | Lists detected `<!-- slot:name -->` markers found in block HTML. Shows slot names, allows user to understand what's editable. | Parses block HTML via `slot-utils.ts` |

**Key decision:** The drawer does not edit HTML. It is read-only. All editing happens in Confluence or an AI chat. This keeps the app simple and avoids a WYSIWYG editor.

**Copy variants:**
```typescript
// lib/clipboard.ts
type CopyVariant = 'raw' | 'placeholder' | 'ai-prompt';

function buildCopyPayload(block: Block, variant: CopyVariant): string {
  switch (variant) {
    case 'raw':
      return block.html; // exact HTML for Confluence paste
    case 'placeholder':
      return replaceSlotsWithTokens(block.html); // <!-- slot:title --> → {{TITLE}}
    case 'ai-prompt':
      return buildAIPrompt(block); // instructions + slot-annotated HTML
  }
}
```

### Layer 6: Recipes

| Component | Responsibility | Communicates With |
|-----------|---------------|-------------------|
| `RecipesPage` | Lists all recipes as cards. No filtering needed (small set). | Loads recipe data from `useRecipeData()` |
| `RecipeCard` | Title, description, page type badge, block count. Links to `RecipeDetail`. | Inside RecipesPage |
| `RecipeDetail` | Shows ordered list of blocks for the recipe. Each block entry has a mini preview and copy action. | Loads block data to render each referenced block |
| `RecipeBlockList` | Ordered sequence of `RecipeBlockEntry` components with step numbers. | Inside RecipeDetail |
| `RecipeBlockEntry` | Single block in recipe: mini preview, block name, copy button. | Reuses `BlockPreview` (small size) and `useClipboard` |

**Key decision:** Recipes reference blocks by slug (`block_id: "hero-card"`), not by duplicating HTML. `RecipeDetail` resolves slugs to block data at render time. This means recipes stay up to date automatically when block HTML changes.

### Layer 7: Shared / App Shell

| Component | Responsibility | Communicates With |
|-----------|---------------|-------------------|
| `App.tsx` | React Router setup. Two routes: `/` (gallery), `/recipes` (recipes). Layout shell with nav. | Top-level |
| `AppShell` | Sidebar or top nav (Gallery, Recipes). Handles route links. | Wraps all pages |
| `shared/` | Generic UI: Button, Badge, Tag, Tooltip, EmptyState, LoadingSpinner | Used everywhere |

---

## Data Flow

```
Files (data/)
  │
  ├── blocks/hero.html  ──(Vite ?raw import)──┐
  ├── blocks/hero.json  ──(Vite JSON import)──┤
  ├── recipes/*.json    ──(Vite JSON import)──┤
  └── tokens.json       ──(Vite JSON import)──┘
                                              │
                                     useBlockData()  useRecipeData()
                                              │
                               ┌─────────────┴──────────────────┐
                               │                                 │
                          GalleryPage                      RecipesPage
                               │                                 │
                    ┌──────────┴──────────┐              RecipeDetail
                    │                     │                      │
              FilterPanel           BlockGrid              RecipeBlockList
              SearchBar             (filtered)             RecipeBlockEntry
              SortControl                │                      │
                                    BlockCard            [reuses BlockPreview]
                                         │
                                   [click opens]
                                         │
                                    BlockDrawer
                                         │
                           ┌────────────┬┴────────────┐
                           │            │             │
                    BlockPreview  CopyActions   SlotExplorer
                    (iframe)       │
                                ┌──┴──────────────────┐
                                │                     │
                         "Copy HTML"         "Copy Placeholder"
                         "Copy AI Prompt"
                                │
                         useClipboard()
                         (navigator.clipboard)
```

**Direction:** Data flows down from files → hooks → page → child components. State changes (filter, search, sort, active block) flow up via callbacks, then back down as derived lists. No global store needed.

---

## Patterns to Follow

### Pattern 1: Vite `?raw` Import for HTML Blocks
**What:** Import `.html` files as raw strings at build time using Vite's `?raw` suffix.
**When:** Always — this is the mechanism for getting block HTML into the app without a server.
**Example:**
```typescript
// src/data/blocks/index.ts
import heroHtml from './hero.html?raw';
import heroMeta from './hero.json';

export const heroBlock: Block = {
  ...heroMeta,
  html: heroHtml,
};
```
Or with `import.meta.glob` for automatic discovery of all blocks:
```typescript
const htmlFiles = import.meta.glob('./blocks/*.html', { as: 'raw', eager: true });
const metaFiles = import.meta.glob('./blocks/*.json', { eager: true });
```
**Confidence:** HIGH — Vite `?raw` is documented and stable since Vite 2.

### Pattern 2: Slot Parsing via Regex on Raw HTML
**What:** Parse `<!-- slot:name -->` markers from raw HTML string to discover slot locations.
**When:** In `SlotExplorer` and in the `buildCopyPayload` placeholder variant.
**Example:**
```typescript
// lib/slot-utils.ts
const SLOT_PATTERN = /<!--\s*slot:([a-zA-Z0-9_-]+)\s*-->([\s\S]*?)<!--\s*\/slot\s*-->/g;

export function parseSlots(html: string): SlotDefinition[] {
  const slots: SlotDefinition[] = [];
  for (const match of html.matchAll(SLOT_PATTERN)) {
    slots.push({ name: match[1], defaultContent: match[2].trim() });
  }
  return slots;
}

export function replaceSlotsWithTokens(html: string): string {
  return html.replace(SLOT_PATTERN, (_full, name) => `{{${name.toUpperCase()}}}`);
}
```

### Pattern 3: iframe srcdoc for Preview Isolation
**What:** Each `BlockPreview` renders into a sandboxed iframe using the `srcdoc` attribute with a wrapped HTML document.
**When:** All preview contexts — card thumbnails, drawer full preview, recipe block entries.
**Example:**
```typescript
// components/preview/BlockPreview.tsx
export function BlockPreview({ html, tokens, scale = 1 }: BlockPreviewProps) {
  const srcdoc = wrapForPreview(html, tokens);
  return (
    <div style={{ transform: `scale(${scale})`, transformOrigin: 'top left' }}>
      <iframe
        srcDoc={srcdoc}
        sandbox="allow-same-origin"
        style={{ border: 'none', width: '100%', height: '400px' }}
        title="Block preview"
      />
    </div>
  );
}
```

### Pattern 4: Derived State over Stored State for Filtering
**What:** Filter, search, and sort are UI state that derives the displayed block list. Never store the filtered list — always compute it from the full list + filter params.
**When:** `GalleryPage` is the only place filter logic runs.
**Example:**
```typescript
const filteredBlocks = useMemo(() => {
  return allBlocks
    .filter(b => activeCategories.length === 0 || activeCategories.some(c => b.categories.includes(c)))
    .filter(b => !searchQuery || blockMatchesQuery(b, searchQuery))
    .sort(sortFn[activeSort]);
}, [allBlocks, activeCategories, searchQuery, activeSort]);
```

### Pattern 5: Recipe → Block Reference (slug-based)
**What:** Recipes store ordered arrays of block slugs, not inline HTML. The detail page resolves slugs to block objects at render time.
**When:** All recipe data definitions.
**Example:**
```json
{
  "id": "announcement-page",
  "title": "Announcement Page",
  "blocks": ["page-header", "announcement-callout", "cta-button", "divider"]
}
```

---

## Anti-Patterns to Avoid

### Anti-Pattern 1: Inline HTML in React JSX via `dangerouslySetInnerHTML` Without Isolation
**What:** Rendering block HTML directly into the React app DOM with `dangerouslySetInnerHTML`.
**Why bad:** Block CSS (even inline styles on specific selectors) can conflict with app CSS. Block `<style>` tags inside the HTML string can redefine app styles. The preview is supposed to show the block as it will look in Confluence — not influenced by app styles.
**Instead:** Always render block HTML inside an `iframe srcdoc`. Use `dangerouslySetInnerHTML` only for non-block, controlled content (e.g., recipe descriptions if they contain basic HTML).

### Anti-Pattern 2: Global State Store for Gallery Filter
**What:** Putting filter/search/sort into Redux, Zustand, or Context just to share across components.
**Why bad:** The entire filter system lives in one page (`GalleryPage`). Adding a global store for local UI state adds complexity with zero benefit. It also makes the URL not bookmarkable (if using global store without URL sync).
**Instead:** Co-locate filter state in `GalleryPage`. If URL persistence is needed later, use `useSearchParams` from React Router — that's the idiomatic approach.

### Anti-Pattern 3: One Monolithic Block Data File
**What:** A single `blocks.json` with all block HTML embedded as escaped strings.
**Why bad:** HTML strings in JSON are ugly to author and diff. A 200-line HTML block embedded as a JSON string is unmaintainable. Updating a block requires escaping HTML.
**Instead:** One `.html` file + one `.json` metadata file per block. Vite `import.meta.glob` assembles them at build time. Clean authoring, clean diffs.

### Anti-Pattern 4: Screenshot-Based Card Thumbnails
**What:** Generating PNG screenshots of blocks for the gallery card thumbnails (via Puppeteer or playwright).
**Why bad:** Requires a screenshot pipeline in CI. Screenshots go stale when blocks are updated. Adds build complexity.
**Instead:** Scale-transformed iframe thumbnails. CSS `transform: scale(0.2)` on a real iframe renders the actual current HTML. Zero maintenance.

### Anti-Pattern 5: Copy Action on Card (Bypassing Drawer)
**What:** Adding a "Copy HTML" button directly on `BlockCard` in the grid.
**Why bad:** Users copy without previewing or understanding usage context. Creates confusion about which copy variant they're getting. Clutters the card UI.
**Instead:** Copy actions live exclusively in `BlockDrawer`. The card's only action is "open drawer." This creates a natural review step before copying.

---

## Scalability Considerations

This is an internal tool with a bounded, small dataset. Scalability concerns are minimal.

| Concern | At 10-12 blocks (V1) | At 50 blocks | At 200 blocks |
|---------|---------------------|--------------|---------------|
| Block data load | Eager import, no lazy loading needed | Still fine — all JS bundled at build | Consider lazy loading blocks by category |
| Gallery render | All cards render, no virtualization | Still fine | Add `react-virtual` for card grid |
| Filter performance | `useMemo` over array, instant | Still instant | Still instant |
| iframe thumbnails | 10-12 iframes in DOM simultaneously | 50 iframes may cause repaints — throttle with `IntersectionObserver` | Definitely need `IntersectionObserver` lazy rendering |
| Bundle size | Negligible | HTML strings bulk up — check bundle | Split by route (Gallery / Recipes) |

**Practical note for V1:** None of these scalability concerns apply. Build the simple version first.

---

## Suggested Build Order

Dependencies between components dictate a clear build sequence.

### Phase 1: Data Foundation
Build first — everything else depends on this.
1. Define `Block`, `BlockMeta`, `Recipe`, `SlotDefinition` TypeScript interfaces (`src/types/`)
2. Create the file structure: `data/blocks/[slug].html` + `data/blocks/[slug].json`
3. Implement `import.meta.glob` assembly in `src/data/index.ts`
4. Write `useBlockData()` hook — verify merged data shape is correct
5. Add 2-3 placeholder blocks (even if HTML is temporary) to validate the pipeline

**Gate:** `useBlockData()` returns typed block objects with `.html` and `.meta`. Verify in console before building UI.

### Phase 2: App Shell + Routing
Needed before any page components.
1. `App.tsx` with React Router — two routes: `/` and `/recipes`
2. `AppShell` with navigation between routes
3. Tailwind CSS configured, design tokens defined in app CSS (these are separate from block tokens)

**Gate:** Both routes render. Nav links work.

### Phase 3: Block Preview (Core Isolation Component)
Build early — used in gallery, drawer, and recipes. This is the most technically risky component.
1. `wrapForPreview()` utility in `lib/html-utils.ts`
2. `BlockPreview` component (iframe + srcdoc)
3. Test: inject a sample block HTML, verify it renders isolated from app styles
4. Verify `sandbox="allow-same-origin"` doesn't break block CSS variables

**Gate:** BlockPreview renders a test HTML string in isolation. Changing app Tailwind CSS does not affect preview.

### Phase 4: Gallery Page
1. `BlockCard` (with scaled iframe thumbnail via BlockPreview)
2. `BlockGrid` (CSS grid layout)
3. `GalleryPage` (render all cards, no filtering yet)
4. `FilterPanel` (multi-select categories)
5. `SearchBar` + `SortControl`
6. Connect filter/search/sort to `useMemo`-derived list

**Gate:** Gallery renders all blocks, filtering and search work correctly.

### Phase 5: Block Drawer + Copy Actions
1. `BlockDrawer` slide-in panel component (Tailwind CSS animation or headless UI)
2. `PreviewControls` (viewport width selector)
3. `lib/slot-utils.ts` (parseSlots, replaceSlotsWithTokens)
4. `lib/clipboard.ts` (buildCopyPayload for all three variants)
5. `useClipboard()` hook
6. `CopyActions` (three buttons with copy feedback)
7. `UsageNotes` (reads from block metadata)
8. `SlotExplorer` (lists detected slots)
9. Wire `BlockCard` click → `useActiveBlock` → drawer open

**Gate:** Clicking a card opens drawer. All three copy actions work. Clipboard contains correct HTML variant.

### Phase 6: Recipes
1. Define recipe JSON files in `data/recipes/`
2. `useRecipeData()` hook (resolves block slugs to block objects)
3. `RecipesPage` + `RecipeCard`
4. `RecipeDetail` + `RecipeBlockList` + `RecipeBlockEntry`

**Gate:** Recipes page shows all recipes. Each recipe detail shows ordered blocks with mini previews and copy buttons.

### Phase 7: Polish
1. Empty states (no blocks match filter, no search results)
2. Copy feedback states (button label changes to "Copied!" for 2 seconds)
3. Loading/error states for iframe
4. Keyboard accessibility (Escape closes drawer, focus trap in drawer)
5. App-level design polish (not block polish — that happens separately)

---

## File Structure (Final)

```
src/
  data/
    blocks/
      hero-header.html
      hero-header.json
      announcement-callout.html
      announcement-callout.json
      ... (one pair per block)
    recipes/
      announcement-page.json
      process-doc.json
      project-page.json
    tokens.json
    index.ts          ← assembles blocks via import.meta.glob

  types/
    block.ts          ← Block, BlockMeta, SlotDefinition, TokenVar
    recipe.ts         ← Recipe, RecipeBlock
    common.ts         ← Category, SortOption, CopyVariant

  hooks/
    useBlockData.ts
    useRecipeData.ts
    useFilter.ts
    useSearch.ts
    useSort.ts
    useClipboard.ts
    useActiveBlock.ts

  lib/
    html-utils.ts     ← wrapForPreview, buildTokenCss
    slot-utils.ts     ← parseSlots, replaceSlotsWithTokens
    clipboard.ts      ← buildCopyPayload, buildAIPrompt
    token-utils.ts    ← resolveTokens, mergeTokens

  components/
    gallery/
      GalleryPage.tsx
      BlockGrid.tsx
      BlockCard.tsx
      FilterPanel.tsx
      SearchBar.tsx
      SortControl.tsx

    preview/
      BlockPreview.tsx
      PreviewControls.tsx

    drawer/
      BlockDrawer.tsx
      CopyActions.tsx
      UsageNotes.tsx
      SlotExplorer.tsx

    recipes/
      RecipesPage.tsx
      RecipeCard.tsx
      RecipeDetail.tsx
      RecipeBlockList.tsx
      RecipeBlockEntry.tsx

    shared/
      Button.tsx
      Badge.tsx
      Tag.tsx
      Tooltip.tsx
      EmptyState.tsx
      CopyButton.tsx    ← stateful copy button (idle/copied/error)

  App.tsx
  main.tsx
  index.css           ← Tailwind directives + app-level CSS vars (not block tokens)
```

---

## Key Architectural Decisions Summary

| Decision | What | Why |
|----------|------|-----|
| iframe srcdoc for preview | Render block HTML in sandboxed iframe | Complete style isolation; no CSS bleed from app or between blocks |
| Separate .html + .json per block | Store HTML and metadata as separate files | Authoring clarity; clean git diffs; HTML not escaped in JSON |
| Vite `import.meta.glob` | Auto-discover all block files | Zero-config block registration; add a file = add a block |
| Filter/search/sort in GalleryPage | Local component state, not global store | Single consumer; no cross-page state needed |
| Slug-based recipe references | Recipes store block slugs, not HTML | DRY; block changes auto-propagate to recipes |
| Three copy variants | raw HTML, placeholder HTML, AI prompt | Covers three user workflows without requiring AI API |
| Comment-marker slot system | `<!-- slot:name -->` in HTML | AI-parseable; invisible in Confluence; no JS or framework required |
| No WYSIWYG editor | App is read-only; editing happens externally | Scope control; avoids complex HTML editor dependency |

---

## Sources

**Confidence Assessment:**
- iframe srcdoc isolation pattern: HIGH — Used by Storybook, CodeSandbox, and StackBlitz for component preview isolation. Well-documented browser behavior.
- Vite `?raw` and `import.meta.glob`: HIGH — Official Vite documentation feature, stable since Vite 2.x.
- React local state over global store for filter: HIGH — Standard React pattern; aligns with React Router `useSearchParams` recommendation for URL persistence.
- Scale-transform iframe thumbnails: MEDIUM — Used by component library tools; specific rendering performance on various browsers should be validated during Phase 3.
- HTML comment as slot marker: MEDIUM — Convention pattern; no standard; works in Confluence because HTML comments are stripped from output. Validate that Confluence HTML macro preserves or strips comments before relying on this for AI prompt generation.

**External references:**
- Vite Static Asset Handling (`?raw`): https://vitejs.dev/guide/assets.html#importing-asset-as-string
- Vite `import.meta.glob`: https://vitejs.dev/guide/features.html#glob-import
- HTML iframe `srcdoc` attribute (MDN): https://developer.mozilla.org/en-US/docs/Web/HTML/Element/iframe#srcdoc
- HTML iframe `sandbox` attribute (MDN): https://developer.mozilla.org/en-US/docs/Web/HTML/Element/iframe#sandbox
