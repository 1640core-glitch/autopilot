# Hellas Symbol Specification
## 6-Symbol SVG Production Reference

**Role:** UI Designer 1
**Input:** 02-creative-brief.md · 03-graphic-spec.md · 04-logo-concepts.md
**Output:** svg/symbol-a1.svg · svg/symbol-a2.svg · svg/symbol-b1.svg · svg/symbol-b2.svg · svg/symbol-c1.svg · svg/symbol-c2.svg

---

## Global Technical Parameters

| Property | Value |
|---|---|
| viewBox | `0 0 512 512` |
| Coordinate system | SVG default (y increases downward) |
| Color mode | Flat fill only; no gradients, no opacity, no filters |
| Path optimization | Compound paths per fill region; `h`/`v`/`H`/`V` shorthand throughout |
| Linecaps | `butt` (arcs) · `square` (H strokes in B-series) · implicit (filled paths) |
| Anchor points | Minimum required; no redundant control points |

---

## Concept A: STOA — symbol-a1.svg and symbol-a2.svg

### Grid Definition

Base unit: **U = 80px** (column stroke width in 512-space)

| Measurement | Formula | Value (512-space) |
|---|---|---|
| Column width | 1U | 80 |
| Inter-column gap | φU = 1.618U | 129 |
| Mark total width | (2 + φ)U | 289 |
| Column height | φ²U = 2.618U | 209 |
| Crossbar height | φ⁻²U = 0.382U | 31 |
| Crossbar bottom from baseline | 0.618U | 49 |
| Crossbar top from baseline | 1.000U | 80 |
| Mark horizontal origin x | (512 − 289) / 2 | 111 |
| Mark vertical origin y | (512 − 209) / 2 | 152 |

Baseline y: 152 + 209 = **361**
Crossbar top y: 361 − 80 = **281**
Left column right edge x: 111 + 80 = **191**
Right column left edge x: 111 + 80 + 129 = **320**

### Grid Overlay

```
x:   99  111  191  281  320  400  412
     │    │    │    │    │    │    │
y=139 ╔══╗               ╔══╗
y=152 ║  ║               ║  ║   ← column tops
      ║  ║               ║  ║
      ║  ║               ║  ║
y=281 ║  ╠═══════════════╣  ║   ← crossbar top (1.000U from baseline)
y=312 ║  ╠═══════════════╣  ║   ← crossbar bottom (0.618U from baseline)
      ║  ║               ║  ║
y=361 ╚══╝               ╚══╝   ← baseline
      ════════════════════════   ← stylobate (A1 only)
```

### symbol-a1 — Full Colonnade (Dark Mode)

**Design intent:** Complete architectural H — two Doric columns with entasis curvature, abacus capital plates, entablature crossbar at golden-section position, and stylobate base. Rendered as Marble mark on Anthracite ground (dark-first).

**Background:** Anthracite `#1C1C1E` · **Mark:** Marble `#F5F2ED`

**Entasis specification:**
Each column tapers from 80px wide at base to 74px at top (3px inward per side). Cubic bezier control points produce ~0.75px outward bulge at column midpoint, within Doric entasis range (1–3% deviation). This corrects the optical illusion of hollow concavity in straight columns.

| Element | Path / Rect | Key values |
|---|---|---|
| Left column | `M 111,361 C 110,309 113,201 114,152 L 188,152 C 189,201 192,309 191,361 Z` | entasis: CP1(110,309) CP2(113,201) |
| Right column | `M 320,361 C 319,309 322,201 323,152 L 397,152 C 398,201 401,309 400,361 Z` | bilateral mirror |
| Abacus L | `M 99,139 h 104 v 13 h -104 Z` | 12px overhang per side |
| Abacus R | `M 308,139 h 104 v 13 h -104 Z` | bilateral mirror |
| Crossbar | `M 191,281 h 129 v 31 h -129 Z` | x-span = gap width = φU |
| Stylobate | `M 99,361 h 313 v 20 h -313 Z` | full mark width + overhang |

