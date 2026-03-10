from __future__ import annotations

from typing import Any


def _rgba(color: dict | None, opacity: float = 1.0) -> tuple[int, int, int, int]:
    if not color:
        return (0, 0, 0, 0)
    r = round(color.get("r", 0) * 255)
    g = round(color.get("g", 0) * 255)
    b = round(color.get("b", 0) * 255)
    a = round(color.get("a", 1.0) * opacity * 255)
    return (r, g, b, a)


def _solid_fill_rgba(fills: list[dict]) -> tuple[int, int, int, int] | None:
    for fill in fills:
        if fill.get("type") == "SOLID" and fill.get("visible", True):
            color = fill.get("color", {})
            opacity = fill.get("opacity", 1.0)
            return _rgba(color, opacity)
    return None


def _stroke_rgba(strokes: list[dict]) -> tuple[int, int, int, int] | None:
    for stroke in strokes:
        if stroke.get("type") == "SOLID" and stroke.get("visible", True):
            color = stroke.get("color", {})
            opacity = stroke.get("opacity", 1.0)
            return _rgba(color, opacity)
    return None


def _align_name(raw: str | None) -> str:
    mapping = {
        "LEFT": "left",
        "CENTER": "center",
        "RIGHT": "right",
        "JUSTIFIED": "justify",
    }
    return mapping.get(raw or "", "left")


def _abs_bounds(node: dict, root_x: float, root_y: float) -> dict:
    bb = node.get("absoluteBoundingBox") or node.get("absoluteRenderBounds") or {}
    x = bb.get("x", 0) - root_x
    y = bb.get("y", 0) - root_y
    w = bb.get("width", 0)
    h = bb.get("height", 0)
    return {"x": x, "y": y, "width": w, "height": h}


def _collect_text_nodes(node: dict, root_x: float, root_y: float, results: list[dict]) -> None:
    if node.get("type") == "TEXT":
        style = node.get("style", {})
        fills = node.get("fills", [])
        color_rgba = _solid_fill_rgba(fills) or (0, 0, 0, 255)
        bounds = _abs_bounds(node, root_x, root_y)
        results.append({
            "x": bounds["x"],
            "y": bounds["y"],
            "width": bounds["width"],
            "height": bounds["height"],
            "text": node.get("characters", ""),
            "font_size": style.get("fontSize", 12),
            "font_weight": style.get("fontWeight", 400),
            "color_rgba": color_rgba,
            "text_align": _align_name(style.get("textAlignHorizontal")),
        })
    for child in node.get("children", []):
        _collect_text_nodes(child, root_x, root_y, results)


_LEAF_SHAPE_TYPES = frozenset((
    "FRAME", "RECTANGLE", "ROUNDED_RECTANGLE", "VECTOR",
    "ELLIPSE", "REGULAR_POLYGON", "INSTANCE", "COMPONENT", "GROUP",
))


def _is_leaf_shape(node: dict) -> bool:
    node_type = node.get("type", "")
    if node_type not in _LEAF_SHAPE_TYPES:
        return False
    if node.get("children"):
        return False
    fills = node.get("fills", [])
    return _solid_fill_rgba(fills) is not None


def _collect_shape_nodes(node: dict, root_x: float, root_y: float, results: list[dict]) -> None:
    if _is_leaf_shape(node):
        fills = node.get("fills", [])
        strokes = node.get("strokes", [])
        bounds = _abs_bounds(node, root_x, root_y)
        results.append({
            "x": bounds["x"],
            "y": bounds["y"],
            "width": bounds["width"],
            "height": bounds["height"],
            "corner_radius": node.get("cornerRadius", 0) or 0,
            "fill_rgba": _solid_fill_rgba(fills) or (0, 0, 0, 0),
            "stroke_rgba": _stroke_rgba(strokes),
            "stroke_width": node.get("strokeWeight", 0) or 0,
        })
    for child in node.get("children", []):
        _collect_shape_nodes(child, root_x, root_y, results)


