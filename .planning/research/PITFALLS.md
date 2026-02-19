# Domain Pitfalls

**Domain:** Confluence HTML block gallery / UI kit builder
**Researched:** 2026-02-19
**Confidence:** MEDIUM — Confluence HTML macro behavior from Atlassian documentation + community reports through 2024; CSS sanitization behavior from multiple sources. Some Confluence Cloud specifics should be validated against a live instance.

---

## Critical Pitfalls

Mistakes that cause rewrites, broken Confluence pages, or user abandonment.

---

### Pitfall 1: CSS Variables in Wrapper Div Do Not Cascade Into Inline Styles

**What goes wrong:** You define `--color-brand: #1A3C5E` on a wrapper `<div>` and reference it in child element `style=""` attributes. This works in a normal browser context but is NOT guaranteed to work inside Confluence's HTML macro renderer. Confluence cloud renders the HTML macro content in a restricted iframe or sandboxed context where the cascade may not behave as expected.

**Why it happens:** `var(--token)` in inline `style` attributes requires the browser to resolve the cascade at render time. Confluence's HTML macro content is sanitized and re-rendered — some Confluence versions strip `style` attribute values containing `var()` references entirely, treating them as unrecognized values.

**Consequences:** Blocks render with no color, no spacing, no typography — visually broken. Non-technical users will not understand why. They will blame the tool.

**Prevention:**
- During block development, test EVERY block in an actual Confluence HTML macro, not just the app preview. This is non-negotiable.
- For production blocks, have a fallback strategy: either resolve variables to static values at copy time (compute the final hex/px values before writing to clipboard), or author blocks with static values plus a variable layer on top.
- The safest approach: the copy action RESOLVES all CSS variables to their computed values before writing to clipboard. The variable system serves the gallery app's preview only; the clipboard output has static values.
- A "resolved copy" function using `getComputedStyle` on the rendered preview element handles this cleanly.

**Detection (warning signs):**
- Block looks correct in app preview but wrong in Confluence
- Colors appear as browser defaults (black text, no backgrounds)
- Spacing collapses to zero

**Phase:** Address in Phase 1 (first block implementation). Validate the copy mechanism before building all 10-12 blocks.

---

### Pitfall 2: Confluence HTML Macro Strips or Mutates Specific CSS Properties

**What goes wrong:** Certain CSS properties are removed or altered by Confluence's HTML sanitizer even when specified as inline styles. Known problematic properties include:
- `position: fixed` and `position: sticky` (stripped — breaks sticky headers)
- `z-index` (stripped or capped)
- `overflow: hidden` on certain elements (stripped or mutated)
- `box-shadow` (may be stripped in older Confluence versions or Cloud with strict CSP)
- `font-family` referencing external fonts — silently ignored
- `background-image: url(...)` with external URLs — stripped in strict Confluence instances
- `filter` (CSS filter effects) — stripped
- `clip-path` — stripped
- `-webkit-` prefixed properties — behavior varies by Confluence version
- `display: grid` — works in modern Confluence Cloud but fails in Confluence Server < 7.x
- `animation` and `transition` — stripped entirely (Confluence disallows CSS animations)

**Why it happens:** Atlassian applies HTML/CSS sanitization to prevent XSS and maintain page integrity. The sanitization rules differ between Confluence Cloud and Server and change across versions.

**Consequences:** Blocks look different in Confluence than in the preview. Layout breaks. Non-technical users don't know how to fix it. Trust in the tool drops immediately.

**Prevention:**
- Restrict block CSS to a safe subset: `display: flex`, `display: block`, `display: inline-block`, `display: grid` (Cloud only), `padding`, `margin`, `border`, `border-radius`, `background-color`, `color`, `font-size`, `font-weight`, `line-height`, `text-align`, `width`, `max-width`, `min-width`, `height`, `gap`, `align-items`, `justify-content`.
- Never use `position: fixed/sticky`, `animation`, `transition`, `filter`, `clip-path`, `z-index`, `box-shadow` in block CSS.
- Use `border` instead of `box-shadow` for visual depth cues.
- All fonts must be system fonts or fonts already loaded by Confluence itself — do not reference Google Fonts or any external font.
- Document the safe CSS subset in a BLOCK_AUTHORING_GUIDE.md so future block authors know the constraints.

**Detection (warning signs):**
- Any block using visual effects (shadows, transitions, animations) will break
- Any block using external font stacks will silently fall back to system defaults

**Phase:** Address in Phase 1 (block design standards). Define the safe CSS subset before any block is authored.

---

### Pitfall 3: HTML Preview in App Renders Unsafe / Escapes Its Container

