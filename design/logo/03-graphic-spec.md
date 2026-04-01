# Hellas Graphic Specification
## Logo Design Technical Standards

**Role:** Graphic Designer
**Based on:** 01-brand-strategy.md, 02-creative-brief.md
**Purpose:** Define quality benchmarks and technical specifications enabling UI designers to produce concrete SVG/design data

---

## 1. Grid Systems

### Universal Principles

All three concepts share one governing rule: **every measurement must derive from a single base unit (U)**. No dimension may be arbitrary. Each mark must be reconstructable from first principles using only the grid definition.

---

### Concept A: STOA — Golden Ratio Grid

The Stoa mark is governed by the golden ratio φ = 1.618033… and the Fibonacci sequence.

**Base unit:** U = the stroke width of the vertical column forms

| Element | Dimension | Derivation |
|---|---|---|
| Column stroke width | 1U | Base unit |
| Inter-column gap | φU = 1.618U | Golden ratio |
| Mark total width | (2 + φ)U = 3.618U | 2 columns + 1 gap |
| Mark height | φ²U = 2.618U | φ² |
| Crossbar vertical position | U × (1/φ) = 0.618U from baseline | Golden section from bottom |
| Crossbar height | U × (1/φ²) = 0.382U | φ⁻² |

**Grid construction sequence:**
1. Draw horizontal baseline
2. Place vertical column A at x = 0, width = 1U, height = φ²U
3. Place vertical column B at x = (1 + φ)U, width = 1U, height = φ²U
4. Place crossbar from x = 1U to x = (1 + φ)U, y = 0.618U to y = (0.618 + 0.382)U
5. Total mark bounding box: 3.618U × 2.618U

**Invisible grid:** Underlying all proportions is a golden rectangle of width (2 + φ)U × height φ²U. The mark is inscribed in this rectangle with zero margin — the mark IS the rectangle.

---

### Concept B: KYKLOS — Circular Division Grid

The Kyklos mark is governed by circle geometry and angular division.

**Base unit:** U = the ring stroke width; D = diameter of the primary arc = 10U

