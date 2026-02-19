# Block Authoring Guide

A concise reference for creating blocks in Confluence Kit. All blocks must follow these rules to render correctly in the Confluence HTML macro.

---

## 1. Block File Structure

Each block lives in its own folder under `src/data/blocks/`:

```
src/data/blocks/
  {slug}/
    block.html    ← raw HTML with inline CSS tokens + slot markers
    meta.json     ← block metadata (see Section 6)
```

Adding a new folder with these two files **automatically registers the block** — no manual imports needed. The app discovers blocks via `import.meta.glob` at build time.

**Slug format:** lowercase, hyphenated (e.g., `card-v3-technology-team`, `callout`, `cta-button-banner`).

---

## 2. Token Vocabulary

Tokens are defined as CSS custom properties on the **outermost wrapper div's inline style**. All child elements reference them via `var(--token-name)` in their own inline styles.

### Shared tokens (same across all themes)

| Token | Value | Purpose |
|-------|-------|---------|
| `--s-1` | `4px` | Spacing XS |
| `--s-2` | `8px` | Spacing SM |
| `--s-3` | `14px` | Spacing MD- |
| `--s-4` | `16px` | Spacing MD |
| `--s-5` | `22px` | Spacing LG |
| `--s-6` | `28px` | Spacing XL |
| `--r-sm` | `10px` | Border radius SM |
| `--r-md` | `14px` | Border radius MD |
| `--r-lg` | `18px` | Border radius LG |
| `--font` | system stack | Font family |
| `--text` | `#1a1a1a` | Primary text |
| `--text-body` | `#4d4d4d` | Body text |
| `--text-muted` | `#6b6b6b` | Muted/secondary text |
| `--bg` | `#ffffff` | Surface white |
| `--bg-subtle` | `#F4F5F6` | Subtle background |

### Theme-specific tokens (vary per active theme)

| Token | Purpose |
|-------|---------|
| `--accent` | Primary accent color (solid hex) |
| `--accent-light` | Subtle background tint (rgba, ~6% opacity) |
| `--accent-mid` | Icon background / badge fill (rgba, ~12% opacity) |
| `--accent-strong` | Emphasis border / highlight (rgba, ~22% opacity) |
| `--border` | Card border color (rgba, ~25% opacity) |
| `--bar` | Top accent bar (solid, same as `--accent`) |
| `--gradient-start` | Gradient top value (rgba, ~6% opacity) |

---

## 3. Allowed CSS Properties

Use only these properties in block inline styles. All others risk being stripped by Confluence.

| Property | Notes |
|----------|-------|
| `display: flex` | Default for layouts |
| `display: block` | Safe |
| `display: inline-block` | Safe |
| `display: grid` | Safe on Confluence Server 7.x+; prefer flex for max compatibility |
| `padding`, `margin` | Safe |
| `border`, `border-radius` | Safe |
| `background-color` | Use hex or rgba |
| `background: linear-gradient(...)` | Safe for subtle gradients |
| `color` | Safe |
| `font-size`, `font-weight`, `line-height` | Safe |
| `font-family` (system stack only) | No external fonts |
| `font-style`, `letter-spacing`, `text-transform` | Safe |
| `text-align` | Safe |
| `width`, `max-width`, `min-width` | Safe |
| `height`, `min-height` | Safe |
| `gap`, `align-items`, `justify-content` | Safe with flex |
| `flex`, `flex-direction` | Safe |
| `overflow: hidden` | Use on outer wrapper with care |
| `list-style: none` | Safe |
| `opacity` (static value, not animated) | Safe |
| `box-sizing: border-box` | Safe; required when using `width` + `padding` together |
| `vertical-align` | Safe |
| `white-space: nowrap` | Safe |
| `cursor: pointer` | Safe |

---

## 4. Prohibited CSS Properties

