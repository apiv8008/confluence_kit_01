# Phase 1: Foundation - Research

**Researched:** 2026-02-19
**Domain:** iframe isolation, CSS variable token system, clipboard pipeline, block data auto-discovery, Confluence CSS safety
**Confidence:** HIGH overall — core browser APIs, Vite features, and CSS specification behavior all verified against official docs and current sources

---

<user_constraints>
## User Constraints (from CONTEXT.md)

### Locked Decisions

- **Token vocabulary and themes:** Multiple color themes (not just one). Ship V1 with 3-4 themes: green (#0b7d5f family), navy (#1c3f5e family), plus 1-2 complementary palettes (Claude picks). Themes are switchable per block. Each block has a curated list of 2-3 compatible themes. Themes are placeholders — user will replace with final brand themes later. Shared tokens across all themes: spacing scale, radii, typography (Inter + system fallback). Theme-specific tokens: accent color, accent-light (rgba overlay), border tint, gradient tint.

- **Block file layout:** Claude's discretion on folder structure — pick what works best for Vite `import.meta.glob` auto-discovery.

- **JSON metadata includes:** name, slug, category, description, best-for hint, keywords, compatible themes, date added (ISO), confluence caveats, usage notes.

- **Date added field** enables "newest" sort in gallery.

- **Category assignment** at Claude's discretion — pick what makes filtering intuitive.

- **Placeholder blocks (5 total, production quality):**
  1. Card V3 (Technology Team) — refactored with tokens + slots
  2. Footer Two-Column Cards — refactored with tokens + slots
  3. How It Works Steps — refactored with tokens + slots
  4. Callout — new, info/warning variant via theme switch
  5. CTA/Button Banner — new call-to-action block
  - All 5 must be at full visual polish — these ship as real blocks in Phase 3
  - Design quality bar: must look like a senior Figma designer built them

- **Confluence testing strategy:** EXANTE uses Confluence Server/Data Center (not Cloud). Existing blocks use hardcoded hex values and work. Build both paths: var() in gallery preview AND resolved static values at copy time. Confluence validation happens later. Assume var() will be stripped at copy time (safe default).

- **Prior decisions:** Vite + React, raw HTML + metadata, iframe srcdoc mandatory from day one, CSS var() must resolve to static values at copy time.

### Claude's Discretion

- Folder structure for blocks (folder-per-block vs flat)
- Category model (single category vs multi-tag)
- Additional metadata fields beyond the specified set
- Specific complementary theme palettes (beyond green and navy)
- Safe CSS subset documentation format and location
- Clipboard API implementation details and fallback strategy
- iframe sandbox attribute configuration

### Deferred Ideas (OUT OF SCOPE)

Phase 1 is about proving the technical core — no gallery UI, no drawer, no search, no recipes. Those are Phases 2-5.
</user_constraints>

---

<phase_requirements>
## Phase Requirements

| ID | Description | Research Support |
|----|-------------|-----------------|
| FOUN-01 | Block HTML renders in isolated iframe preview without affecting app UI styles | iframe srcdoc + sandbox pattern verified; `sandbox="allow-same-origin"` confirmed safe for CSS-only blocks; ResizeObserver pattern for auto-height confirmed |
| FOUN-02 | CSS variable token system defines brand colors, spacing, typography, and radii in block wrapper | CSS custom property inheritance via inline styles confirmed (MDN); parent `style` attr variables cascade to children using `var()` in their own inline styles |
| FOUN-03 | Copy-to-clipboard resolves all CSS var() references to static computed values for Confluence compatibility | Two-strategy pattern: (a) build static HTML string with token values injected directly, or (b) use iframe's `contentDocument` + `getComputedStyle` to read resolved values; strategy (a) is simpler and recommended |
| FOUN-04 | Block data pipeline auto-discovers block HTML + JSON metadata files from repo directory | Vite 5 `import.meta.glob` with `query: '?raw'` confirmed current API (`as: 'raw'` deprecated); folder-per-block structure cleanly supported |
| FOUN-05 | Confluence-safe CSS subset is documented and enforced (no animation, box-shadow, position:fixed, filter, external fonts) | Confluence sanitization behavior confirmed from community + official docs; safe subset defined in this research |
</phase_requirements>

---

## Summary

Phase 1 establishes the three technical primitives that every subsequent phase depends on: how blocks are stored and auto-discovered, how they render in isolation, and how they are copied to Confluence. Getting these primitives right in Phase 1 eliminates the most dangerous structural risks for the project.

The research confirms all five requirements are feasible with well-understood browser APIs and Vite features. No experimental or uncertain technology is needed. The most important implementation details are: (1) Vite 5 changed `import.meta.glob`'s raw import syntax from `as: 'raw'` to `query: '?raw'` — this must use the new API; (2) the clipboard resolution strategy should build a static HTML string by injecting token values directly rather than walking the DOM, because DOM-walking requires the iframe to be rendered and introduces timing complexity; (3) CSS custom properties defined on a parent's inline style DO inherit to child elements' inline style `var()` references — the token system is sound.

The five placeholder blocks are the validation artifact that proves all three primitives work end-to-end. They must reach production visual quality now because they ship as real blocks in Phase 3. The quality bar is set by the three existing example blocks in `data/blocks/examples/`.

**Primary recommendation:** Build the data pipeline and token system first, then implement the iframe preview component, then the copy pipeline. Blocks come last — they validate that the infrastructure works. Do not author blocks before the infrastructure is in place.

---

## Standard Stack

### Core (all decisions locked from Phase 0)

| Library | Version | Purpose | Why Standard |
|---------|---------|---------|--------------|
| Vite | 5.x | Build tool, dev server, `import.meta.glob` | Project decision; `import.meta.glob` is the auto-discovery mechanism |
| React | 18.x | UI framework | Project decision |
| TypeScript | 5.x | Type safety | Project decision |
| Tailwind CSS | 3.x | App UI styling (NOT used in block HTML) | Project decision |

### Phase 1 Specific (no new installs needed)

| Mechanism | Type | Purpose | Notes |
|-----------|------|---------|-------|
| `import.meta.glob` | Vite built-in | Auto-discover block HTML + JSON files | No library; use `query: '?raw'` syntax (Vite 5) |
| `iframe srcdoc` | Browser built-in | Isolate block HTML rendering | No library; use `sandbox="allow-same-origin"` |
| `navigator.clipboard.writeText()` | Browser built-in | Copy resolved HTML to clipboard | With `execCommand` textarea fallback |
| CSS custom properties | Browser built-in | Token system for themes | No library; define on wrapper div, cascade to children |

**No new npm packages are needed for Phase 1.** All mechanisms are browser and Vite built-ins.

### Installation

No installation step required for Phase 1 primitives. The core stack (Vite + React + TypeScript + Tailwind) is assumed scaffolded before Phase 1 begins.

```bash
# Scaffold if not already done
npm create vite@latest confluence-kit -- --template react-ts
cd confluence-kit
npm install
npm install -D tailwindcss postcss autoprefixer
npx tailwindcss init -p
```

---

## Architecture Patterns

### Recommended Block File Structure

Use **folder-per-block** (not flat):

```
src/
  data/
    blocks/
      card-v3-technology-team/
        block.html          ← raw HTML with CSS variable tokens + slot markers
        meta.json           ← block metadata
      footer-two-column-cards/
        block.html
        meta.json
      how-it-works-steps/
        block.html
        meta.json
      callout/
        block.html
        meta.json
      cta-button-banner/
        block.html
        meta.json
    tokens/
      themes.ts             ← theme token maps (green, navy, coral, slate)
      shared.ts             ← spacing, radii, typography tokens
    index.ts                ← assembles blocks via import.meta.glob
  types/
    block.ts                ← Block, BlockMeta, Theme, TokenMap interfaces
  lib/
    html-utils.ts           ← wrapForPreview(), buildTokenCss()
    clipboard.ts            ← resolveTokensToStatic(), copyToClipboard()
  components/
    preview/
      BlockPreview.tsx      ← iframe srcdoc component
```

**Rationale for folder-per-block:** `import.meta.glob('./blocks/*/block.html', { query: '?raw' })` and `import.meta.glob('./blocks/*/meta.json', { eager: true })` give clean, predictable glob patterns. Adding a new block is always: create a folder, add two files. No registration step. Easier to add supporting files (screenshots, variants) per block later without polluting the root directory.

**Why not flat:** With flat structure (`./blocks/card-v3.html` + `./blocks/card-v3.json`), the slug must be parsed from the filename. With folder-per-block, the folder name IS the slug — cleaner TypeScript.

### Pattern 1: Vite import.meta.glob Auto-Discovery (Vite 5 API)

**What:** Import all block HTML strings and metadata JSON objects at build time using Vite's glob import.

**Critical:** In Vite 5, `as: 'raw'` was deprecated. Use `query: '?raw'` instead.

```typescript
// src/data/index.ts
// Source: https://vite.dev/guide/features.html#glob-import

// Vite 5 syntax — query: '?raw' (NOT as: 'raw')
const htmlFiles = import.meta.glob('./blocks/*/block.html', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const metaFiles = import.meta.glob('./blocks/*/meta.json', {
  eager: true,
}) as Record<string, { default: BlockMeta }>;

export function loadBlocks(): Block[] {
  return Object.entries(htmlFiles).map(([htmlPath, html]) => {
    // Extract slug from path: './blocks/card-v3-technology-team/block.html'
    const slug = htmlPath.match(/\.\/blocks\/([^/]+)\/block\.html/)?.[1];
    if (!slug) throw new Error(`Invalid block path: ${htmlPath}`);

    const metaPath = `./blocks/${slug}/meta.json`;
    const meta = metaFiles[metaPath]?.default as BlockMeta;
    if (!meta) throw new Error(`Missing meta for block: ${slug}`);

    return { ...meta, html };
  });
}
```

**Confidence:** HIGH — Vite 5 official docs confirm `query: '?raw'` is the current API. The `as` option was deprecated in Vite 5 (PR #14420).

### Pattern 2: CSS Variable Token System (Per-Block Wrapper)

**What:** Each block defines its tokens on its outermost wrapper `<div>` using inline style. All child elements reference tokens via `var()` in their own inline styles.

**Why this works:** CSS custom properties defined in a parent's inline style attribute inherit to all descendants by default. Child elements CAN use `var(--token)` in their own inline style attributes. (Source: MDN CSS Custom Properties spec — two-dash syntax always inherits.)

**Token architecture — two layers:**

Layer 1: **Shared tokens** (same across all themes) — spacing, radii, typography:
```css
--s-1: 4px; --s-2: 8px; --s-3: 14px; --s-4: 16px; --s-5: 22px; --s-6: 28px;
--r-sm: 10px; --r-md: 14px; --r-lg: 18px;
--font: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
--text: #1a1a1a; --text-body: #4d4d4d; --text-muted: #6b6b6b;
--bg: #ffffff; --bg-subtle: #F4F5F6;
```

Layer 2: **Theme-specific tokens** (change per theme):
```css
--accent: #0b7d5f;              /* primary accent color */
--accent-light: rgba(11,125,95,0.06);   /* subtle bg tint */
--accent-mid: rgba(11,125,95,0.12);     /* icon bg / badge */
--accent-strong: rgba(11,125,95,0.22); /* border emphasis */
--border: rgba(11,125,95,0.25);        /* card border */
--bar: #0b7d5f;                 /* top accent bar solid */
--gradient-start: rgba(11,125,95,0.06); /* gradient top */
```

**Block HTML structure with tokens:**
```html
<div style="
  --accent: #0b7d5f;
  --accent-light: rgba(11,125,95,0.06);
  --accent-mid: rgba(11,125,95,0.12);
  --accent-strong: rgba(11,125,95,0.22);
  --border: rgba(11,125,95,0.25);
  --bar: #0b7d5f;
  --s-4: 16px; --s-5: 22px; --s-6: 28px;
  --r-sm: 10px; --r-md: 14px; --r-lg: 18px;
  --font: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  --text: #1a1a1a; --text-body: #4d4d4d; --text-muted: #6b6b6b;
  border-radius: var(--r-lg);
  font-family: var(--font);
  ...
">
  <div style="height:9px; background: var(--bar);"></div>
  ...
</div>
```

**Theme switching in the app:** The `BlockPreview` component injects the selected theme's token values by overriding the theme-specific properties in the `wrapForPreview()` function — it does NOT modify the block's stored HTML. The block HTML always has its default theme tokens hardcoded; the preview wrapper overrides them at the `:root` level.

```typescript
// lib/html-utils.ts
export function wrapForPreview(html: string, themeTokens: TokenMap): string {
  const cssVars = Object.entries(themeTokens)
    .map(([k, v]) => `  ${k}: ${v};`)
    .join('\n');
  return `<!DOCTYPE html>
<html>
<head>
  <style>
    :root {
${cssVars}
    }
    body { margin: 0; padding: 16px; font-family: -apple-system, sans-serif; }
  </style>
</head>
<body>${html}</body>
</html>`;
}
```

**Confidence:** HIGH — CSS custom property inheritance in inline styles is spec-defined behavior. `var()` in child inline styles referencing parent-defined custom properties is confirmed working per MDN.

### Pattern 3: iframe srcdoc for Block Isolation

**What:** Render block HTML inside an `<iframe>` using the `srcdoc` attribute with a complete HTML document wrapper.

**Sandbox configuration:**
- Use `sandbox="allow-same-origin"` for the full-size preview in the drawer (parent app needs to read `contentDocument.body.scrollHeight` for auto-height).
- Use `sandbox=""` (fully sandboxed) for thumbnail previews where no cross-document access is needed.
- Never add `allow-scripts` — blocks must not run JavaScript, and this keeps the surface clean.

```typescript
// components/preview/BlockPreview.tsx
import { useState, useEffect, useRef } from 'react';

interface BlockPreviewProps {
  html: string;
  themeTokens?: TokenMap;
  scale?: number;         // for thumbnail (0.2-0.3)
  autoHeight?: boolean;   // for drawer preview
}

export function BlockPreview({ html, themeTokens = {}, scale = 1, autoHeight = false }: BlockPreviewProps) {
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [height, setHeight] = useState(400);
  const srcdoc = wrapForPreview(html, themeTokens);

  useEffect(() => {
    if (!autoHeight) return;
    const iframe = iframeRef.current;
    if (!iframe) return;

    const handleLoad = () => {
      const scrollHeight = iframe.contentDocument?.body?.scrollHeight;
      if (scrollHeight) setHeight(scrollHeight + 32); // +32 for body padding
    };

    iframe.addEventListener('load', handleLoad);
    return () => iframe.removeEventListener('load', handleLoad);
  }, [srcdoc, autoHeight]);

  const style = scale < 1
    ? { transform: `scale(${scale})`, transformOrigin: 'top left', width: `${100 / scale}%` }
    : {};

  return (
    <div style={{ overflow: 'hidden', height: scale < 1 ? `${400 * scale}px` : `${height}px` }}>
      <iframe
        ref={iframeRef}
        srcDoc={srcdoc}
        sandbox="allow-same-origin"
        style={{ border: 'none', width: '100%', height: `${height}px`, ...style }}
        title="Block preview"
      />
    </div>
  );
}
```

**Confidence:** HIGH — `iframe srcdoc` pattern is established browser API (MDN). ResizeObserver or onLoad pattern for height is well-documented.

### Pattern 4: Copy Pipeline — Token Resolution to Static Values

**What:** When a user copies a block, ALL `var(--token)` references in inline styles must be replaced with their static computed values. This is a text transformation on the HTML string, not a DOM operation.

**Why text transformation over DOM-walking:**
- DOM-walking requires the iframe to be fully rendered and accessible — introduces timing coupling.
- The token map is already known at copy time — simpler to replace at the string level.
- Works before any iframe is initialized (e.g., background copy operations).

**Two-phase approach:**

Phase A: Build the resolved HTML string from the stored theme's token values:

```typescript
// lib/clipboard.ts

type TokenMap = Record<string, string>;

/**
 * Replaces all var(--token-name) references in an HTML string
 * with their static values from the provided token map.
 *
 * This produces Confluence-safe HTML with no var() references.
 */
export function resolveTokensToStatic(html: string, tokens: TokenMap): string {
  // Replace var(--token-name) and var(--token-name, fallback)
  return html.replace(
    /var\(\s*(--[\w-]+)\s*(?:,\s*[^)]+)?\s*\)/g,
    (match, tokenName) => {
      const value = tokens[tokenName];
      if (value === undefined) {
        console.warn(`Token not found: ${tokenName}. Keeping original.`);
        return match; // keep original if token not in map
      }
      return value;
    }
  );
}

export function buildCopyHtml(block: Block, activeTheme: Theme): string {
  const tokens = mergeTokens(sharedTokens, activeTheme.tokens);
  return resolveTokensToStatic(block.html, tokens);
}
```

**Token map structure:**
```typescript
// src/data/tokens/themes.ts

export const THEMES: Record<string, Theme> = {
  green: {
    id: 'green',
    name: 'Green',
    tokens: {
      '--accent': '#0b7d5f',
      '--accent-light': 'rgba(11,125,95,0.06)',
      '--accent-mid': 'rgba(11,125,95,0.12)',
      '--accent-strong': 'rgba(11,125,95,0.22)',
      '--border': 'rgba(11,125,95,0.25)',
      '--bar': '#0b7d5f',
      '--gradient-start': 'rgba(11,125,95,0.06)',
    },
  },
  navy: {
    id: 'navy',
    name: 'Navy',
    tokens: {
      '--accent': '#1c3f5e',
      '--accent-light': 'rgba(28,63,94,0.06)',
      '--accent-mid': 'rgba(28,63,94,0.12)',
      '--accent-strong': 'rgba(28,63,94,0.22)',
      '--border': 'rgba(28,63,94,0.25)',
      '--bar': '#1c3f5e',
      '--gradient-start': 'rgba(28,63,94,0.07)',
    },
  },
  coral: {
    id: 'coral',
    name: 'Coral',
    tokens: {
      '--accent': '#c05a3a',
      '--accent-light': 'rgba(192,90,58,0.06)',
      '--accent-mid': 'rgba(192,90,58,0.12)',
      '--accent-strong': 'rgba(192,90,58,0.22)',
      '--border': 'rgba(192,90,58,0.25)',
      '--bar': '#c05a3a',
      '--gradient-start': 'rgba(192,90,58,0.06)',
    },
  },
  slate: {
    id: 'slate',
    name: 'Slate',
    tokens: {
      '--accent': '#475569',
      '--accent-light': 'rgba(71,85,105,0.06)',
      '--accent-mid': 'rgba(71,85,105,0.12)',
      '--accent-strong': 'rgba(71,85,105,0.22)',
      '--border': 'rgba(71,85,105,0.25)',
      '--bar': '#475569',
      '--gradient-start': 'rgba(71,85,105,0.06)',
    },
  },
};
```

**Confidence:** HIGH — string-based `var()` replacement is a straightforward regex operation. No browser API uncertainty. Token maps are statically defined.

### Pattern 5: Block JSON Metadata Schema

```typescript
// src/types/block.ts
export interface BlockMeta {
  name: string;                    // "Card V3 — Technology Team"
  slug: string;                    // "card-v3-technology-team"
  category: BlockCategory;         // single category (see below)
  tags: string[];                  // ["card", "team", "lists", "sectioned"]
  description: string;             // 1-2 sentence description
  bestFor: string;                 // "Team pages, project intros, structured content"
  keywords: string[];              // search terms: ["card", "technology", "team", "bug week"]
  compatibleThemes: string[];      // ["green", "navy", "coral", "slate"]
  dateAdded: string;               // ISO 8601: "2026-02-19"
  confluenceCaveats: string;       // "Works on Server/DC. Test flex layout at narrow widths."
  usageNotes: string;              // "Replace section headings and list items. Keep list count 3-5."
}

// Category model: single category (not multi-tag)
// Rationale: single category makes "active category" filtering UI simple and predictable.
// Tags cover secondary associations without making the category filter ambiguous.
export type BlockCategory =
  | 'cards'
  | 'callouts'
  | 'ctas'
  | 'split-panels'
  | 'headers'
  | 'footers'
  | 'steps-lists'
  | 'dividers';
```

**Category rationale:** 8 categories covers the full intended block set (from REQUIREMENTS.md BLOK-01). Single category per block keeps filter chips unambiguous. Tags handle secondary associations (a "steps" block tagged `["numbered", "process", "how-to"]` still appears in keyword search).

**Additional metadata fields beyond the specified set:**
- `tags: string[]` — enables richer keyword search (SRCH-01 v2 requirement)
- `confluenceCaveats: string` — surfaces known issues before copy; reduces support burden

### Pattern 6: Clipboard Utility with Fallback

```typescript
// lib/clipboard.ts

/**
 * Copy a string to clipboard.
 * Uses navigator.clipboard (async, HTTPS-required) with execCommand fallback
 * for HTTP dev environments.
 *
 * IMPORTANT: Call this directly inside a click handler — never after an await
 * (breaks user gesture association in some browsers).
 */
export async function copyToClipboard(text: string): Promise<{ success: boolean; error?: string }> {
  // Primary: Clipboard API (requires HTTPS or localhost)
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(text);
      return { success: true };
    } catch (err) {
      // Fall through to execCommand
    }
  }

  // Fallback: execCommand (deprecated but works on HTTP, all browsers)
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none;';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const success = document.execCommand('copy');
    document.body.removeChild(textarea);
    return success ? { success: true } : { success: false, error: 'execCommand returned false' };
  } catch (err) {
    return { success: false, error: String(err) };
  }
}
```

**Key rule:** The copy call must happen synchronously inside the click handler. In React:
```tsx
// CORRECT — synchronous clipboard call in click handler
<button onClick={() => {
  const html = buildCopyHtml(block, activeTheme);
  copyToClipboard(html).then(({ success }) => {
    if (success) toast.success('Copied!');
  });
}}>
  Copy HTML
</button>
```

**Confidence:** HIGH — Clipboard API HTTPS requirement and execCommand fallback are well-documented (MDN). The gesture-association rule is confirmed by browser behavior reports.

### Pattern 7: Confluence Safe CSS Subset

Defined here before any block is authored. Every block MUST use only CSS from this subset.

**ALLOWED in block inline styles:**

| Property | Notes |
|----------|-------|
| `display: flex` | Universally supported in modern Confluence |
| `display: block` | Safe |
| `display: inline-block` | Safe |
| `display: grid` | Safe on modern Confluence Server/DC; use flex as default for max compatibility |
| `padding`, `margin` | Safe |
| `border`, `border-radius` | Safe |
| `background-color` | Safe — use rgba() and hex |
| `background: linear-gradient(...)` | Safe for subtle gradients |
| `color` | Safe |
| `font-size`, `font-weight`, `line-height` | Safe |
| `font-family` with system fallback stack | Safe — no external fonts |
| `font-style`, `letter-spacing`, `text-transform` | Safe |
| `text-align` | Safe |
| `width`, `max-width`, `min-width` | Safe |
| `height`, `min-height` | Safe |
| `gap`, `align-items`, `justify-content`, `flex`, `flex-direction` | Safe with flex |
| `overflow: hidden` | Mostly safe; use with care on outer wrapper |
| `list-style: none` | Safe |
| `opacity` (static, not animated) | Safe |
| `box-sizing: border-box` | Safe |
| `vertical-align` | Safe |
| `white-space: nowrap` | Safe |
| `cursor: pointer` | Safe |

**PROHIBITED in block inline styles:**

| Property | Why | Alternative |
|----------|-----|-------------|
| `position: fixed` | Stripped by Confluence sanitizer | Use normal flow |
| `position: sticky` | Stripped | Use normal flow |
| `z-index` | Stripped or capped | Not needed for blocks |
| `animation`, `@keyframes` | Stripped entirely | No animations in blocks |
| `transition` | Stripped entirely | No hover transitions in static HTML |
| `box-shadow` | Stripped in some Confluence versions | Use `border` for depth |
| `filter` | Stripped | No effects |
| `clip-path` | Stripped | Use border-radius |
| `backdrop-filter` | Stripped | Not needed |
| `font-family` with external URL | Silently ignored | System font stack only |
| `-webkit-`, `-moz-` vendor prefixes | Behavior varies | Use standard property names |
| `background-image: url(external)` | Stripped | No external images |
| `<script>` tags | Security policy violation | No JS in blocks ever |
| `<link>` tags | Stripped | No external CSS |

**Documentation format:** Create `docs/BLOCK_AUTHORING_GUIDE.md` at project root (not inside `.planning`). Keep it short — 1-2 pages. Link from the app's "Add Block" instructions.

**Confidence:** MEDIUM — CSS stripping behavior confirmed across multiple community sources and Atlassian docs. Exact behavior on EXANTE's specific Confluence Server version should be validated empirically before Phase 3. The conservative subset listed here should work on any Confluence Server/DC 7.x+.

### Anti-Patterns to Avoid

- **`as: 'raw'` in import.meta.glob:** Deprecated in Vite 5. Use `query: '?raw'` with `import: 'default'`. The old `as` option still compiles but TypeScript types are broken and it will be removed.
- **Resolving var() via getComputedStyle on live DOM:** Couples copy logic to a rendered iframe. Requires the iframe to be initialized and the same-origin policy to be satisfied. String-based token replacement is simpler, faster, and works pre-render.
- **Putting Inter font-family in blocks:** Confluence Server cannot load Google Fonts. The `@import url(google fonts)` call is stripped. Use system font stack; Inter will be used in the app UI only.
- **Using `box-shadow` for card depth:** This is in the "unsafe" list for some Confluence instances. Use `border: 1px solid rgba(...)` instead — the existing example blocks correctly do this already.
- **Storing CSS var() definitions in a shared CSS file (not per-block inline):** Blocks must be self-contained. Each block defines its own tokens on its wrapper div. No shared stylesheet dependency — each block is a standalone HTML snippet.
- **Using `sandbox=""` (fully sandboxed) for the drawer preview:** With no `allow-same-origin`, the parent React app cannot read `iframe.contentDocument.body.scrollHeight` for auto-height. Use `sandbox="allow-same-origin"` for the full preview.

---

## Don't Hand-Roll

| Problem | Don't Build | Use Instead | Why |
|---------|-------------|-------------|-----|
| Block file auto-discovery | Manual import registry | `import.meta.glob` with `query: '?raw'` | Registry gets stale; glob is zero-config |
| HTML isolation | `dangerouslySetInnerHTML` with style scoping | `iframe srcdoc` | Complete browsing context isolation; no style leakage possible |
| Clipboard API fallback | Complex browser detection | Simple `isSecureContext` check + textarea execCommand fallback | Two-branch fallback covers all cases; libraries add no value |
| CSS var() resolution | Custom CSS parser | Regex replace on known token set | Token map is finite and controlled; no edge cases |
| Theme switching | CSS-in-JS runtime | Token map object swap + `wrapForPreview()` re-render | Simpler, no dependencies, fast |
| Block metadata typing | Zod/yup validation | TypeScript interface + assertion | Block authors are controlled internal devs; full validation overkill for Phase 1 |

---

## Common Pitfalls

### Pitfall 1: Vite 5 `import.meta.glob` Syntax Change
**What goes wrong:** Using `{ as: 'raw' }` syntax from Vite 2-4. TypeScript types are incorrect; may produce `undefined` instead of strings.
**Why it happens:** Training data and older tutorials use the old syntax. Many blog posts still show `{ as: 'raw' }`.
**How to avoid:** Always use `{ query: '?raw', import: 'default', eager: true }`. Verify with the current Vite docs at https://vite.dev/guide/features.html#glob-import.
**Warning signs:** `typeof htmlFiles['./blocks/foo/block.html']` is `'object'` not `'string'`; `html` prop is undefined.

### Pitfall 2: `var()` in Block Inline Styles Not Resolving
**What goes wrong:** Block uses `background-color: var(--accent)` in a child element's inline style, but `--accent` is only defined in the `:root` of the srcdoc `<style>` tag, not on any ancestor element. Result: unresolved `var()`.
**Why it happens:** CSS custom properties only cascade down the DOM tree. If the token is defined at `:root` level in the `<style>` tag of the srcdoc document, it DOES cascade to all elements. But if it's only on a specific wrapper div's inline style, child elements can only access it through inheritance.
**How to avoid:** In `wrapForPreview()`, always define tokens on `:root` in the injected `<style>` block (for preview). In block HTML source files, define tokens on the outermost wrapper div inline style. Both approaches work; be consistent.
**Warning signs:** Block renders with missing colors/spacing in preview but looks fine when inline styles have hardcoded values.

### Pitfall 3: Clipboard Fails Silently in Vite Dev Server (HTTP)
**What goes wrong:** `navigator.clipboard.writeText()` is undefined or throws `NotAllowedError` when running `npm run dev` (Vite serves on HTTP by default). The copy button appears to do nothing.
**Why it happens:** `navigator.clipboard` only works in secure contexts (HTTPS or localhost). Vite dev server on non-localhost URLs is HTTP.
**How to avoid:** Implement the `execCommand` textarea fallback from day one (see Pattern 6). Vite's dev server is `localhost` which IS a secure context, so this mainly affects remote dev environments.
**Warning signs:** Copy button has no error but clipboard is empty; `console.warn` shows `NotAllowedError`.

### Pitfall 4: iframe Auto-Height Flash/Jank
**What goes wrong:** The iframe shows at a fixed height, then jumps to the correct height on load, causing layout shift.
**Why it happens:** HTML must be parsed and rendered inside the iframe before `scrollHeight` is available. The `onLoad` event fires after initial render but may be slightly delayed on complex blocks.
**How to avoid:** (1) Set an initial reasonable height (400px) before the load event fires. (2) Use `onLoad` (not `setTimeout`) to read `scrollHeight`. (3) Add `+32px` buffer for body padding. (4) Add a skeleton/shimmer overlay during the load event.
**Warning signs:** Gallery cards visually snap/jump when first rendered.

### Pitfall 5: Theme Token Names Not Matching in Static Resolution
**What goes wrong:** Block HTML uses `var(--accent-color)` but the theme token map has `'--accent'`. The regex replacement finds no match. The copied HTML still contains `var(--accent-color)`.
**Why it happens:** Token naming was not enforced across all blocks.
**How to avoid:** Define the canonical token vocabulary ONCE in `src/data/tokens/` before writing any blocks. Enforce it in BLOCK_AUTHORING_GUIDE.md. Consider a simple validation script that greps block HTML for any `var()` not in the token vocab.
**Warning signs:** Copy-pasted HTML in Confluence has text like `var(--accent-color)` visible as literal text value.

### Pitfall 6: `box-sizing: border-box` Missing on Card Elements
**What goes wrong:** Two-column flex layouts overflow their container because padding is added to the declared width, not subtracted. The footer two-column block already uses `box-sizing:border-box` correctly — new blocks must also.
**Why it happens:** `box-sizing` doesn't inherit by default.
**How to avoid:** Add `box-sizing: border-box` to any element that uses explicit `width` + `padding` together. This is in the allowed CSS subset.

---

## Code Examples

### Block Discovery Pipeline (Complete)

```typescript
// src/data/index.ts
// Source: Vite 5 official docs https://vite.dev/guide/features.html#glob-import

import type { Block, BlockMeta } from '../types/block';

const htmlFiles = import.meta.glob('./blocks/*/block.html', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

const metaFiles = import.meta.glob('./blocks/*/meta.json', {
  eager: true,
}) as Record<string, { default: BlockMeta }>;

let _cache: Block[] | null = null;

export function loadBlocks(): Block[] {
  if (_cache) return _cache;

  _cache = Object.entries(htmlFiles).map(([htmlPath, html]) => {
    const slug = htmlPath.match(/\.\/blocks\/([^/]+)\/block\.html/)?.[1];
    if (!slug) throw new Error(`Could not extract slug from: ${htmlPath}`);

    const metaPath = `./blocks/${slug}/meta.json`;
    const meta = (metaFiles[metaPath] as { default: BlockMeta })?.default;
    if (!meta) throw new Error(`Missing meta.json for block: ${slug}`);

    return { ...meta, slug, html } satisfies Block;
  });

  return _cache;
}

export function getBlockBySlug(slug: string): Block | undefined {
  return loadBlocks().find(b => b.slug === slug);
}
```

### wrapForPreview — Token Injection for Preview

```typescript
// src/lib/html-utils.ts

import type { TokenMap } from '../types/block';
import { SHARED_TOKENS } from '../data/tokens/shared';

export function buildTokenCss(tokens: TokenMap): string {
  return Object.entries(tokens)
    .map(([k, v]) => `  ${k}: ${v};`)
    .join('\n');
}

export function wrapForPreview(html: string, themeTokens: TokenMap = {}): string {
  const allTokens = { ...SHARED_TOKENS, ...themeTokens };
  const cssVars = buildTokenCss(allTokens);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    :root {
${cssVars}
    }
    body {
      margin: 0;
      padding: 16px;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #1a1a1a;
    }
  </style>
</head>
<body>${html}</body>
</html>`;
}
```

### resolveTokensToStatic — Copy Pipeline

```typescript
// src/lib/clipboard.ts

import type { Block, TokenMap } from '../types/block';
import { SHARED_TOKENS } from '../data/tokens/shared';
import { THEMES } from '../data/tokens/themes';

/**
 * Resolves all var(--token-name) references in HTML string to static values.
 * Produces Confluence-safe HTML with no CSS custom property references.
 */
export function resolveTokensToStatic(html: string, tokens: TokenMap): string {
  return html.replace(
    /var\(\s*(--[\w-]+)\s*(?:,\s*[^)]+)?\s*\)/g,
    (_match, tokenName: string) => {
      const value = tokens[tokenName];
      if (value === undefined) {
        console.warn(`[confluence-kit] Unresolved token: ${tokenName}`);
        return _match; // return unchanged — don't silently break
      }
      return value;
    }
  );
}

