# Hellas Logo Concepts: Structural Design

**Status:** Specification
**Input:** 01-brand-strategy.md · 02-creative-brief.md · 03-graphic-spec.md
**Output SVGs:** `svg/concept-a-symbol.svg` · `svg/concept-b-symbol.svg` · `svg/concept-c-symbol.svg`
**Goal:** Define three structurally differentiated logo concepts as production guidance for UI designers.

---

## Concept A: STOA — The Colonnade

*"Order made visible"*

---

### 1. Symbol Structure

The STOA mark abstracts the letter H into an architectural declaration: two Doric columns bearing a precisely-positioned entablature crossbar. The form is legible simultaneously as letterform and colonnaded facade. It does not *illustrate* a colonnade — it *is* one. The mark's intelligence resides entirely in its proportions.

```
  ┌──────────┐                    ┌──────────┐
  │          │                    │          │  ← abacus (capital)
  │          │                    │          │
  │          │                    │          │
  │          │                    │          │
  │          ├────────────────────┤          │  ← crossbar (golden section
  │          │                    │          │    from baseline, 0.618U up)
  │          │                    │          │
  └──────────┘                    └──────────┘
══════════════════════════════════════════════  ← stylobate
```

**Primary motif:** Colonnade H
**Secondary elements:** Abacus plates (capitals), stylobate (base), entasis bezier curvature

**SVG reference:** `svg/concept-a-symbol.svg`

Key path data (base unit U = 20px, viewBox 0 0 100 100):

| Element | SVG Data |
|---|---|
| Left column (entasis) | `M 14,76 C 13.5,56 13.5,36 15.5,24 L 32.5,24 C 34.5,36 34.5,56 34,76 Z` |
| Right column (mirror) | `M 66,76 C 65.5,56 65.5,36 67.5,24 L 84.5,24 C 86.5,36 86.5,56 86,76 Z` |
| Crossbar | `rect x="34" y="56" width="32" height="8"` |
| Abacus L / R | `rect x="11" y="21.5" width="26" height="2.5"` / `rect x="63" ...` |
| Stylobate | `rect x="11" y="76" width="78" height="4"` |

---

### 2. Meaning Layers

**First Impression (0–0.5 seconds)**
A bold, geometric H. Architectural weight. Classical — not decorative, but structural. The viewer perceives stability and deliberateness. Nothing is accidental.

**Deep Reading (sustained attention)**
The H does not merely contain column imagery: its proportions enact column logic. The crossbar sits below the visual midpoint at the golden-section position, mirroring how a Greek entablature sits not at the column's midpoint but at its crown — the transition from vertical load-bearing to horizontal resolution. The abacus plates extend beyond the column width, communicating capital-and-shaft hierarchy without illustration. The negative counter-space between the columns is as constructed as the solid forms — it is the void of the stoa's open walkway, load-bearing in its own way.

**Hidden Construction (embedded in proportions)**
Every dimension derives from a single seed: U (the column stroke width). The gap between columns is φU (1.618U). The mark's total width is (2+φ)U. The height is φ²U. The crossbar height is 0.382U (1/φ²). These relationships are not felt consciously, but they are perceived as "correct" — the same way a Doric column feels right even to a viewer who has never studied classical architecture. The mark can be reconstructed from a single number and the value of φ.

---

### 3. Structural Analysis

**Geometric primitives:** Five rectangles (2 columns, 1 crossbar, 2 abacus) + 1 wide rectangle (stylobate) + 2 cubic bezier-bounded paths (column entasis).

**Symmetry:** Bilateral, on the vertical axis at x = 50. The mark is its own reflection. No element breaks this symmetry.

**Golden ratio applications:**

| Proportion | φ Derivation | Numeric value |
|---|---|---|
| Column width : inter-column gap | 1 : φ | 1 : 1.618 |
| Mark total width : mark height | (2+φ) : φ² | 3.618 : 2.618 ≈ 1.382:1 |
| Column height : crossbar height | φ² : φ⁻² | 2.618 : 0.382 |
| Crossbar bottom from baseline | 1/φ of column height | 0.618 × H |
| Crossbar top from baseline | 1/φ + 1/φ² of column height | 1.000 × U from baseline |

