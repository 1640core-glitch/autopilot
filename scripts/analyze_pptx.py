import json
import sys
from pathlib import Path
from pptx import Presentation
from pptx.util import Inches, Emu
from pptx.enum.shapes import MSO_SHAPE_TYPE
from pptx.dml.color import RGBColor

INPUT_PATH = Path("/Users/nakamuratsubasa/Downloads/Hellas_ご紹介資料_kover_20260215_v5.pptx")
OUTPUT_PATH = Path(__file__).parent / "pptx_analysis.json"


def emu_to_inches(emu):
    if emu is None:
        return None
    return round(emu / 914400, 4)


def extract_color(color_obj):
    try:
        if color_obj and color_obj.type is not None:
            rgb = color_obj.rgb
            if rgb:
                return str(rgb)
    except Exception:
        pass
    return None


def extract_fill(shape):
    try:
        fill = shape.fill
        if fill is None:
            return None
        fill_type = str(fill.type) if fill.type is not None else None
        result = {"fill_type": fill_type}
        if fill.type is not None:
            try:
                fg = fill.fore_color
                if fg and fg.type is not None:
                    result["fore_color"] = str(fg.rgb) if fg.rgb else None
            except Exception:
                pass
        return result
    except Exception:
        return None


def extract_font_props(font):
    props = {
        "name": font.name,
        "size": font.size.pt if font.size else None,
        "bold": font.bold,
        "italic": font.italic,
        "color": extract_color(font.color) if font.color else None,
    }
    return props


def extract_paragraphs(text_frame):
    paragraphs = []
    for para in text_frame.paragraphs:
        runs = []
        for run in para.runs:
            runs.append({
                "text": run.text,
                "font": extract_font_props(run.font),
            })
        paragraphs.append({
            "text": para.text,
            "runs": runs,
        })
    return paragraphs


def extract_table(table):
    rows = []
    for row in table.rows:
        cells = []
        for cell in row.cells:
            cells.append(cell.text)
        rows.append(cells)
    return {
        "row_count": len(table.rows),
        "col_count": len(table.columns),
        "cells": rows,
    }


def extract_shape(shape):
    data = {
        "shape_type": str(shape.shape_type) if shape.shape_type else None,
        "name": shape.name,
        "position": {
            "left_emu": shape.left,
            "top_emu": shape.top,
            "width_emu": shape.width,
            "height_emu": shape.height,
            "left_inches": emu_to_inches(shape.left),
            "top_inches": emu_to_inches(shape.top),
            "width_inches": emu_to_inches(shape.width),
            "height_inches": emu_to_inches(shape.height),
        },
        "rotation": shape.rotation,
        "fill": extract_fill(shape),
    }

    if shape.has_text_frame:
        data["paragraphs"] = extract_paragraphs(shape.text_frame)
        data["full_text"] = shape.text_frame.text

    if shape.shape_type == MSO_SHAPE_TYPE.PICTURE:
        try:
            image = shape.image
            data["image"] = {
                "content_type": image.content_type,
            }
            try:
                blob = image.blob
                if blob:
                    data["image"]["blob_size"] = len(blob)
            except Exception:
                pass
        except Exception:
            data["image"] = None

    if shape.has_table:
        data["table"] = extract_table(shape.table)

    if shape.shape_type == MSO_SHAPE_TYPE.GROUP:
        children = []
        for child in shape.shapes:
            children.append(extract_shape(child))
        data["children"] = children

    return data


def analyze_pptx():
    prs = Presentation(str(INPUT_PATH))
    slides_data = []

    for idx, slide in enumerate(prs.slides, start=1):
        shapes = []
        for shape in slide.shapes:
            shapes.append(extract_shape(shape))
        slides_data.append({
            "slide_index": idx,
            "shapes": shapes,
        })

    with open(OUTPUT_PATH, "w", encoding="utf-8") as f:
        json.dump(slides_data, f, ensure_ascii=False, indent=2, default=str)

    print(f"Analysis complete: {len(slides_data)} slides processed")
    print(f"Output: {OUTPUT_PATH}")
    return slides_data


if __name__ == "__main__":
    analyze_pptx()
