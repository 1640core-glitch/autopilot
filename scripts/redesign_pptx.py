import re
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.enum.shapes import MSO_SHAPE_TYPE
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN
from lxml.etree import SubElement, QName

INPUT = "/Users/nakamuratsubasa/Downloads/Hellas_ご紹介資料_kover_20260215_v5.pptx"
OUTPUT = "/Users/nakamuratsubasa/Downloads/Hellas_ご紹介資料_kover_20260215_v6.pptx"

COVER_SLIDE = 1
DIVIDER_SLIDES = {5, 7, 10, 14, 36, 43}
ICON_SLIDES = {6, 37}
DRAFT_SLIDES = set(range(49, 63))

DIVIDER_HIGHLIGHT = {5: "01", 7: "02", 10: "03", 14: "04", 36: "05", 43: "06"}

ICON_SHAPES_SLIDE6 = {
    "正方形/長方形 129": ("⏱", "Noto Sans JP"),
    "正方形/長方形 130": ("⚙", "Noto Sans JP"),
    "正方形/長方形 131": ("👤", "Noto Sans JP"),
}

ICON_SHAPES_SLIDE37 = {
    "正方形/長方形 15": ("¥", "Barlow"),
    "正方形/長方形 16": ("⇄", "Noto Sans JP"),
    "正方形/長方形 17": ("📊", "Noto Sans JP"),
}

COLOR_DARK_BODY = RGBColor(0x16, 0x18, 0x1D)
COLOR_SECONDARY_GRAY = RGBColor(0x3F, 0x3F, 0x3F)
COLOR_EMPHASIS_BLUE = RGBColor(0x00, 0x66, 0xFF)
COLOR_ACCENT_BLUE = RGBColor(0x6D, 0x9E, 0xEB)
COLOR_WHITE = RGBColor(0xFF, 0xFF, 0xFF)

JP_PATTERN = re.compile(r"[\u4E00-\u9FFF\u3040-\u309F\u30A0-\u30FF\u3000-\u303F]")


def has_japanese(text):
    return bool(JP_PATTERN.search(text))


def rgb_brightness(rgb):
    return (rgb[0] * 0.299 + rgb[1] * 0.587 + rgb[2] * 0.114) / 255.0


def is_blue_range(r, g, b):
    return b > 100 and b > r and b > g


def nearest_blue(r, g, b):
    d_emphasis = abs(r - 0x00) + abs(g - 0x66) + abs(b - 0xFF)
    d_accent = abs(r - 0x6D) + abs(g - 0x9E) + abs(b - 0xEB)
    if d_emphasis <= d_accent:
        return COLOR_EMPHASIS_BLUE
    return COLOR_ACCENT_BLUE


def is_medium_gray(r, g, b):
    avg = (r + g + b) / 3.0
    spread = max(abs(r - avg), abs(g - avg), abs(b - avg))
    return spread < 30 and 0.3 <= rgb_brightness((r, g, b)) < 0.7


def normalize_color(run):
    try:
        if run.font.color is None or run.font.color.type is None:
            return
        rgb = run.font.color.rgb
        if rgb is None:
            return
    except Exception:
        return

    hex_str = str(rgb).upper()
    if hex_str in ("FFFFFF", "FAFCFF"):
        return

    r, g, b = rgb[0], rgb[1], rgb[2]

    if r == 0 and g == 0 and b == 0:
        return

    brightness = rgb_brightness((r, g, b))

    if is_blue_range(r, g, b):
        run.font.color.rgb = nearest_blue(r, g, b)
        return

    if brightness < 0.3:
        run.font.color.rgb = COLOR_DARK_BODY
        return

    if is_medium_gray(r, g, b):
        run.font.color.rgb = COLOR_SECONDARY_GRAY
        return


def normalize_font_name(run):
    if has_japanese(run.text):
        run.font.name = "Noto Sans JP"
    else:
        run.font.name = "Barlow"


def normalize_font_size(run):
    if run.font.size is None:
        return
    pt = run.font.size.pt
    if pt >= 24:
        run.font.size = Pt(20)
    elif pt >= 16:
        run.font.size = Pt(16)
    elif pt >= 11:
        run.font.size = Pt(14)
    else:
        run.font.size = Pt(12)


def apply_global_normalization(shape, skip_size=False):
    if not shape.has_text_frame:
        return
    for paragraph in shape.text_frame.paragraphs:
        for run in paragraph.runs:
            normalize_font_name(run)
            if not skip_size:
                normalize_font_size(run)
            normalize_color(run)


def detect_section_number(shape):
    if not shape.has_text_frame:
        return None
    full_text = shape.text_frame.text
    num_match = re.match(r"^(0[1-6])\s", full_text)
    if num_match:
        return num_match.group(1)
    return None


