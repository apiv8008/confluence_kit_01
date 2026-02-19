# Technology Stack

**Project:** Confluence Kit — Internal HTML Block Gallery
**Researched:** 2026-02-19
**Confidence note:** All external research tools (WebSearch, WebFetch, Context7) were unavailable in this environment. Versions and ecosystem state are based on training knowledge (cutoff January 2025). Every version marked [VERIFY] must be confirmed against npm before use.

---

## Core Stack (Already Decided — Not Researched Here)

| Technology | Version | Purpose |
|------------|---------|---------|
| Vite | ~5.x | Build tool, dev server |
| React | ~18.x | UI framework |
| TypeScript | ~5.x | Type safety |
| Tailwind CSS | ~3.x | App UI styling (NOT used in block HTML output) |

---

## Recommended Supporting Stack

### UI Component Primitives

| Technology | Version [VERIFY] | Purpose | Why |
|------------|------------------|---------|-----|
| shadcn/ui | CLI-based (no npm version) | Drawer, Dialog, Command palette, Tooltip | shadcn/ui is the dominant React component library pattern in 2024-2025. Components are copy-pasted into your project (no runtime dependency), built on Radix UI primitives + Tailwind. Gives full ownership — no vendor lock-in, no breaking upstream changes. Directly integrates with Tailwind. Ships Drawer (built on Vaul), Dialog (Radix), Command (cmdk), Sheet, Tooltip, Badge, Button — all needed for this app. |
| @radix-ui/react-* | ~1.x [VERIFY] | Accessibility primitives (underlying shadcn/ui) | Radix UI provides WAI-ARIA compliant, unstyled headless primitives. Used transitively through shadcn/ui. If not using shadcn/ui, use Radix directly. |
| vaul | ~0.9.x [VERIFY] | Mobile-native drawer component | Underlies shadcn/ui's Drawer component. Best-in-class gesture-aware bottom/side drawer for React. No alternative matches its feel. |
| cmdk | ~0.2.x [VERIFY] | Command palette / fuzzy search input | Underlies shadcn/ui's Command component. The standard for React command palettes — used by Vercel, Linear, etc. Direct drop-in for block search. |

**Why shadcn/ui over alternatives:**
- Headless UI (Tailwind Labs): good but fewer components, no command palette, requires more assembly
- Mantine: excellent but adds its own styling system that conflicts with Tailwind; too heavyweight for this app
- Chakra UI: v3 is a major rewrite; ecosystem still stabilizing
- MUI: Material Design aesthetic conflicts with premium internal tool goal; too opinionated

---

### Toast Notifications

| Technology | Version [VERIFY] | Purpose | Why |
|------------|------------------|---------|-----|
| sonner | ~1.x [VERIFY] | Toast notifications for copy-to-clipboard feedback | Sonner is the recommended toast library for shadcn/ui projects (explicitly listed in shadcn docs). Tiny bundle, zero dependencies, native CSS animations, works perfectly with Tailwind. Single-line integration: `<Toaster />` in layout + `toast.success("Copied!")` at call site. Replaced react-hot-toast as the community standard in 2023-2024. |

**Why sonner over react-hot-toast:**
- shadcn/ui recommends sonner, so integration is seamless
- Better TypeScript types
- More composable (promise toasts, action buttons)
- Smaller bundle than react-hot-toast

**Why not react-toastify:** Too heavy, opinionated CSS, not aligned with Tailwind patterns.

---

### Clipboard Operations

| Technology | Version [VERIFY] | Purpose | Why |
|------------|------------------|---------|-----|
| Native Clipboard API (no library) | Browser built-in | Copy HTML strings to clipboard | `navigator.clipboard.writeText()` is supported in all modern browsers (Chrome 66+, Firefox 63+, Safari 13.1+). Internal tool targeting desktop Confluence users — no legacy browser support needed. Zero bundle cost. Async, returns Promise — pair with sonner toast on resolution. No library needed. |
| use-clipboard-copy (optional fallback) | ~0.3.x [VERIFY] | Fallback if Clipboard API unavailable | Only add if testing reveals HTTPS/permission issues in the target cloud deployment. Most cloud environments are HTTPS, so Clipboard API will work. Add the library only if needed — do not pre-add. |

**Why no clipboard library by default:** The native API is the right answer for a modern internal tool. Adding a wrapper library for a two-line operation adds unnecessary dependency weight. The common reason to use libraries (IE11 fallback, execCommand) does not apply here.

---

### HTML Preview / Safe Rendering