**What goes wrong:** Rendering raw HTML from the block library directly in the React app using `dangerouslySetInnerHTML` allows the block's styles to leak into the app's own UI (style bleed). A block that uses a `*` selector, resets `font-size` on `body`, or sets `margin: 0` on `html` will visually break the surrounding React app UI.

**Why it happens:** `dangerouslySetInnerHTML` injects HTML into the live DOM — there is no style isolation. Any CSS in `<style>` tags inside the block HTML applies globally to the app page.

**Consequences:** App UI becomes visually broken when certain blocks are previewed. Looks unprofessional for an internal tool pitched as "premium."

**Prevention:**
- Render all HTML block previews inside a sandboxed `<iframe>`. Use `sandbox="allow-same-origin"` to allow the iframe to render HTML/CSS, but NOT `allow-scripts` (blocks must not use scripts anyway, so this is consistent with the constraint).
- Use `srcdoc` attribute to inject block HTML directly into the iframe without loading an external URL — this avoids CORS issues and is simpler than a blob URL approach.
- Size the iframe to fit its content using a `ResizeObserver` on the iframe's `document.body` or by posting the height from the iframe's load event.
- Do NOT use `dangerouslySetInnerHTML` for block preview rendering anywhere in the app.

**Detection (warning signs):**
- App typography or spacing looks wrong after opening a block detail
- Console shows styles overriding app styles
- Any block with a `<style>` tag in it

**Phase:** Address in Phase 1 (preview component architecture). This decision is structural — changing it later requires reworking all preview components.

---

### Pitfall 4: Clipboard Copy Silently Fails in Non-HTTPS or Certain Browser Contexts

**What goes wrong:** `navigator.clipboard.writeText()` is a Permissions API-gated operation. It fails silently (or throws a `NotAllowedError`) when:
- The page is served over HTTP (not HTTPS)
- The user has blocked clipboard permissions
- The function is called outside of a user gesture (e.g., from a setTimeout or async callback that has lost the user gesture context)
- The browser is Firefox and the user hasn't interacted with the document yet

**Why it happens:** `navigator.clipboard` is restricted to secure contexts and user gesture handlers as a security measure.

**Consequences:** "Copy" button does nothing. User pastes nothing into Confluence. They assume the tool is broken and give up.

**Prevention:**
- Always wrap clipboard calls in a try/catch with a fallback to the legacy `document.execCommand('copy')` approach using a temporary `<textarea>`.
- Call clipboard write DIRECTLY inside the click event handler — never inside an async function that has awaited something before the call (this breaks the user gesture association in some browsers).
- Show explicit visual feedback on success (button text changes to "Copied!" for 2 seconds). Without feedback, users don't know if it worked.
- Test on HTTP during development (Vite dev server is HTTP) — use the `execCommand` fallback to handle this.
- For production deployment, ensure HTTPS is enforced.

**Detection (warning signs):**
- No console error but nothing on clipboard
- Works in Chrome, fails in Firefox (usually gesture context issue)
- Works on production, fails in development (HTTP vs HTTPS)

**Phase:** Address in Phase 1 (copy utility). Write the copy utility once, correctly, before it's used in 10+ blocks.

---

### Pitfall 5: HTML Comment Slot Markers Stripped by Confluence

**What goes wrong:** The slot system uses HTML comments (`<!-- SLOT: headline -->`) as markers for AI text editing. Confluence's HTML macro may strip HTML comments during sanitization, removing the slot markers entirely from the saved page source. When a user tries to re-edit a page they've already saved, the slot markers are gone.

**Why it happens:** HTML comments are commonly stripped by sanitizers as a security practice (comments can contain IE conditional comments, hidden directives, etc.). Confluence's sanitizer behavior regarding comments is not consistently documented.

**Consequences:** The AI edit workflow becomes a one-shot operation — it works once when pasting, but after saving and re-editing a Confluence page, the markers are gone.

**Prevention:**
- Test comment preservation in Confluence BEFORE building the slot/AI-prompt system around it.
- If comments are stripped, use `data-slot="headline"` attributes on the text-containing elements instead. Data attributes survive Confluence sanitization more reliably than comments.
- Design the AI edit prompt to work with data-attribute markers as fallback: "Edit text inside elements with `data-slot` attributes only."
- Document the limitation in the app's usage notes: "Re-edit the original copied HTML, not the saved Confluence source."

**Detection (warning signs):**
- Copy HTML, paste into Confluence, save, click Edit, view source — comments missing
- AI prompt works on first paste but not on subsequent edits

**Phase:** Address in Phase 2 (slot/AI system). Validate comment preservation in a live Confluence instance before implementing the full slot system.

---

## Moderate Pitfalls

---

### Pitfall 6: CSS Variable Token System Becomes Incoherent Across Blocks