def process_divider_slide(slide, slide_num):
    highlighted = DIVIDER_HIGHLIGHT[slide_num]

    text_shapes = []
    for shape in slide.shapes:
        if shape.shape_type == MSO_SHAPE_TYPE.PICTURE:
            continue
        if not shape.has_text_frame:
            continue
        text_shapes.append(shape)

    shape_section_map = {}
    for i in range(0, len(text_shapes), 2):
        title_shape = text_shapes[i]
        num_shape = text_shapes[i + 1] if i + 1 < len(text_shapes) else None
        section_num = None
        if num_shape:
            section_num = detect_section_number(num_shape)
        shape_section_map[id(title_shape)] = section_num
        if num_shape:
            shape_section_map[id(num_shape)] = section_num

    for shape in text_shapes:
        section_num = shape_section_map.get(id(shape))
        is_highlighted = section_num == highlighted
        target_color = COLOR_WHITE if is_highlighted else COLOR_ACCENT_BLUE

        for paragraph in shape.text_frame.paragraphs:
            for run in paragraph.runs:
                run.font.color.rgb = target_color
                run.font.bold = True
                raw_text = run.text
                stripped = raw_text.strip()
                if re.match(r"^0[1-6]$", stripped):
                    run.font.name = "Barlow"
                    run.font.size = Pt(32)
                elif raw_text in ("\u3000", "/") or stripped == "/":
                    run.font.name = "Barlow"
                    run.font.size = Pt(32)
                else:
                    if has_japanese(run.text):
                        run.font.name = "Noto Sans JP"
                    else:
                        run.font.name = "Barlow"
                    run.font.size = Pt(29.33)


def clear_shape_text(shape):
    if not shape.has_text_frame:
        return
    tf = shape.text_frame
    for i in range(len(tf.paragraphs) - 1, 0, -1):
        p_elem = tf.paragraphs[i]._p
        p_elem.getparent().remove(p_elem)
    first_para = tf.paragraphs[0]
    for r_elem in list(first_para._p):
        tag = QName(r_elem.tag).localname
        if tag == "r":
            first_para._p.remove(r_elem)


def set_shape_no_line(shape):
    nsmap = {"a": "http://schemas.openxmlformats.org/drawingml/2006/main"}
    sp = shape._element
    spPr = sp.find(QName(nsmap["a"], "spPr"))
    if spPr is None:
        spPr_tag = "{http://schemas.openxmlformats.org/drawingml/2006/main}spPr"
        candidates = sp.findall(".//" + spPr_tag)
        if candidates:
            spPr = candidates[0]
        else:
            return

    ln_tag = QName(nsmap["a"], "ln")
    existing_ln = spPr.find(ln_tag)
    if existing_ln is not None:
        spPr.remove(existing_ln)

    ln = SubElement(spPr, ln_tag)
    noFill = SubElement(ln, QName(nsmap["a"], "noFill"))


def replace_icon_shape(shape, icon_char, font_name):
    shape.fill.solid()
    shape.fill.fore_color.rgb = COLOR_ACCENT_BLUE

    set_shape_no_line(shape)

    clear_shape_text(shape)

    tf = shape.text_frame
    tf.word_wrap = True
    p = tf.paragraphs[0]
    p.alignment = PP_ALIGN.CENTER

    run = p.add_run()
    run.text = icon_char
    run.font.size = Pt(48)
    run.font.name = font_name
    run.font.color.rgb = COLOR_WHITE
    run.font.bold = True


def is_icon_placeholder(shape):
    if not shape.has_text_frame:
        return False
    text = shape.text_frame.text.replace("\n", "").replace("\r", "").strip()
    return text == "良い感じのアイコン"


def process_icon_slide(slide, slide_num):
    if slide_num == 6:
        icon_map = ICON_SHAPES_SLIDE6
    else:
        icon_map = ICON_SHAPES_SLIDE37

    for shape in slide.shapes:
        if shape.name in icon_map and is_icon_placeholder(shape):
            icon_char, font_name = icon_map[shape.name]
            replace_icon_shape(shape, icon_char, font_name)
        else:
            apply_global_normalization(shape)


def normalize_margins(shape):
    if shape.shape_type == MSO_SHAPE_TYPE.PICTURE:
        return
    if shape.width is not None and shape.width >= Inches(12.0):
        return

    min_left = Inches(0.5)
    max_right = Inches(12.8333)

    if shape.left is not None and shape.left < min_left:
        shape.left = min_left

    if (shape.left is not None and shape.width is not None
            and shape.left + shape.width > max_right):
        new_width = max_right - shape.left
        if new_width > 0:
            shape.width = new_width


def process_slides():
    prs = Presentation(INPUT)

    for idx, slide in enumerate(prs.slides, start=1):
        if idx == COVER_SLIDE:
            continue

        if idx in DIVIDER_SLIDES:
            process_divider_slide(slide, idx)
            continue

        if idx in ICON_SLIDES:
            process_icon_slide(slide, idx)
            if idx not in DRAFT_SLIDES:
                for shape in slide.shapes:
                    normalize_margins(shape)
            continue

        if idx in DRAFT_SLIDES:
            for shape in slide.shapes:
                apply_global_normalization(shape, skip_size=True)
            continue

        for shape in slide.shapes:
            apply_global_normalization(shape)
            normalize_margins(shape)

    prs.save(OUTPUT)
    print(f"Saved: {OUTPUT}")
    print(f"Total slides: {len(prs.slides)}")


if __name__ == "__main__":
    process_slides()