| Technology | Version [VERIFY] | Purpose | Why |
|------------|------------------|---------|-----|
| Sandboxed iframe | Browser built-in | Live preview of HTML blocks | Best-in-class isolation for rendering arbitrary HTML. Use `srcDoc` prop with a `sandbox` attribute (`sandbox="allow-same-origin"` or stricter). Prevents JavaScript execution from block HTML, prevents style bleed into the gallery app, provides accurate Confluence-like rendering. No library needed. |
| DOMPurify | ~3.x [VERIFY] | Sanitize HTML before display in non-iframe contexts | If any context renders block HTML outside an iframe (e.g., a thumbnail snippet), DOMPurify strips dangerous tags/attributes. Maintained, fast, browser-native, used by Atlassian/Google/Facebook. TypeScript types included via `@types/dompurify`. |

**Architecture decision — iframe vs dangerouslySetInnerHTML:**
- **Use iframe for full block previews** (the detail drawer live preview). Inline styles in blocks will not pollute the gallery app's Tailwind styles. The iframe creates a clean rendering context matching what Confluence shows.
- **Use DOMPurify + dangerouslySetInnerHTML** only for small thumbnail snippets where iframe overhead is too heavy. Confluence blocks use inline styles only (no `<script>` tags), so the attack surface is low, but DOMPurify is still the correct discipline.
- **Never use raw dangerouslySetInnerHTML** on unsanitized HTML in a context with a real DOM.

---

### Search and Filtering

| Technology | Version [VERIFY] | Purpose | Why |
|------------|------------------|---------|-----|
| fuse.js | ~7.x [VERIFY] | Client-side fuzzy search over block metadata | Fuse.js is the standard for small-dataset fuzzy search in React apps. JSON metadata (10-12 blocks initially, maybe 50-100 long-term) is tiny — no server needed. Fuse.js runs in-memory with no indexing step. Supports weighted field search (name, tags, category, description). Zero config to start, customizable threshold. |
| Array.filter() for category/tag filters | N/A | Deterministic category and tag filtering | Simple filter on block metadata fields (category: "cards" | "callouts" | etc.). No library needed — plain JS filter is correct and fast for this dataset size. |

**Why fuse.js over alternatives:**
- Minisearch: better for larger datasets (1000+ items), more complex setup
- Lunr.js: older, less maintained, larger bundle
- Flexsearch: fast but API is verbose for this use case
- Algolia/Typesense: server-side, overkill for 50-100 items, costs money

For 10-100 blocks, fuse.js with a 300ms debounce is imperceptibly fast and adds ~24KB gzipped to the bundle.

---

### State Management

| Technology | Version [VERIFY] | Purpose | Why |
|------------|------------------|---------|-----|
| React built-ins (useState, useReducer, useContext) | React 18 | UI state: selected block, filter state, drawer open/closed | This app has simple, shallow state. No async server state. No cross-tree state complexity. Built-ins are correct — adding Zustand or Redux would be over-engineering. |
| URL search params (React Router or native) | N/A | Shareable filter/search state | Consider encoding active filter + search query in URL params so employees can bookmark/share filtered views. This is zero-dependency with native `URLSearchParams` + `window.history.pushState`. |

**Why no Zustand/Jotai/Redux:**
Gallery filter state + "which drawer is open" does not warrant an external state library. The rule of thumb: add state management when prop drilling exceeds 3 levels or when state must persist across unrelated component trees. This app does not hit that bar.

---

### Routing

| Technology | Version [VERIFY] | Purpose | Why |
|------------|------------------|---------|-----|
| React Router v6 | ~6.x [VERIFY] | Optional: `/blocks/:id` URLs, `/recipes` route | Only needed if the app has more than one "page" (gallery view + recipes view + optional block detail page). React Router v6 is the standard. TanStack Router is emerging but React Router v6 is mature and sufficient. |

**Minimum viable routing:** If Recipes is just a tab on the gallery page and the block detail is a drawer (not a page), a single-page layout with no router is simpler. Add React Router only when you have 2+ distinct routes.

---

### Dev Tooling

| Technology | Version [VERIFY] | Purpose | Why |
|------------|------------------|---------|-----|
| Prettier | ~3.x [VERIFY] | Code formatting | Standard. No config needed for basic usage. |
| ESLint | ~9.x [VERIFY] | Linting | Vite's scaffold includes ESLint. Keep it. Add `eslint-plugin-react-hooks` if not present. |
| Vitest | ~1.x [VERIFY] | Unit tests | Ships with Vite ecosystem, same config file, no Jest setup overhead. Use for testing: (1) HTML sanitization logic, (2) search/filter functions, (3) clipboard utility functions. Not needed for UI component tests in V1. |

