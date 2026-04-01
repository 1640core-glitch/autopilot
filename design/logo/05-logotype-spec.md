# Hellas Logotype Specification

**Role:** UI Designer 1
**Based on:** 03-graphic-spec.md, 04-logo-concepts.md, 07-usage-guidelines.md
**Scope:** Wordmark-only (logotype) configurations for all three Hellas logo concepts
**SVG files:** `svg/concept-a-logotype.svg`, `svg/concept-b-logotype.svg`, `svg/concept-c-logotype.svg`

---

## Concept A: STOA — Logotype

### 1. Font Family Specification

| Property | Value |
|---|---|
| Font family | Adobe Caslon Pro |
| Weight | Semibold (600) |
| Style | Upright (no italic) |
| Size (recommended) | 48px |
| SVG fallback stack | `'Adobe Caslon Pro', Georgia, 'Times New Roman', serif` |

The serif character of Adobe Caslon Pro aligns with the STOA concept's classical-architectural identity. The semibold weight provides the optical solidity required to anchor a wordmark at small sizes without losing stroke differentiation.

### 2. Tracking / Letter-Spacing

| Property | Value | Rationale |
|---|---|---|
| letter-spacing | −0.02em | Tightens the intercharacter gap, reinforcing the structural compactness of the colonnade metaphor. At 48px this equals −0.96px per character space. |

The slight optical tightening ensures the six uppercase letters read as a single monolithic form rather than a sequence of individual glyphs, consistent with the STOA mark's bilateral-symmetry logic.

### 3. Primary Color Specification

| Role | Name | HEX |
|---|---|---|
| Text (mark) | Anthracite | `#1C1C1E` |
| Background | Marble | `#F5F2ED` |

WCAG 2.1 contrast ratio: **14.0:1** (AAA pass).

### 4. Clear Space Rule

**Formula:** X = cap-height × 0.5

All four sides of the logotype bounding box must be protected by clear space X.

| Size context | Cap-height | X (clear space) |
|---|---|---|
| Recommended minimum (digital) | 60 px | 30 px |
| SVG reference size | ~33 px (at 48 px font-size) | ~17 px |
| Recommended minimum (print) | 5 mm | 2.5 mm |

### 5. SVG File Reference

**File:** `svg/concept-a-logotype.svg`

| SVG Attribute | Value |
|---|---|
| Root `<svg>` id | `hellas-logotype` |
| Root `<svg>` role | `img` |
| First child | `<title>Hellas</title>` |
| viewBox | `0 0 240 77` |
| Background `<rect>` fill | `#F5F2ED` (Marble) |
| `<text>` id | `hellas-wordmark` |
| `<text>` font-family | `'Adobe Caslon Pro', Georgia, 'Times New Roman', serif` |
| `<text>` font-size | `48` |
| `<text>` font-weight | `600` |
| `<text>` letter-spacing | `-0.02em` |
| `<text>` fill | `#1C1C1E` (Anthracite) |

### 6. Standalone Usage Rule

The logotype (wordmark only, without symbol) is permitted **only when the symbol has already appeared in the same communication context** — for example, the page header displays the full logomark and the footer may then use the logotype alone. The logotype must never appear as a first or sole presentation of the Hellas brand without prior symbol exposure in the same artifact.

Minimum display size for standalone use: **60 px cap-height** (digital) / **5 mm cap-height** (print).

---

## Concept B: KYKLOS — Logotype

### 1. Font Family Specification

| Property | Value |
|---|---|
| Font family | Neue Haas Grotesk |
| Weight | Medium (500) |
| Style | Upright (no italic) |
| Size (recommended) | 48px |
| SVG fallback stack | `'Neue Haas Grotesk', 'Helvetica Neue', Helvetica, Arial, sans-serif` |

The geometric sans-serif structure of Neue Haas Grotesk mirrors the circular precision of the KYKLOS ring mark. The medium weight maintains optical consistency with the ring stroke weight at comparable display sizes.

### 2. Tracking / Letter-Spacing

| Property | Value | Rationale |
|---|---|---|
| letter-spacing | 0em | Default spacing. The KYKLOS concept draws tension from geometry and interval rather than typographic compression or expansion; zero tracking allows the sans-serif spacing tables to operate as intended, producing natural geometric rhythm. |

### 3. Primary Color Specification

| Role | Name | HEX |
|---|---|---|
| Text (mark) | Lunar Marble | `#EDE9E3` |
| Background | Deep Night | `#0B1F3A` |

WCAG 2.1 contrast ratio: **13.6:1** (AAA pass).

### 4. Clear Space Rule

**Formula:** X = cap-height × 0.5

All four sides of the logotype bounding box must be protected by clear space X.

