"""Generate slide-NN-context.json for all 44 slides.

Slides 0–16  : content from slide-content.json (id:2–18, slide_index = id-2)
Slide  4     : skip – slide-04-context.json already exists
Slides 17–43 : minimal frame (background image covers visual content)
"""
from __future__ import annotations
import json
from pathlib import Path

BASE_DIR = Path(__file__).parent
DATA_DIR = BASE_DIR / "data"
DATA_DIR.mkdir(exist_ok=True)

# ── colour presets ──────────────────────────────────────────────────────────
DARK  = {"r": 0.067, "g": 0.067, "b": 0.067, "a": 1.0}
WHITE = {"r": 0.949, "g": 0.961, "b": 0.976, "a": 1.0}
RED   = {"r": 0.498, "g": 0.098, "b": 0.098, "a": 1.0}
BLUE  = {"r": 0.059, "g": 0.396, "b": 0.757, "a": 1.0}

# ── helpers ─────────────────────────────────────────────────────────────────
def txt(text: str, x: float, y: float, w: float, h: float,
        size: int, weight: int = 400, color: dict = None,
        align: str = "LEFT") -> dict:
    return {
        "type": "TEXT",
        "name": text[:30],
        "absoluteBoundingBox": {"x": x, "y": y, "width": w, "height": h},
        "characters": text,
        "style": {"fontSize": size, "fontWeight": weight,
                  "textAlignHorizontal": align},
        "fills": [{"type": "SOLID", "visible": True,
                   "color": color if color else DARK}],
    }

def frame(slide_idx: int, children: list[dict]) -> dict:
    return {
        "type": "FRAME",
        "name": str(slide_idx),
        "absoluteBoundingBox": {"x": 0, "y": 0, "width": 1280, "height": 800},
        "children": children,
    }

def header_footer(page_num: int, title_color: dict = None) -> list[dict]:
    """Common page-number and Hellas footer."""
    pg_color = title_color if title_color else WHITE
    return [
        txt(str(page_num), 40, 32, 1200, 21, 11, 700, pg_color, "RIGHT"),
        txt("Hellas",       40, 756, 1200, 21, 14, 700, WHITE, "LEFT"),
    ]

def title_node(text: str, color: dict = None) -> dict:
    return txt(text, 40, 68, 1200, 54, 28, 700, color if color else DARK)

def subtitle_node(text: str, y: float = 130) -> dict:
    return txt(text, 40, y, 1200, 36, 18, 400, DARK)

def body_node(text: str, y: float, h: float = 60) -> dict:
    return txt(text, 64, y, 1100, h, 14, 400, DARK)

def heading_node(text: str, y: float) -> dict:
    return txt(text, 64, y, 1100, 30, 16, 700, DARK)

# ── slide builders ───────────────────────────────────────────────────────────

def build_cover(idx: int, content: dict) -> dict:
    nodes = header_footer(idx + 2)
    nodes.append(txt(content.get("title", ""), 200, 300, 880, 100, 36, 700, DARK, "CENTER"))
    if "subtitle" in content:
        nodes.append(txt(content["subtitle"], 200, 410, 880, 40, 18, 400, DARK, "CENTER"))
    if "logo" in content:
        nodes.append(txt(content["logo"], 200, 240, 880, 40, 20, 700, DARK, "CENTER"))
    return frame(idx, nodes)

def build_concept(idx: int, content: dict) -> dict:
    nodes = header_footer(idx + 2)
    nodes.append(txt(content.get("title", ""), 200, 320, 880, 80, 48, 700, DARK, "CENTER"))
    if "subtitle" in content:
        nodes.append(txt(content["subtitle"], 200, 420, 880, 48, 28, 400, DARK, "CENTER"))
    return frame(idx, nodes)

