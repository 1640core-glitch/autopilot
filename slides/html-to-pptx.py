"""
html-to-pptx.py
Convert HTML slides to PPTX using Playwright for rendering and python-pptx for output.

Steps:
1. Use Playwright to render each slide and extract text element info via JS.
2. Hide all text elements, take a background screenshot.
3. Build PPTX with background image + text boxes placed at correct positions.
"""

import re
import sys
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from pptx import Presentation
from pptx.util import Emu, Pt
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN, MSO_AUTO_SIZE

SLIDE_WIDTH_PX = 1280
SLIDE_HEIGHT_PX = 800
SLIDE_WIDTH_EMU = 9144000
SLIDE_HEIGHT_EMU = 5760000
X_SCALE = SLIDE_WIDTH_EMU / SLIDE_WIDTH_PX
Y_SCALE = SLIDE_HEIGHT_EMU / SLIDE_HEIGHT_PX
PX_TO_PT = 0.75

OUTPUT_DIR = Path(__file__).parent / "output"
OUTPUT_PPTX = OUTPUT_DIR / "presentation-from-html.pptx"
SCREENSHOT_DIR = OUTPUT_DIR / "_bg_screenshots"
SCREENSHOT_DIR.mkdir(exist_ok=True)

EXTRACT_TEXT_JS = """
() => {
    const SLIDE_W = 1280;
    const SLIDE_H = 800;
    const slideEl = document.querySelector('.slide');
    if (!slideEl) return [];
    const slideRect = slideEl.getBoundingClientRect();

    const results = [];
    const walker = document.createTreeWalker(slideEl, NodeFilter.SHOW_TEXT, null, false);
    let textNode;
    while ((textNode = walker.nextNode())) {
        const rawText = textNode.textContent;
        if (rawText.trim().length === 0) continue;

        const parent = textNode.parentElement;
        if (!parent) continue;
        const style = window.getComputedStyle(parent);
        if (style.display === 'none' || style.visibility === 'hidden') continue;

        const range = document.createRange();
        range.selectNodeContents(textNode);
        const rect = range.getBoundingClientRect();

        const x = rect.left - slideRect.left;
        const y = rect.top - slideRect.top;

        if (x < -1 || y < -1 || x >= SLIDE_W + 1 || y >= SLIDE_H + 1) continue;
        if (rect.width <= 0 || rect.height <= 0) continue;

        const fontSize = parseFloat(style.fontSize) || 14;
        results.push({
            x: x,
            y: y,
            width: rect.width,
            height: rect.height,
            fontSize: fontSize,
            fontWeight: style.fontWeight,
            fontFamily: style.fontFamily,
            color: style.color,
            textContent: rawText,
            textAlign: style.textAlign,
            lineHeight: style.lineHeight,
            letterSpacing: style.letterSpacing
        });
    }
    return results;
}
"""

HIDE_TEXT_JS = """
() => {
    const slideRoot = document.querySelector('.slide');
    if (!slideRoot) return;
    const walker = document.createTreeWalker(slideRoot, NodeFilter.SHOW_TEXT, null, false);
    let textNode;
    while ((textNode = walker.nextNode())) {
        if (textNode.textContent.trim().length === 0) continue;
        const parent = textNode.parentElement;
        if (parent) {
            parent.style.color = 'transparent';
            parent.style.webkitTextFillColor = 'transparent';
        }
    }
}
"""

def parse_rgb(color_str):
    m = re.match(r'rgba?\((\d+),\s*(\d+),\s*(\d+)', color_str)
    if m:
        return RGBColor(int(m.group(1)), int(m.group(2)), int(m.group(3)))
    return RGBColor(0, 0, 0)

def font_weight_to_bold(fw_str):
    try:
        return int(fw_str) >= 700
    except ValueError:
        return fw_str in ('bold', 'bolder')

def detect_font_family(font_family_str):
    if 'Montserrat' in font_family_str:
        return 'Montserrat'
    return 'Noto Sans JP'

def text_align_to_pp(align_str):
    mapping = {
        'left': PP_ALIGN.LEFT,
        'right': PP_ALIGN.RIGHT,
        'center': PP_ALIGN.CENTER,
        'justify': PP_ALIGN.JUSTIFY,
    }
    return mapping.get(align_str, PP_ALIGN.LEFT)