def _is_table_node(node: dict) -> bool:
    name = (node.get("name") or "").lower()
    if any(kw in name for kw in ("table", "thead", "tbody")):
        return True
    children = node.get("children", [])
    if len(children) < 2:
        return False
    row_lengths = []
    for child in children:
        if child.get("type") in ("FRAME", "GROUP"):
            sub = child.get("children", [])
            if sub:
                row_lengths.append(len(sub))
    if len(row_lengths) >= 2 and len(set(row_lengths)) == 1 and row_lengths[0] >= 2:
        return True
    return False


def _extract_cell_text(cell_node: dict) -> str:
    if cell_node.get("type") == "TEXT":
        return cell_node.get("characters", "")
    for child in cell_node.get("children", []):
        text = _extract_cell_text(child)
        if text:
            return text
    return ""


_TABLE_SECTION_NAMES = frozenset(("thead", "tbody", "tfoot"))


def _collect_table_nodes(node: dict, root_x: float, root_y: float, results: list[dict]) -> None:
    if node.get("type") in ("FRAME", "GROUP") and _is_table_node(node):
        bounds = _abs_bounds(node, root_x, root_y)
        rows: list[list[str]] = []
        for row_node in node.get("children", []):
            row_name = (row_node.get("name") or "").lower()
            if row_node.get("type") in ("FRAME", "GROUP") and row_name in _TABLE_SECTION_NAMES:
                for sub_row in row_node.get("children", []):
                    if sub_row.get("type") in ("FRAME", "GROUP"):
                        cells = [_extract_cell_text(c) for c in sub_row.get("children", [])]
                        if cells:
                            rows.append(cells)
                    elif sub_row.get("type") == "TEXT":
                        rows.append([sub_row.get("characters", "")])
            elif row_node.get("type") in ("FRAME", "GROUP"):
                cells = [_extract_cell_text(c) for c in row_node.get("children", [])]
                if cells:
                    rows.append(cells)
            elif row_node.get("type") == "TEXT":
                rows.append([row_node.get("characters", "")])
        results.append({
            "x": bounds["x"],
            "y": bounds["y"],
            "width": bounds["width"],
            "height": bounds["height"],
            "rows": rows,
        })
        return
    for child in node.get("children", []):
        _collect_table_nodes(child, root_x, root_y, results)


def _get_root_node(design_context: Any) -> dict:
    if isinstance(design_context, dict):
        if "document" in design_context:
            doc = design_context["document"]
            children = doc.get("children", [])
            if children:
                return children[0]
        if "children" in design_context or "type" in design_context:
            return design_context
    if isinstance(design_context, str):
        import json
        parsed = json.loads(design_context)
        return _get_root_node(parsed)
    return {}


def get_slide_bounds(design_context: Any) -> dict:
    root = _get_root_node(design_context)
    bb = root.get("absoluteBoundingBox") or root.get("absoluteRenderBounds") or {}
    return {
        "x": bb.get("x", 0),
        "y": bb.get("y", 0),
        "width": bb.get("width", 1280),
        "height": bb.get("height", 800),
    }


def parse_text_nodes(design_context: Any) -> list[dict]:
    root = _get_root_node(design_context)
    bounds = get_slide_bounds(design_context)
    root_x = bounds["x"]
    root_y = bounds["y"]
    slide_width = bounds["width"]
    slide_height = bounds["height"]
    results: list[dict] = []
    _collect_text_nodes(root, root_x, root_y, results)
    return [
        n for n in results
        if not (n["x"] < 0 or n["y"] < 0 or n["x"] > slide_width or n["y"] > slide_height)
    ]


def parse_shape_nodes(design_context: Any) -> list[dict]:
    root = _get_root_node(design_context)
    bounds = get_slide_bounds(design_context)
    root_x = bounds["x"]
    root_y = bounds["y"]
    results: list[dict] = []
    for child in root.get("children", []):
        _collect_shape_nodes(child, root_x, root_y, results)
    return results


def parse_table_nodes(design_context: Any) -> list[dict]:
    root = _get_root_node(design_context)
    bounds = get_slide_bounds(design_context)
    root_x = bounds["x"]
    root_y = bounds["y"]
    results: list[dict] = []
    for child in root.get("children", []):
        _collect_table_nodes(child, root_x, root_y, results)
    return results
