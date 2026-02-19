# Phase 1: Foundation - Context

**Gathered:** 2026-02-19
**Status:** Ready for planning

<domain>
## Phase Boundary

Prove the technical core: iframe isolation for block preview, CSS variable token system with theme support, clipboard pipeline that resolves tokens to static values, block data auto-discovery, and Confluence-safe CSS subset documentation. Deliver 5 production-quality placeholder blocks as validation artifacts.

</domain>

<decisions>
## Implementation Decisions

### Token vocabulary & themes
- Token system supports multiple color themes — not just one accent color
- Ship V1 with 3-4 themes: green (#0b7d5f family), navy (#1c3f5e family), plus 1-2 complementary palettes (Claude picks — e.g., warm/coral, neutral/slate)
- Themes are switchable per block — users can toggle between compatible themes before copying
- Each block has a curated list of 2-3 compatible themes (not every block supports every theme)
- Themes are placeholders for now — user plans to replace with final brand themes later
- Shared tokens across all themes: spacing scale, radii, typography (Inter + system fallback)
- Theme-specific tokens: accent color, accent-light (rgba overlay), border tint, gradient tint

### Block file layout
- Claude's discretion on folder structure (folder-per-block vs flat) — pick what works best for Vite `import.meta.glob` auto-discovery
- JSON metadata includes: name, slug, category, description, best-for hint, keywords, compatible themes, date added (ISO), confluence caveats, usage notes
- Date added field enables "newest" sort in gallery
- Category assignment (single vs multiple tags) at Claude's discretion — pick what makes filtering intuitive
- Claude decides on any additional metadata fields that support the gallery and copy features

### Placeholder blocks (5 total, production quality)
- Refactor 3 existing example blocks with tokens + slots:
  1. Card V3 (Technology Team) — card with accent bar, sectioned lists
  2. Footer Two-Column Cards — split panel with icon-accented lists
  3. How It Works Steps — numbered steps with descriptions
- Create 2 new blocks at production visual quality:
  4. Callout — info/warning variant via theme switch (one template, tone changes with theme)
  5. CTA/Button Banner — call-to-action block
- All 5 blocks must be at full visual polish — these ship as real blocks in Phase 3
- Design quality bar: must look like a senior Figma designer built them (subtle gradients, custom elements, thoughtful details)

### Confluence testing strategy
- EXANTE uses Confluence Server/Data Center (not Cloud)
- Existing blocks use hardcoded hex values and work in Confluence
- Build both paths: var() in gallery preview AND resolved static values at copy time
- Confluence validation happens later (user will test manually) — don't block development on it
- Assume var() will be stripped at copy time (safe default) but keep both paths so we can optimize later if var() survives

### Claude's Discretion
- Folder structure for blocks (folder-per-block vs flat)
- Category model (single category vs multi-tag)
- Additional metadata fields beyond the specified set
- Specific complementary theme palettes (beyond green and navy)
- Safe CSS subset documentation format and location
- Clipboard API implementation details and fallback strategy
- iframe sandbox attribute configuration

</decisions>

<specifics>
## Specific Ideas

- User's existing blocks in `data/blocks/examples/` are the visual quality standard — match or exceed this level
- Brand reference in `.planning/BRAND.md` has detailed color, typography, and spacing analysis
- Callout block should work as both info (cool color) and warning (warm color) via theme switching — single HTML template, different theme applied
- User emphasized: blocks must NOT look boring corporate. Subtle gradients, custom-styled bullets, accent bars, heavy typography — the existing examples demonstrate this standard

</specifics>

<deferred>
## Deferred Ideas

- Full page layout guidance (beyond just listing blocks) — users struggle with assembling complete pages even with blocks at hand. Recipes (Phase 5) must communicate visual page structure, not just block order. This is a critical UX insight for Phase 5 planning.

</deferred>

---

*Phase: 01-foundation*
*Context gathered: 2026-02-19*