def build_concept_key_message(idx: int, content: dict) -> dict:
    nodes = header_footer(idx + 2)
    # top boxes
    boxes = content.get("topBoxes", [])
    for i, box in enumerate(boxes):
        bx = 160 + i * 350
        nodes.append(txt(box, bx, 80, 300, 50, 24, 700, WHITE, "CENTER"))
    # left / right text
    if "leftText" in content:
        nodes.append(txt(content["leftText"], 40, 200, 560, 140, 14, 400, DARK))
    if "rightText" in content:
        nodes.append(txt(content["rightText"], 680, 200, 560, 140, 14, 400, DARK))
    # key message (flatten to string)
    km_parts = content.get("keyMessage", [])
    km_text = "".join(p["text"] for p in km_parts if isinstance(p, dict))
    if km_text:
        nodes.append(txt(km_text, 40, 380, 1200, 60, 22, 700, DARK, "CENTER"))
    if "bottomText" in content:
        nodes.append(txt(content["bottomText"], 40, 460, 1200, 50, 14, 400, DARK, "CENTER"))
    if "closingBold" in content:
        nodes.append(txt(content["closingBold"], 40, 520, 1200, 40, 16, 700, DARK, "CENTER"))
    return frame(idx, nodes)

def build_toc(idx: int, content: dict) -> dict:
    nodes = header_footer(idx + 2, WHITE)
    items = content.get("items", [])
    for i, item in enumerate(items):
        num = item.get("number", "")
        title = item.get("title", "")
        y = 200 + i * 80
        nodes.append(txt(num,   64, y, 80,  36, 24, 700, WHITE))
        nodes.append(txt(title, 160, y, 900, 36, 18, 700 if item.get("active") else 400, WHITE))
    return frame(idx, nodes)

def build_three_cards(idx: int, content: dict) -> dict:
    nodes = header_footer(idx + 2)
    nodes.append(title_node(content.get("title", "")))
    cards = content.get("cards", [])
    for i, card in enumerate(cards):
        cx = 64 + i * 390
        nodes.append(txt(card.get("heading", ""), cx, 180, 360, 36, 20, 700, DARK, "CENTER"))
        bullets = card.get("bullets", [])
        for j, bullet in enumerate(bullets):
            nodes.append(txt(bullet, cx + 20, 230 + j * 80, 320, 60, 14, 400, DARK))
    return frame(idx, nodes)

def build_text_list(idx: int, content: dict) -> dict:
    nodes = header_footer(idx + 2)
    nodes.append(title_node(content.get("title", "")))
    if "intro" in content:
        nodes.append(subtitle_node(content["intro"], 130))
    items = content.get("items", [])
    y = 180
    for item in items:
        if "heading" in item:
            nodes.append(heading_node(item["heading"], y))
            y += 34
        if "body" in item:
            nodes.append(body_node(item["body"], y, 50))
            y += 60
    return frame(idx, nodes)

def build_three_column(idx: int, content: dict) -> dict:
    nodes = header_footer(idx + 2)
    nodes.append(title_node(content.get("title", "")))
    if "intro" in content:
        nodes.append(subtitle_node(content["intro"]))
    cols = content.get("columns", [])
    for i, col in enumerate(cols):
        cx = 40 + i * 400
        nodes.append(heading_node(col.get("heading", ""), 190))
        col_items = col.get("items", [])
        for j, item in enumerate(col_items):
            nodes.append(body_node(item, 230 + j * 80, 60))
    return frame(idx, nodes)

def build_stacked_blocks(idx: int, content: dict) -> dict:
    nodes = header_footer(idx + 2)
    nodes.append(title_node(content.get("title", "")))
    if "intro" in content:
        nodes.append(subtitle_node(content["intro"]))
    blocks = content.get("blocks", [])
    y = 190
    for block in blocks:
        nodes.append(heading_node(block.get("heading", ""), y))
        y += 34
        nodes.append(body_node(block.get("body", ""), y, 50))
        y += 70
    if "conclusion" in content:
        nodes.append(body_node(content["conclusion"], y + 10, 60))
    return frame(idx, nodes)

def build_text_body(idx: int, content: dict) -> dict:
    nodes = header_footer(idx + 2)
    nodes.append(title_node(content.get("title", "")))
    if "subtitle" in content:
        nodes.append(subtitle_node(content["subtitle"]))
    items = content.get("items", [])
    y = 180
    for item in items:
        if "heading" in item:
            nodes.append(heading_node(item["heading"], y))
            y += 34
        body_text = item.get("body", "")
        if body_text:
            lines = body_text.count("\n") + 1
            h = min(lines * 20 + 20, 200)
            nodes.append(body_node(body_text, y, h))
            y += h + 16
    closing = content.get("closing", [])
    for c in closing:
        nodes.append(body_node(c, y, 40))
        y += 50
    return frame(idx, nodes)