---

## Installation Snapshot

These are the libraries that need explicit installation (core stack assumed already scaffolded):

```bash
# UI primitives — install shadcn/ui via CLI, which pulls Radix + Vaul + cmdk
npx shadcn@latest init
npx shadcn@latest add drawer dialog command tooltip sheet badge button

# Toast
npm install sonner

# HTML sanitization
npm install dompurify
npm install -D @types/dompurify

# Fuzzy search
npm install fuse.js

# Testing
npm install -D vitest

# (Optional — add only if needed)
npm install react-router-dom
```

**What NOT to install:**
- `react-hot-toast` — replaced by sonner for this stack
- `react-toastify` — heavy, opinionated, not Tailwind-aligned
- `clipboard` / `copy-to-clipboard` / `react-copy-to-clipboard` — native API is sufficient
- `sanitize-html` — DOMPurify is faster and more maintained
- `xss` — DOMPurify supersedes this
- `react-markdown` — not needed; blocks are HTML, not markdown
- `styled-components` / `emotion` — conflicts with Tailwind approach
- `framer-motion` — Tailwind animations + Radix built-ins are sufficient; framer-motion adds ~40KB gzipped
- `react-query` / `swr` — no async server data fetching; JSON imported at build time
- `zustand` / `jotai` / `recoil` — state is shallow enough for React built-ins

---

## Alternatives Considered

| Category | Recommended | Alternative | Why Not |
|----------|-------------|-------------|---------|
| Component library | shadcn/ui | Mantine, Chakra UI | Mantine adds its own styling system (CSS modules), conflicts with Tailwind. Chakra UI v3 is a major rewrite with ecosystem instability. |
| Component library | shadcn/ui | Headless UI | Fewer components; no command/search primitive; requires more assembly time |
| Toast | sonner | react-hot-toast | react-hot-toast is older, sonner is what shadcn/ui recommends |
| HTML preview | sandboxed iframe | dangerouslySetInnerHTML | Style bleed: block inline styles would pollute gallery UI |
| HTML preview | sandboxed iframe | react-frame-component | Native iframe with srcDoc is simpler; react-frame-component is a thin wrapper with no benefit here |
| Search | fuse.js | Minisearch | Minisearch better for 1000+ items; overkill complexity for this dataset |
| State | React built-ins | Zustand | App state is shallow; external store adds complexity without benefit |
| Routing | React Router v6 | TanStack Router | TanStack Router excellent but adds complexity; React Router v6 is sufficient |

---

## Confidence Assessment

| Decision | Confidence | Basis | Notes |
|----------|------------|-------|-------|
| shadcn/ui as component system | HIGH | Strong training signal; dominant pattern in 2024 React ecosystem | Verify current CLI version |
| sonner for toasts | HIGH | shadcn/ui explicitly recommends sonner (as of training cutoff) | Verify version |
| Native Clipboard API | HIGH | MDN/browser support well-documented; browser support stable | No version concern |
| Sandboxed iframe for preview | HIGH | Fundamental browser security pattern; no library risk | No version concern |
| DOMPurify for sanitization | HIGH | Industry standard; used by Atlassian (Confluence itself) | Verify v3 is current |
| fuse.js for fuzzy search | MEDIUM | Dominant in its niche but Minisearch gaining ground | Verify fuse.js v7 is current |
| React built-ins for state | HIGH | No external state warranted at this complexity level | Architectural decision, not library version |
| Vitest for testing | HIGH | Standard in Vite ecosystem | Verify v1/v2 status |
| React Router v6 | MEDIUM | Consider whether routing is even needed before adding | Evaluate at implementation time |

---

## Sources

**Note:** All external research tools were unavailable during this research session (WebSearch, WebFetch, Context7 all permission-denied). The following sources should be consulted during implementation to verify current versions:

- shadcn/ui docs: https://ui.shadcn.com/docs
- sonner npm: https://www.npmjs.com/package/sonner
- DOMPurify releases: https://github.com/cure53/DOMPurify/releases
- fuse.js docs: https://www.fusejs.io/
- Radix UI: https://www.radix-ui.com/
- Vaul (drawer): https://github.com/emilkowalski/vaul
- cmdk: https://cmdk.paco.me/
- Vitest: https://vitest.dev/

**Confidence degradation due to missing verification:** All versions tagged [VERIFY] are from training data (cutoff January 2025) and must be confirmed against npm/official docs before committing to package.json.