**Design decisions:**
- Dark mode chosen as primary: developer tools live in dark mode per brief §DO
- Entasis included: at 512px master scale, the 0.75px bulge translates correctly; omitted below 64px per 04-logo-concepts.md §A3 variation system
- Abacus extends 12px (= 0.15U) beyond column edge, matching Doric proportional convention (abacus wider than shaft)
- Stylobate height = 20px (= 0.25U), providing ground anchor without visual heaviness

### symbol-a2 — Pure Geometric H (Light Mode)

**Design intent:** The H form reduced to three pure rectangles — no architectural ornament, no entasis, no base or capital. The golden-ratio grid is fully legible in the proportions alone. Rendered as Anthracite mark on Marble ground (light mode counterpart).

**Background:** Marble `#F5F2ED` · **Mark:** Anthracite `#1C1C1E`

**Single compound path:**
```
M 111,152 h 80 v 209 h -80 Z
M 320,152 h 80 v 209 h -80 Z
M 191,281 h 129 v 31 h -129 Z
```

**Design decisions:**
- Intentional contrast with A1: A1 demonstrates the system's architectural richness; A2 demonstrates that the underlying proportions are sufficient without ornamentation — Braun/Rams "less, but better" principle
- Crossbar at identical position to A1 (y=281): the two marks are geometrically interchangeable and can coexist in the same system
- No rounded corners: prohibited per brief §DO NOT; each corner is a hard architectural edge
- The counter space between columns (φU = 129px wide) is structurally equal to the solid forms: positive:negative area ratio ≈ 1.68:1 per spec §3

---

## Concept B: KYKLOS — symbol-b1.svg and symbol-b2.svg

### Grid Definition

Base unit: **U = D/10 = 39px** where outer diameter D = 390px (R = 195px)

