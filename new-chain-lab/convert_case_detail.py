#!/usr/bin/env python3
"""Convert a saved STUDIO case-detail HTML page to a static HTML file in public/case/.

Usage:
    python3 convert_case_detail.py <saved_html_path> <output_slug>

Example:
    python3 convert_case_detail.py \
        "/Users/nakamuratsubasa/Desktop/オーナー権もクーポンもNFTに！.html" \
        nft-share-office
"""

import os
import re
import sys
import json
import shutil

PUBLIC_DIR = os.path.join(os.path.dirname(__file__), "public")
PUBLIC_CSS_DIR = os.path.join(PUBLIC_DIR, "assets", "css")
PUBLIC_IMAGES_DIR = os.path.join(PUBLIC_DIR, "assets", "images")
PUBLIC_CASE_DIR = os.path.join(PUBLIC_DIR, "case")

IMAGE_EXTS = {".webp", ".gif", ".svg", ".png", ".jpg", ".jpeg"}


def copy_images(files_dir: str) -> tuple[int, int]:
    """Copy image files from _files/ dir to public/assets/images/. Returns (copied, skipped)."""
    os.makedirs(PUBLIC_IMAGES_DIR, exist_ok=True)
    copied = skipped = 0
    for fname in os.listdir(files_dir):
        _, ext = os.path.splitext(fname.lower())
        if ext in IMAGE_EXTS:
            dst = os.path.join(PUBLIC_IMAGES_DIR, fname)
            if os.path.exists(dst):
                skipped += 1
            else:
                shutil.copy2(os.path.join(files_dir, fname), dst)
                copied += 1
    return copied, skipped


def transform_html(content: str, files_prefix: str) -> str:
    """Apply all required transformations to the saved HTML content."""

    # 1. Remove generator meta tag
    content = re.sub(r'<meta\s+name=["\']generator["\'][^>]*/?>[ \t]*', "", content, flags=re.IGNORECASE)

    # 2. Remove noindex/nofollow meta tags
    content = re.sub(
        r'<meta[^>]*noindex[^>]*/?>[ \t]*',
        "",
        content,
        flags=re.IGNORECASE,
    )

    # 3. Remove STUDIO preview toolbar/popover/pin divs (robust depth-aware removal)
    for class_name in ("preview-toolbar-wrapper", "preview-notice-popover", "comment-pins-layer"):
        content = _remove_div_by_class(content, class_name)

    # 4. Remove LivePreviewMenu/PreviewToolbar CSS link tags
    content = re.sub(
        r'<link[^>]*(LivePreviewMenu|PreviewToolbar)[^>]*/?>[ \t]*',
        "",
        content,
        flags=re.IGNORECASE,
    )

    # 5. Remove preview.studio.site script/link references
    content = re.sub(
        r'<script[^>]*preview\.studio\.site[^>]*>.*?</script>',
        "",
        content,
        flags=re.DOTALL | re.IGNORECASE,
    )
    content = re.sub(
        r'<link[^>]*preview\.studio\.site[^>]*/?>[ \t]*',
        "",
        content,
        flags=re.IGNORECASE,
    )

    # 6. CSS: entry.*.css → ../assets/css/entry.css
    content = re.sub(
        re.escape(files_prefix) + r'entry\.[^"\']+\.css',
        "../assets/css/entry.css",
        content,
    )

    # 7. CSS: css / css(N) → ../assets/css/fonts.css
    content = re.sub(
        re.escape(files_prefix) + r'css(?:\(\d+\))?(?=["\'\s])',
        "../assets/css/fonts.css",
        content,
    )

    # 8. All remaining _files/ references → ../assets/images/<filename>
    content = re.sub(
        re.escape(files_prefix) + r'([^"\'>\s]+)',
        r'../assets/images/\1',
        content,
    )

    # 9. storage.googleapis.com/studio-design-asset-files/ → ../assets/images/ if local
    existing_images = set(os.listdir(PUBLIC_IMAGES_DIR))

    def replace_cdn_url(m: re.Match) -> str:
        url = m.group(0)
        filename = url.split("/")[-1]
        if filename in existing_images:
            return "../assets/images/" + filename
        return url

    content = re.sub(
        r'https://storage\.googleapis\.com/studio-design-asset-files/[^\s"\'<>]+',
        replace_cdn_url,
        content,
    )

    # 10. Site-internal links: /live/91aP59LpWl/ → /
    content = content.replace("/live/91aP59LpWl/", "/")

    # 11. ld+json: add/update publisher → Earlyworks
    def fix_ldjson(m: re.Match) -> str:
        raw = m.group(1)
        try:
            data = json.loads(raw)
        except Exception:
            return m.group(0)
        if "publisher" in data and isinstance(data["publisher"], dict):
            data["publisher"]["name"] = "Earlyworks"
        else:
            data["publisher"] = {"@type": "Organization", "name": "Earlyworks"}
        serialized = json.dumps(data, ensure_ascii=False, indent=2)
        return f'<script id="ld-json" type="application/ld+json">{serialized}</script>'

    content = re.sub(
        r'<script[^>]*type="application/ld\+json"[^>]*>(.*?)</script>',
        fix_ldjson,
        content,
        flags=re.DOTALL,
    )

    return content


def _remove_div_by_class(content: str, class_name: str) -> str:
    """Remove a top-level <div> whose class contains class_name (depth-aware)."""
    marker = f'class="{class_name}"'
    idx = content.find(marker)
    if idx == -1:
        return content
    div_start = content.rfind("<div", 0, idx)
    if div_start == -1:
        return content
    depth = 0
    pos = div_start
    L = len(content)
    while pos < L:
        if content[pos : pos + 4] == "<div":
            depth += 1
            pos += 4
        elif content[pos : pos + 6] == "</div>":
            depth -= 1
            pos += 6
            if depth == 0:
                return content[:div_start] + content[pos:]
        else:
            pos += 1
    return content


def convert(html_path: str, slug: str) -> None:
    if not os.path.isfile(html_path):
        print(f"ERROR: HTML file not found: {html_path}", file=sys.stderr)
        sys.exit(1)

    html_stem = os.path.splitext(os.path.basename(html_path))[0]
    html_dir = os.path.dirname(html_path)
    files_dir = os.path.join(html_dir, html_stem + "_files")

    if not os.path.isdir(files_dir):
        print(f"WARNING: _files directory not found: {files_dir}")
        files_dir = None

    # Build the _files prefix as it appears in the HTML source
    files_prefix = "./" + html_stem + "_files/"

    # Copy images
    if files_dir:
        copied, skipped = copy_images(files_dir)
        print(f"Assets: {copied} copied, {skipped} skipped (already existed)")

    # Read & transform
    with open(html_path, "r", encoding="utf-8") as fh:
        content = fh.read()

    content = transform_html(content, files_prefix)

    # Write output
    os.makedirs(PUBLIC_CASE_DIR, exist_ok=True)
    output_path = os.path.join(PUBLIC_CASE_DIR, slug + ".html")
    with open(output_path, "w", encoding="utf-8") as fh:
        fh.write(content)

    print(f"Written: {output_path} ({os.path.getsize(output_path):,} bytes)")


if __name__ == "__main__":
    if len(sys.argv) != 3:
        print(__doc__)
        sys.exit(1)
    convert(sys.argv[1], sys.argv[2])
