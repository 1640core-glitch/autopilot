"""
convert-slides-to-pptx.py
Convert HTML slides to PPTX using Playwright screenshots (image-only, no text extraction).

Approach: Playwright renders each slide as a full screenshot, placed as a full-slide
image in python-pptx. No text boxes, no coordinate extraction.

Input:  slides/output/slide-00.html ... slide-43.html
Output: slides/output/presentation-v2.pptx
"""

import sys
from pathlib import Path
from playwright.sync_api import sync_playwright
from pptx import Presentation
from pptx.util import Emu

SLIDE_WIDTH_PX = 1280
SLIDE_HEIGHT_PX = 800
SLIDE_WIDTH_EMU = 9144000
SLIDE_HEIGHT_EMU = 5760000

OUTPUT_DIR = Path(__file__).parent / "output"
OUTPUT_PPTX = OUTPUT_DIR / "presentation-v2.pptx"
SCREENSHOT_DIR = OUTPUT_DIR / "_screenshots_v2"
SCREENSHOT_DIR.mkdir(exist_ok=True)


def process_slide(page, html_path, slide_num, prs):
    file_url = html_path.as_uri()
    page.goto(file_url, wait_until="networkidle", timeout=30000)
    page.set_viewport_size({"width": SLIDE_WIDTH_PX, "height": SLIDE_HEIGHT_PX})
    page.wait_for_timeout(500)

    screenshot_path = SCREENSHOT_DIR / f"slide-{slide_num:02d}.png"
    slide_el = page.query_selector(".slide")
    if slide_el:
        slide_el.screenshot(path=str(screenshot_path))
    else:
        page.screenshot(
            path=str(screenshot_path),
            clip={"x": 0, "y": 0, "width": SLIDE_WIDTH_PX, "height": SLIDE_HEIGHT_PX},
        )

    pptx_slide = prs.slides.add_slide(prs.slide_layouts[6])
    pptx_slide.shapes.add_picture(
        str(screenshot_path),
        Emu(0),
        Emu(0),
        Emu(SLIDE_WIDTH_EMU),
        Emu(SLIDE_HEIGHT_EMU),
    )

    size_kb = screenshot_path.stat().st_size / 1024
    print(f"  slide-{slide_num:02d}: {size_kb:.1f} KB")


def main():
    slide_files = sorted(OUTPUT_DIR.glob("slide-*.html"))
    if not slide_files:
        print("ERROR: No slide HTML files found in output/", file=sys.stderr)
        sys.exit(1)

    print(f"Processing {len(slide_files)} slides...")

    prs = Presentation()
    prs.slide_width = Emu(SLIDE_WIDTH_EMU)
    prs.slide_height = Emu(SLIDE_HEIGHT_EMU)

    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=True)
        context = browser.new_context(
            viewport={"width": SLIDE_WIDTH_PX, "height": SLIDE_HEIGHT_PX},
            device_scale_factor=2,
        )
        page = context.new_page()

        for html_path in slide_files:
            slide_num = int(html_path.stem.split("-")[1])
            process_slide(page, html_path, slide_num, prs)

        browser.close()

    prs.save(str(OUTPUT_PPTX))

    file_size = OUTPUT_PPTX.stat().st_size
    slide_count = len(prs.slides)
    print(f"\nOutput: {OUTPUT_PPTX}")
    print(f"File size: {file_size:,} bytes ({file_size / 1024 / 1024:.1f} MB)")
    print(f"Slide count: {slide_count}")


if __name__ == "__main__":
    main()
