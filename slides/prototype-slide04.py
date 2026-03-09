from __future__ import annotations

import json
import os
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from lib.figma_parser import (
    get_slide_bounds,
    parse_text_nodes,
    parse_shape_nodes,
    parse_table_nodes,
)
from lib.pptx_builder import (
    X_SCALE,
    Y_SCALE,
    add_background_image,
    add_shape,
    add_table,
    add_text_box,
)
from pptx import Presentation
from pptx.util import Emu

SLIDE_WIDTH_EMU = 9144000
SLIDE_HEIGHT_EMU = 5760000

BASE_DIR = Path(__file__).parent
CONTEXT_PATH = BASE_DIR / "data" / "slide-04-context.json"
BG_IMAGE_PATH = BASE_DIR / "figma-export" / "slide-04.png"
OUTPUT_DIR = BASE_DIR / "output"
OUTPUT_PATH = OUTPUT_DIR / "prototype-slide04.pptx"


def load_design_context() -> dict:
    with open(CONTEXT_PATH, encoding="utf-8") as f:
        return json.load(f)


def build_slide04(design_context: dict) -> None:
    slide_bounds = get_slide_bounds(design_context)
    text_nodes = parse_text_nodes(design_context)
    shape_nodes = parse_shape_nodes(design_context)
    table_nodes = parse_table_nodes(design_context)

    prs = Presentation()
    prs.slide_width = Emu(SLIDE_WIDTH_EMU)
    prs.slide_height = Emu(SLIDE_HEIGHT_EMU)

    blank_layout = prs.slide_layouts[6]
    slide = prs.slides.add_slide(blank_layout)

    add_background_image(slide, str(BG_IMAGE_PATH), SLIDE_WIDTH_EMU, SLIDE_HEIGHT_EMU)

    for text_node in text_nodes:
        add_text_box(slide, text_node, X_SCALE, Y_SCALE)

    for shape_node in shape_nodes:
        add_shape(slide, shape_node, X_SCALE, Y_SCALE)

    for table_node in table_nodes:
        add_table(slide, table_node, X_SCALE, Y_SCALE)

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)
    prs.save(str(OUTPUT_PATH))
    print(f"Saved: {OUTPUT_PATH}")
    print(f"  slide_bounds: {slide_bounds}")
    print(f"  text nodes : {len(text_nodes)}")
    print(f"  shape nodes: {len(shape_nodes)}")
    print(f"  table nodes: {len(table_nodes)}")


if __name__ == "__main__":
    design_context = load_design_context()
    build_slide04(design_context)
