#!/usr/bin/env python3
"""Convert STUDIO preview HTML files to PHP static pages."""

import os
import re
import shutil
import json

# ── Paths ────────────────────────────────────────────────────────────────────
TOP_HTML   = "/Users/nakamuratsubasa/Desktop/top/Web3事業のアイデアサイト 「NEW CHAIN LAB」.html"
TOP_FILES  = "/Users/nakamuratsubasa/Desktop/top/Web3事業のアイデアサイト 「NEW CHAIN LAB」_files"
ABOUT_HTML = "/Users/nakamuratsubasa/Desktop/名称未設定フォルダ/Earlyworksについて _ Web3事業のアイデアサイト 「NEW CHAIN LAB」.html"
ABOUT_FILES= "/Users/nakamuratsubasa/Desktop/名称未設定フォルダ/Earlyworksについて _ Web3事業のアイデアサイト 「NEW CHAIN LAB」_files"
CASE_HTML  = "/Users/nakamuratsubasa/Desktop/事例一覧/事例一覧 _ Web3事業のアイデアサイト 「NEW CHAIN LAB」.html"
CASE_FILES = "/Users/nakamuratsubasa/Desktop/事例一覧/事例一覧 _ Web3事業のアイデアサイト 「NEW CHAIN LAB」_files"

PUBLIC_DIR        = "/Users/nakamuratsubasa/Documents/hellas/new-chain-lab/public"
PUBLIC_CSS_DIR    = os.path.join(PUBLIC_DIR, "assets", "css")
PUBLIC_IMAGES_DIR = os.path.join(PUBLIC_DIR, "assets", "images")

# ── Helper: remove a div block by class name ─────────────────────────────────
def find_div_end(content: str, start: int) -> int:
    """Return index just after the closing </div> matching the opening at start."""
    depth = 0
    pos = start
    L = len(content)
    while pos < L:
        if content[pos:pos+4] == "<div":
            depth += 1
            pos += 4
        elif content[pos:pos+6] == "</div>":
            depth -= 1
            pos += 6
            if depth == 0:
                return pos
        else:
            pos += 1
    return -1


def remove_div_by_class(content: str, class_value: str) -> str:
    """Remove the first <div> whose class attribute contains class_value."""
    marker = f'class="{class_value}"'
    idx = content.find(marker)
    if idx == -1:
        return content
    div_start = content.rfind("<div", 0, idx)
    if div_start == -1:
        return content
    end = find_div_end(content, div_start)
    if end == -1:
        return content
    return content[:div_start] + content[end:]


# ── Helper: remove a <link> tag by href fragment ──────────────────────────────
def remove_link_by_href(content: str, href_fragment: str) -> str:
    pattern = re.compile(r'<link[^>]*' + re.escape(href_fragment) + r'[^>]*>', re.IGNORECASE)
    return pattern.sub("", content)


# ── Helper: remove a <script> tag by src fragment ────────────────────────────
def remove_script_by_src(content: str, src_fragment: str) -> str:
    pattern = re.compile(
        r'<script[^>]*' + re.escape(src_fragment) + r'[^>]*>.*?</script>|'
        r'<script[^>]*' + re.escape(src_fragment) + r'[^>]*/>',
        re.IGNORECASE | re.DOTALL,
    )
    return pattern.sub("", content)


# ── Helper: remove a <meta> tag by content/name attribute ────────────────────
def remove_meta_tag(content: str, attribute: str, value: str) -> str:
    pattern = re.compile(
        r'<meta[^>]*' + re.escape(attribute) + r'\s*=\s*["\']' + re.escape(value) + r'["\'][^>]*>',
        re.IGNORECASE,
    )
    return pattern.sub("", content)