export function buildConfluenceHtml(block: Block, themeId: string): string {
  const theme = THEMES[themeId];
  if (!theme) throw new Error(`Unknown theme: ${themeId}`);
  const tokens: TokenMap = { ...SHARED_TOKENS, ...theme.tokens };
  return resolveTokensToStatic(block.html, tokens);
}
```

### Theme Definitions (Complete V1 Set)

```typescript
// src/data/tokens/themes.ts

export interface Theme {
  id: string;
  name: string;
  description: string;
  tokens: TokenMap;
}

export const THEMES: Record<string, Theme> = {
  green: {
    id: 'green',
    name: 'Green',
    description: 'EXANTE teal-green brand palette',
    tokens: {
      '--accent':         '#0b7d5f',
      '--accent-light':   'rgba(11,125,95,0.06)',
      '--accent-mid':     'rgba(11,125,95,0.12)',
      '--accent-strong':  'rgba(11,125,95,0.22)',
      '--border':         'rgba(11,125,95,0.25)',
      '--bar':            '#0b7d5f',
      '--gradient-start': 'rgba(11,125,95,0.06)',
    },
  },
  navy: {
    id: 'navy',
    name: 'Navy',
    description: 'Deep navy brand palette',
    tokens: {
      '--accent':         '#1c3f5e',
      '--accent-light':   'rgba(28,63,94,0.06)',
      '--accent-mid':     'rgba(28,63,94,0.12)',
      '--accent-strong':  'rgba(28,63,94,0.22)',
      '--border':         'rgba(28,63,94,0.25)',
      '--bar':            '#1c3f5e',
      '--gradient-start': 'rgba(28,63,94,0.07)',
    },
  },
  coral: {
    id: 'coral',
    name: 'Coral',
    description: 'Warm coral — for attention and warmth',
    tokens: {
      '--accent':         '#c05a3a',
      '--accent-light':   'rgba(192,90,58,0.06)',
      '--accent-mid':     'rgba(192,90,58,0.12)',
      '--accent-strong':  'rgba(192,90,58,0.22)',
      '--border':         'rgba(192,90,58,0.25)',
      '--bar':            '#c05a3a',
      '--gradient-start': 'rgba(192,90,58,0.06)',
    },
  },
  slate: {
    id: 'slate',
    name: 'Slate',
    description: 'Cool neutral — for understated or reference content',
    tokens: {
      '--accent':         '#475569',
      '--accent-light':   'rgba(71,85,105,0.06)',
      '--accent-mid':     'rgba(71,85,105,0.12)',
      '--accent-strong':  'rgba(71,85,105,0.22)',
      '--border':         'rgba(71,85,105,0.25)',
      '--bar':            '#475569',
      '--gradient-start': 'rgba(71,85,105,0.06)',
    },
  },
};
```

**Rationale for coral and slate:**
- **Coral (#c05a3a):** Warm earthy orange-red. Works with the existing brand (EXANTE's green and navy are cool tones — a warm complementary accent adds range without clashing). Useful for callouts that need to express attention/warning without the clinical sharpness of red.
- **Slate (#475569):** Professional cool gray. Fits corporate neutrality — ideal for reference docs, FAQ sections, or any content where brand color would feel too promotional.

### Shared Token Definitions

```typescript
// src/data/tokens/shared.ts