def build_grid_table(idx: int, content: dict) -> dict:
    nodes = header_footer(idx + 2)
    nodes.append(title_node(content.get("title", "")))
    if "subtitle" in content:
        nodes.append(subtitle_node(content["subtitle"]))
    grid = content.get("grid", [])
    for i, row in enumerate(grid):
        for j, cell in enumerate(row):
            if cell:
                cx = 64 + j * 580
                cy = 200 + i * 100
                nodes.append(txt(cell, cx, cy, 520, 60, 16, 700, DARK))
    return frame(idx, nodes)

def build_two_column(idx: int, content: dict) -> dict:
    nodes = header_footer(idx + 2)
    nodes.append(title_node(content.get("title", "")))
    if "subtitle" in content:
        nodes.append(subtitle_node(content["subtitle"]))
    items = content.get("items", [])
    y = 190
    for item in items:
        if isinstance(item, str):
            nodes.append(body_node(item, y, 60))
            y += 80
    return frame(idx, nodes)

def build_full_text(idx: int, content: dict) -> dict:
    nodes = header_footer(idx + 2)
    if "keyPhrase" in content:
        nodes.append(txt(content["keyPhrase"], 64, 120, 1152, 80, 22, 700, DARK, "CENTER"))
    if "body" in content:
        nodes.append(body_node(content["body"], 220, 480))
    return frame(idx, nodes)

def build_diagram(idx: int, content: dict) -> dict:
    nodes = header_footer(idx + 2)
    nodes.append(title_node(content.get("title", "")))
    if "subtitle" in content:
        nodes.append(subtitle_node(content["subtitle"]))
    if "description" in content:
        nodes.append(body_node(content["description"], 200, 120))
    return frame(idx, nodes)

def build_minimal(idx: int) -> dict:
    return frame(idx, [])

# ── dispatch table ───────────────────────────────────────────────────────────
TYPE_BUILDERS = {
    "cover":               build_cover,
    "concept":             build_concept,
    "concept-key-message": build_concept_key_message,
    "toc":                 build_toc,
    "content":             None,   # resolved via layout below
}

LAYOUT_BUILDERS = {
    "center-text":              build_concept,
    "key-message-with-sides":   build_concept_key_message,
    "blue-toc":                 build_toc,
    "three-cards-with-bullets": build_three_cards,
    "text-list":                build_text_list,
    "six-card-grid":            build_three_cards,
    "three-column-comparison":  build_three_column,
    "stacked-blocks":           build_stacked_blocks,
    "text-body":                build_text_body,
    "grid-table":               build_grid_table,
    "two-column-comparison":    build_two_column,
    "two-column-diagram":       build_diagram,
    "diagram-text":             build_diagram,
    "full-text-centered":       build_full_text,
    "data-table":               build_text_body,
}

# ── main ─────────────────────────────────────────────────────────────────────
def main() -> None:
    src = json.loads((BASE_DIR / "slide-content.json").read_text(encoding="utf-8"))
    slides_map: dict[int, dict] = {}   # slide_index -> slide_content entry

    for entry in src["slides"]:
        slide_idx = entry["id"] - 2    # anchor: id:6 → slide-04 ✓
        if 0 <= slide_idx <= 43:
            slides_map[slide_idx] = entry

    for slide_idx in range(44):
        out_path = DATA_DIR / f"slide-{slide_idx:02d}-context.json"
        if out_path.exists():
            print(f"SKIP slide-{slide_idx:02d}: already exists")
            continue

        entry = slides_map.get(slide_idx)
        if entry is None:
            ctx = build_minimal(slide_idx)
        else:
            etype  = entry.get("type", "")
            layout = entry.get("layout", "")
            content = entry.get("content", {})
            # resolve builder: layout takes priority (more specific), then type
            builder = (LAYOUT_BUILDERS.get(layout)
                       or TYPE_BUILDERS.get(etype)
                       or LAYOUT_BUILDERS.get(etype))
            if builder:
                ctx = builder(slide_idx, content)
            else:
                ctx = build_minimal(slide_idx)

        out_path.write_text(json.dumps(ctx, ensure_ascii=False, indent=2), encoding="utf-8")
        child_count = len(ctx.get("children", []))
        print(f"  slide-{slide_idx:02d}: layout={entry['layout'] if entry else 'minimal'}, "
              f"children={child_count}")

    print("Done.")

if __name__ == "__main__":
    main()