# ── Core transform ────────────────────────────────────────────────────────────
def transform_html(content: str, files_dir: str) -> str:
    files_dirname = os.path.basename(files_dir)

    # a. Remove preview-toolbar-wrapper
    content = remove_div_by_class(content, "preview-toolbar-wrapper")

    # also remove preview-menu-popover (STUDIO avatar menu – part of toolbar UI)
    content = remove_div_by_class(content, "preview-menu-popover")

    # b. Remove preview-notice-popover
    content = remove_div_by_class(content, "preview-notice-popover")

    # c. Remove comment-pins-layer
    content = remove_div_by_class(content, "comment-pins-layer")

    # d. Remove LivePreviewMenu and PreviewToolbar CSS links
    content = remove_link_by_href(content, "LivePreviewMenu.C0OP5DRp.css")
    content = remove_link_by_href(content, "PreviewToolbar.C3KVjKME.css")

    # e. Remove preview.studio.site script references
    content = remove_script_by_src(content, "preview.studio.site")
    # Also remove modulepreload links pointing to preview.studio.site
    content = re.sub(
        r'<link[^>]*preview\.studio\.site[^>]*>',
        "",
        content,
        flags=re.IGNORECASE,
    )

    # f. Remove noindex, nofollow meta tag
    content = re.sub(
        r'<meta\s+name=["\']robots["\'][^>]*noindex[^>]*>',
        "",
        content,
        flags=re.IGNORECASE,
    )
    content = re.sub(
        r'<meta\s+content=["\']noindex[^"\']*["\'][^>]*>',
        "",
        content,
        flags=re.IGNORECASE,
    )

    # g. Image paths: storage.googleapis.com/*asset* URLs → ./assets/images/<filename>
    def replace_image_url(m):
        url = m.group(0)
        # Extract filename (last path segment)
        filename = url.rstrip('"\'').split("/")[-1]
        return f"./assets/images/{filename}"

    content = re.sub(
        r'https://storage\.googleapis\.com/(?:studio-design-asset-files|studio-cms-assets)/projects/rROnwdrLqA/[^\s"\'<>]+',
        replace_image_url,
        content,
    )

    # h. CSS paths
    # entry.Be-M5o9_.css (referenced via _files/ relative path)
    content = re.sub(
        r'\./[^"]*entry\.Be-M5o9_\.css',
        "./assets/css/entry.css",
        content,
    )
    # Google Fonts css (the `css` file with rel=stylesheet and data-hid containing fonts.googleapis.com)
    content = re.sub(
        r'\./[^"]*/' + re.escape(files_dirname) + r'/css(?=["\s])',
        "./assets/css/fonts.css",
        content,
    )
    # Fallback: any remaining _files/css reference
    content = re.sub(
        r'\./[^"]*_files/css(?=["\s])',
        "./assets/css/fonts.css",
        content,
    )

    # i. Site-internal links: /live/91aP59LpWl/<rest> → /<rest>
    #    e.g. /live/91aP59LpWl/ → /   /live/91aP59LpWl/about → /about
    content = content.replace("/live/91aP59LpWl/", "/")

    # j. OG URL cleanup already handled by step i above

    # k. Remove generator meta tag
    content = remove_meta_tag(content, "name", "generator")
    # Also handle content-first form
    content = re.sub(
        r'<meta[^>]*content=["\']Studio\.Design["\'][^>]*>',
        "",
        content,
        flags=re.IGNORECASE,
    )

    # l. ld+json publisher name: Studio.Design → Earlyworks
    def fix_ldjson(m):
        script = m.group(0)
        try:
            data = json.loads(m.group(1))
        except Exception:
            return script
        if "publisher" in data and isinstance(data["publisher"], dict):
            data["publisher"]["name"] = "Earlyworks"
        if "author" in data and isinstance(data["author"], dict):
            if data["author"].get("name") == "Studio.Design":
                data["author"]["name"] = "Earlyworks"
            if data["author"].get("url") == "https://twitter.com/studio":
                data["author"]["url"] = "https://earlyworks.co.jp"
        serialized = json.dumps(data, ensure_ascii=False, indent=2)
        return f'<script id="ld-json" type="application/ld+json">{serialized}</script>'

    content = re.sub(
        r'<script id="ld-json" type="application/ld\+json">(.*?)</script>',
        fix_ldjson,
        content,
        flags=re.DOTALL,
    )

    # Remove remaining _files/ JS references (Dh4qzo03.js, recaptcha, api.js)
    content = re.sub(
        r'<script[^>]*_files/[^>]*>.*?</script>',
        "",
        content,
        flags=re.DOTALL | re.IGNORECASE,
    )
    content = re.sub(
        r'<link[^>]*rel=["\']modulepreload["\'][^>]*>',
        "",
        content,
        flags=re.IGNORECASE,
    )

    # Remove origin-trial meta tags (browser-specific, not needed for production)
    content = re.sub(
        r'<meta http-equiv=["\']origin-trial["\'][^>]*>',
        "",
        content,
        flags=re.IGNORECASE,
    )

    # Remove Content-Type meta (PHP will set correct headers)
    # Keep it actually – harmless and helps browser charset

    return content


# ── Copy assets ───────────────────────────────────────────────────────────────
def copy_assets():
    os.makedirs(PUBLIC_CSS_DIR, exist_ok=True)
    os.makedirs(PUBLIC_IMAGES_DIR, exist_ok=True)

    # CSS: entry.Be-M5o9_.css → entry.css (use TOP copy)
    src_entry = os.path.join(TOP_FILES, "entry.Be-M5o9_.css")
    dst_entry = os.path.join(PUBLIC_CSS_DIR, "entry.css")
    shutil.copy2(src_entry, dst_entry)
    print(f"  Copied entry.css ({os.path.getsize(dst_entry):,} bytes)")

    # CSS: fonts (Google Fonts css file)
    src_fonts = os.path.join(TOP_FILES, "css")
    dst_fonts = os.path.join(PUBLIC_CSS_DIR, "fonts.css")
    shutil.copy2(src_fonts, dst_fonts)
    print(f"  Copied fonts.css ({os.path.getsize(dst_fonts):,} bytes)")

    # Images from all 3 _files dirs
    image_extensions = {".webp", ".gif", ".svg", ".png", ".jpg", ".jpeg"}
    copied = 0
    skipped = 0
    for files_dir in [TOP_FILES, ABOUT_FILES, CASE_FILES]:
        for fname in os.listdir(files_dir):
            _, ext = os.path.splitext(fname.lower())
            if ext in image_extensions:
                src = os.path.join(files_dir, fname)
                dst = os.path.join(PUBLIC_IMAGES_DIR, fname)
                if not os.path.exists(dst):
                    shutil.copy2(src, dst)
                    copied += 1
                else:
                    skipped += 1
    print(f"  Images: {copied} copied, {skipped} already existed")


# ── Process HTML → PHP ────────────────────────────────────────────────────────
def process_file(html_path: str, files_dir: str, output_php: str):
    with open(html_path, "r", encoding="utf-8") as f:
        content = f.read()

    content = transform_html(content, files_dir)

    with open(output_php, "w", encoding="utf-8") as f:
        f.write(content)
    print(f"  Written: {output_php} ({os.path.getsize(output_php):,} bytes)")


# ── Main ──────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    print("=== Step 1: Copy assets ===")
    copy_assets()

    print("\n=== Step 2: Convert HTML → PHP ===")
    process_file(TOP_HTML,   TOP_FILES,   os.path.join(PUBLIC_DIR, "index.php"))
    process_file(ABOUT_HTML, ABOUT_FILES, os.path.join(PUBLIC_DIR, "about.php"))
    process_file(CASE_HTML,  CASE_FILES,  os.path.join(PUBLIC_DIR, "case.php"))

    print("\nDone.")
