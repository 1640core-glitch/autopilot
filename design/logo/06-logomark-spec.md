# Hellas Logomark Specification

**Role:** UI Designer 2
**Based on:** 03-graphic-spec.md, 04-logo-concepts.md, 07-usage-guidelines.md
**Input symbols:** svg/concept-a-symbol.svg · svg/concept-b-symbol.svg · svg/concept-c-symbol.svg
**Output:** 6 logomark SVGs (horizontal + stacked × 3 concepts)

---

## Usage Switching Thresholds (source: 07-usage-guidelines.md §2.1)

| Container Width | Configuration |
|---|---|
| ≥ 160px | Horizontal logomark (symbol left, wordmark right) |
| 80–159px | Stacked logomark (symbol above, wordmark centered below) |
| 32–79px | Symbol only |

---

## Layout Principles

**Horizontal:** Symbol at 60×60 (scale 0.6 of 100×100 viewBox), wordmark right, baseline aligned per concept rule. Minimum canvas width: 240px.

**Stacked:** Symbol at 80×80 (scale 0.8 of 100×100 viewBox), wordmark centered below. Minimum canvas height: 140px. Wordmark width constrained via `textLength` to the concept-specified ratio of the symbol bounding box.

**Embedded geometry:** All symbol paths and shapes are embedded directly in each logomark SVG. No cross-file `<image>` or `<use xlink:href>` references.

---

## Concept A: STOA

**Colors:** Mark `#1C1C1E` · Background `#F5F2ED`
**Font:** `'Adobe Caslon Pro', Georgia, 'Times New Roman', serif` · weight 600 · letter-spacing −0.02em
**Base unit:** U = 20px · Clear space: 20px (1U) on all sides

### A1 — Horizontal

**SVG file:** `svg/concept-a-logomark-horizontal.svg`

| Property | Value |
|---|---|
| viewBox | `0 0 240 100` |
| Canvas | 240×100 px |
| Background | `#F5F2ED` full canvas rect |

**Symbol placement:**

| Property | Value |
|---|---|
| Transform | `translate(20, 20) scale(0.6)` |
| Rendered size | 60×60 px |
| Position (top-left) | x=20, y=20 |
| Right edge | x=80 |

**Inter-element spacing:**

| Measurement | Value | Derivation |
|---|---|---|
| Symbol → wordmark gap | 32 px | 1.618U (φU) from symbol right edge |
| Wordmark x start | 112 px | 80 + 32 |

**Wordmark placement:**

| Property | Value |
|---|---|
| x | 112 |
| y (baseline) | 53 |
| text-anchor | start |
| font-size | 28 |
| Alignment note | Cap tops (y ≈ 33) align with column capital (abacus) top at y = 20 + 0.6 × 21.5 = 32.9 px. This positions the wordmark per A1 spec: "cap-height aligned with column capital baseline." |

---

### A2 — Stacked

**SVG file:** `svg/concept-a-logomark-stacked.svg`

| Property | Value |
|---|---|
| viewBox | `0 0 120 146` |
| Canvas | 120×146 px |
| Background | `#F5F2ED` full canvas rect |

**Symbol placement:**

| Property | Value |
|---|---|
| Transform | `translate(20, 20) scale(0.8)` |
| Rendered size | 80×80 px |
| Position (top-left) | x=20, y=20 |
| Bottom edge | y=100 |

**Inter-element spacing:**

| Measurement | Value | Derivation |
|---|---|---|
| Symbol bottom → wordmark top | 12 px | 0.618U from symbol bottom edge |
| Wordmark baseline y | 122 | 100 + 12 + cap-height (≈10 at font-size 14) |

**Wordmark placement:**

| Property | Value |
|---|---|
| x | 60 (canvas center) |
| y (baseline) | 122 |
| text-anchor | middle |
| font-size | 14 |
| textLength | 49.6 px (= 62% of 80 px symbol bounding box width) |
| lengthAdjust | spacing |
| Alignment note | Wordmark centered below symbol. textLength constrains visual width to 62% of the rendered symbol bounding box (80 px). |

