from __future__ import annotations

from pptx.util import Emu, Pt
from pptx.enum.text import PP_ALIGN
from pptx.oxml.ns import qn
from lxml import etree

X_SCALE: float = 9144000 / 1280
Y_SCALE: float = 5760000 / 800

_ALIGN_MAP = {
    "left": PP_ALIGN.LEFT,
    "center": PP_ALIGN.CENTER,
    "right": PP_ALIGN.RIGHT,
    "justify": PP_ALIGN.JUSTIFY,
}


def emu_scale(figma_px_value: float, scale: float) -> int:
    return int(figma_px_value * scale)


def add_background_image(slide, image_path: str, slide_width_emu: int, slide_height_emu: int) -> None:
    pic = slide.shapes.add_picture(
        image_path,
        Emu(0),
        Emu(0),
        Emu(slide_width_emu),
        Emu(slide_height_emu),
    )
    slide.shapes._spTree.remove(pic._element)
    slide.shapes._spTree.insert(2, pic._element)


def add_text_box(slide, text_node: dict, x_scale: float, y_scale: float) -> None:
    left = Emu(emu_scale(text_node["x"], x_scale))
    top = Emu(emu_scale(text_node["y"], y_scale))
    width = Emu(emu_scale(text_node["width"], x_scale))
    height = Emu(emu_scale(text_node["height"], y_scale))

    txBox = slide.shapes.add_textbox(left, top, width, height)
    tf = txBox.text_frame
    tf.word_wrap = True

    para = tf.paragraphs[0]
    para.alignment = _ALIGN_MAP.get(text_node.get("text_align", "left"), PP_ALIGN.LEFT)

    txBox.fill.background()

    run = para.add_run()
    run.text = text_node.get("text", "")

    font = run.font
    font.size = Pt(text_node.get("font_size", 12))
    font.bold = text_node.get("font_weight", 400) >= 700

    rPr = run._r.get_or_add_rPr()
    for sf in rPr.findall(qn("a:solidFill")):
        rPr.remove(sf)
    solidFill = etree.SubElement(rPr, qn("a:solidFill"))
    srgbClr = etree.SubElement(solidFill, qn("a:srgbClr"))
    srgbClr.set("val", "000000")
    alpha_elem = etree.SubElement(srgbClr, qn("a:alpha"))
    alpha_elem.set("val", "0")


def add_shape(slide, shape_node: dict, x_scale: float, y_scale: float) -> None:
    left = Emu(emu_scale(shape_node["x"], x_scale))
    top = Emu(emu_scale(shape_node["y"], y_scale))
    width = Emu(emu_scale(shape_node["width"], x_scale))
    height = Emu(emu_scale(shape_node["height"], y_scale))

    corner_radius = shape_node.get("corner_radius", 0) or 0

    if corner_radius > 0:
        shape = slide.shapes.add_shape(
            1,
            left, top, width, height,
        )
        short_side = min(shape_node["width"], shape_node["height"])
        adj_val = int(min(corner_radius / (short_side / 2), 1.0) * 50000)
        sp = shape._element
        prstGeom = sp.find(qn("p:spPr") + "/" + qn("a:prstGeom"), sp.nsmap)
        if prstGeom is None:
            spPr = sp.find(qn("p:spPr"))
            if spPr is not None:
                prstGeom = spPr.find(qn("a:prstGeom"))
        if prstGeom is not None:
            prstGeom.set("prst", "roundRect")
            avLst = prstGeom.find(qn("a:avLst"))
            if avLst is None:
                avLst = etree.SubElement(prstGeom, qn("a:avLst"))
            avLst.clear()
            gd = etree.SubElement(avLst, qn("a:gd"))
            gd.set("name", "adj")
            gd.set("fmla", f"val {adj_val}")
    else:
        shape = slide.shapes.add_shape(
            1,
            left, top, width, height,
        )

    shape.fill.background()
    shape.line.fill.background()


def add_table(slide, table_node: dict, x_scale: float, y_scale: float) -> None:
    rows_data = table_node.get("rows", [])
    if not rows_data:
        return

    row_count = len(rows_data)
    col_count = max(len(row) for row in rows_data)
    if col_count == 0:
        return

    left = Emu(emu_scale(table_node["x"], x_scale))
    top = Emu(emu_scale(table_node["y"], y_scale))
    width = Emu(emu_scale(table_node["width"], x_scale))
    height = Emu(emu_scale(table_node["height"], y_scale))

    table_shape = slide.shapes.add_table(row_count, col_count, left, top, width, height)
    table = table_shape.table

    tbl = table._tbl
    tblPr = tbl.find(qn("a:tblPr"))
    if tblPr is not None:
        for style_id_elem in tblPr.findall(qn("a:tableStyleId")):
            tblPr.remove(style_id_elem)
        for attr in ("firstRow", "lastRow", "firstCol", "lastCol", "bandRow", "bandCol"):
            if attr in tblPr.attrib:
                tblPr.attrib[attr] = "0"

    for r_idx, row in enumerate(rows_data):
        for c_idx, cell_text in enumerate(row):
            if c_idx < col_count:
                cell = table.cell(r_idx, c_idx)
                cell.text = cell_text
                cell.fill.background()
                for para in cell.text_frame.paragraphs:
                    for run in para.runs:
                        rPr = run._r.get_or_add_rPr()
                        for sf in rPr.findall(qn("a:solidFill")):
                            rPr.remove(sf)
                        solidFill = etree.SubElement(rPr, qn("a:solidFill"))
                        srgbClr = etree.SubElement(solidFill, qn("a:srgbClr"))
                        srgbClr.set("val", "000000")
                        alpha_elem = etree.SubElement(srgbClr, qn("a:alpha"))
                        alpha_elem.set("val", "0")
                tc = cell._tc
                tcPr = tc.find(qn("a:tcPr"))
                if tcPr is None:
                    tcPr = etree.SubElement(tc, qn("a:tcPr"))
                for border_tag in ("a:lnL", "a:lnR", "a:lnT", "a:lnB", "a:lnTlToBr", "a:lnBlToTr"):
                    for ln in tcPr.findall(qn(border_tag)):
                        tcPr.remove(ln)
                    ln_elem = etree.SubElement(tcPr, qn(border_tag))
                    ln_elem.set("w", "0")
                    etree.SubElement(ln_elem, qn("a:noFill"))

    for r_idx in range(row_count):
        for c_idx in range(col_count):
            cell = table.cell(r_idx, c_idx)
            tc = cell._tc
            tcPr = tc.find(qn("a:tcPr"))
            if tcPr is None:
                tcPr = etree.SubElement(tc, qn("a:tcPr"))
            if tcPr.find(qn("a:lnL")) is None:
                cell.fill.background()
                for border_tag in ("a:lnL", "a:lnR", "a:lnT", "a:lnB", "a:lnTlToBr", "a:lnBlToTr"):
                    ln_elem = etree.SubElement(tcPr, qn(border_tag))
                    ln_elem.set("w", "0")
                    etree.SubElement(ln_elem, qn("a:noFill"))
