# Hellas Logo Usage Guidelines

**Role:** UX Designer
**Based on:** 02-creative-brief.md, 03-graphic-spec.md
**Purpose:** Define correct usage of the Hellas logo system across every touchpoint so the mark is deployed consistently and with full fidelity at each context.

---

## 1. Usage Context Requirements

### 1.1 Web Application

#### Header / Navigation

| Property | Specification |
|---|---|
| Mark variant | Logomark (symbol + wordmark, horizontal configuration) |
| Height | 40px |
| Clear space | 8px on all sides |
| Color — light mode | Mark color on white/light background per concept |
| Color — dark mode | Reversed (light mark on dark background) per concept |
| Minimum container width for horizontal config | 160px; below this threshold switch to stacked or symbol-only |
| Sticky/scrolled state | May reduce to symbol only (minimum 24px) if vertical space is constrained |

#### Login Screen

| Property | Specification |
|---|---|
| Mark variant | Logomark (symbol + wordmark, stacked configuration) |
| Height | Minimum 80px total height; recommended 120px |
| Position | Horizontally centered above the form |
| Background | Brand concept primary background color |
| Clear space | Standard X on all sides (see §2.3 for concept-specific X values) |

#### Loading State

| Property | Specification |
|---|---|
| Mark variant | Symbol only |
| Size | Minimum 24px; recommended 32px |
| Color | Matches active color mode (light/dark) |
| Animation (optional) | Concept KYKLOS only: subtle arc rotation, one full cycle over 1.5s, ease-in-out; Concepts STOA and LOGOS: no animation on primary mark |
| Fallback | Static symbol if `prefers-reduced-motion` is enabled |

---

### 1.2 Desktop Application (Tauri)

#### Window Title Bar

| Property | Specification |
|---|---|
| Mark variant | Symbol only, ultra-simplified variant (single dominant shape) |
| Size | 16px × 16px |
| Color | Must function on both system light and dark title bar backgrounds; use the monochrome positive or negative variant as appropriate |
| Wordmark | Not recommended in title bar; rely on the OS window title string for "Hellas" text |
| Recommended implementation | Provide template image (alpha-channel mask) so the OS applies the appropriate tint |

#### System Tray Icon

| Property | Specification |
|---|---|
| Mark variant | Symbol only |
| Sizes required | 16×16px (ultra-simplified), 22×22px (simplified), 32×32px (simplified) |
| Color | Template/monochrome; the OS applies active tint; do not hard-code colors |
| Geometry constraint | All strokes ≥ 1px at export size; verify at 100% zoom |
| macOS note | Export as PDF or PNG with `@1x` and `@2x` for Retina; mark the asset as a template image (`isTemplate = true`) |
| Windows note | Export as ICO containing 16, 24, 32, 48px variants |

---

### 1.3 Mobile Application

#### App Icon

| Property | Specification |
|---|---|
| Master file | 1024×1024px, full geometry, no transparency |
| Background | Brand concept primary background color (solid fill; no transparency — required by iOS) |
| Safe zone | Mark contained within the central 80% of the canvas (40px margin on each side at 512px radius) |
| Mark variant by size | Per 03-graphic-spec.md §7.4 size ladder |
| Adaptive icon (Android) | Foreground layer: mark on transparent background, mark fills 66% of the 108dp canvas; Background layer: brand concept primary color |
| Rounded corners | Applied by the OS; do not pre-clip the icon asset |

Size ladder for icon builds:

| Size | Variant | Platform |
|---|---|---|
| 16 × 16px | Ultra-simplified (single shape) | Browser favicon |
| 32 × 32px | Simplified (2 shapes) | Browser favicon |
| 60 × 60px | Full geometry | iOS standard |
| 76 × 76px | Full geometry | iPad |
| 120 × 120px | Full geometry | iPhone Retina |
| 180 × 180px | Full geometry | iPhone 3× |
| 1024 × 1024px | Full geometry, maximum detail | App Store / master |

#### Splash Screen