**Entasis (column taper and curvature):**
Each column tapers from 20px (1U) at the base to 17px at the top. The cubic bezier control points deviate ≈0.5px outward from the linear interpolant, producing a maximum lateral bulge of ~1.5% of column width at the midpoint. This is within classical Doric entasis parameters (1–3% deviation). The curvature is not decorative; it corrects the optical illusion of hollow concavity that perfectly straight columns would create.

**Construction grid:**
The invisible underlying grid is a golden rectangle of dimensions (2+φ)U × φ²U. The entire mark sits within this rectangle with zero margin — the mark *is* the rectangle. No element escapes the bounding box.

---

### 4. Variation System

**A1: Horizontal Lockup**
Symbol (left) + wordmark "HELLAS" in Adobe Caslon Pro Semibold (right), cap-height aligned with column capital baseline. Inter-element spacing = 1.618U. Wordmark tracking: −0.02em. Minimum width: 160px / 40mm.

**A2: Vertical Lockup (Stacked)**
Symbol (above) + wordmark "HELLAS" (below), horizontally centered. Wordmark set at 62% of symbol width. Inter-element spacing = 0.618U. Minimum height: 120px / 30mm.

**A3: Icon Only**
Symbol without wordmark. Size ladder:
- 128px+: Full mark with entasis curves, abacus, stylobate
- 64px: Full mark, entasis simplified to straight-tapered column
- 32px: Two columns + crossbar only (abacus and stylobate omitted)
- 16px: Single H silhouette, rectangular columns, no entasis

**A4: Wordmark Only**
"HELLAS" in Adobe Caslon Pro at the weight specified for context (Regular for body, Semibold for mark pairing). Tracking: −0.02em for headlines, +0.08em for all-caps labels. Used where the symbol would be visually redundant or too small to render faithfully.

---

### 5. Motion Possibilities

**Idle State — Structural breath**
Columns oscillate vertically by ±0.15% of their height (imperceptible unless observed for >3 seconds) over a 4.8-second cycle, ease-in-out. This communicates: the structure is standing, not frozen. The polling loop is alive.

**Active / Processing State**
1. Crossbar retracts to zero width from center (0–200ms, ease-out)
2. Both columns oscillate at 2Hz with amplitude 1px (200–700ms)
3. Crossbar extends back to full width from center (700–900ms, ease-in)

The motion is mechanical — no bounce, no overshoot, no organic spring. Duration multiples of 100ms. This maps directly to the 30-second polling cycle: the mark visually *ticks*.

**State Transition — Issue resolution**
On issue close: columns compress inward by 0.5U, hold for 80ms, snap back to position (200ms total). Like a mechanical stamp being applied and released. Clean, precise, repeatable.

**Timing principle:** No easing function that produces elastic or organic motion is permitted. Valid curves: ease-in, ease-out, ease-in-out, linear. This is a machine; it does not bounce.

---

### 6. Brand Evolution Scenarios

**Agent role differentiation**
Each specialized worker role (PM / dev / analyst / architect / research / review) adopts the STOA mark with a role-specific accent on the crossbar — Aegean Deep for dev, Warm Mid-Gray for analyst, etc. The column geometry and proportions are immutable across roles. The crossbar accent communicates role identity without altering the structural mark.

**Sub-product marks**
Future Hellas products (e.g., Hellas CLI, Hellas SDK, Hellas Cloud) use the STOA mark with a single-character variant carved into the counter space via negative space: a minimal letterform or numeral. The host mark is unchanged; the addition lives entirely in the void.

**Physical applications**
- Laser engraving on keyboard keycaps: column geometry survives at 3mm × 3mm (single-shape version)
- Cold stamping on server hardware (aluminium): full mark at 20mm minimum
- Stone carving / CNC routing: no digital rendering artifacts; the mark is natively fabricable
- Letterpress printing: mark designed monochrome-first, survives ink spread at business card scale

**Long-term brand resilience**
The Doric column was designed 2,600 years ago and has not required visual updating. A mark built on the same proportional system inherits this resilience. The STOA mark does not depend on current typographic fashion, software rendering, or screen resolution. It will remain correct when all current visual languages are obsolete.

---

## Concept B: KYKLOS — The Cycle

*"Intelligence in perpetual motion"*

---

### 1. Symbol Structure