| Size context | Cap-height | X (clear space) |
|---|---|---|
| Recommended minimum (digital) | 60 px | 30 px |
| SVG reference size | ~35 px (at 48 px font-size) | ~18 px |
| Recommended minimum (print) | 5 mm | 2.5 mm |

### 5. SVG File Reference

**File:** `svg/concept-b-logotype.svg`

| SVG Attribute | Value |
|---|---|
| Root `<svg>` id | `hellas-logotype` |
| Root `<svg>` role | `img` |
| First child | `<title>Hellas</title>` |
| viewBox | `0 0 240 81` |
| Background `<rect>` fill | `#0B1F3A` (Deep Night) |
| `<text>` id | `hellas-wordmark` |
| `<text>` font-family | `'Neue Haas Grotesk', 'Helvetica Neue', Helvetica, Arial, sans-serif` |
| `<text>` font-size | `48` |
| `<text>` font-weight | `500` |
| `<text>` letter-spacing | `0` |
| `<text>` fill | `#EDE9E3` (Lunar Marble) |

### 6. Standalone Usage Rule

The logotype is permitted **only when the symbol has already appeared in the same communication context**. In the KYKLOS dark-first presentation, the symbol must have been seen by the viewer before the logotype may appear alone. The logotype must not serve as the brand's first visual touchpoint.

Minimum display size for standalone use: **60 px cap-height** (digital) / **5 mm cap-height** (print).

---

## Concept C: LOGOS — Logotype

### 1. Font Family Specification

| Property | Value |
|---|---|
| Font family | IBM Plex Mono |
| Weight | Regular (400) |
| Style | Upright (no italic) |
| Size (recommended) | 48px |
| SVG fallback stack | `'IBM Plex Mono', 'Courier New', Courier, monospace` |

The fixed-pitch structure of IBM Plex Mono extends the LOGOS concept's modular-grid identity into the logotype. Each character occupies the same horizontal interval, echoing the 1U mono-weight stroke rule of the symbol.

### 2. Tracking / Letter-Spacing

| Property | Value | Rationale |
|---|---|---|
| letter-spacing | +0.04em | Expands the intercharacter gap, reinforcing the inscription-spacing quality of incised monumental letterforms. At 48px this equals +1.92px per character space (9.6px total across six characters). The expanded spacing distinguishes the LOGOS logotype from default monospace rendering and acknowledges the historical practice of wide-set capital inscriptions in stone. |

### 3. Primary Color Specification

| Role | Name | HEX |
|---|---|---|
| Text (mark) | Carbon | `#0E0E0E` |
| Background | Travertine | `#E6E1D8` |

WCAG 2.1 contrast ratio: **15.0:1** (AAA pass).

### 4. Clear Space Rule

**Formula:** X = cap-height × 0.5

All four sides of the logotype bounding box must be protected by clear space X.

| Size context | Cap-height | X (clear space) |
|---|---|---|
| Recommended minimum (digital) | 60 px | 30 px |
| SVG reference size | ~35 px (at 48 px font-size) | ~18 px |
| Recommended minimum (print) | 5 mm | 2.5 mm |

### 5. SVG File Reference

**File:** `svg/concept-c-logotype.svg`

| SVG Attribute | Value |
|---|---|
| Root `<svg>` id | `hellas-logotype` |
| Root `<svg>` role | `img` |
| First child | `<title>Hellas</title>` |
| viewBox | `0 0 240 81` |
| Background `<rect>` fill | `#E6E1D8` (Travertine) |
| `<text>` id | `hellas-wordmark` |
| `<text>` font-family | `'IBM Plex Mono', 'Courier New', Courier, monospace` |
| `<text>` font-size | `48` |
| `<text>` font-weight | `400` |
| `<text>` letter-spacing | `0.04em` |
| `<text>` fill | `#0E0E0E` (Carbon) |

### 6. Standalone Usage Rule

The logotype is permitted **only when the symbol has already appeared in the same communication context**. For LOGOS, the monospace wordmark alone lacks the typographic distinctiveness of the full mark system; the constraint prevents the logotype from functioning as a substitute for brand identity introduction.

Minimum display size for standalone use: **60 px cap-height** (digital) / **5 mm cap-height** (print).

---

## Cross-Concept Notes

- All logotype SVGs use `<text>` elements with font fallback stacks. Text-to-path conversion is required only for final production handoff files; these files are design specification references.
- No gradients, shadows, or effects are applied to any logotype per 03-graphic-spec.md §5.
- The background `<rect>` is mandatory in all SVG files; the logotype must never be delivered without its concept-appropriate background at this stage.
- Color inversion (reversed colorway) follows the rules in 03-graphic-spec.md §4 per concept; the SVG files here represent the primary (default) colorway only.