| Element | Dimension | Derivation |
|---|---|---|
| Outer diameter | D = 10U | Base definition |
| Inner diameter | D / φ = 6.18U | Golden ratio division |
| Stroke width | U = D / 10 | 10% of diameter |
| Arc span | 330° | 360° − 30° gap |
| Gap position | 30° gap centered at 90° (12 o'clock) | Clock position top-center |
| Node point diameter | U × φ = 1.618U | Symbol nodes (constellation variant) |

**Angular grid:**
- 12 primary divisions: 30° each
- Arc starts at 105° (10:30 clock position) and ends at 75° (1:30 clock position)
- Gap: 105° to 75° clockwise = 30° open at top
- H letterform or nodal diagram inscribed within inner circle (diameter D / φ)

**Orbital H variant:**
- H cap-height = inner diameter × 0.618
- H stroke width = U (same weight as ring stroke)
- H centered on circle origin

---

### Concept C: LOGOS — Modular Square Grid

The Logos mark is governed by a strict orthogonal modular grid.

**Base unit:** U = minimum stroke width = 1 grid cell (cells are strictly square)

| Element | Dimension | Derivation |
|---|---|---|
| Letterform width | 5U | 5 grid columns |
| Letterform height | 7U | 7 grid rows |
| Stroke width | 1U | Mono-weight, constant throughout |
| Crossbar vertical position | Rows 3–4 (center of 7U height) | Optical center |
| Crossbar width | 3U | Columns 2–4 (1U shoulder each side) |
| Letterform aspect ratio | 5:7 | Width:Height |

**Grid rules:**
- All forms are strictly rectilinear; zero curves unless an inscribed circle is used
- Left vertical: column 1, rows 1–7 (1U × 7U)
- Right vertical: column 5, rows 1–7 (1U × 7U)
- Crossbar: columns 2–4, rows 3–4 (3U × 1U)
- Grid cells must remain square; no rectangular distortion permitted

---

## 2. Minimum Constituent Elements

### Concept A: STOA

| Element | Form | Dimensions | Notes |
|---|---|---|---|
| Column (×2) | Rectangle | 1U × φ²U | Corner radius = 0; hard edge mandatory |
| Crossbar | Rectangle | φU × φ⁻²U | Positioned at golden section from baseline |
| Bounding box | Golden rectangle | (2 + φ)U × φ²U | Invisible construction frame |
| Counter (negative space) | Void between columns | φU × (φ² − φ⁻²)U | Architectural void; as load-bearing as the solid forms |

**Construction rules:**
- Corner radius = 0 on all elements (rounded corners prohibited per 02-creative-brief.md §DO NOT)
- Both columns are identical rectangles; bilateral symmetry on the vertical axis
- All rectangles share the same baseline

---

### Concept B: KYKLOS

| Element | Form | Dimensions | Notes |
|---|---|---|---|
| Primary arc | Partial annulus | Outer D, inner D/φ, 330° span | Butt end-caps (not rounded) |
| Gap | Angular void | 30° at 12 o'clock | The executing moment — deliberate, not accidental |
| Interior mark | H letterform or node diagram | Cap-height = (D/φ) × 0.618 | Centered on ring origin |
| Node points | Filled circles | Diameter = U × φ | Constellation variant only |
| Connecting arcs | Fine arcs | Stroke weight = U/2 | Secondary weight; constellation variant only |

**Construction rules:**
- Arc end-caps: flat (butt), never rounded
- All curves are circular arcs; ellipses are prohibited
- Stroke widths are rationally derived from U
- Interior mark is centered on the circle origin

---

### Concept C: LOGOS

| Element | Form | Dimensions | Notes |
|---|---|---|---|
| Left vertical | Rectangle | 1U × 7U | Column 1 |
| Right vertical | Rectangle | 1U × 7U | Column 5 |
| Crossbar | Rectangle | 3U × 1U | Columns 2–4, rows 3–4 |
| Left counter | Negative space | 1U × 3U | Below crossbar, between verticals |
| Right counter | Negative space | 1U × 3U | Above crossbar, between verticals |

**Construction rules:**
- Corner radius = 0 on all elements
- All elements are axis-aligned rectangles; no diagonal or curved forms
- The two verticals are identical; bilateral symmetry on the vertical axis
- Crossbar spans columns 2–4 with 1U clearance from each vertical column edge

---

## 3. Stroke Weight and Proportion

### Universal Constraint

Minimum stroke weight at business card size (88 × 54mm): **1.5pt equivalent = 0.53mm**. No mark may use a stroke below this threshold at any production size.

---

### Concept A: STOA

| Property | Value | Ratio |
|---|---|---|
| Primary stroke (column) | 1U | 1.000 |
| Crossbar stroke height | φ⁻²U = 0.382U | 0.382 |
| Total positive area | (2 × 1U × φ²U) + (φU × φ⁻²U) = (2φ² + 1)U² ≈ 6.24U² | — |
| Total negative area (counter) | φU × (φ² − φ⁻²)U ≈ 3.71U² | — |
| Positive:Negative ratio | ≈ 1.68:1 | Balanced toward solid |

**Optical note:** At display sizes (200px+), the counter space reads as an architectural void — the emptiness is not absence but load-bearing structure. Horizontal strokes may be optically compensated by +3% height to account for the horizontal-vertical weight illusion.

---

### Concept B: KYKLOS

| Property | Value | Ratio |
|---|---|---|
| Ring stroke weight | U | 1.000 |
| Interior H stroke weight | U | 1.000 (same weight as ring) |
| Node connector stroke | U / 2 | 0.500 |
| Node circle (filled) | Diameter = U × φ | — |
| Arc positive/total ratio | 330° / 360° = 91.7% of ring area | — |
| Gap (negative) | 30° sector of annulus | 8.3% of total ring area |

**Optical note:** The 30° gap must be exactly 30° — not 29° or 31°. The gap is positioned at 12 o'clock; any other position destroys the "perpetually executing" motion metaphor.

---

### Concept C: LOGOS

| Property | Value | Ratio |
|---|---|---|
| All stroke weights | 1U | Mono-weight throughout (no exceptions) |
| Total positive area | (2 × 1U × 7U) + (3U × 1U) = 17U² | — |
| Total negative area (counters) | 2 × (3U × 3U) = Wait: each counter = width between verticals minus crossbar = 3U × 3U (3 columns wide, 3 rows tall) → actually let me recalculate: inner gap = columns 2–4 (3U wide), below crossbar = rows 1–2 (2U tall) + above = rows 5–7 (3U tall? No. Rows 1–7, crossbar at rows 3–4, so below = rows 1–2 = 2U, above = rows 5–7 = 3U. Actually: 7 rows total. Crossbar at rows 3–4. Below crossbar: rows 1–2 (2 rows = 2U height). Above crossbar: rows 5–7 (3 rows = 3U height). Inner width = 3U (columns 2–4). So left counter = 3U × 2U = 6U². Right counter = 3U × 3U = 9U². Total negative = 15U². | — |
| Positive:Negative ratio | 17:15 ≈ 1.13:1 | Near-equal; high visual tension |

**Mono-weight mandate:** Stroke weights must never vary within Concept C. The mono-weight constraint is structural to the incised-inscription identity. Optical weight adjustments must be achieved through spacing, never stroke modification.

---

## 4. Color Specifications

### Concept A: STOA

| Role | Name | HEX | RGB | CMYK | Pantone (nearest) |
|---|---|---|---|---|---|
| Primary | Marble | `#F5F2ED` | 245, 242, 237 | C0 M1 Y3 K4 | Cool Gray 1 C |
| Secondary | Anthracite | `#1C1C1E` | 28, 28, 30 | C7 M7 Y0 K88 | Black 6 C |
| Accent | Aegean Deep | `#1E3A5F` | 30, 58, 95 | C68 M39 Y0 K63 | 294 C |
| Support 1 | Warm Mid-Gray | `#8A8279` | 138, 130, 121 | C0 M6 Y12 K46 | Warm Gray 8 C |
| Support 2 | Light Stone | `#D4CFC8` | 212, 207, 200 | C0 M2 Y6 K17 | Warm Gray 2 C |

**Contrast ratios (WCAG 2.1):**

| Pair | Ratio | WCAG AA 4.5:1 | WCAG AAA 7:1 |
|---|---|---|---|
| Anthracite on Marble | 14.0:1 | ✓ Pass | ✓ Pass |
| Marble on Anthracite | 14.0:1 | ✓ Pass | ✓ Pass |
| Aegean Deep on Marble | 9.1:1 | ✓ Pass | ✓ Pass |
| Marble on Aegean Deep | 9.1:1 | ✓ Pass | ✓ Pass |
| Warm Mid-Gray on Marble | 3.2:1 | ✗ Fail — decorative use only | ✗ Fail |

**Mark color usage rules:**
- Light mode: Anthracite mark on Marble background
- Dark mode: Marble mark on Anthracite background
- Aegean Deep: logotype or wordmark only; never applied to the symbol

---

### Concept B: KYKLOS

| Role | Name | HEX | RGB | CMYK | Pantone (nearest) |
|---|---|---|---|---|---|
| Primary | Deep Night | `#0B1F3A` | 11, 31, 58 | C81 M46 Y0 K77 | 296 C |
| Secondary | Lunar Marble | `#EDE9E3` | 237, 233, 227 | C0 M2 Y4 K7 | Cool Gray 1 C |
| Accent | Classical Gold | `#C4922A` | 196, 146, 42 | C0 M26 Y79 K23 | 124 C |
| Support 1 | Mid Aegean | `#2A4A6E` | 42, 74, 110 | C62 M33 Y0 K57 | 295 C |
| Support 2 | Near-White | `#F7F4EF` | 247, 244, 239 | C0 M1 Y3 K3 | — |

**Contrast ratios (WCAG 2.1):**

| Pair | Ratio | WCAG AA 4.5:1 | WCAG AAA 7:1 |
|---|---|---|---|
| Lunar Marble on Deep Night | 13.6:1 | ✓ Pass | ✓ Pass |
| Deep Night on Lunar Marble | 13.6:1 | ✓ Pass | ✓ Pass |
| Classical Gold on Deep Night | 5.9:1 | ✓ Pass | ✗ Fail |
| Deep Night on Classical Gold | 5.9:1 | ✓ Pass | ✗ Fail |
| Classical Gold on Lunar Marble | 2.3:1 | ✗ Fail — decorative use only | ✗ Fail |

**Mark color usage rules:**
- Default (dark-first): Lunar Marble ring on Deep Night background
- Light mode: Deep Night ring on Near-White background
- Classical Gold: accent highlights only; maximum 15% of mark area

---

### Concept C: LOGOS

| Role | Name | HEX | RGB | CMYK | Pantone (nearest) |
|---|---|---|---|---|---|
| Primary | Carbon | `#0E0E0E` | 14, 14, 14 | C0 M0 Y0 K95 | Black 6 C |
| Secondary | Travertine | `#E6E1D8` | 230, 225, 216 | C0 M2 Y6 K10 | Warm Gray 1 C |
| Accent | Oxidized Bronze | `#7A6545` | 122, 101, 69 | C0 M17 Y43 K52 | 4635 C |
| Support 1 | Lifted Black | `#1A1A1A` | 26, 26, 26 | C0 M0 Y0 K90 | Black 6 C |
| Support 2 | Mid Travertine | `#B5AFA6` | 181, 175, 166 | C0 M3 Y8 K29 | Warm Gray 4 C |

**Contrast ratios (WCAG 2.1):**

| Pair | Ratio | WCAG AA 4.5:1 | WCAG AAA 7:1 |
|---|---|---|---|
| Carbon on Travertine | 15.0:1 | ✓ Pass | ✓ Pass |
| Travertine on Carbon | 15.0:1 | ✓ Pass | ✓ Pass |
| Oxidized Bronze on Travertine | 4.3:1 | ✓ Pass (large text/mark) | ✗ Fail |
| Carbon on Oxidized Bronze | 3.5:1 | ✗ Fail — decorative use only | ✗ Fail |

**Mark color usage rules:**
- Default: Carbon mark on Travertine background
- Dark mode: Travertine mark on Carbon or Lifted Black background
- Oxidized Bronze: secondary wordmark elements or supporting system marks only; never the primary symbol

---

## 5. Gradient Specifications

**Gradients are prohibited in the primary mark for all three concepts.**

Per 02-creative-brief.md §DO NOT: *"DO NOT use gradients, shadows, glow effects, or any embellishment that will not survive monochrome reproduction."*

This prohibition is unconditional and applies to the symbol, wordmark, and logotype in all primary applications regardless of medium.

---

**Permitted exception — KYKLOS web hero background only:**

| Property | Value |
|---|---|
| Applies to | Background surface only; mark rendered flat above it |
| Context | Full-screen hero section on web; never print, never small-format |
| Minimum mark size for gradient background use | 200px |
| Gradient type | Linear |
| Angle | 135° (top-left to bottom-right) |
| Color stop 1 | Deep Night `#0B1F3A` at 0% |
| Color stop 2 | `#0F2B4E` at 60% |
| Color stop 3 | `#0B1F3A` at 100% |
| Mark rendering | Flat Lunar Marble `#EDE9E3`; no gradient on the mark itself |

This exception does not apply to Concept A (STOA) or Concept C (LOGOS). It does not apply to any print application. It does not apply to any mark smaller than 200px in its largest dimension.

---

## 6. Monochrome Versions

All marks must be designed monochrome-first. Color is an enhancement layer, not a requirement. The black version is the canonical master; all color versions must derive from it.

### 6.1 Black Version (Standard)

| Property | Value |
|---|---|
| Mark color | `#000000` |
| Background | `#FFFFFF` |
| Contrast ratio | 21:1 |
| Use contexts | All single-color print, laser engraving, blind embossing, rubber stamps, newspaper |

The black version is the canonical master. All other color versions must match its geometry exactly — no simplification, no stroke adjustment, no shape modification.

### 6.2 White Reversed Version

| Property | Value |
|---|---|
| Mark color | `#FFFFFF` |
| Background | `#000000` |
| Contrast ratio | 21:1 |
| Use contexts | Dark UI, dark-background print, terminal interfaces, night-mode app icons |

Identical geometry to the black version. Stroke fattening to compensate for perceived weight on dark backgrounds is prohibited. If optical adjustment is required, it is capped at ±2% stroke width, validated at the reference size (100px for digital, 20mm for print).

### 6.3 Grayscale Version

| Role | Concept A | Concept B | Concept C |
|---|---|---|---|
| Mark color | Anthracite `#1C1C1E` | Mapped to `#1A1A1A` (K90) | Carbon `#0E0E0E` (K95) |
| Background | Marble `#F5F2ED` (K4) | Mapped to `#F5F5F5` (K4) | Mapped to `#EBEBEB` (K8) |
| Accent (if used) | Warm Mid-Gray `#8A8279` (K46) | `#808080` (K50) | Mid Travertine mapped to `#ADADAD` (K32) |

**Grayscale mapping method:** Luminosity (Lab L-channel) mapping, not simple RGB desaturation. This preserves perceived contrast relationships from the original color version.

### 6.4 Production Variants Summary

| Variant | Mark | Background | Use |
|---|---|---|---|
| Positive | `#000000` | `#FFFFFF` | Standard print, digital light mode |
| Negative | `#FFFFFF` | `#000000` | Dark print, digital dark mode |
| Grayscale positive | K88–K95 | K3–K4 | Grayscale print |
| Knockout | White mark | Any solid color | Screen printing, embossing on colored stock |
| Foil / blind emboss | Geometry only | Physical surface | Premium packaging, metal plates |

---

## 7. Minimum Size Specifications

### 7.1 Symbol Only (Mark without Wordmark)

| Format | Minimum | Recommended Minimum |
|---|---|---|
| Digital | 16px | 24px |
| Print | 6mm | 10mm |
| Print (pt) | 17pt | 28pt |

**Below 24px / 8mm:** A dedicated simplified variant is required. Do not scale down the master. Simplified variant uses maximum 2 primary shapes; all sub-U details are removed.

**Favicon size ladder:**

| Size | Variant |
|---|---|
| 16 × 16px | Ultra-simplified: single dominant shape only |
| 32 × 32px | Simplified: up to 2 shapes |
| 64 × 64px | Standard: full geometry |
| 128px and above | Full master |

### 7.2 Logotype (Wordmark Text Only)

| Format | Minimum | Recommended Minimum |
|---|---|---|
| Digital | 60px cap-height | 80px cap-height |
| Print | 5mm cap-height | 8mm cap-height |
| Print (pt) | 14pt | 22pt |

At minimum size, use only the primary weight specified in 02-creative-brief.md §4 Typography. Alternate weights and tracking adjustments apply only above the recommended minimum.

### 7.3 Logomark (Symbol + Wordmark Combined)

| Format | Minimum | Recommended Minimum |
|---|---|---|
| Digital | 80px total height | 120px total height |
| Print | 20mm total height | 30mm total height |
| Print (pt) | 57pt | 85pt |

At minimum logomark size, use the stacked configuration (symbol above wordmark). Horizontal configuration requires minimum 160px / 40mm width.

### 7.4 App Icon (Square Format)

| Size | Variant | Notes |
|---|---|---|
| 16 × 16px | Favicon ultra-simplified | Single shape |
| 32 × 32px | Favicon standard | 2 shapes |
| 57 × 57px | iOS legacy | Full geometry |
| 60 × 60px | iOS standard | Full geometry |
| 76 × 76px | iPad | Full geometry |
| 120 × 120px | iPhone Retina | Full geometry |
| 180 × 180px | iPhone 3× | Full geometry |
| 1024 × 1024px | App Store master | Full geometry, maximum detail |

Full mark geometry applies at 60px and above. Below 60px, simplified single-shape variant only.

---

## 8. Clear Space

Clear space is the minimum protected zone surrounding the mark. No other graphic element, text, photograph, image edge, rule, or fold line may enter this zone.

### 8.1 Clear Space Unit Definition

| Concept | Clear Space Unit (X) | Definition |
|---|---|---|
| STOA | X = φU = 1.618U | Golden ratio of the base stroke unit |
| KYKLOS | X = D / 4 | One quarter of the outer ring diameter |
| LOGOS | X = 2U | Two grid units (double the stroke width) |

### 8.2 Clear Space Application Rules

**Symbol only:** All four sides = X. Protected area = (mark width + 2X) × (mark height + 2X).

**Logomark (symbol + wordmark combined):** All four sides = X, measured from the outermost extent of the combined mark.

**Logotype only:** All four sides = X, where X = cap-height × 0.5.

### 8.3 Clear Space by Application

| Application | Mark Size | Minimum Clear Space |
|---|---|---|
| Business card (88 × 54mm) | 20mm height | 4mm (X = D/4 or U × φ equivalent) |
| Email signature | 60px height | 12px |
| Letterhead | 30mm height | 6mm |
| Web header / navigation | 40px height | 8px |
| Conference backdrop | 200mm height | 40mm |
| App icon (square container) | Any | No external clear space required; the icon boundary is the container |

### 8.4 Clear Space Violations (Prohibited)

- Competitor logos or third-party marks within the clear space zone
- Promotional text or slogans inside the clear space
- Decorative borders or rules that intersect the clear space boundary
- Photographic content that creates figure/ground ambiguity within the clear space
- Bleed edges intersecting the clear space on print materials under A3 size

---

## 9. Quality Checklist

The following 10 criteria must be verified for every design deliverable before handoff. Each criterion is binary: Pass or Fail. Any single failure disqualifies the deliverable for production use.

| # | Criterion | Pass Condition | Verification Method |
|---|---|---|---|
| 1 | **Scale integrity** | Mark is fully legible and structurally intact at minimum size without modification | Export at 16px (symbol) and 80px (logomark); inspect at 100%; confirm all strokes ≥ 1px |
| 2 | **Monochrome survival** | Mark communicates full intended form in flat black on white; no gradient, shadow, or color required for legibility | Export black-only version; verify mark is complete and readable with no information lost |
| 3 | **Grid alignment** | Every element sits on the defined grid; all measurements are rational multiples of U; no free-floating coordinates | Open vector file; toggle grid overlay; confirm zero deviation from spec dimensions |
| 4 | **Dark mode equivalence** | White-reversed version carries equal visual weight to the black version; neither appears heavier | Place both versions at 100px side by side; stroke weight must be perceptually equal within ±2% |
| 5 | **Stroke minimum compliance** | No stroke falls below 1.5pt equivalent (0.53mm) at business card scale (88 × 54mm) | Measure all strokes at business card export; confirm ≥ 1.5pt for every element |
| 6 | **Clear space integrity** | At every application size listed in §8.3, the defined clear space is maintained | Mock up mark in each listed context; measure clear zone; confirm no encroachment |
| 7 | **Prohibited element absence** | No gradients, drop shadows, glow effects, rounded corners (unless inscribed-circle derived), or literal imagery present in the primary mark | Layer-by-layer audit of the vector file; any prohibited element is immediate disqualification |
| 8 | **Typographic alignment** | In logomark configurations, wordmark baseline and symbol optical center are correctly aligned per spec | Measure in vector file; optical center deviation must be within 1% of theoretical center |
| 9 | **CMYK print readiness** | All production colors match CMYK values in §4 with ≤ 2% numerical deviation; no RGB-only colors in print files | Compare CMYK output values to spec table; export ICC-profiled PDF/X-4 and verify color values |
| 10 | **Competitive differentiation** | The mark bears no visual similarity to Linear, Jira, GitHub, Vercel, or any other product in the competitive set listed in 02-creative-brief.md §7 | Blind review by one person outside the design process; minimum 4/5 "clearly distinct" rating |

---

*This document is the technical ground truth for all Hellas logo design work. Every design deliverable must be validated against this specification before handoff to UI design.*
