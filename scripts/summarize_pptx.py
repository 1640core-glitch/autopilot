import json
from collections import Counter, defaultdict
from pathlib import Path

DATA_PATH = Path(__file__).parent / "pptx_analysis.json"


def load_data():
    with open(DATA_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def collect_fonts_and_colors(slides):
    font_families = set()
    font_sizes = Counter()
    colors = Counter()
    color_slides = defaultdict(set)

    def process_runs(runs, slide_idx):
        for run in runs:
            font = run.get("font", {})
            if font.get("name"):
                font_families.add(font["name"])
            if font.get("size") is not None:
                font_sizes[font["size"]] += 1
            if font.get("color"):
                c = font["color"]
                colors[c] += 1
                color_slides[c].add(slide_idx)

    def process_shape(shape, slide_idx):
        for para in shape.get("paragraphs", []):
            process_runs(para.get("runs", []), slide_idx)
        for child in shape.get("children", []):
            process_shape(child, slide_idx)

    for slide in slides:
        idx = slide["slide_index"]
        for shape in slide["shapes"]:
            process_shape(shape, idx)

    return font_families, font_sizes, colors, color_slides


def classify_slides(slides):
    section_dividers = {5, 7, 10, 14, 36, 43}
    company_info = {46, 47, 48}
    draft = set(range(49, 63))
    cover = {1}
    key_concept = {2, 3, 4}

    classification = {}
    text_heavy = {}

    for slide in slides:
        idx = slide["slide_index"]
        total_text = ""
        shape_count = len(slide["shapes"])
        pic_count = 0

        def count_text_and_pics(shape):
            nonlocal total_text, pic_count
            total_text += shape.get("full_text", "")
            if shape.get("image"):
                pic_count += 1
            for child in shape.get("children", []):
                count_text_and_pics(child)

        for shape in slide["shapes"]:
            count_text_and_pics(shape)

        char_count = len(total_text)

        if idx in cover:
            classification[idx] = "cover"
        elif idx in key_concept:
            classification[idx] = "key_concept"
        elif idx in section_dividers:
            classification[idx] = "section_divider"
        elif idx in company_info:
            classification[idx] = "company_info"
        elif idx in draft:
            classification[idx] = "draft"
        elif char_count > 400:
            classification[idx] = "content_text_heavy"
            text_heavy[idx] = {"char_count": char_count, "snippet": total_text[:100]}
        elif shape_count > 10 or pic_count > 3:
            classification[idx] = "content_complex"
        else:
            classification[idx] = "content_standard"

        if char_count > 400 and idx not in text_heavy:
            text_heavy[idx] = {"char_count": char_count, "snippet": total_text[:100]}

    return classification, text_heavy


def find_icon_placeholders(slides):
    keywords = ["良い感じのアイコン", "アイコン", "icon"]
    results = []

    def search_shape(shape, slide_idx):
        text = shape.get("full_text", "")
        text_lower = text.lower()
        for kw in keywords:
            if kw.lower() in text_lower:
                results.append({
                    "slide": slide_idx,
                    "shape_name": shape.get("name", ""),
                    "text": text[:200],
                })
                break
        for child in shape.get("children", []):
            search_shape(child, slide_idx)

    for slide in slides:
        for shape in slide["shapes"]:
            search_shape(shape, slide["slide_index"])

    return results


def section_divider_details(slides):
    divider_indices = {5, 7, 10, 14, 36, 43}
    details = {}
    for slide in slides:
        idx = slide["slide_index"]
        if idx not in divider_indices:
            continue
        shapes_info = []
        for shape in slide["shapes"]:
            info = {
                "name": shape.get("name"),
                "shape_type": shape.get("shape_type"),
                "position": shape.get("position"),
                "rotation": shape.get("rotation"),
                "full_text": shape.get("full_text", ""),
            }
            if shape.get("paragraphs"):
                fonts_used = []
                for para in shape["paragraphs"]:
                    for run in para.get("runs", []):
                        f = run.get("font", {})
                        fonts_used.append({
                            "name": f.get("name"),
                            "size": f.get("size"),
                            "bold": f.get("bold"),
                            "color": f.get("color"),
                        })
                info["fonts"] = fonts_used
            info["fill"] = shape.get("fill")
            shapes_info.append(info)
        details[idx] = shapes_info
    return details


def find_anomalies(slides):
    anomalies = []
    for slide in slides:
        idx = slide["slide_index"]
        for shape in slide["shapes"]:
            pos = shape.get("position", {})
            if pos.get("left_emu") and pos["left_emu"] < 0:
                anomalies.append(f"Slide {idx}: shape '{shape.get('name')}' has negative left position")
            if pos.get("top_emu") and pos["top_emu"] < 0:
                anomalies.append(f"Slide {idx}: shape '{shape.get('name')}' has negative top position")
            if shape.get("rotation") and shape["rotation"] != 0.0:
                anomalies.append(f"Slide {idx}: shape '{shape.get('name')}' rotated {shape['rotation']}°")
    return anomalies


def build_summary(slides):
    font_families, font_sizes, colors, color_slides = collect_fonts_and_colors(slides)
    classification, text_heavy = classify_slides(slides)
    icons = find_icon_placeholders(slides)
    dividers = section_divider_details(slides)
    anomalies = find_anomalies(slides)

    lines = []
    lines.append("# PPTX Analysis Summary (62 slides)")
    lines.append("")

    lines.append("## 1. Styling Catalog")
    lines.append("")
    lines.append("### Font Families")
    for ff in sorted(font_families):
        lines.append(f"- {ff}")
    lines.append("")

    lines.append("### Font Sizes (pt) — frequency")
    for size, count in sorted(font_sizes.items(), key=lambda x: -x[1]):
        lines.append(f"- {size}pt: {count} occurrences")
    lines.append("")

    lines.append("### Colors (RGB) — frequency & slides")
    for c, count in sorted(colors.items(), key=lambda x: -x[1])[:30]:
        slide_refs = sorted(color_slides[c])
        slide_str = ", ".join(str(s) for s in slide_refs[:10])
        if len(slide_refs) > 10:
            slide_str += f" ... ({len(slide_refs)} slides total)"
        lines.append(f"- #{c}: {count} occurrences — slides: {slide_str}")
    lines.append("")

    lines.append("### Common Layout Patterns")
    title_positions = []
    for slide in slides:
        for shape in slide["shapes"]:
            name = shape.get("name", "").lower()
            if "title" in name or "タイトル" in name:
                pos = shape.get("position", {})
                title_positions.append({
                    "slide": slide["slide_index"],
                    "left": pos.get("left_inches"),
                    "top": pos.get("top_inches"),
                    "width": pos.get("width_inches"),
                    "height": pos.get("height_inches"),
                })
    if title_positions:
        lines.append(f"Title shapes found: {len(title_positions)}")
        pos_counter = Counter()
        for tp in title_positions:
            key = f"L:{tp['left']}\" T:{tp['top']}\" W:{tp['width']}\" H:{tp['height']}\""
            pos_counter[key] += 1
        for pos_key, cnt in pos_counter.most_common(5):
            lines.append(f"  - {pos_key}: {cnt} slides")
    lines.append("")

    lines.append("## 2. Per-Slide Classification")
    lines.append("")
    lines.append("| Slide | Classification |")
    lines.append("|-------|---------------|")
    for i in range(1, 63):
        cls = classification.get(i, "content_standard")
        lines.append(f"| {i} | {cls} |")
    lines.append("")

    cat_counter = Counter(classification.values())
    lines.append("### Category Summary")
    for cat, cnt in cat_counter.most_common():
        lines.append(f"- {cat}: {cnt} slides")
    lines.append("")

    lines.append("## 3. Icon Placeholder Locations")
    lines.append("")
    if icons:
        lines.append("| Slide | Shape Name | Text Content |")
        lines.append("|-------|-----------|-------------|")
        for ic in icons:
            text_escaped = ic["text"].replace("|", "\\|").replace("\n", " ")[:100]
            lines.append(f"| {ic['slide']} | {ic['shape_name']} | {text_escaped} |")
    else:
        lines.append("No icon placeholder text found.")
    lines.append("")

    lines.append("## 4. Section Divider Structure")
    lines.append("")
    for div_idx in sorted(dividers.keys()):
        shapes = dividers[div_idx]
        lines.append(f"### Slide {div_idx}")
        lines.append(f"Shape count: {len(shapes)}")
        for s in shapes:
            pos = s.get("position", {})
            lines.append(f"- **{s['name']}** ({s['shape_type']})")
            lines.append(f"  Position: L:{pos.get('left_inches')}\" T:{pos.get('top_inches')}\" W:{pos.get('width_inches')}\" H:{pos.get('height_inches')}\"")
            if s.get("full_text"):
                lines.append(f"  Text: {s['full_text'][:100]}")
            if s.get("fonts"):
                for fi, font in enumerate(s["fonts"][:3]):
                    lines.append(f"  Font[{fi}]: {font.get('name')} {font.get('size')}pt bold={font.get('bold')} color={font.get('color')}")
            if s.get("fill"):
                lines.append(f"  Fill: {s['fill']}")
        lines.append("")

    lines.append("## 5. Text-Heavy Slides (>400 chars)")
    lines.append("")
    if text_heavy:
        lines.append("| Slide | Char Count | Snippet (first 100 chars) |")
        lines.append("|-------|-----------|--------------------------|")
        for idx in sorted(text_heavy.keys()):
            info = text_heavy[idx]
            snippet = info["snippet"].replace("|", "\\|").replace("\n", " ")
            lines.append(f"| {idx} | {info['char_count']} | {snippet} |")
    else:
        lines.append("No slides with >400 characters found.")
    lines.append("")

    lines.append("## 6. Anomalies & Special Considerations")
    lines.append("")
    if anomalies:
        for a in anomalies[:50]:
            lines.append(f"- {a}")
    else:
        lines.append("No anomalies detected.")

    return "\n".join(lines)


if __name__ == "__main__":
    slides = load_data()
    summary = build_summary(slides)
    print(summary)