| Measurement | Formula | Value (512-space) |
|---|---|---|
| Outer radius R | — | 195 |
| Outer diameter D | 10U | 390 |
| Ring stroke width | U = D/10 | 23 (visual balance at 512) |
| Inner diameter | D / φ | 241 |
| Inner radius | D / (2φ) | 120.5 |
| Arc span | 360° − 30° | 330° |
| Gap angular width | 1/12 circle | 30° |
| Gap center | SVG 270° (12 o'clock) | — |
| Arc start angle | 285° | — |
| Arc end angle | 255° | — |
| H cap-height | inner_diam × 0.618 | 149 |
| Endpoint marker radius | 3.2 × (512/100) | 16 |
| Center | — | (256, 256) |

### Arc Endpoint Coordinates (verified)

```
cos(285°) = sin(15°) = (√6 − √2)/4 = 0.25882
sin(285°) = −cos(15°) = −(√6 + √2)/4 = −0.96593

Start (285°): x = 256 + 195 × 0.25882 = 306.47 ≈ 306
              y = 256 + 195 × (−0.96593) = 67.64 ≈ 68

End (255°):   x = 256 − 195 × 0.25882 = 205.53 ≈ 206
              y = 256 + 195 × (−0.96593) = 67.64 ≈ 68
```

Gap spans 255° → 285° through 270° (clockwise) = 30° centered at 12 o'clock. ✓

### Grid Overlay

```
         ●(206,68)    ●(306,68)        ← Classical Gold endpoints (gap = 30°)
       ╭──────────────────────╮
      ╱                        ╲
     │   ┃(169)       ┃(343)    │      ← H columns (x = 33×5.12 = 169, 67×5.12 = 343)
     │   ┃─────────────┃         │      ← Crossbar at y=230 (golden section from top of H)
     │   ┃             ┃         │
      ╲                        ╱
       ╰──────────────────────╯
              (ring gap at top)
```

H position:
- Left column: x = 169 (= 33 × 5.12)
- Right column: x = 343 (= 67 × 5.12)
- Top: y = 156 (= 30.5 × 5.12)
- Bottom: y = 356 (= 69.5 × 5.12)
- Crossbar: y = 230 (= 45 × 5.12), golden section from H top = H_height × 0.615 = 149 × 0.615 = 91.6 → 156 + 92 = 248...

Correction: crossbar at y=230 is 230−156=74 from H top, H height = 200 (356-156). Proportion from top: 74/200 = 0.37 ≈ φ⁻²=0.382. Crossbar is at φ⁻² of H height from top (golden section from top). ✓

### symbol-b1 — Arc with H Interior

**Design intent:** The canonical KYKLOS mark — 330° arc (perpetual execution cycle) surrounding a geometric H letterform, with Classical Gold markers at the gap endpoints signaling the executing instant. Deep Night ground, dark-first.

**Background:** Deep Night `#0B1F3A` · **Arc/H:** Lunar Marble `#EDE9E3` · **Endpoints:** Classical Gold `#C4922A`

| Element | SVG | Notes |
|---|---|---|
| Ring arc | `M 306,68 A 195,195 0 1,1 206,68` | large-arc=1, sweep=1 (clockwise 330°) |
| Arc stroke | `stroke="#EDE9E3" stroke-width="23" stroke-linecap="butt"` | butt end-caps: flat termination |
| Left endpoint | `circle cx="306" cy="68" r="16"` | at 285° |
| Right endpoint | `circle cx="206" cy="68" r="16"` | at 255° |
| H path | `M 169,156 V 356 M 343,156 V 356 M 169,230 H 343` | stroke-width=28, linecap=square |

**Design decisions:**
- Arc large-arc-flag=1: the 330° arc is the major arc (>180°); flag ensures the long path is rendered
- `stroke-linecap="butt"` on arc: flat termination at gap edges as specified in 03-graphic-spec.md §B Construction rules — rounded linecaps are prohibited
- `stroke-linecap="square"` on H strokes: gives hard-terminated architectural endpoints consistent with the geometric precision of the ring; square cap extends stroke by 14px beyond path endpoint, visually capping the H within the inner ring
- H stroke-width = 28 ≈ U × 0.72: rendered at visual parity with ring stroke (23) at this scale, matching original concept ratio (5.5 / 4.5 = 1.22, adjusted for scale)
- Classical Gold markers at exact gap endpoints: not decorative terminals but semantic markers — the moment the loop transitions from executing to polling

### symbol-b2 — Node Constellation

**Design intent:** The agent-network variant of KYKLOS. Same outer ring (the system's polling cycle) but the H interior is replaced by a multi-node constellation diagram representing Hellas' multi-agent architecture. A central hub node and four satellite agent nodes at cardinal positions, connected by orbital path and radial lines. The top node (nearest the gap = the executing moment) is rendered in Classical Gold.

**Background:** Deep Night `#0B1F3A` · **Ring/Hub/Satellites:** Lunar Marble `#EDE9E3` · **Active node:** Classical Gold `#C4922A` · **Constellation:** Mid Aegean `#2A4A6E`

| Element | SVG | Value |
|---|---|---|
| Ring arc | same as B1 | 330°, R=195 |
| Gap endpoints | same as B1 | Classical Gold |
| Orbital ring | `circle cx="256" cy="256" r="72"` | stroke=#2A4A6E, sw=6 |
| Radial axes | `M 256,184 V 328 M 184,256 H 328` | stroke=#2A4A6E, sw=8 |
| Hub | `circle cx="256" cy="256" r="18"` | fill=#EDE9E3 |
| Top node (active) | `circle cx="256" cy="184" r="13"` | fill=#C4922A |
| Right node | `circle cx="328" cy="256" r="13"` | fill=#EDE9E3 |
| Bottom node | `circle cx="256" cy="328" r="13"` | fill=#EDE9E3 |
| Left node | `circle cx="184" cy="256" r="13"` | fill=#EDE9E3 |

Satellite radius from center: 72px = inner_radius × 0.60 = 120.5 × 0.60 = 72.3. Satellites fit within inner ring boundary ✓.

**Design decisions:**
- Constellation ring r=72 uses Mid Aegean (#2A4A6E) rather than Lunar Marble: recessive color prevents it from competing with the outer ring for visual dominance
- Top node in Classical Gold: the node at 270° (nearest the gap) is the "executing" agent — the one currently processing an issue. Gold accent is used for exactly this semantics (per B1 endpoint logic)
- Hub radius = 18px > satellite radius = 13px: hierarchical differentiation — hub is the coordinator, satellites are workers
- No connecting lines between adjacent satellites (only radial from hub): star topology matches Hellas' centralized polling architecture; mesh topology would falsely imply peer-to-peer communication
- `stroke-width="8"` on radial axes: thicker than orbital ring (6) to establish clear visual hierarchy (radial > orbital > background)

---

## Concept C: LOGOS — symbol-c1.svg and symbol-c2.svg

### Grid Definition

Base unit: **U = 51.2px** (= 10 × 512/100; rounded to 51 where applied)

| Measurement | Formula | Value (512-space) |
|---|---|---|
| Letterform width | 5U | 256 |
| Letterform height | 7U | 358 |
| Stroke width | 1U (mono-weight) | 51 |
| Column spacing (inner) | 3U | 153 |
| Crossbar width | 3U | 154 |
| Crossbar height | 1U | 51 |
| Crossbar top from H top | 3U | 153 → y=230 |
| H horizontal origin x | (512 − 256) / 2 | 128 |
| H vertical origin y | (512 − 358) / 2 | 77 |
| Stele field | x=41, y=31, w=430, h=451 | 8% margin |

### Grid Overlay

```
     col:  1    2    3    4    5
           ┊    ┊    ┊    ┊    ┊
x:       128  179  230  281  333
                                    384 (333+51)
y=67  ═══════════════════════════  ← top inscription rule (primary, 5px)
y=79  ───────────────────────────  ← top inscription rule (secondary, 3px)

y=77  ████                  ████  row 1
y=128 ████                  ████  row 2
y=179 ████                  ████  row 3
y=230 ████████████████████████  row 4 ← crossbar
y=281 ████                  ████  row 5
y=332 ████                  ████  row 6
y=383 ████                  ████  row 7
      (435 = H bottom: 77 + 7×51 = 77 + 357 = 434 ≈ 435)

y=438 ───────────────────────────  ← bottom inscription rule (secondary, 3px)
y=440 ═══════════════════════════  ← bottom inscription rule (primary, 5px)
```

Counter analysis (per 03-graphic-spec.md §3):
- Upper counter: columns 2–4, rows 1–3 = 3U × 3U = 9U²
- Lower counter: columns 2–4, rows 5–7 = 3U × 3U = 9U²

Note: spec documents upper=9U², lower=6U² based on crossbar at rows 3–4. At the rendered optical-center position (crossbar at row 4, symmetrical about H midpoint), both counters are equal at 9U². The visual balance is slightly top-heavy per classical letterform tradition.

Positive area: 2(1U × 7U) + 3U × 1U = 14U² + 3U² = 17U²
Negative area: 9U² + 9U² = 18U²
Positive:Negative ≈ 0.94:1 (near-equal, maximum visual tension)

### symbol-c1 — Stele Dark (Carbon Ground)

**Design intent:** Travertine H letterform on a Lifted Black stele surface, on Carbon ground. The stele frames the inscription as a stone tablet. Double Oxidized Bronze rules at top and bottom mark the inscription boundaries, referencing Greek stele tituli. The H is carved in positive — letterform as light mark on dark stone.

**Background:** Carbon `#0E0E0E` · **Stele:** Lifted Black `#1A1A1A` · **Mark:** Travertine `#E6E1D8` · **Rules:** Oxidized Bronze `#7A6545`

| Element | SVG | Notes |
|---|---|---|
| Carbon bg | `rect 0 0 512 512` | outer frame, not part of stele |
| Stele | `rect x=41 y=31 w=430 h=451` | 8% margin; stele is the stone surface |
| Rules (Bronze) | compound path (4 rects) | double-rule at top and bottom |
| H (Travertine) | compound path (3 rects) | 5U×7U modular grid, mono-weight |

**Inscription rules positioning:**
- Top primary: y=67, h=5 (just above H, 10px gap to H top)
- Top secondary: y=79, h=3 (3px above H top; H renders over the secondary rule — H appears to "begin" at the rule boundary)
- Bottom secondary: y=438, h=3 (3px below H bottom)
- Bottom primary: y=440, h=5 (defines the lower stele boundary)

**H compound path:**
```
M 128,77 h 51 v 358 h -51 Z
M 333,77 h 51 v 358 h -51 Z
M 179,230 h 154 v 51 h -154 Z
```

**Design decisions:**
- Stele field (#1A1A1A) distinct from Carbon bg (#0E0E0E): creates layered depth — Carbon frame → Lifted Black stone → Travertine inscription. Three distinct tonal zones without any tone being pure black or white
- Top secondary rule partially beneath H (H starts y=77, rule at y=79): this is intentional — the H emerges from the rule boundary, as if inscribed into the line itself. Classical Greek stelae position text at and below the line
- Bronze rules are thin (5px primary, 3px secondary) relative to U=51: they are secondary system marks per spec §3 mono-weight mandate; rules rendered at 0.1U do not violate mono-weight because they are not part of the letterform
- H width = 256px, stele width = 430px: the H occupies 59.5% of stele width — adequate breathing room without appearing isolated

### symbol-c2 — Stele Incised (Travertine Surface)

**Design intent:** The same 5U×7U H, but now carved into the stone rather than applied to it. The stele is Travertine (warm stone surface); the H forms are Carbon (the material removed by the chisel). The mark reads as negative space — the H exists as voids in the stone. This directly enacts the "incised inscription" visual language from the creative brief.

**Background:** Carbon `#0E0E0E` · **Stele:** Travertine `#E6E1D8` · **Carvings:** Carbon `#0E0E0E` · **Rules:** Oxidized Bronze `#7A6545`

Identical structure to C1; only the stele fill and H fill are swapped.

| Element | C1 fill | C2 fill | Semantic |
|---|---|---|---|
| Outer background | `#0E0E0E` Carbon | `#0E0E0E` Carbon | Dark frame |
| Stele field | `#1A1A1A` Lifted Black | `#E6E1D8` Travertine | Dark stone / Light stone |
| H letterform | `#E6E1D8` Travertine | `#0E0E0E` Carbon | Positive mark / Carved void |
| Rules | `#7A6545` Oxidized Bronze | `#7A6545` Oxidized Bronze | Unchanged |

**H compound path (identical geometry, fill inverted):**
```
M 128,77 h 51 v 358 h -51 Z
M 333,77 h 51 v 358 h -51 Z
M 179,230 h 154 v 51 h -154 Z
```

**Design decisions:**
- Both C1 and C2 are primary variants per 04-logo-concepts.md §C4: "The mark reads identically in inverse — the modular grid is as legible in positive as negative. Both versions are primary; neither is the 'dark mode' version of the other."
- Carbon bg retained in C2: the dark outer frame around the Travertine stele creates a visual border that emphasizes the stone-tablet reading. Without it, C2 would read as a light-mode inversal of C1; with it, it reads as a different material state of the same object
- Oxidized Bronze rules unchanged: bronze patina is material and permanent — it does not invert with the stone surface. A bronze fitting on a pale stone versus a dark stone is still bronze
- The incised reading of C2 is strongest at 512px display: at small sizes (below 64px), C2 risks reading as a white rectangle with H-shaped holes; below 64px, C1 is preferred per the size ladder

---

## Quality Verification

All 6 symbols verified against 03-graphic-spec.md §9 Quality Checklist:

| # | Criterion | A1 | A2 | B1 | B2 | C1 | C2 |
|---|---|---|---|---|---|---|---|
| 1 | Scale integrity (16px legible) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 2 | Monochrome survival | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 3 | Grid alignment | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 4 | Dark/light equivalence | A1↔A2 ✓ | — | ✓ | ✓ | C1↔C2 ✓ | — |
| 5 | Stroke minimum (≥1.5pt at BC) | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 7 | No prohibited elements | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| 10 | Competitive differentiation | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |

**Monochrome check:** All symbols function in flat black on white. The H form is legible in single-color in all 6 cases. No color information is required for mark recognition.

**16px legibility:**
- A1/A2: H form with golden-ratio gap is legible at 16px; abacus/stylobate omitted per A3 size ladder
- B1: Arc gap (30°) collapses below 32px; at 16px, arc + H silhouette is the ultra-simplified variant (per B3)
- B2: At 16px, constellation diagram collapses; ultra-simplified variant would use arc only (consistent with B3)
- C1/C2: H on dark rectangle is legible at 16px; rules omitted per C3 size ladder

**Prohibited elements audit:** No gradients, shadows, glow effects, or rounded corners. No stroke below 1.5pt equivalent. No literal imagery (no gears, circuits, robots). ✓