---

## Concept B: KYKLOS

**Colors:** Mark `#EDE9E3` · Background `#0B1F3A` · Accent `#C4922A`
**Font:** `'Neue Haas Grotesk', 'Helvetica Neue', Helvetica, Arial, sans-serif` · weight 500 · letter-spacing 0
**Base unit:** U = D/10 = 7.6 px (original scale) · Clear space: 8 px (horizontal), 20 px (stacked, expanded to satisfy 140 px minimum height)

### B1 — Horizontal

**SVG file:** `svg/concept-b-logomark-horizontal.svg`

| Property | Value |
|---|---|
| viewBox | `0 0 240 76` |
| Canvas | 240×76 px |
| Background | `#0B1F3A` full canvas rect |

**Symbol placement:**

| Property | Value |
|---|---|
| Transform | `translate(8, 8) scale(0.6)` |
| Rendered size | 60×60 px |
| Position (top-left) | x=8, y=8 |
| Right edge | x=68 |
| Ring center (canvas) | x=38, y=38 (= 8 + 0.6 × 50) |

**Inter-element spacing:**

| Measurement | Value | Derivation |
|---|---|---|
| Symbol → wordmark gap | 20 px | Extra breathing room for circular mark (per B1 spec) |
| Wordmark x start | 88 px | 68 + 20 |

**Wordmark placement:**

| Property | Value |
|---|---|
| x | 88 |
| y (baseline) | 48 |
| text-anchor | start |
| font-size | 28 |
| Alignment note | Vertically centered on ring: cap mid-height (baseline − cap-height/2) aligns with ring center y=38. Baseline = 38 + 10 = 48. |

---

### B2 — Stacked

**SVG file:** `svg/concept-b-logomark-stacked.svg`

| Property | Value |
|---|---|
| viewBox | `0 0 120 150` |
| Canvas | 120×150 px |
| Background | `#0B1F3A` full canvas rect |

**Symbol placement:**

| Property | Value |
|---|---|
| Transform | `translate(20, 20) scale(0.8)` |
| Rendered size | 80×80 px |
| Ring outer diameter (rendered) | 60.8 px (= 76 × 0.8) |
| Bottom edge | y=100 |

**Inter-element spacing:**

| Measurement | Value | Source |
|---|---|---|
| Symbol bottom → wordmark top | 16 px | Per B2 stacked gap spec |
| Wordmark baseline y | 126 | 100 + 16 + cap-height (≈10 at font-size 14) |

**Wordmark placement:**

| Property | Value |
|---|---|
| x | 60 (canvas center) |
| y (baseline) | 126 |
| text-anchor | middle |
| font-size | 14 |
| textLength | 48.6 px (= 80% of 60.8 px ring diameter) |
| lengthAdjust | spacing |
| Alignment note | Wordmark centered below symbol. textLength constrains visual width to 80% of the rendered ring outer diameter. |

---

## Concept C: LOGOS

**Colors:** Mark `#0E0E0E` · Background `#E6E1D8` · Secondary `#7A6545`
**Font:** `'IBM Plex Mono', 'Courier New', Courier, monospace` · weight 400 · letter-spacing +0.04em
**Base unit:** U = 10 px · Clear space: 10 px (horizontal), 20 px (stacked, expanded to satisfy 140 px minimum height)

**Note on horizontal layout:** Per C1 spec, the stele field plane and the wordmark plane are separate. The symbol group embeds its own `#0E0E0E` background rect, creating a distinct dark inscription area on the light canvas. The wordmark is placed outside this area, gap measured from the stele field right edge.

### C1 — Horizontal

**SVG file:** `svg/concept-c-logomark-horizontal.svg`

| Property | Value |
|---|---|
| viewBox | `0 0 240 80` |
| Canvas | 240×80 px |
| Background | `#E6E1D8` full canvas rect |

