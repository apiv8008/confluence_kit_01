# EXANTE Brand Reference

**Compiled:** 2026-02-19
**Sources:** Brandfetch, exante.eu website analysis, user-provided example blocks

## Colors

### Official Brand Colors (from exante.eu)
| Name | Hex | Usage |
|------|-----|-------|
| Primary Green | `#007F39` | Official brand green — CTAs, primary accents |
| Dark Green | `#085431` | User-confirmed brand green — darker variant |
| Light Green | `#26BF6B` | Light accent, hover states |
| River Bed | `#4E5D60` | Secondary accent |

### Colors Extracted from Existing Blocks
| Name | Hex | Usage |
|------|-----|-------|
| Teal Green | `#0b7d5f` | Primary accent in green-themed blocks (steps, footers) |
| Dark Navy | `#1c3f5e` | Primary accent in navy-themed blocks (card V3) |
| Near Black | `#1a1a1a` | Primary text |
| Dark Text | `#242B2D` | Primary text (website) |
| Body Text | `#2a2a2a` | Body text in steps block |
| Muted Text | `#4d4d4d` | Secondary/body text |
| Secondary Text | `#49575B` | Secondary text (website) |
| Light Muted | `#6b6b6b` | Tertiary/caption text |
| Subtle Gray | `#94A4A9` | Neutral accent |
| Light Border | `#dfe7e3` | Card borders (green-themed) |
| Light BG | `#E9EDEE` | Background accent |
| Near White BG | `#F4F5F6` | Section backgrounds |

### Color Observations
- Blocks use **two accent themes**: a **green family** (`#0b7d5f`, `#085431`, `#007F39`) and a **navy family** (`#1c3f5e`)
- Brand green appears in rgba overlays for subtle backgrounds: `rgba(11,125,95,0.06)`, `rgba(11,125,95,0.12)`, `rgba(11,125,95,0.22)`
- Navy appears similarly: `rgba(28,63,94,0.06)`, `rgba(28,63,94,0.07)`, `rgba(28,63,94,0.25)`
- Gradients used: `linear-gradient(180deg, rgba(color,0.06-0.07) 0%, #ffffff 45-55%)`

## Typography

### Fonts
| Font | Role | Source |
|------|------|--------|
| **Inter** | Primary — headings and body | User confirmed ("love Inter"), confirmed on exante.eu |
| **FoxSans** | Secondary — special use | exante.eu (custom/proprietary) |
| System stack fallback | Confluence blocks | `-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif` |

### Type Scale (from blocks)
| Element | Size | Weight | Letter Spacing |
|---------|------|--------|----------------|
| Section label (uppercase) | 12px | 800-900 | 0.9-1px |
| Body text | 13-15px | normal | default |
| Card title | 16-18px | 900 | -0.3px |
| Section heading | 24px | 900 | -0.3px |
| List items | 13-14px | normal | default |
| Italic callout | inherit | 700 | default |

### Weight Usage
- **900 (Black)**: Titles, labels, bold inline text, step numbers
- **800**: Uppercase category labels
- **700 (Bold)**: Callout text, emphasis
- **Normal (400)**: Body text, list items

## Spacing & Radii

### Border Radii (from blocks)
| Size | Value | Usage |
|------|-------|-------|
| Small | 10px | Cards, icon containers, inner elements |
| Medium | 14px | Inner containers, secondary cards |
| Large | 18px | Outer wrapper cards |

### Spacing Patterns
- Card padding: 16-28px
- Inner container padding: 14-16px
- Gap between flex items: 10-16px
- List item vertical margin: 8px
- Section bottom margin: 14-20px
- Top accent bar height: 9px

## Design Patterns

### Card Structure
1. Outer wrapper with rounded corners, subtle gradient bg, 1px border
2. Optional top accent bar (solid color, 9px height)
3. Content area with generous padding
4. Uppercase label → title → description → content sections

### List Styling
- Custom bullets using colored `<span>` elements (`•` character)
- Flex layout for bullet alignment: `display:flex; gap:10px`
- Brand-colored bullets, muted text for content

### Icon/Number Badges
- Square with rounded corners (28-32px, border-radius:10px)
- Brand color background at 12% opacity: `rgba(brand, 0.12)`
- Brand color text, weight 900

### Subtle Backgrounds
- Gradient: top has brand color at 6-7% opacity, fading to white
- Inner containers: brand color at 6% opacity solid
- Never fully saturated backgrounds — always very subtle tints

## Token System Recommendation

For the CSS variable token system in blocks:

```css
/* Primary palette */
--brand: #085431;          /* Dark green — user-specified */
--brand-accent: #0b7d5f;  /* Teal green — from existing blocks */
--brand-navy: #1c3f5e;    /* Navy — from existing blocks */

/* Text */
--text: #1a1a1a;
--text-body: #4d4d4d;
--text-muted: #6b6b6b;

/* Surfaces */
--bg: #ffffff;
--bg-subtle: #F4F5F6;
--border: #dfe7e3;

/* Spacing scale */
--s-1: 4px;
--s-2: 8px;
--s-3: 14px;
--s-4: 16px;
--s-5: 22px;
--s-6: 28px;

/* Radii */
--r-sm: 10px;
--r-md: 14px;
--r-lg: 18px;

/* Typography */
--font: Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
```

---
*Compiled: 2026-02-19*
*Note: Inter font must be loaded via Google Fonts in the app UI. For Confluence blocks, the system font stack is the fallback since external fonts cannot be loaded in the HTML macro.*
