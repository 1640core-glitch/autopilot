from __future__ import annotations

import json
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))

from lib.figma_parser import parse_text_nodes, parse_shape_nodes, parse_table_nodes
from lib.pptx_builder import X_SCALE, Y_SCALE, add_background_image, add_shape, add_table, add_text_box
from pptx import Presentation
from pptx.dml.color import RGBColor
from pptx.util import Emu

SLIDE_WIDTH_EMU  = 9144000
SLIDE_HEIGHT_EMU = 5760000

BASE_DIR = Path(__file__).parent

SLIDES = [
    {"num":  0, "node": "158:35243",  "ctx": "data/slide-00-context.json", "bg": "figma-export/slide-00.png"},
    {"num":  1, "node": "158:35814",  "ctx": "data/slide-01-context.json", "bg": "figma-export/slide-01.png"},
    {"num":  2, "node": "158:35785",  "ctx": "data/slide-02-context.json", "bg": "figma-export/slide-02.png"},
    {"num":  3, "node": "158:35780",  "ctx": "data/slide-03-context.json", "bg": "figma-export/slide-03.png"},
    {"num":  4, "node": "158:35850",  "ctx": "data/slide-04-context.json", "bg": "figma-export/slide-04.png"},
    {"num":  5, "node": "231:89598",  "ctx": "data/slide-05-context.json", "bg": "figma-export/slide-05.png"},
    {"num":  6, "node": "231:89603",  "ctx": "data/slide-06-context.json", "bg": "figma-export/slide-06.png"},
    {"num":  7, "node": "244:370868", "ctx": "data/slide-07-context.json", "bg": "figma-export/slide-07.png"},
    {"num":  8, "node": "244:446819", "ctx": "data/slide-08-context.json", "bg": "figma-export/slide-08.png"},
    {"num":  9, "node": "244:450198", "ctx": "data/slide-09-context.json", "bg": "figma-export/slide-09.png"},
    {"num": 10, "node": "244:453577", "ctx": "data/slide-10-context.json", "bg": "figma-export/slide-10.png"},
    {"num": 11, "node": "244:456956", "ctx": "data/slide-11-context.json", "bg": "figma-export/slide-11.png"},
    {"num": 12, "node": "231:96534",  "ctx": "data/slide-12-context.json", "bg": "figma-export/slide-12.png"},
    {"num": 13, "node": "307:616861", "ctx": "data/slide-13-context.json", "bg": "figma-export/slide-13.png"},
    {"num": 14, "node": "307:616967", "ctx": "data/slide-14-context.json", "bg": "figma-export/slide-14.png"},
    {"num": 15, "node": "307:617008", "ctx": "data/slide-15-context.json", "bg": "figma-export/slide-15.png"},
    {"num": 16, "node": "244:377804", "ctx": "data/slide-16-context.json", "bg": "figma-export/slide-16.png"},
    {"num": 17, "node": "244:381334", "ctx": "data/slide-17-context.json", "bg": "figma-export/slide-17.png"},
    {"num": 18, "node": "244:381878", "ctx": "data/slide-18-context.json", "bg": "figma-export/slide-18.png"},
    {"num": 19, "node": "307:634295", "ctx": "data/slide-19-context.json", "bg": "figma-export/slide-19.png"},
    {"num": 20, "node": "307:637740", "ctx": "data/slide-20-context.json", "bg": "figma-export/slide-20.png"},
    {"num": 21, "node": "244:381403", "ctx": "data/slide-21-context.json", "bg": "figma-export/slide-21.png"},
    {"num": 22, "node": "244:381441", "ctx": "data/slide-22-context.json", "bg": "figma-export/slide-22.png"},
    {"num": 23, "node": "244:381493", "ctx": "data/slide-23-context.json", "bg": "figma-export/slide-23.png"},
    {"num": 24, "node": "244:439739", "ctx": "data/slide-24-context.json", "bg": "figma-export/slide-24.png"},
    {"num": 25, "node": "244:381556", "ctx": "data/slide-25-context.json", "bg": "figma-export/slide-25.png"},
    {"num": 26, "node": "244:381642", "ctx": "data/slide-26-context.json", "bg": "figma-export/slide-26.png"},
    {"num": 27, "node": "244:381728", "ctx": "data/slide-27-context.json", "bg": "figma-export/slide-27.png"},
    {"num": 28, "node": "244:381780", "ctx": "data/slide-28-context.json", "bg": "figma-export/slide-28.png"},
    {"num": 29, "node": "244:419209", "ctx": "data/slide-29-context.json", "bg": "figma-export/slide-29.png"},
    {"num": 30, "node": "244:419317", "ctx": "data/slide-30-context.json", "bg": "figma-export/slide-30.png"},
    {"num": 31, "node": "307:648081", "ctx": "data/slide-31-context.json", "bg": "figma-export/slide-31.png"},
    {"num": 32, "node": "244:419010", "ctx": "data/slide-32-context.json", "bg": "figma-export/slide-32.png"},
    {"num": 33, "node": "244:419057", "ctx": "data/slide-33-context.json", "bg": "figma-export/slide-33.png"},
    {"num": 34, "node": "244:419163", "ctx": "data/slide-34-context.json", "bg": "figma-export/slide-34.png"},
    {"num": 35, "node": "244:443274", "ctx": "data/slide-35-context.json", "bg": "figma-export/slide-35.png"},
    {"num": 36, "node": "301:472531", "ctx": "data/slide-36-context.json", "bg": "figma-export/slide-36.png"},
    {"num": 37, "node": "307:476107", "ctx": "data/slide-37-context.json", "bg": "figma-export/slide-37.png"},
    {"num": 38, "node": "307:576881", "ctx": "data/slide-38-context.json", "bg": "figma-export/slide-38.png"},
    {"num": 39, "node": "307:580367", "ctx": "data/slide-39-context.json", "bg": "figma-export/slide-39.png"},
    {"num": 40, "node": "307:583810", "ctx": "data/slide-40-context.json", "bg": "figma-export/slide-40.png"},
    {"num": 41, "node": "307:587490", "ctx": "data/slide-41-context.json", "bg": "figma-export/slide-41.png"},
    {"num": 42, "node": "307:591062", "ctx": "data/slide-42-context.json", "bg": "figma-export/slide-42.png"},
    {"num": 43, "node": "307:606763", "ctx": "data/slide-43-context.json", "bg": "figma-export/slide-43.png"},
]