**Symbol placement:**

| Property | Value |
|---|---|
| Transform | `translate(10, 10) scale(0.6)` |
| Rendered size | 60×60 px |
| Stele field (rendered) | x: 10 + 0.6×8 = 14.8 to 10 + 0.6×92 = 65.2 (width 50.4 px) |
| Stele right edge (canvas) | x = 65.2 |

**Inter-element spacing:**

| Measurement | Value | Source |
|---|---|---|
| Stele right edge → wordmark left | 24 px | Per C1 spec: gap from stele field right edge |
| Wordmark x start | 89 px | 65.2 + 24 ≈ 89 |

**Wordmark placement:**

| Property | Value |
|---|---|
| x | 89 |
| y (baseline) | 61 |
| text-anchor | start |
| font-size | 28 |
| Alignment note | "Aligned on cap baseline": wordmark baseline at the bottom of the H letterform. H bottom in original y=85; in canvas: 10 + 0.6×85 = 61 px. |

---

### C2 — Stacked

**SVG file:** `svg/concept-c-logomark-stacked.svg`

| Property | Value |
|---|---|
| viewBox | `0 0 120 150` |
| Canvas | 120×150 px |
| Background | `#E6E1D8` full canvas rect |

**Symbol placement:**

| Property | Value |
|---|---|
| Transform | `translate(20, 20) scale(0.8)` |
| Rendered size | 80×80 px |
| Stele field (rendered) | x: 20 + 0.8×8 = 26.4 to 20 + 0.8×92 = 93.6 (width 67.2 px) |
| Bottom edge | y=100 |

**Inter-element spacing:**

| Measurement | Value | Source |
|---|---|---|
| Symbol bottom → wordmark top | 16 px | Consistent with C2 min-height requirement |
| Wordmark baseline y | 126 | 100 + 16 + cap-height (≈10 at font-size 14) |

**Wordmark placement:**

| Property | Value |
|---|---|
| x | 60 (canvas center) |
| y (baseline) | 126 |
| text-anchor | middle |
| font-size | 14 |
| textLength | 47 px (= 70% of 67.2 px stele width) |
| lengthAdjust | spacing |
| Alignment note | Wordmark centered below symbol. textLength constrains visual width to 70% of the rendered stele field width. Wordmark is set on the light Travertine background, below the dark inscription block. |

---

## Summary Table

| Concept | Config | viewBox | Symbol transform | Wordmark x | Wordmark y | font-size | Gap |
|---|---|---|---|---|---|---|---|
| A STOA | Horizontal | 240×100 | translate(20,20) scale(0.6) | 112 | 53 | 28 | 32 px (φU) |
| A STOA | Stacked | 120×146 | translate(20,20) scale(0.8) | 60 (center) | 122 | 14 | 12 px (0.618U) |
| B KYKLOS | Horizontal | 240×76 | translate(8,8) scale(0.6) | 88 | 48 | 28 | 20 px |
| B KYKLOS | Stacked | 120×150 | translate(20,20) scale(0.8) | 60 (center) | 126 | 14 | 16 px |
| C LOGOS | Horizontal | 240×80 | translate(10,10) scale(0.6) | 89 | 61 | 28 | 24 px (from stele edge) |
| C LOGOS | Stacked | 120×150 | translate(20,20) scale(0.8) | 60 (center) | 126 | 14 | 16 px |

---

## SVG Technical Requirements

All logomark SVGs conform to 07-usage-guidelines.md §5.1:

- `role="img"` on root `<svg>`
- `<title>Hellas</title>` as first child of root `<svg>`
- `id="hellas-logomark"` on root `<svg>`
- `id="hellas-symbol"` on the symbol `<g>` group
- `id="hellas-wordmark"` on the `<text>` element
- Symbol geometry embedded directly; no `<image>` or `<use xlink:href>` cross-file references
- No gradients, filters, or animation elements
- Background: solid color `<rect>` covering full canvas
- Colors: HEX values from approved palette only