def add_text_box(slide, info):
    x = int(info['x'] * X_SCALE)
    y = int(info['y'] * Y_SCALE)

    font_size_px = info['fontSize']
    text_len = len(info['textContent'])
    lines_count = max(1, len(info['textContent'].split('\n')))

    w = int(info['width'] * X_SCALE * 1.3)
    min_w = int(font_size_px * text_len * 0.8 * X_SCALE)
    w = max(w, min_w)
    if w < 1:
        w = int(X_SCALE)

    h = int(info['height'] * Y_SCALE * 1.3)
    min_h = int(font_size_px * lines_count * 1.5 * Y_SCALE)
    h = max(h, min_h)
    if h < 1:
        h = int(Y_SCALE)

    txBox = slide.shapes.add_textbox(Emu(x), Emu(y), Emu(w), Emu(h))
    tf = txBox.text_frame
    tf.word_wrap = False
    tf.margin_top = 0
    tf.margin_bottom = 0
    tf.margin_left = 0
    tf.margin_right = 0
    tf.auto_size = MSO_AUTO_SIZE.NONE

    fill = txBox.fill
    fill.background()

    font_size_pt = font_size_px * PX_TO_PT
    is_bold = font_weight_to_bold(str(info['fontWeight']))
    font_name = detect_font_family(info['fontFamily'])
    rgb = parse_rgb(info['color'])
    align = text_align_to_pp(info['textAlign'])

    raw_text = info['textContent']
    lines = raw_text.split('\n')

    for i, line in enumerate(lines):
        if i == 0:
            p = tf.paragraphs[0]
        else:
            p = tf.add_paragraph()
        p.alignment = align
        run = p.add_run()
        run.text = line
        run.font.size = Pt(font_size_pt)
        run.font.bold = is_bold
        run.font.name = font_name
        run.font.color.rgb = rgb

def process_slide(page, html_path, slide_index, prs):
    file_url = html_path.as_uri()
    page.goto(file_url, wait_until='networkidle', timeout=30000)
    page.set_viewport_size({'width': SLIDE_WIDTH_PX, 'height': SLIDE_HEIGHT_PX})
    page.wait_for_timeout(500)

    text_elements = page.evaluate(EXTRACT_TEXT_JS)

    page.evaluate(HIDE_TEXT_JS)
    page.wait_for_timeout(100)

    slide_el = page.query_selector('.slide')
    bg_path = SCREENSHOT_DIR / f"slide-{slide_index:02d}-bg.png"
    if slide_el:
        slide_el.screenshot(path=str(bg_path))
    else:
        page.screenshot(path=str(bg_path), clip={'x': 0, 'y': 0, 'width': SLIDE_WIDTH_PX, 'height': SLIDE_HEIGHT_PX})

    pptx_slide = prs.slides.add_slide(prs.slide_layouts[6])

    pptx_slide.shapes.add_picture(
        str(bg_path),
        Emu(0), Emu(0),
        Emu(SLIDE_WIDTH_EMU), Emu(SLIDE_HEIGHT_EMU)
    )

    for info in text_elements:
        add_text_box(pptx_slide, info)

    print(f"  Slide {slide_index:02d}: {len(text_elements)} text elements extracted")
    if slide_index in (4, 29, 35):
        for el in text_elements:
            print(f"    [{el['x']:.0f},{el['y']:.0f}] {repr(el['textContent'][:60])}")

def main():
    prs = Presentation()
    prs.slide_width = Emu(SLIDE_WIDTH_EMU)
    prs.slide_height = Emu(SLIDE_HEIGHT_EMU)

    slide_files = sorted(OUTPUT_DIR.glob("slide-*.html"))
    if not slide_files:
        print("ERROR: No slide HTML files found in output/", file=sys.stderr)
        sys.exit(1)

    print(f"Processing {len(slide_files)} slides...")

    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True)
        context = browser.new_context(viewport={'width': SLIDE_WIDTH_PX, 'height': SLIDE_HEIGHT_PX}, device_scale_factor=2)
        page = context.new_page()

        for i, html_path in enumerate(slide_files, start=1):
            print(f"Processing {html_path.name}...")
            process_slide(page, html_path, i, prs)

        browser.close()

    prs.save(str(OUTPUT_PPTX))

    file_size = OUTPUT_PPTX.stat().st_size
    slide_count = len(prs.slides)
    print(f"\nOutput: {OUTPUT_PPTX}")
    print(f"File size: {file_size:,} bytes ({file_size / 1024:.1f} KB)")
    print(f"Slide count: {slide_count}")

if __name__ == '__main__':
    main()