| Property | Specification |
|---|---|
| Mark variant | Full logomark (symbol + wordmark, stacked) |
| Mark size | 20% of the shorter screen dimension (width on portrait) |
| Position | Centered both horizontally and vertically |
| Background | Brand concept primary background color; full-bleed, no image |
| Duration | Not logo design scope; follow platform recommended splash durations |

---

### 1.4 Favicon

| Size | Variant | Notes |
|---|---|---|
| 16 × 16px | Ultra-simplified — single dominant shape only | Critical: only the most essential shape; no stroke detail |
| 32 × 32px | Simplified — up to 2 shapes | Minimal gap detail may be omitted |
| 180 × 180px | Full geometry | Apple Touch Icon; include solid background color; no transparency |

All three favicon sizes must be tested on both white and dark browser UI chrome to confirm legibility. Deliver as ICO (containing 16 and 32 variants) plus individual PNGs and SVG where the browser supports it.

---

### 1.5 OGP Image (1200 × 630)

| Property | Specification |
|---|---|
| Canvas size | 1200 × 630px |
| Background | Brand concept primary background color, full bleed |
| Mark variant | Logomark (symbol + wordmark, horizontal) |
| Mark height | 120px (approximately 19% of canvas height) |
| Mark position | Horizontally centered; vertically centered at 45% from top |
| Clear space | Standard X minimum on all sides from mark extent |
| Additional content | Optional: tagline or product name in brand typeface, placed below mark outside the clear space zone |
| Color profile | sRGB |
| File format | PNG, no transparency |
| Max file size | Under 8MB (Facebook/Twitter compatibility) |
| Gradient exception | Concept KYKLOS only: the KYKLOS web hero gradient background (135° linear, #0B1F3A → #0F2B4E → #0B1F3A) is permitted on the OGP background surface; the mark itself must remain flat Lunar Marble `#EDE9E3` |

---

### 1.6 CLI Tool — ASCII Art Version

The ASCII art mark is used in terminal output: startup banners, `--version` flags, help headers, and CLI welcome screens. It must render correctly in any standard 80-column terminal using printable ASCII or Unicode block characters.

Three size variants are defined:

#### Large — Terminal Banner (Unicode block, 7 rows × 5 columns)

```
█   █
█   █
█   █
█████
█   █
█   █
█   █
```

Used in: full-screen welcome messages, first-run wizard headers.

#### Medium — Compact Symbol (ASCII, 3 rows × 5 columns)

```
|   |
|---|
|   |
```

Used in: `--version` output, section dividers in help text.

#### Small — Inline Badge (single line)

```
[HELLAS]
```

Used in: log prefixes, single-line prompts, narrow-column contexts.

#### Full Banner with Wordmark (Large, 80-column safe)

```
█   █  HELLAS
█   █  ──────────────────────
█   █  Autonomous Agent Operations
█████
█   █
█   █
█   █
```

**ASCII art rules:**

- Use only characters from the Unicode Basic Latin and Box Drawing blocks; no color escape codes unless the application explicitly controls TTY output
- The mark must be legible at 80 columns, 24 rows minimum terminal size
- Unicode block elements (`█`, `─`, `│`) are preferred over ASCII fallbacks when the terminal declares UTF-8
- ASCII fallback (`|`, `-`, `+`) must be available for environments where Unicode is not confirmed
- Apply `prefers-color-scheme` logic where possible: invert mark polarity on light terminal backgrounds if detectable
- Never use ANSI color to convey structural information in the mark; structure must be readable in plain monochrome output

---

### 1.7 Print Materials

#### Business Card (88 × 54mm / ISO CR80)

| Property | Specification |
|---|---|
| Mark variant | Logomark (symbol + wordmark, horizontal preferred; stacked if horizontal ≤ 40mm available) |
| Mark height | 20mm |
| Clear space | 4mm on all sides |
| Color mode | CMYK (use values from 03-graphic-spec.md §4 color specifications table) |
| Background options | White stock with dark mark; dark-stock with white knockout mark |
| Minimum stroke | All strokes ≥ 1.5pt (0.53mm) — mandatory per 03-graphic-spec.md §3 |
| Bleed | 3mm standard bleed; clear space zone must not intersect bleed area |
| File format for production | PDF/X-4, CMYK, ICC profile embedded |

#### Document Header (Letterhead, Reports, Slide Decks)

| Property | Specification |
|---|---|
| Mark variant | Logomark (horizontal) |
| Mark height | 30mm (print) / 80px (screen) |
| Clear space | 6mm (print) / 16px (screen) |
| Position | Top-left aligned to page margin; or top-center for formal/presentation layouts |
| Color mode | CMYK for print; sRGB for screen/PDF documents |
| Background | White preferred; dark header band permitted — use reversed (white) mark |
| Gradient in document background | Prohibited; KYKLOS gradient exception does not extend to document headers |

---

### 1.8 GitHub / npm and Similar Profile Avatars

| Property | Specification |
|---|---|
| Mark variant | Symbol only |
| Canvas | Square; deliver at 1024 × 1024px |
| Background | Brand concept primary background color (solid; most platforms do not support transparency) |
| Mark size within canvas | Mark fills 60% of the canvas; 20% margin on each side |
| Color | Full-color per concept; or monochrome positive/negative variant |
| File format | PNG |
| Note | GitHub and npm crop avatars to a circle; ensure the mark is fully contained within the inscribed circle of the square canvas (i.e., within the central 70.7% diagonal) |

---

## 2. Responsive Display Rules

### 2.1 Logo Variant Switching Thresholds

The following thresholds govern which logo configuration to display based on available container width (digital) or allocated print area.

| Container Width (digital) | Logo Configuration |
|---|---|
| ≥ 160px | Full horizontal logomark: symbol left, wordmark right |
| 80–159px | Stacked logomark: symbol above wordmark |
| 32–79px | Symbol only (full geometry) |
| 16–31px | Symbol only (simplified variant — 2 shapes) |
| < 16px | Symbol only (ultra-simplified — single dominant shape) |

For print contexts, the equivalent thresholds are:

| Allocated Print Width | Logo Configuration |
|---|---|
| ≥ 40mm | Full horizontal logomark |
| 20–39mm | Stacked logomark |
| 8–19mm | Symbol only (full geometry) |
| 6–7mm | Symbol only (simplified) |

**Wordmark-only (logotype) configuration** is permitted only when the symbol has already appeared in the same communication context (e.g., page header uses full logomark; footer may use logotype only). Standalone wordmark requires minimum 60px cap-height (digital) or 5mm cap-height (print).

### 2.2 Minimum Display Sizes

All minimums are absolute lower bounds. Below these sizes, the mark must not be used at all.

| Mark configuration | Digital minimum | Print minimum |
|---|---|---|
| Symbol only | 16px height | 6mm height |
| Symbol only (recommended) | 24px height | 10mm height |
| Logotype (wordmark only) | 60px cap-height | 5mm cap-height |
| Logomark (symbol + wordmark) | 80px total height | 20mm total height |
| Logomark (recommended) | 120px total height | 30mm total height |
| Horizontal logomark | 160px total width | 40mm total width |

Below 24px digital / 8mm print, a simplified variant with a maximum of 2 primary shapes must be used. The master geometry must not be scaled below this threshold without a purpose-built simplified variant.

### 2.3 Background Color Usage Rules

The mark must maintain legibility against any production background. Three background categories are defined:

#### White / Light Background

- Use the positive mark (dark mark on light background) as defined per concept
- Minimum contrast ratio of all mark elements against background must be ≥ 4.5:1 (WCAG AA)
- Concept-specific pairings that meet this requirement:

| Concept | Mark color | Background | Contrast ratio |
|---|---|---|---|
| STOA | Anthracite `#1C1C1E` | Marble `#F5F2ED` | 14.0:1 ✓ |
| KYKLOS | Deep Night `#0B1F3A` | Near-White `#F7F4EF` | 15.1:1 ✓ |
| LOGOS | Carbon `#0E0E0E` | Travertine `#E6E1D8` | 15.0:1 ✓ |

#### Dark Background

- Use the reversed (light on dark) mark
- Concept-specific pairings:

| Concept | Mark color | Background | Contrast ratio |
|---|---|---|---|
| STOA | Marble `#F5F2ED` | Anthracite `#1C1C1E` | 14.0:1 ✓ |
| KYKLOS | Lunar Marble `#EDE9E3` | Deep Night `#0B1F3A` | 13.6:1 ✓ |
| LOGOS | Travertine `#E6E1D8` | Carbon `#0E0E0E` | 15.0:1 ✓ |

#### Color Background (non-brand colors, partner assets, photography)

- Use the monochrome mark variant: black (`#000000`) or white (`#FFFFFF`) mark only
- Calculate actual contrast ratio against the background before use; if neither black nor white achieves 4.5:1, the logo must not be placed on that background — a conforming background overlay or badge must be applied first
- No concept-specific accent colors may be used on third-party color backgrounds
- On photographic backgrounds: apply a solid color or semi-transparent scrim to the logo zone before placing the mark; no mark directly on photography

#### Warm Mid-Gray / Support Colors as Backgrounds

- The support colors from each concept (Warm Mid-Gray `#8A8279`, Mid Aegean `#2A4A6E`, Mid Travertine `#B5AFA6`) do not achieve 4.5:1 against their respective light mark colors and are not approved as logo backgrounds
- These colors are for decorative and supporting UI use only, never as mark backgrounds

---

## 3. Accessibility

### 3.1 WCAG 2.1 AA Contrast Compliance

All primary mark usages are designed to meet WCAG 2.1 AA (4.5:1 minimum for normal text; 3:1 for large text and graphical components). The following table documents the full contrast compliance status for each concept's primary pairing.

**Concept A: STOA**

| Pair | Contrast ratio | AA (4.5:1) | AAA (7:1) |
|---|---|---|---|
| Anthracite `#1C1C1E` on Marble `#F5F2ED` | 14.0:1 | ✓ Pass | ✓ Pass |
| Marble `#F5F2ED` on Anthracite `#1C1C1E` | 14.0:1 | ✓ Pass | ✓ Pass |
| Aegean Deep `#1E3A5F` on Marble `#F5F2ED` | 9.1:1 | ✓ Pass | ✓ Pass |
| Warm Mid-Gray `#8A8279` on Marble `#F5F2ED` | 3.2:1 | ✗ Fail — decorative use only | ✗ Fail |

**Concept B: KYKLOS**

| Pair | Contrast ratio | AA (4.5:1) | AAA (7:1) |
|---|---|---|---|
| Lunar Marble `#EDE9E3` on Deep Night `#0B1F3A` | 13.6:1 | ✓ Pass | ✓ Pass |
| Deep Night `#0B1F3A` on Lunar Marble `#EDE9E3` | 13.6:1 | ✓ Pass | ✓ Pass |
| Classical Gold `#C4922A` on Deep Night `#0B1F3A` | 5.9:1 | ✓ Pass | ✗ Fail |
| Classical Gold `#C4922A` on Lunar Marble `#EDE9E3` | 2.3:1 | ✗ Fail — decorative use only | ✗ Fail |

**Concept C: LOGOS**

| Pair | Contrast ratio | AA (4.5:1) | AAA (7:1) |
|---|---|---|---|
| Carbon `#0E0E0E` on Travertine `#E6E1D8` | 15.0:1 | ✓ Pass | ✓ Pass |
| Travertine `#E6E1D8` on Carbon `#0E0E0E` | 15.0:1 | ✓ Pass | ✓ Pass |
| Oxidized Bronze `#7A6545` on Travertine `#E6E1D8` | 4.3:1 | ✓ Pass (large text/mark only) | ✗ Fail |
| Carbon `#0E0E0E` on Oxidized Bronze `#7A6545` | 3.5:1 | ✗ Fail — decorative use only | ✗ Fail |

**Enforcement rule:** Any mark placement where the primary mark color does not achieve ≥ 4.5:1 against its background is prohibited in production. This applies regardless of mark size.

### 3.2 Color Vision Deficiency (CVD) Simulation

CVD simulation was evaluated for all three concepts under Protanopia (P-type), Deuteranopia (D-type), and Tritanopia (T-type). All three concepts are designed with near-neutral primary pairings (near-black on near-white, or reversed), which are luminance-based and therefore inherently robust under all types of color vision deficiency.

**Protanopia (P-type) — Missing L-cones; reds appear as dark yellows/browns:**

| Concept | Primary mark pair result | Accent color result |
|---|---|---|
| STOA | Anthracite on Marble: essentially unaffected; both colors are near-neutral. Legibility: excellent | Aegean Deep appears as dark teal-green. No loss of mark identity as it is never used as the primary symbol |
| KYKLOS | Lunar Marble on Deep Night: high contrast maintained; both near-neutral in luminance. Legibility: excellent | Classical Gold (`#C4922A`) shifts to olive/khaki yellow as red component is absorbed. The accent loses warmth but remains distinguishable from the primary mark and background |
| LOGOS | Carbon on Travertine: essentially unaffected; near-maximum luminance contrast. Legibility: excellent | Oxidized Bronze (`#7A6545`) shifts toward olive-green. Never used for the primary symbol; decorative use is acceptable |

**Deuteranopia (D-type) — Missing M-cones; red-green confusion:**

| Concept | Primary mark pair result | Accent color result |
|---|---|---|
| STOA | Anthracite on Marble: essentially unaffected. The slight warm undertone of Marble shifts toward a cooler gray but luminance contrast is unchanged at 14.0:1. Legibility: excellent | Aegean Deep appears with a greenish-blue cast. Acceptable; never used as symbol |
| KYKLOS | Lunar Marble on Deep Night: high contrast maintained. Deep Night blue may appear with a slightly green cast. Legibility: excellent | Classical Gold shifts to brownish-yellow. Acceptable; accent use only |
| LOGOS | Carbon on Travertine: essentially unaffected. Travertine warm tone shifts toward neutral gray. Legibility: excellent | Oxidized Bronze shifts to olive-brown. Acceptable; never primary symbol |

**Tritanopia (T-type) — Missing S-cones; blue-yellow confusion:**

| Concept | Primary mark pair result | Accent color result |
|---|---|---|
| STOA | Anthracite on Marble: essentially unaffected; these near-neutral colors contain minimal blue or yellow channel information. Legibility: excellent | Aegean Deep (`#1E3A5F`) shifts to dark olive/khaki green as the blue is confused with yellow. For contexts where Aegean Deep appears on the logotype (not the symbol), text legibility remains ≥ 9:1 against Marble through luminance |
| KYKLOS | Lunar Marble on Deep Night: this is the concept most affected by tritanopia. Deep Night blue `#0B1F3A` appears as dark olive-green. Lunar Marble appears as light warm gray. The contrast relationship is preserved by luminance (13.6:1); mark shape identity is unaffected. Classical Gold `#C4922A` shifts toward pinkish-magenta under tritanopia. This is visually notable but the Gold is an accent (max 15% mark area) and is never the carrier of essential identity information. Legibility: good (mark identity intact; accent color shift is visible but non-critical) | — |
| LOGOS | Carbon on Travertine: essentially unaffected. Legibility: excellent | Oxidized Bronze `#7A6545` shifts toward reddish-pink under tritanopia. Acceptable; never primary symbol |

**Summary:** No concept relies on hue differentiation for primary mark identity. All mark-to-background contrast relationships are luminance-based and pass ≥ 4.5:1 under all three CVD types. The KYKLOS Classical Gold accent is the most visually altered under protanopia and tritanopia, but it is constrained to decorative use (≤ 15% of mark area) and does not carry essential information.

### 3.3 Alternative Text Recommendations

All digital deployments must include appropriate alternative text. The following strings are recommended.

| Context | Recommended `alt` text |
|---|---|
| Header logomark linking to home | `"Hellas — return to home"` |
| Standalone logo (non-interactive, decorative) | `alt=""` (empty; mark presentational when brand name is stated in adjacent text) |
| Login screen logo | `"Hellas"` |
| App icon | `"Hellas"` |
| OGP / social sharing image | `"Hellas logo"` |
| Loading indicator (symbol only) | `"Loading…"` (or `role="img" aria-label="Loading"`) |

**Implementation notes:**

- When the mark appears adjacent to the text "Hellas" in the UI, use `alt=""` or `aria-hidden="true"` to avoid double-announcement by screen readers
- Animated marks (KYKLOS loading animation) must be pausable via user preference; respect `prefers-reduced-motion: reduce` and serve a static version
- SVG marks embedded inline must include `role="img"` and a `<title>` element containing the alt text; the `<title>` must be the first child of the `<svg>` element
- Do not include brand positioning taglines or slogans in `alt` text; the purpose of the alt text is identification, not marketing

---

## 4. Prohibited Uses

### 4.1 Prohibited Modifications

The following modifications are prohibited under all circumstances. Any variation not explicitly documented in 02-creative-brief.md or 03-graphic-spec.md is prohibited by default.

| Category | Prohibited action |
|---|---|
| **Geometry** | Stretching, skewing, or otherwise distorting the mark's aspect ratio |
| **Geometry** | Rotating the mark by any angle other than 0° (upright) |
| **Geometry** | Applying rounded corners to any element except those derived from an inscribed circle per the grid specification |
| **Color** | Changing the mark to any color not defined in the approved palette for the selected concept |
| **Color** | Using the accent color (Aegean Deep / Classical Gold / Oxidized Bronze) as the primary symbol fill |
| **Color** | Applying the mark in any color below 4.5:1 contrast against its background |
| **Effects** | Applying drop shadows, inner shadows, or any shadow effect |
| **Effects** | Applying glow, bloom, or luminosity blend effects |
| **Effects** | Applying gradients to the mark itself (background gradient exception for KYKLOS applies to the background surface only, never the mark) |
| **Effects** | Applying outer or inner stroke effects that alter the defined geometry |
| **Effects** | Applying blur, pixelation, or halftone effects to the master mark files |
| **Typography** | Re-typesetting the "Hellas" wordmark in any typeface other than the concept-specified typeface |
| **Typography** | Adjusting letter-spacing of the wordmark beyond the specified tracking values |
| **Composition** | Placing the mark inside a containing shape (badge, circle, rectangle) that is not the defined icon canvas format |
| **Composition** | Placing competitor logos or third-party marks within the clear space zone |
| **Composition** | Adding slogans, taglines, or supplementary text within the clear space zone |
| **Composition** | Cropping or masking any part of the mark |
| **Concept mixing** | Combining visual elements from different concepts (e.g., KYKLOS arc form with STOA colors) |
| **Literal imagery** | Replacing any part of the mark with literal imagery: circuit boards, robots, gears with teeth, chat bubbles, lightning bolts |

### 4.2 Prohibited Uses — Verbal Descriptions of "Do Not" Examples

The following five examples describe visual misuses that are prohibited. These descriptions are intended to communicate the intent of each prohibition clearly for both designers and reviewers.

**Example 1 — The Friendly Variant**
A version of the mark where the corners of all rectangles have been rounded and the overall form has been made "softer" or "more approachable" to reduce the perceived severity of the identity. All stroke terminals have been given pill-shaped ends. The result looks like a friendly sans-serif tech logo. This is prohibited because Hellas' brand register is not warm or friendly; the geometry is the philosophy. Rounded corners destroy the architectural intention of all three concepts, particularly STOA (where hard edges are load-bearing) and LOGOS (where mono-weight rectangles represent carved precision).

**Example 2 — The Gradient Mark**
A version of the mark where the symbol has been filled with a blue-to-purple diagonal gradient to appear "modern" and "premium," similar to gradients used in consumer social media apps. The gradient starts at Aegean Deep at the top-left and fades to a purple not present in any approved palette at the bottom-right. This is prohibited because gradients are explicitly banned from all primary mark applications. The prohibition exists because gradients do not survive single-color reproduction (print, engraving, stamp), which destroys the mark's usefulness across touchpoints. A mark that only works in full color is not a mark; it is an illustration.

**Example 3 — The Shadowed Logo**
A version of the mark in which a large drop shadow has been applied — typically offset 4px right and 6px down with a 30% opacity dark blur — to suggest that the mark is floating above the surface. This "dimension" effect is often applied by non-designers to communicate "premium." This is prohibited because it introduces a rendering dependency (the mark's readability becomes background-dependent), it will not reproduce in any single-color medium, and it contradicts the brand's core principle of letting the mark stand by structure alone. "This was built, not designed" does not float.

**Example 4 — The Rotated Symbol**
A version where the mark has been rotated 45° to create a "dynamic" or "forward-leaning" impression, used as a loading spinner or as a decorative element. The visual effect makes the H letterform ambiguous and non-legible. This is prohibited because the mark's meaning is structural and upright — columns stand vertical, inscriptions are carved horizontal, the arc gap is positioned at 12 o'clock. Rotation is not permitted at any angle. If motion is required, KYKLOS permits a rotation animation only on the arc element, not on the full mark.

**Example 5 — The Rainbow / Multi-color Celebration Mark**
A version where each segment or element of the mark has been assigned a different color — red, orange, yellow, green, blue — to celebrate Pride Month, a product milestone, or a marketing campaign. The result visually references other multi-color tech logo campaigns. This is prohibited for three reasons: (1) the primary mark must use a maximum of two colors; (2) none of the applied colors are in the approved palette; (3) mixing the mark into social campaigns by altering its colors appropriates a political or cultural position the brand has not officially taken. If brand participation in such contexts is desired, it must be achieved through adjacent graphic elements, not by modifying the mark.

---

## 5. File Format Output Specifications

### 5.1 SVG (Web)

SVG is the primary format for all digital web deployments where the browser renders the mark as a vector.

| Property | Specification |
|---|---|
| Coordinate system | 0,0 at top-left; viewBox set to mark bounding box with clear space included |
| Unit | `px`; no absolute units (mm, pt) in SVG for web use |
| Precision | Coordinates rounded to 2 decimal places maximum |
| Colors | Specified as HEX values matching the approved palette; no `currentColor` except for explicitly themeable marks |
| Fonts / text | The wordmark must be converted to outlines (paths) before export; no embedded font references |
| IDs | All layer/element IDs use kebab-case: `hellas-symbol`, `hellas-wordmark`, `hellas-logomark` |
| Title element | `<title>` as first child of `<svg>`: `<title>Hellas</title>` for accessibility |
| Role | `role="img"` on the root `<svg>` element |
| Prohibited SVG features | No `<filter>` elements (drop-shadow, blur, glow), no `<linearGradient>` or `<radialGradient>` on mark elements (background gradient for KYKLOS hero is in the page CSS, not the SVG file), no `<animate>` in static mark SVGs |
| Animation variant | If an animated SVG is produced (KYKLOS loading state only), it must be a separate file; the static master SVG must never contain animation tags |
| Variants to deliver | `hellas-logomark.svg`, `hellas-symbol.svg`, `hellas-logotype.svg`, `hellas-symbol-simplified.svg` (for 16–24px use), dark-mode variants as separate files or CSS-variable-driven single files |
| Dark mode SVG approach | Preferred: single SVG with CSS custom properties (`--hellas-mark-color`, `--hellas-bg-color`) that respect `prefers-color-scheme`; alternative: separate `-light.svg` and `-dark.svg` files |

### 5.2 PNG (Transparent, 1×/2×/3×)

PNG is used where SVG is not supported or where a raster format is required (email clients, some document formats, social platform uploads).

| Property | Specification |
|---|---|
| Transparency | Background must be transparent (alpha channel); do not include a background fill in PNG exports |
| Exception | App icons (§1.3) and Apple Touch Icons (§1.4, 180×180) require a solid background — export non-transparent variants separately with `-bg` suffix |
| Color profile | sRGB; embed ICC profile |
| Color depth | 32-bit RGBA |
| Anti-aliasing | High-quality bicubic or Lanczos; verify no fringe artifacts at mark edges |

Scale variant export requirements for each mark configuration:

| Configuration | 1× | 2× | 3× |
|---|---|---|---|
| Symbol only | 48×48px | 96×96px | 144×144px |
| Logomark (stacked) | 120×80px | 240×160px | 360×240px |
| Logomark (horizontal) | 200×40px | 400×80px | 600×120px |
| Logotype only | 160×20px | 320×40px | 480×60px |
| OGP image | 1200×630px (1× only; no 2× or 3× required) | — | — |

File naming convention: `hellas-[configuration]-[variant]-[scale].png`
Examples: `hellas-symbol-light-1x.png`, `hellas-logomark-horizontal-dark-2x.png`

Simplified variant (for small sizes ≤ 32px):
- Export at exactly the target pixel size; do not rely on browser scaling of the full-geometry master
- Verify all strokes ≥ 1px at export size
- Deliver as: `hellas-symbol-simplified-16.png`, `hellas-symbol-simplified-32.png`

### 5.3 ICO (Favicon)

ICO is required for cross-browser favicon compatibility, particularly for legacy IE/Edge and scenarios where `<link rel="icon">` references a single ICO file.

| Property | Specification |
|---|---|
| Container format | ICO file containing multiple embedded PNG frames |
| Required embedded sizes | 16×16px and 32×32px (minimum); 48×48px recommended |
| Source for each size | Purpose-built variant per size (see §1.4); never downsample the full-geometry master |
| Color depth | 32-bit RGBA per frame |
| Background | Transparent for all frames (the browser chrome provides the background) |
| Mark variant at 16px | Ultra-simplified (single dominant shape) |
| Mark variant at 32px | Simplified (up to 2 shapes) |
| Mark variant at 48px | Simplified to full-geometry transition; verify legibility |
| File name | `favicon.ico` |
| Accompanying PNG | `favicon-16x16.png`, `favicon-32x32.png`, `apple-touch-icon.png` (180×180, solid background) |
| SVG favicon | `favicon.svg` — modern browsers use this; the simplified variant SVG with `viewBox` sized to the symbol bounding box; confirmed legible at 16px browser display |

HTML implementation:
```html
<link rel="icon" href="/favicon.ico" sizes="any">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
```

### 5.4 PDF (Print)

PDF is the required format for all print production handoffs.

| Property | Specification |
|---|---|
| PDF standard | PDF/X-4 (ISO 15930-7); supports transparency and ICC color management |
| Color space | CMYK; convert all colors using CMYK values from 03-graphic-spec.md §4 |
| ICC profile | Embed ISO Coated v2 300% (ECI) or FOGRA39 as appropriate for the print provider |
| Tolerance | All production CMYK values must match the specification within ±2% numerical deviation |
| Text | All wordmark text converted to outlines before export |
| Bleed | Include 3mm bleed where applicable (business card, letterhead); crop marks and registration marks included for production files |
| Transparency | Flatten all transparency; no live transparency objects in print PDF |
| Resolution (raster elements) | N/A for pure vector marks; if any raster element is included, minimum 300 DPI at final print size |
| Artboard | Set to actual print size; do not include screen-optimized padding or grid overlays |
| Variants to deliver | `hellas-logomark-cmyk.pdf`, `hellas-symbol-cmyk.pdf`, `hellas-logomark-cmyk-reversed.pdf` (white on dark background) |
| Spot color variant | Optional: if spot color printing (Pantone) is required, deliver a separate PDF/X-4 file with spot color channels; reference Pantone values from 03-graphic-spec.md §4 |

**Foil and blind emboss:**
- Deliver a single-channel PDF with the mark geometry only (no color) for blind embossing or foil stamping production
- File name suffix: `-foil.pdf` or `-emboss.pdf`
- The geometry must match the canonical master exactly; no simplification for emboss unless the vendor specifies a minimum feature size (typically 0.5mm)

---

*This document is the authoritative usage reference for the Hellas logo system. All exceptions, edge cases, or production scenarios not covered by these guidelines must be resolved by reference to 03-graphic-spec.md (technical specifications) and 02-creative-brief.md (design intent), in that order of authority.*