export const SHARED_TOKENS: Record<string, string> = {
  // Spacing scale
  '--s-1': '4px',
  '--s-2': '8px',
  '--s-3': '14px',
  '--s-4': '16px',
  '--s-5': '22px',
  '--s-6': '28px',

  // Border radii
  '--r-sm': '10px',
  '--r-md': '14px',
  '--r-lg': '18px',

  // Typography
  '--font': "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",

  // Text colors
  '--text':      '#1a1a1a',
  '--text-body': '#4d4d4d',
  '--text-muted': '#6b6b6b',

  // Surfaces
  '--bg':        '#ffffff',
  '--bg-subtle': '#F4F5F6',
};
```

### Block meta.json Example

```json
{
  "name": "Card V3 — Technology Team",
  "slug": "card-v3-technology-team",
  "category": "cards",
  "tags": ["card", "team", "sectioned", "lists", "accent-bar"],
  "description": "A polished card with a top accent bar, sectioned list groups, and a closing italic callout. Ideal for team briefings and structured update content.",
  "bestFor": "Team pages, Bug Week announcements, project kick-offs",
  "keywords": ["card", "technology", "team", "bug week", "sectioned", "lists"],
  "compatibleThemes": ["navy", "green", "slate"],
  "dateAdded": "2026-02-19",
  "confluenceCaveats": "Flex layout — test at narrow page widths. Gradient background works on modern Confluence Server 7.x+.",
  "usageNotes": "Replace the title, subtitle, section headings, and list items. Keep 3-5 items per section for visual balance. The closing italic line works best as a motivating tagline."
}
```

---

## State of the Art

| Old Approach | Current Approach | When Changed | Impact |
|--------------|------------------|--------------|--------|
| `import.meta.glob('./blocks/*.html', { as: 'raw' })` | `import.meta.glob('./blocks/*/block.html', { query: '?raw', import: 'default', eager: true })` | Vite 5 (2023) | Must use new syntax — old `as` option deprecated |
| `document.execCommand('copy')` as primary | `navigator.clipboard.writeText()` as primary + `execCommand` as fallback | ~2020 | `execCommand` is deprecated; `navigator.clipboard` is the standard but needs fallback |
| `dangerouslySetInnerHTML` for HTML preview | `iframe srcdoc` | Pattern shift ~2019-2021 | iframe provides complete isolation; dangerouslySetInnerHTML causes style leakage |
| DOM `getComputedStyle` for CSS var resolution | Direct string token replacement | N/A — design decision | String replacement is deterministic, no timing issues, no DOM dependency |

**Deprecated/outdated:**
- `{ as: 'raw' }` in Vite import.meta.glob: deprecated in Vite 5, use `{ query: '?raw' }`
- `document.execCommand('copy')`: deprecated Web API, still works as fallback
- `react-frame-component`: unnecessary wrapper; native iframe srcdoc is simpler

---

## Open Questions

1. **CSS var() stripping in EXANTE's specific Confluence Server version**
   - What we know: Confluence sometimes strips `var()` in inline styles. Existing blocks use hardcoded hex and work.
   - What's unclear: Whether EXANTE's version strips `var()` or supports it. The copy pipeline resolves to static values anyway (safe default), but preview behavior could differ if testing in Confluence.
   - Recommendation: Don't block Phase 1 on this. Build both paths (var() for preview, static for copy). Validate in Confluence during Phase 3 (BLOK-05 requirement). The resolve-at-copy approach is correct regardless.

2. **iframe `sandbox` attribute and the `allow-same-origin` security tradeoff**
   - What we know: `sandbox="allow-same-origin"` allows the parent to read `contentDocument.body.scrollHeight`. Without it, auto-height doesn't work.
   - What's unclear: Whether `sandbox="allow-same-origin"` creates any meaningful security risk for an internal tool with no user-provided HTML input (blocks are authored by team members).
   - Recommendation: Use `sandbox="allow-same-origin"` for the drawer preview (needed for height). For card thumbnails, prefer `sandbox=""` (fully isolated, fixed height, no height calculation needed).

3. **Theme-switching UX — block HTML stores default theme or is theme-neutral**
   - What we know: Blocks must have token variables hardcoded in their wrapper div's inline style (for Confluence copy). The app preview overrides these at `:root` level via the `wrapForPreview()` wrapper.
   - What's unclear: Should the block's stored HTML use the "default" theme tokens (e.g., green for green blocks, navy for navy blocks), or should all blocks default to a neutral theme with no hardcoded colors?
   - Recommendation: Store each block with its "natural" default theme tokens hardcoded (green for the two green-family blocks, navy for the card). The `wrapForPreview()` function's `:root` override takes precedence for preview. At copy time, the user's selected theme is applied via `resolveTokensToStatic()`.

---

## Sources

### Primary (HIGH confidence)
- Vite official docs (https://vite.dev/guide/features.html) — `import.meta.glob` API, `query: '?raw'` syntax
- MDN Web Docs: CSS Custom Properties (https://developer.mozilla.org/en-US/docs/Web/CSS/Using_CSS_custom_properties) — inheritance behavior, var() in inline styles
- MDN Web Docs: Clipboard API (https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText) — HTTPS requirement, secure context
- MDN Web Docs: iframe srcdoc (https://developer.mozilla.org/en-US/docs/Web/API/HTMLIFrameElement/srcdoc) — srcdoc attribute, sandbox
- GitHub PR #14420 vitejs/vite — confirms `as` option deprecated in favor of `query`

### Secondary (MEDIUM confidence)
- ishadeed.com "CSS Variables With Inline Styles" — practical patterns for CSS custom properties in inline style attributes
- community.atlassian.com and Atlassian support docs — Confluence HTML macro CSS behavior; inline styles stripping
- multiple WebSearch results confirming Clipboard API fallback patterns (corroborated by MDN)

### Tertiary (LOW confidence — needs validation)
- Confluence-specific CSS property stripping behavior (box-shadow, animation, etc.) — sourced from community reports through 2024; EXANTE's specific Confluence Server version must be tested empirically

---

## Metadata

**Confidence breakdown:**
- Standard stack: HIGH — no new libraries; all browser APIs and Vite built-ins
- Architecture (file structure, patterns): HIGH — confirmed Vite 5 API; CSS spec confirmed; well-established iframe pattern
- Token system: HIGH — CSS custom property inheritance confirmed by MDN spec
- Clipboard pipeline: HIGH — two-branch approach (native API + execCommand) is well-documented
- Confluence CSS subset: MEDIUM — conservative list from community sources; empirical validation needed for EXANTE's version
- Block visual design (5 placeholder blocks): HIGH — quality bar set by existing examples; patterns are clear from BRAND.md

**Research date:** 2026-02-19
**Valid until:** 2026-09-19 (stable APIs; Vite major versions may change glob API again; recheck before using)