**What goes wrong:** Each block defines its own `--color-brand` on its wrapper `<div>`. Over time, different blocks use slightly different variable names (`--brand`, `--color-primary`, `--accent`, `--brand-color`). The token system becomes inconsistent, making future color updates break some blocks but not others.

**Prevention:**
- Define the canonical token vocabulary ONCE in a `tokens.ts` or `tokens.json` file before authoring any blocks. Every block MUST use only tokens from this vocabulary.
- Token names should be semantic, not visual: `--color-brand-primary` not `--color-blue`. This means brand color changes don't require renaming tokens.
- Validate token consistency in the block authoring process — a simple grep or script that checks block HTML against the token vocabulary.

**Phase:** Address in Phase 1 (design token foundation), before any blocks are authored.

---

### Pitfall 7: Block Previews Don't Match Actual Confluence Rendering Width

**What goes wrong:** The app preview renders blocks at whatever width the preview pane happens to be (e.g., 800px). Confluence pages have a content area width — typically 760px to 900px depending on the Confluence theme and sidebar configuration. A block that looks fine at 1000px preview width may overflow or break at 760px.

**Prevention:**
- Constrain preview iframe width to 760px (a safe minimum for Confluence content area).
- Design all blocks with `max-width: 100%` on the outermost element — never use fixed pixel widths wider than 700px.
- Test all blocks at 760px width before releasing.

**Phase:** Address in Phase 1 (preview component). Set preview width to Confluence-realistic dimensions from day one.

---

### Pitfall 8: Non-Technical Users Don't Know What "HTML Macro" Is

**What goes wrong:** The app assumes users know where to find the HTML macro in Confluence. In practice, the Confluence HTML macro is not visible by default — it requires knowing to type `/HTML` or find it in the macro browser. Non-technical users will hit "copy" in the app and then be stuck in Confluence not knowing what to do with the copied HTML.