The KYKLOS mark encodes the central mechanical fact of Hellas: a loop that never stops. A 330° arc — deliberately, precisely open — surrounds a geometric H letterform. The 30° gap is not absence but statement: the system is executing *right now*, at this exact moment. The mark is the polling loop made visible.

```
             ●  ●
          ╭────────╮
        ╱              ╲
       │   ┃       ┃    │
       │   ┃───────┃    │  ← H letterform inside ring
       │   ┃       ┃    │
        ╲              ╱
          ╰────────╯
```

*The ● markers at the gap endpoints represent Classical Gold accent points — the execution moment.*

**Primary motif:** Open arc (330°) encircling geometric H
**Gap:** 30° at 12 o'clock position (SVG angles 255°–285°)
**Accent:** Classical Gold (#C4922A) at arc endpoints

**SVG reference:** `svg/concept-b-symbol.svg`

Key path data (viewBox 0 0 100 100):

| Element | SVG Data |
|---|---|
| 330° arc | `M 59.8,13.3 A 38,38 0 1,1 40.2,13.3` (stroke="#EDE9E3", stroke-width="4.5", stroke-linecap="butt") |
| Endpoint L (285°) | `circle cx="59.8" cy="13.3" r="3.2" fill="#C4922A"` |
| Endpoint R (255°) | `circle cx="40.2" cy="13.3" r="3.2" fill="#C4922A"` |
| Left column | `line x1="33" y1="30.5" x2="33" y2="69.5"` (stroke-width="5.5") |
| Right column | `line x1="67" y1="30.5" x2="67" y2="69.5"` (stroke-width="5.5") |
| Crossbar (y = 30.5 + 39×0.382 = 45.4) | `line x1="33" y1="45" x2="67" y2="45"` (stroke-width="5.5") |

**Arc geometry:**
Center (50, 50), radius R = 38px. Gap = 30° centered at 270° SVG (12 o'clock).
Start point (285°): x = 50 + 38·cos(285°) = **59.83**, y = 50 + 38·sin(285°) = **13.30**
End point (255°): x = 50 + 38·cos(255°) = **40.17**, y = 50 + 38·sin(255°) = **13.30**

---

### 2. Meaning Layers

**First Impression (0–0.5 seconds)**
A circular mark — immediately familiar as "system" or "process" — containing a bold H. The golden dots at the top break the circle, preventing it from reading as a passive loop or loading indicator. Something is happening.

**Deep Reading (sustained attention)**
The open arc is not a stylistic flourish. It is a literal representation of the polling loop: 30 seconds of execution (the arc's span) and the moment of reset (the gap). The H inside is not contained *by* the ring — it is inscribed *within* an orbit, as if the letterform has been placed at the center of a mechanism. The Classical Gold endpoints are not decorative terminals; they mark the precise point where one cycle ends and the next begins. The mark depicts a specific moment in time: the instant Hellas processes the next issue.

**Hidden Construction (embedded in proportions)**
The gap of 30° is not arbitrary — it is one angular unit in a 12-division circle (the same division as the Antikythera Mechanism's gear teeth). The inner diameter of the ring is D/φ (golden ratio of outer diameter). The H cap-height inside equals the inner diameter × 0.618. Every dimension flows from D and φ. The mark is a geometric proof that the system's cycle is both precise and beautiful.

---

### 3. Structural Analysis

**Geometric primitives:** One partial annulus (330° arc), two filled circles (endpoint markers), three line segments (H letterform — 2 verticals, 1 horizontal).

**Symmetry:** Bilateral on vertical axis at x = 50. The 30° gap is centered on this axis. The H is centered on this axis. The ring is centered on (50, 50).

**Golden ratio and circular division applications:**

| Proportion | Derivation | Numeric value |
|---|---|---|
| Outer diameter D | Base: 10U | 76px |
| Ring stroke width | U = D/10 | 7.6px (rendered 4.5px for visual balance at 100×100) |
| Inner diameter | D / φ | 47px |
| Arc span | 360° − 30° | 330° |
| Gap angular unit | 1/12 circle | 30° |
| H cap-height | inner_diam × 0.618 | 29px |
| Crossbar from H top | H_height × 0.382 | golden section |

**Angular precision:**
The gap is exactly 30° — not 29° or 31°. The gap is centered exactly at 270° (SVG: 12 o'clock). Any deviation destroys the "perpetually executing" metaphor. The two arc endpoints are symmetric about the vertical axis: x-coordinates differ by exactly 19.66px (= 2 × 38 × sin(15°)).

**Arc endpoint positions (verified):**
cos(285°) = cos(75°) = (√6−√2)/4 ≈ 0.2588
sin(285°) = −sin(75°) = −(√6+√2)/4 ≈ −0.9659
Start: (50 + 38×0.2588, 50 − 38×0.9659) = **(59.83, 13.30)** ✓

---

### 4. Variation System

**B1: Horizontal Lockup**
Ring mark (left) + wordmark "HELLAS" in Neue Haas Grotesk Medium (right), vertically centered on ring. The wordmark tracking: 0em. Minimum width: 180px / 45mm (ring mark requires more breathing room than rectilinear marks).

**B2: Vertical Lockup (Stacked)**
Ring mark (above) + wordmark (below), horizontally centered. Wordmark at 80% of mark diameter. Minimum height: 120px.

**B3: Icon Only**
Mark at all digital sizes. At 64px+: full mark with H interior and gold endpoint markers. At 32px: arc + H, endpoint markers replaced by arc gap only. At 16px: arc + solid H, no endpoint markers (too small for 2-color at this size).

**B4: Wordmark Only**
"HELLAS" in Neue Haas Grotesk. Used where the circular mark is impractical (e.g., inline text, single-color stamps). This is the only concept where the wordmark tone (geometric, mechanical) could stand alone without visual weakening.

---

### 5. Motion Possibilities

**Idle State — Perpetual rotation**
The arc rotates continuously at 0.5rpm (one revolution per 120 seconds), moving clockwise. The gap travels the full 360° over 2 minutes. This directly represents the 30-second polling cycle: each issue check is one arc-sweep of ~15°. The H inside the ring does not rotate; it remains fixed at center.

**Active / Processing State**
Ring rotation accelerates to 6rpm while an issue is being processed. The gap blurs into the motion. On completion (issue closed), rotation decelerates back to 0.5rpm over 400ms.

**State Transition — Issue assigned**
The two gold endpoint markers pulse simultaneously (scale: 1.0 → 1.5 → 1.0, 300ms). This signals: the gap has just been traversed; the loop has ticked.

**Dark mode animation:**
On dark backgrounds (the primary context for KYKLOS), the ring can emit a subtle luminous glow (CSS box-shadow: 0 0 8px #EDE9E31A) that pulses at 0.25Hz. This is the only concept where a subtle glow is contextually permitted — it reinforces the "self-illuminated" quality described in the creative brief. This effect is dark mode only, never applied to the mark symbol itself.

**Timing principle:** The rotation speed (0.5rpm at idle) is derived from the 30-second polling interval: one issue check per revolution = 2-minute revolution = 0.5rpm. This is not arbitrary; it is the system's heartbeat made visible.

---

### 6. Brand Evolution Scenarios

**Agent constellation variant**
The 4–6 agent nodes variant (node constellation motif from creative brief) activates as Hellas scales beyond the single-worker model. Each active agent is a filled circle (diameter U×φ) positioned on the ring's circumference at equal angular intervals. As new agents are added, nodes appear on the ring. The mark grows with the system.

**Antikythera variant**
For premium brand contexts (conference keynotes, investor materials), a secondary mark depicts multiple concentric rings at D, D×φ, and D×φ² diameters — a miniature version of the Antikythera Mechanism's gear geometry. Each ring represents a different agent layer. This is not the primary mark; it is a ceremonial variant.

**Physical applications**
- Embossed seal on printed reports: the ring form survives embossing cleanly at 15mm diameter
- Animated favicon (spinning ring): KYKLOS is the only concept natively suited to animated digital contexts
- Server status dashboard badge: the gap angle can reflect actual queue depth (more issues = wider gap)

**Adaptive behavior (live system integration)**
The gap size (nominally 30°) can be programmatically tied to system state: gap = 30° at idle, narrows toward 0° as queue fills, widens toward 60° when system is under stress. This transforms the mark from a static symbol into a live operational indicator — consistent with Hellas' brand value of observable agent behavior.

---

## Concept C: LOGOS — The Inscription

*"Cut into permanence"*

---

### 1. Symbol Structure

The LOGOS mark treats the letter H as an incised record: something carved into stone, not designed on paper. It uses a strict modular grid (5U × 7U) with absolute mono-weight constraint — every stroke is identical in width because the instrument that cut it had no variation. The stele field (the dark rectangle behind the mark) and the double inscription rules above and below position the H inside a stone tablet context without literal illustration.

```
──────────────────────────────────────  ← inscription rule (primary)
──────────────────────────────────────  ← inscription rule (secondary)

      ████████        ████████
      ████████        ████████
      ████████        ████████
      ████████████████████████          ← crossbar (optical center)
      ████████        ████████
      ████████        ████████
      ████████        ████████

──────────────────────────────────────  ← inscription rule (secondary)
──────────────────────────────────────  ← inscription rule (primary)
```

**Primary motif:** Modular-grid H lettermark
**Secondary elements:** Stele field (Lifted Black background), double inscription rules (Oxidized Bronze)

**SVG reference:** `svg/concept-c-symbol.svg`

Key path data (U = 10px, 5U×7U letterform, viewBox 0 0 100 100):

| Element | SVG Data |
|---|---|
| Stele field | `rect x="8" y="6" width="84" height="88" fill="#1A1A1A"` |
| Inscription rule (primary, top) | `rect x="8" y="13" width="84" height="1" fill="#7A6545"` |
| Inscription rule (secondary, top) | `rect x="8" y="15.5" width="84" height="0.5" fill="#7A6545"` |
| Left vertical (col 1, rows 1–7) | `rect x="25" y="15" width="10" height="70"` |
| Right vertical (col 5, rows 1–7) | `rect x="65" y="15" width="10" height="70"` |
| Crossbar (cols 2–4, optical center) | `rect x="35" y="45" width="30" height="10"` |

**Grid specification:**

```
     col:   1     2     3     4     5
            ┊     ┊     ┊     ┊     ┊
row 1  ████░░░░░░░░░░░░░░░░░░████
row 2  ████░░░░░░░░░░░░░░░░░░████
row 3  ████░░░░░░░░░░░░░░░░░░████
row 4  █████████████████████████  ← crossbar row
row 5  ████░░░░░░░░░░░░░░░░░░████
row 6  ████░░░░░░░░░░░░░░░░░░████
row 7  ████░░░░░░░░░░░░░░░░░░████
```

*(████ = mark, ░░░ = counter/void)*

---

### 2. Meaning Layers

**First Impression (0–0.5 seconds)**
A precise, high-contrast H on a dark field. Terminal. Official. The double rules at top and bottom read immediately as "boundary" or "record." This is a mark that *means* something.

**Deep Reading (sustained attention)**
The mono-weight constraint is not a simplification — it is the mark's philosophical stance. Ancient Greek inscriptions were cut with a chisel that applied equal force to each stroke. No thick-thin variation was possible. The LOGOS mark applies the same discipline: every element is 1U wide because the inscription medium demands it. The stele background places the mark on a substrate — the stone is implied, not illustrated. The Oxidized Bronze rules reference the patina of aged Greek bronze lettering strips (tituli) affixed to inscribed stones.

**Hidden Construction (embedded in proportions)**
The letterform occupies exactly 5U × 7U: a ratio of 5:7. This is not the golden ratio, and deliberately so. The LOGOS mark rejects φ-derived organicism for a strictly rational integer grid — the same grid tradition as Greek metrological systems (Attic standard: integer multiples of the foot, with zero irrational derivations). The crossbar at the optical center (3.5U from top) satisfies the eye's demand for balanced mass distribution, overriding the golden-section position used in STOA. Mono-weight forces the counters above and below the crossbar to carry equal visual weight per unit area: the upper counter is 3U × 3U = 9U², the lower is 3U × 2U = 6U². The asymmetry is structural, not error — it mirrors the asymmetry of written inscription (more space above the crossbar for the reader's eye to rest, less below to signal continuation).

---

### 3. Structural Analysis

**Geometric primitives:** Three rectangles (2 verticals, 1 crossbar) + two thin rectangles per inscription boundary (4 rule lines) + stele background rectangle.

**Symmetry:** Bilateral on the vertical axis. The crossbar is symmetric. Both verticals are identical. No element breaks this symmetry.

**Modular grid:**

| Element | Grid coordinates | Dimension |
|---|---|---|
| Left vertical | Column 1, rows 1–7 | 1U × 7U |
| Right vertical | Column 5, rows 1–7 | 1U × 7U |
| Crossbar | Columns 2–4, center row | 3U × 1U |
| Inner counter (above crossbar) | Columns 2–4, rows 1–3 | 3U × 3U = 9U² |
| Inner counter (below crossbar) | Columns 2–4, rows 5–7 | 3U × 2U = 6U² |
| Total positive area | — | 2(1U×7U) + 3U×1U = 17U² |
| Total negative area | — | 9U² + 6U² = 15U² |
| Positive:Negative | — | 17:15 ≈ 1.13:1 |

**Counter asymmetry note:** The 3:2 ratio of upper-to-lower counter (9U²:6U²) mirrors classical letterform practice where the upper counter in characters like B, E, F, H is visually larger to prevent the letterform from appearing bottom-heavy.

**Mono-weight mandate:** Stroke width = U throughout. No element — including inscription rules — varies from this constraint at the primary mark level. Rules are rendered at 0.1U (1px) as secondary system marks, not as mark components.

---

### 4. Variation System

**C1: Horizontal Lockup**
Symbol (left) + wordmark "HELLAS" in IBM Plex Mono Regular (right), aligned on cap baseline. Tracking: +0.16em for the wordmark. Minimum width: 180px. The stele field of the symbol does not extend to include the wordmark; each element occupies its own plane.

**C2: Vertical Lockup (Stacked)**
Symbol (above) + wordmark in monospace, horizontally centered. Wordmark at 70% of stele width. Min height: 120px. This arrangement resembles a stamp impression — authorized, permanent.

**C3: Icon Only**
Symbol without wordmark. At all sizes, the H letterform is the primary element; the stele field and inscription rules are retained above 48px and omitted below. At 16px: pure H on dark background, no stele, no rules.

**C4: Wordmark Only**
"HELLAS" in IBM Plex Mono, tracking +0.04em standard, +0.16em for display contexts. The monospace typeface carries the inscriptional identity without the symbol. This wordmark is uniquely suited for terminal output, CLI interfaces, and code contexts — it reads as both a brand name and a well-formed identifier.

**Inverse (light mode) variant:**
Carbon H on Travertine background with Oxidized Bronze rules. The mark reads identically in inverse — the modular grid is as legible in positive as negative. Both versions are primary; neither is the "dark mode" version of the other.

---

### 5. Motion Possibilities

**Idle State — Inscription reveal**
On initial load, the mark reveals via a cursor-style animation:
1. Left vertical draws from top to bottom (0–200ms, linear)
2. Right vertical draws simultaneously
3. Crossbar draws left to right (200–350ms, linear)
4. Inscription rules reveal from center outward (350–450ms)
Total reveal: 450ms. No easing — linear progression simulates typewriter/terminal output. Once revealed, the mark is static.

**Active / Processing State — Terminal cursor**
A block cursor (█, 1U × 1.2U, Travertine color) blinks at the bottom-right of the H form at 1Hz (500ms on / 500ms off). This is the only motion on the mark during processing. The cursor communicates: the system is actively writing.

**State Transition — Issue closed**
The cursor stops blinking and disappears (fades out, 150ms). The mark becomes fully static. Permanence is achieved. This directly enacts the brand value: issues resolved become records carved into the system's stone.

**Timing principle:** All timing is in multiples of 50ms. Linear easing only — the inscription medium does not accelerate or decelerate. A chisel moves at constant force.

---

### 6. Brand Evolution Scenarios

**Sigma-H ligature variant**
As the brand matures, a premium variant introduces a subtle fusion of Greek Σ (sigma) and Latin H — sharing the crossbar and a vertical stroke. This is the "bilingual inheritance" mark described in the creative brief: acknowledging that Hellas derives from both Hellenic civilization and contemporary engineering. This ligature variant is reserved for high-context brand moments (conference keynotes, ceremonial materials) where visual sophistication is appropriate.

**Stele system**
Individual documentation outputs (agent reports, issue summaries, system changelogs) use the stele format — narrow vertical rectangle with inscription-boundary rules — as a consistent visual frame. The LOGOS mark's stele aesthetic becomes the document template system. The brand and the content format are one.

**Physical applications**
- Stone engraving / sandblasting: natively suited; no digital reduction required
- Terminal interface theming: the monospace wordmark and Carbon/Travertine palette become the default Hellas CLI color scheme — brand and tool are unified
- Wax seal (embossed): the H modular grid survives wax compression at 15mm × 15mm
- Metal stamps (mechanical marking): the rectilinear geometry of the 5U×7U grid is optimally machinable — curved forms would require CNC; the LOGOS mark can be stamped with a simple punch die

**Archival resilience**
The stone inscription as visual reference was deliberately chosen because stone survives all media. The LOGOS mark encodes archival intent at the visual level. When developers look at this mark in 20 years, it will not have aged. It will look exactly as it looks today — because it was carved, not designed.

---

## Comparative Analysis

### Differentiation Matrix

| Criterion | STOA A | KYKLOS B | LOGOS C |
|---|---|---|---|
| **Distinctiveness** | ★★★★☆ | ★★★★☆ | ★★★★★ |
| **Versatility** | ★★★★★ | ★★★★★ | ★★★☆☆ |
| **Longevity** | ★★★★★ | ★★★★☆ | ★★★★★ |
| **Brand fit** | ★★★★★ | ★★★★★ | ★★★★★ |
| **Motion suitability** | ★★★☆☆ | ★★★★★ | ★★★☆☆ |
| **Small-size legibility** | ★★★★★ | ★★★★★ | ★★★★☆ |
| **Dark mode strength** | ★★★★☆ | ★★★★★ | ★★★★★ |
| **Developer-culture fit** | ★★★☆☆ | ★★★★☆ | ★★★★★ |

### Philosophical differentiation

| Dimension | STOA | KYKLOS | LOGOS |
|---|---|---|---|
| Core metaphor | Architecture as identity | Process as identity | Record as identity |
| Primary brand value expressed | Structural Elegance | Evolutionary Trust | Intellectual Integrity |
| Temporal orientation | Permanent (timeless structure) | Cyclical (perpetual motion) | Archival (past made permanent) |
| Visual language family | Modernist typography / Swiss grid | Scientific visualization / space | Terminal / inscriptional |
| Primary emotional register | Authority, permanence | Intelligence, momentum | Precision, finality |

### Risk Assessment

**STOA:** Column-as-lettermark is rare in developer tooling but echoes broader tech branding if executed superficially. Requires exceptional vector execution to distinguish from generic geometric marks. **Risk: execution-dependent.**

**KYKLOS:** Circular tech logos are common. Differentiation depends entirely on the gap (30°, exact position) and the interior H. If the gap is omitted or the interior form is weak, the mark collapses into generic tech-circle territory. **Risk: reduction-sensitive.** At 16px, the gap may disappear.

**LOGOS:** High distinctiveness but limited versatility. The fine detail of inscription rules may not survive all print processes. The dark-first aesthetic creates challenges for light-colored merchandise. **Risk: context-sensitive.** Excels in its primary context (developer tools, dark UI) and requires additional planning outside that context.

---

## Decision Framework

The three concepts represent three distinct philosophical positions. Choosing between them is not a matter of taste but of strategic priority.

**Choose STOA if:** Hellas is positioning primarily as an enterprise-adjacent or professional infrastructure product, where longevity and authority outweigh personality. STOA will read as serious and permanent to a broad audience, including non-developer stakeholders.

**Choose KYKLOS if:** Motion and digital-native contexts are primary. KYKLOS is the strongest mark for animated favicons, app icons, status dashboards, and any context where the system's cyclical nature should be visible. It is also the strongest for brand recognition in a crowded market — the open ring is immediately recognizable at a glance.

**Choose LOGOS if:** Hellas' core user is definitively a developer, and the brand should feel like it was built *by* developers *for* developers. LOGOS is the highest-risk and highest-reward option. It is the most differentiated mark in the developer tooling space. It is also the most uncompromising — it does not reach toward non-developer audiences.

**Hybrid consideration:** A hybrid approach is possible — LOGOS as primary symbol (for authenticity and distinctiveness) with KYKLOS as the motion/digital variant (for animated contexts and onboarding). This would give Hellas two marks in controlled contexts, which is a legitimate strategy if the brand system is strong enough to hold them together. The unifying element would be the H form, common to both.

---

*This document defines the conceptual and structural foundation for three logo directions. The next step is vector refinement of each concept by a UI designer, followed by the system test protocol defined in 03-graphic-spec.md §9.*