| Property | Why Prohibited | Alternative |
|----------|---------------|-------------|
| `position: fixed` | Stripped by Confluence sanitizer | Normal flow |
| `position: sticky` | Stripped | Normal flow |
| `z-index` | Stripped or capped to 0 | Not needed for blocks |
| `animation`, `@keyframes` | Stripped entirely | No animations in Confluence blocks |
| `transition` | Stripped entirely | No hover effects in static HTML |
| `box-shadow` | Stripped in some Confluence versions | Use `border: 1px solid rgba(...)` |
| `filter` | Stripped | No image/element effects |
| `clip-path` | Stripped | Use `border-radius` for shape |
| `backdrop-filter` | Stripped | Not needed |
| `font-family` with external URL | Silently ignored | System font stack only |
| `-webkit-`, `-moz-` vendor prefixes | Behavior varies by version | Standard property names only |
| `background-image: url(external)` | External URLs stripped | No external images |
| `<script>` tags | Security policy violation | No JS ever |
| `<link>` tags | Stripped by sanitizer | No external CSS |

---

## 5. Block HTML Template

```html
<div style="
  --accent: #0b7d5f;
  --accent-light: rgba(11,125,95,0.06);
  --accent-mid: rgba(11,125,95,0.12);
  --accent-strong: rgba(11,125,95,0.22);
  --border: rgba(11,125,95,0.25);
  --bar: #0b7d5f;
  --gradient-start: rgba(11,125,95,0.06);
  --s-4: 16px; --s-5: 22px; --s-6: 28px;
  --r-sm: 10px; --r-md: 14px; --r-lg: 18px;
  --font: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
  --text: #1a1a1a; --text-body: #4d4d4d; --text-muted: #6b6b6b;
  --bg: #ffffff; --bg-subtle: #F4F5F6;
  font-family: var(--font);
  border-radius: var(--r-lg);
  overflow: hidden;
  max-width: 680px;
  margin: 0 auto;
">
  <!-- Top accent bar -->
  <div style="height: 9px; background: var(--bar);"></div>

  <!-- Content -->
  <div style="padding: var(--s-6); background: var(--bg);">
    <h2 style="color: var(--text); font-size: 18px; font-weight: 700; margin: 0 0 var(--s-3) 0;">
      <!-- slot:title -->Block Title<!-- /slot:title -->
    </h2>
    <p style="color: var(--text-body); font-size: 14px; line-height: 1.6; margin: 0;">
      <!-- slot:body -->Block body content here.<!-- /slot:body -->
    </p>
  </div>
</div>
```

**Key rules:**
- Define ALL tokens used in the block on the outermost wrapper div's inline style
- Children reference tokens via `var(--token-name)` — they inherit from the parent
- Use `<!-- slot:name -->...<!-- /slot:name -->` markers around editable text regions
- Blocks must be self-contained — no shared stylesheet dependency

---

## 6. meta.json Schema

```json
{
  "name": "Card V3 — Technology Team",
  "slug": "card-v3-technology-team",
  "category": "cards",
  "tags": ["card", "team", "sectioned", "lists", "accent-bar"],
  "description": "A polished card with top accent bar and sectioned list groups. Ideal for team briefings.",
  "bestFor": "Team pages, Bug Week announcements, project kick-offs",
  "keywords": ["card", "technology", "team", "bug week", "sectioned"],
  "compatibleThemes": ["navy", "green", "slate"],
  "dateAdded": "2026-02-19",
  "confluenceCaveats": "Flex layout — test at narrow page widths. Gradient background works on Confluence Server 7.x+.",
  "usageNotes": "Replace the title, subtitle, section headings, and list items. Keep 3-5 items per section for visual balance."
}
```

**Field reference:**

| Field | Type | Description |
|-------|------|-------------|
| `name` | string | Human-readable display name |
| `slug` | string | Matches folder name; used as URL identifier |
| `category` | string | One of: `cards`, `callouts`, `ctas`, `split-panels`, `headers`, `footers`, `steps-lists`, `dividers` |
| `tags` | string[] | Secondary associations for richer search |
| `description` | string | 1-2 sentences about the block |
| `bestFor` | string | Short hint for when to use this block |
| `keywords` | string[] | Search index terms |
| `compatibleThemes` | string[] | Theme IDs this block looks good with (subset of: `green`, `navy`, `coral`, `slate`) |
| `dateAdded` | string | ISO 8601 date — enables "newest" sort |
| `confluenceCaveats` | string | Known issues or compatibility notes |
| `usageNotes` | string | Instructions for editors replacing content |