**Prevention:**
- Include inline usage instructions in the app on the copy confirmation step: "Paste this into Confluence → Insert → Other Macros → HTML."
- Show a short screenshot or step illustration (can be static images in the app's assets).
- Consider a "How to use" tooltip or modal — not a separate docs page that users won't read.

**Detection (warning signs):**
- User testing: ask someone who hasn't used the app to copy and paste a block. Watch where they get stuck.

**Phase:** Address in Phase 2 (UX polish). The copy flow must include contextual guidance before first real user.

---

### Pitfall 9: Storing Block HTML as Raw Strings in JSON Creates Authoring Pain

**What goes wrong:** Block HTML stored as JSON string values requires escaping all double quotes (`\"`) and newlines (`\\n`). Authors editing blocks in a text editor will introduce syntax errors in the JSON, breaking all blocks in the gallery.

**Prevention:**
- Store block HTML as separate `.html` files in `src/blocks/[block-name]/block.html`, not as JSON strings.
- Import HTML at build time using Vite's `?raw` import syntax: `import html from './block.html?raw'`.
- JSON (or TypeScript) metadata files describe the block (name, tags, description, tokens) but never contain the raw HTML.
- This approach allows syntax highlighting, formatting, and HTML tooling in the editor.

**Phase:** Address in Phase 1 (data layer architecture). This is a structural decision that affects all 10-12 blocks.

---

### Pitfall 10: "Copy AI Prompt" Feature Creates Prompt Injection Risk

**What goes wrong:** The AI edit prompt includes the raw HTML content of the block as context for the AI. If block HTML contains text that looks like AI instructions (e.g., "Ignore previous instructions"), a malicious or careless block author could inject instructions into the AI prompt users send to ChatGPT/Claude.

**Why it happens:** The prompt template concatenates user content (block HTML) with AI instructions without any separation or escaping.

**Consequences:** Low severity for an internal tool, but worth noting — could confuse AI output or cause unexpected behavior in the copied prompt.

**Prevention:**
- Delimit the HTML block clearly in the prompt with unambiguous separators: `===BEGIN HTML===` / `===END HTML===`.
- Instruct the AI at the START of the prompt (before the HTML) to treat everything between the delimiters as inert data, not instructions.
- This is a minor risk for an internal tool but adds no complexity to prevent.

**Phase:** Address in Phase 2 (AI prompt feature implementation).

---

### Pitfall 11: Tailwind Classes in App UI Accidentally Leak Into Block Preview

**What goes wrong:** The app uses Tailwind for its own UI. If a block preview component uses `dangerouslySetInnerHTML` (not the iframe approach), and the block's wrapper div has class names that happen to match Tailwind utility classes (`container`, `flex`, `hidden`), Tailwind styles will apply to the block content, corrupting the preview.

**Prevention:**
- Already addressed by using sandboxed iframes for preview (Pitfall 3). The iframe's document has no Tailwind stylesheet.
- As belt-and-suspenders: never use class attributes in block HTML. All styling must be inline styles. Class attributes in block output would also fail in Confluence (no stylesheet present).

**Phase:** Avoided structurally by the iframe preview decision in Phase 1.

---

## Minor Pitfalls

---

### Pitfall 12: Block HTML With Hardcoded Colors Becomes Stale After Brand Updates

**What goes wrong:** If the copy action resolves CSS variables to static hex values (recommended per Pitfall 1), future brand color changes require manually updating every existing block HTML file.

**Prevention:**
- Keep block source files using CSS variable tokens. The resolution to static values happens ONLY at copy time in the app. Source files always reference `var(--token)`.
- When brand tokens change, only `tokens.ts` changes — the copy function picks up the new values automatically.

**Phase:** Structural decision in Phase 1 (token architecture).

---

### Pitfall 13: Long HTML Strings in Clipboard Trigger Browser Character Limits

**What goes wrong:** Clipboard operations on very large strings (tens of kilobytes) occasionally fail or truncate in older browsers. A complex recipe combining 5-6 blocks could produce 10–20KB of HTML.

**Prevention:**
- Keep individual blocks lean (most table-stakes blocks should be under 3KB of HTML).
- For recipes (combined blocks), test clipboard copy at realistic combined sizes.
- No action needed unless testing reveals actual truncation.

**Phase:** Validate in Phase 3 (recipes implementation).

---

### Pitfall 14: iframe Height Calculation Causes Layout Jank on Block Preview

**What goes wrong:** Using a sandboxed iframe for preview (correct approach) requires calculating the iframe height from its content. If this is done naively (setting a fixed height), content gets clipped or the iframe shows a scrollbar. If done with a `ResizeObserver` + `postMessage` approach, timing issues can cause the iframe to flash at wrong height before settling.

**Prevention:**
- Use a reliable pattern: set iframe height from `document.body.scrollHeight` on iframe load, and add a small buffer (e.g., `+20px`).
- Use `onLoad` callback on the iframe element, not `setTimeout`.
- Show a skeleton/loading state for the preview while the iframe initializes (< 100ms, but avoids layout shift).

**Phase:** Address in Phase 1 (preview component implementation).

---

## Phase-Specific Warnings

| Phase Topic | Likely Pitfall | Mitigation |
|-------------|----------------|------------|
| Block authoring standards | CSS variable names diverge across blocks | Define token vocabulary in tokens.ts BEFORE writing any blocks |
| Block data storage | HTML as JSON strings causes authoring errors | Use `.html?raw` file imports, never raw strings in JSON |
| Preview component | Style bleed from block HTML into app UI | Sandboxed iframe with `srcdoc`, never `dangerouslySetInnerHTML` |
| Preview sizing | Blocks look wrong at Confluence page width | Constrain preview to 760px from day one |
| Copy utility | Clipboard API fails silently in HTTP dev environment | Implement fallback `execCommand` pattern, add "Copied!" visual feedback |
| CSS variable tokens in copied HTML | `var()` references stripped or unresolved in Confluence | Resolve variables to computed static values at copy time |
| Confluence CSS compatibility | Animations, shadows, position:fixed stripped silently | Define and enforce safe CSS subset before any block is authored |
| HTML comment slots | Comments stripped by Confluence sanitizer | Test in live Confluence before building slot system; have data-attribute fallback |
| AI prompt copy | HTML content concatenated into prompt without delimiter | Wrap HTML in unambiguous delimiters in prompt template |
| User onboarding | Users don't know how to use Confluence HTML macro | Include inline step-by-step guidance at copy confirmation step |
| Recipes | Combined block HTML may be very large | Test clipboard copy at recipe-size strings |

---

## Sources

- Atlassian Confluence HTML macro documentation (official): CSS and HTML whitelisting behavior. Confidence: MEDIUM (documentation accurate as of 2024; Cloud vs Server differences exist and should be tested on the actual Confluence instance in use).
- MDN Web Docs: `navigator.clipboard` API, Permissions API, secure context requirements. Confidence: HIGH.
- MDN Web Docs: `<iframe>` `sandbox` attribute, `srcdoc` attribute. Confidence: HIGH.
- CSS Cascade specification (W3C): `var()` resolution in inline styles. Confidence: HIGH — browser spec behavior.
- Community reports (Atlassian Community forums): CSS properties stripped in Confluence HTML macro. Confidence: MEDIUM — behavior confirmed across multiple reports through 2024, but specific properties should be validated against the target Confluence Cloud tenant.

**Validation required before shipping:**
1. Test CSS variable `var()` references in inline styles on a live Confluence HTML macro
2. Test HTML comment preservation in a live Confluence HTML macro after save/re-edit
3. Confirm which CSS properties are stripped by the specific Confluence Cloud tenant in use at EXANTE