def main() -> None:
    prs = Presentation()
    prs.slide_width  = Emu(SLIDE_WIDTH_EMU)
    prs.slide_height = Emu(SLIDE_HEIGHT_EMU)
    blank_layout = prs.slide_layouts[6]

    for s in SLIDES:
        ctx_path = BASE_DIR / s["ctx"]
        if not ctx_path.exists():
            print(f"SKIP slide-{s['num']:02d}: context JSON not found")
            continue

        design_context = json.loads(ctx_path.read_text(encoding="utf-8"))
        texts  = parse_text_nodes(design_context)
        shapes = parse_shape_nodes(design_context)
        tables = parse_table_nodes(design_context)

        slide = prs.slides.add_slide(blank_layout)

        root_canvas_x = (design_context.get("absoluteBoundingBox") or {}).get("x", 0)
        has_native_content = bool(texts or shapes or tables)
        is_figma_native = root_canvas_x != 0

        if is_figma_native and has_native_content:
            avg_brightness = (
                sum((t["color_rgba"][0] + t["color_rgba"][1] + t["color_rgba"][2]) / 3 for t in texts)
                / len(texts)
            ) if texts else 0
            if avg_brightness >= 128:
                bg_rgb = RGBColor(17, 17, 17)
            else:
                bg_rgb = RGBColor(242, 245, 249)
            slide.background.fill.solid()
            slide.background.fill.fore_color.rgb = bg_rgb
        else:
            bg_path = BASE_DIR / s["bg"]
            if bg_path.exists():
                add_background_image(slide, str(bg_path), SLIDE_WIDTH_EMU, SLIDE_HEIGHT_EMU)

        for t  in texts:  add_text_box(slide, t,  X_SCALE, Y_SCALE)
        for sh in shapes: add_shape(slide, sh, X_SCALE, Y_SCALE)
        for tb in tables: add_table(slide, tb, X_SCALE, Y_SCALE)

        print(f"slide-{s['num']:02d}: texts={len(texts)}, shapes={len(shapes)}, tables={len(tables)}")

    OUTPUT_DIR = BASE_DIR / "output"
    OUTPUT_DIR.mkdir(exist_ok=True)
    output_path = OUTPUT_DIR / "presentation.pptx"
    prs.save(str(output_path))
    print(f"Done: output/presentation.pptx  ({output_path.stat().st_size // 1024} KB)")


if __name__ == "__main__":
    main()
