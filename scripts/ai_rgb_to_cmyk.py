"""
ai_rgb_to_cmyk.py — Convert Illustrator (.ai) file color mode from RGB to CMYK.

Requirements:
    pip install pikepdf Pillow

Usage:
    # Single file:
    python ai_rgb_to_cmyk.py input.ai output.ai
    python ai_rgb_to_cmyk.py input.ai output.ai --delta-e-threshold 5.0

    # Multiple files (glob pattern support):
    python ai_rgb_to_cmyk.py *.ai --output-dir ./output/
    python ai_rgb_to_cmyk.py "*.ai" --output-dir ./output/ --delta-e-threshold 5.0
    python ai_rgb_to_cmyk.py a.ai b.ai c.ai --output-dir ./output/
"""

# Required libraries:
#   pikepdf >= 8.0       — PDF read/write (pip install pikepdf)
#   Pillow  >= 10.0      — Image processing with ICC profile support (pip install Pillow)

from __future__ import annotations

import argparse
import glob as _glob
import io
import struct
import sys
import zlib
from pathlib import Path

import pikepdf
from pikepdf import Dictionary, Name, Array
from PIL import Image, ImageCms

# ---------------------------------------------------------------------------
# Constants
# ---------------------------------------------------------------------------

DELTA_E_WARN_THRESHOLD_DEFAULT = 5.0
GRAY_THRESHOLD_DEFAULT = 5

# sRGB built-in profile (Pillow ships this)
SRGB_PROFILE = ImageCms.createProfile("sRGB")

# Japan Color 2001 Coated ICC profile path — fall back to generic CMYK if absent
JAPAN_COLOR_PROFILE_PATH = Path("/Library/ColorSync/Profiles/Japan Color 2001 Coated.icc")
GENERIC_CMYK_NAME = "U.S. Web Coated (SWOP) v2"

PERCEPTUAL = ImageCms.Intent.PERCEPTUAL


# ---------------------------------------------------------------------------
# ICC profile helpers
# ---------------------------------------------------------------------------

def _load_cmyk_profile() -> ImageCms.ImageCmsProfile:
    """Load Japan Color 2001 Coated if available, else use Pillow built-in CMYK."""
    if JAPAN_COLOR_PROFILE_PATH.exists():
        return ImageCms.getOpenProfile(str(JAPAN_COLOR_PROFILE_PATH))
    # Pillow does not ship a generic CMYK profile; create a minimal one via sRGB→CMYK
    # We fall back to a perceptual transform using the system's built-in if available.
    fallback_paths = [
        Path("/Library/ColorSync/Profiles/Generic CMYK Profile.icc"),
        Path("/Library/ColorSync/Profiles/WebSafeColors.icc"),
    ]
    for path in fallback_paths:
        if path.exists():
            return ImageCms.getOpenProfile(str(path))
    raise RuntimeError(
        "No CMYK ICC profile found. Install Japan Color 2001 Coated.icc or "
        "provide a CMYK profile in /Library/ColorSync/Profiles/."
    )


def _build_rgb_to_cmyk_transform(cmyk_profile: ImageCms.ImageCmsProfile) -> ImageCms.ImageCmsTransform:
    return ImageCms.buildTransform(
        SRGB_PROFILE,
        cmyk_profile,
        "RGB",
        "CMYK",
        renderingIntent=PERCEPTUAL,
        flags=0,
    )


# ---------------------------------------------------------------------------
# Delta-E (CIE76) warning helper
# ---------------------------------------------------------------------------

def _rgb_to_lab(r: float, g: float, b: float) -> tuple[float, float, float]:
    """Approximate sRGB [0,1] → CIE Lab (D50)."""
    def linearize(c: float) -> float:
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4

    r, g, b = linearize(r), linearize(g), linearize(b)
    # sRGB D65 → XYZ
    x = r * 0.4124564 + g * 0.3575761 + b * 0.1804375
    y = r * 0.2126729 + g * 0.7151522 + b * 0.0721750
    z = r * 0.0193339 + g * 0.1191920 + b * 0.9503041
    # D65 white point
    xn, yn, zn = 0.95047, 1.00000, 1.08883

    def f(t: float) -> float:
        return t ** (1 / 3) if t > 0.008856 else 7.787 * t + 16 / 116

    fx, fy, fz = f(x / xn), f(y / yn), f(z / zn)
    L = 116 * fy - 16
    a = 500 * (fx - fy)
    b_val = 200 * (fy - fz)
    return L, a, b_val


def _cmyk_to_rgb_approx(c: float, m: float, y: float, k: float) -> tuple[float, float, float]:
    """Rough CMYK [0,1] → RGB [0,1] for delta-E estimation."""
    r = (1 - c) * (1 - k)
    g = (1 - m) * (1 - k)
    b = (1 - y) * (1 - k)
    return r, g, b


def _delta_e_rgb_vs_cmyk(
    r: float, g: float, b: float,
    c: float, m: float, y: float, k: float,
) -> float:
    lab1 = _rgb_to_lab(r, g, b)
    r2, g2, b2 = _cmyk_to_rgb_approx(c, m, y, k)
    lab2 = _rgb_to_lab(r2, g2, b2)
    return sum((a - b_) ** 2 for a, b_ in zip(lab1, lab2)) ** 0.5


# ---------------------------------------------------------------------------
# PDF color object conversion (vector colors)
# ---------------------------------------------------------------------------

def _convert_pdf_color_values(
    rgb_values: list[float],
    transform: ImageCms.ImageCmsTransform,
) -> list[float]:
    """Convert a single RGB triplet via ICC transform → CMYK quadruplet."""
    r8 = int(rgb_values[0] * 255)
    g8 = int(rgb_values[1] * 255)
    b8 = int(rgb_values[2] * 255)
    img = Image.new("RGB", (1, 1), (r8, g8, b8))
    img_cmyk = ImageCms.applyTransform(img, transform)
    c8, m8, y8, k8 = img_cmyk.getpixel((0, 0))
    return [c8 / 255, m8 / 255, y8 / 255, k8 / 255]


def _replace_cs_in_stream(
    stream_bytes: bytes,
    transform: ImageCms.ImageCmsTransform,
    warn_threshold: float,
    gray_threshold: int,
) -> tuple[bytes, list[str]]:
    """
    Parse a content stream token-by-token and replace RGB color operators
    (rg/RG/sc/SC/scn/SCN with /DeviceRGB) with CMYK equivalents (k/K).

    Returns (new_bytes, warnings).
    This is a best-effort token-based approach for common cases.
    """
    import re

    warnings: list[str] = []
    # Simple tokenizer: split on whitespace preserving tokens
    tokens = re.split(r"(\s+)", stream_bytes.decode("latin-1", errors="replace"))

    result: list[str] = []
    i = 0
    pending_nums: list[float] = []

    def flush_pending() -> None:
        result.extend(str(n) if isinstance(n, str) else f"{n:.6f}" for n in pending_nums)
        pending_nums.clear()

    def is_number(tok: str) -> bool:
        try:
            float(tok)
            return True
        except ValueError:
            return False

    in_text_block = False

    while i < len(tokens):
        tok = tokens[i]
        stripped = tok.strip()

        if not stripped:
            result.append(tok)
            i += 1
            continue

        if stripped == "BT":
            in_text_block = True
            flush_pending()
            result.append(tok)
            i += 1
            continue

        if stripped == "ET":
            in_text_block = False
            flush_pending()
            result.append(tok)
            i += 1
            continue

        if is_number(stripped):
            pending_nums.append(float(stripped))
            result.append(tok)
            i += 1
            continue

        # RGB fill operator: r g b rg
        if stripped == "rg" and len(pending_nums) >= 3:
            r, g, b = pending_nums[-3], pending_nums[-2], pending_nums[-1]
            del result[-(len(pending_nums)):]
            del pending_nums[-3:]
            flush_pending()
            if in_text_block and max(r, g, b) - min(r, g, b) <= gray_threshold / 255.0:
                k = 1.0 - r
                warnings.append(
                    f"text fill color RGB({r:.3f},{g:.3f},{b:.3f}) → gray K={k * 100:.1f}% (K-only)"
                )
                result.append(f"0.000000 0.000000 0.000000 {k:.6f} k")
            else:
                cmyk = _convert_pdf_color_values([r, g, b], transform)
                c, m, y, k = cmyk
                dE = _delta_e_rgb_vs_cmyk(r, g, b, c, m, y, k)
                if dE > warn_threshold:
                    warnings.append(f"fill color RGB({r:.3f},{g:.3f},{b:.3f}) ΔE={dE:.1f}")
                result.append(f"{c:.6f} {m:.6f} {y:.6f} {k:.6f} k")
            i += 1
            continue

        # RGB stroke operator: r g b RG
        if stripped == "RG" and len(pending_nums) >= 3:
            r, g, b = pending_nums[-3], pending_nums[-2], pending_nums[-1]
            del result[-(len(pending_nums)):]
            del pending_nums[-3:]
            flush_pending()
            if in_text_block and max(r, g, b) - min(r, g, b) <= gray_threshold / 255.0:
                k = 1.0 - r
                warnings.append(
                    f"text stroke color RGB({r:.3f},{g:.3f},{b:.3f}) → gray K={k * 100:.1f}% (K-only)"
                )
                result.append(f"0.000000 0.000000 0.000000 {k:.6f} K")
            else:
                cmyk = _convert_pdf_color_values([r, g, b], transform)
                c, m, y, k = cmyk
                dE = _delta_e_rgb_vs_cmyk(r, g, b, c, m, y, k)
                if dE > warn_threshold:
                    warnings.append(f"stroke color RGB({r:.3f},{g:.3f},{b:.3f}) ΔE={dE:.1f}")
                result.append(f"{c:.6f} {m:.6f} {y:.6f} {k:.6f} K")
            i += 1
            continue

        flush_pending()
        result.append(tok)
        i += 1

    return "".join(result).encode("latin-1", errors="replace"), warnings


# ---------------------------------------------------------------------------
# Embedded raster image conversion
# ---------------------------------------------------------------------------

def _decode_image_stream(stream_obj: pikepdf.Stream) -> Image.Image | None:
    """Extract raw image bytes from PDF stream and decode to PIL Image."""
    try:
        raw = stream_obj.read_raw_bytes()
    except Exception:
        return None

    # Check /Filter
    filters = stream_obj.stream_dict.get("/Filter")
    if filters is None:
        data = raw
    elif filters == Name.DCTDecode or (isinstance(filters, Array) and Name.DCTDecode in filters):
        # JPEG
        try:
            return Image.open(io.BytesIO(raw))
        except Exception:
            return None
    elif filters == Name.FlateDecode or (isinstance(filters, Array) and Name.FlateDecode in filters):
        try:
            data = zlib.decompress(raw)
        except Exception:
            return None
    else:
        # Unsupported filter
        return None

    cs = stream_obj.stream_dict.get("/ColorSpace")
    w = int(stream_obj.stream_dict.get("/Width", 0))
    h = int(stream_obj.stream_dict.get("/Height", 0))
    bpc = int(stream_obj.stream_dict.get("/BitsPerComponent", 8))

    if w == 0 or h == 0 or bpc != 8:
        return None

    if cs == Name.DeviceRGB or cs == "/DeviceRGB":
        mode = "RGB"
    elif cs == Name.DeviceGray or cs == "/DeviceGray":
        mode = "L"
    else:
        return None

    try:
        return Image.frombytes(mode, (w, h), data)
    except Exception:
        return None


def _encode_image_to_jpeg_bytes(img: Image.Image) -> bytes:
    buf = io.BytesIO()
    img.save(buf, format="JPEG", quality=95, subsampling=0)
    return buf.getvalue()


def _convert_embedded_images(
    pdf: pikepdf.Pdf,
    transform: ImageCms.ImageCmsTransform,
    warn_threshold: float,
) -> list[str]:
    """Iterate all image XObjects in the PDF, convert RGB→CMYK in-place."""
    warnings: list[str] = []

    for page in pdf.pages:
        resources = page.get("/Resources")
        if resources is None:
            continue
        xobjects = resources.get("/XObject")
        if xobjects is None:
            continue

        for name, xobj in xobjects.items():
            if xobj.get("/Subtype") != Name.Image:
                continue
            cs = xobj.get("/ColorSpace")
            if cs not in (Name.DeviceRGB, "/DeviceRGB"):
                continue

            img = _decode_image_stream(xobj)
            if img is None:
                warnings.append(f"Skipped image '{name}': could not decode stream")
                continue

            # Sample center pixel for delta-E check
            cx, cy = img.width // 2, img.height // 2
            sample_rgb = img.getpixel((cx, cy))
            if isinstance(sample_rgb, int):
                sample_rgb = (sample_rgb, sample_rgb, sample_rgb)
            r, g, b = sample_rgb[0] / 255, sample_rgb[1] / 255, sample_rgb[2] / 255

            # Convert
            img_cmyk = ImageCms.applyTransform(img.convert("RGB"), transform)

            # Delta-E check on center pixel
            sc, sm, sy, sk = img_cmyk.getpixel((cx, cy))
            dE = _delta_e_rgb_vs_cmyk(r, g, b, sc / 255, sm / 255, sy / 255, sk / 255)
            if dE > warn_threshold:
                warnings.append(
                    f"Image '{name}' center pixel ΔE={dE:.1f} (RGB≈{int(r*255)},{int(g*255)},{int(b*255)})"
                )

            jpeg_bytes = _encode_image_to_jpeg_bytes(img_cmyk)

            # Rebuild stream dict
            xobj.stream_dict["/ColorSpace"] = Name.DeviceCMYK
            xobj.stream_dict["/Filter"] = Name.DCTDecode
            xobj.stream_dict["/Width"] = pikepdf.Decimal(str(img_cmyk.width))
            xobj.stream_dict["/Height"] = pikepdf.Decimal(str(img_cmyk.height))
            xobj.stream_dict["/BitsPerComponent"] = pikepdf.Decimal("8")
            xobj.write(jpeg_bytes, filter=Name.DCTDecode)

    return warnings


# ---------------------------------------------------------------------------
# Document-level color space metadata
# ---------------------------------------------------------------------------

def _patch_document_colorspace(pdf: pikepdf.Pdf) -> None:
    """
    Update OutputIntents and ViewerPreferences to reflect CMYK.
    Also update /ColorSpace entries in page resources from DeviceRGB to DeviceCMYK.
    """
    root = pdf.Root

    # Remove sRGB OutputIntent entries (Illustrator may embed one)
    if "/OutputIntents" in root:
        del root["/OutputIntents"]

    # Patch page-level /ColorSpace resources
    for page in pdf.pages:
        resources = page.get("/Resources")
        if resources is None:
            continue
        cs_dict = resources.get("/ColorSpace")
        if cs_dict is None:
            continue
        for cs_name, cs_val in list(cs_dict.items()):
            if isinstance(cs_val, pikepdf.Array) and len(cs_val) > 0:
                if cs_val[0] in (Name.CalRGB, "/CalRGB", Name.ICCBased, "/ICCBased"):
                    # Replace with DeviceCMYK reference
                    cs_dict[cs_name] = Name.DeviceCMYK


# ---------------------------------------------------------------------------
# Already-CMYK check
# ---------------------------------------------------------------------------

def _is_already_cmyk(pdf: pikepdf.Pdf) -> bool:
    """
    Heuristic: check if the document already uses CMYK by inspecting
    page content stream operators and image color spaces.
    Returns True only if NO DeviceRGB references are found.
    """
    has_rgb = False
    for page in pdf.pages:
        # Check image XObjects
        resources = page.get("/Resources")
        if resources:
            xobjects = resources.get("/XObject")
            if xobjects:
                for _, xobj in xobjects.items():
                    cs = xobj.get("/ColorSpace")
                    if cs in (Name.DeviceRGB, "/DeviceRGB"):
                        has_rgb = True
                        break
        if has_rgb:
            break

        # Check content stream for 'rg' / 'RG' operators
        try:
            content = page.obj.get("/Contents")
            if content is not None:
                raw = content.read_bytes() if hasattr(content, "read_bytes") else b""
                if b" rg" in raw or b"\nrg" in raw or b" RG" in raw or b"\nRG" in raw:
                    has_rgb = True
        except Exception:
            pass

    return not has_rgb


# ---------------------------------------------------------------------------
# Content stream processing
# ---------------------------------------------------------------------------

def _process_content_streams(
    pdf: pikepdf.Pdf,
    transform: ImageCms.ImageCmsTransform,
    warn_threshold: float,
    gray_threshold: int,
) -> list[str]:
    warnings: list[str] = []
    for i, page in enumerate(pdf.pages):
        contents = page.get("/Contents")
        if contents is None:
            continue
        try:
            if isinstance(contents, pikepdf.Array):
                streams = list(contents)
            else:
                streams = [contents]

            for stream_obj in streams:
                raw = stream_obj.read_bytes()
                new_raw, ws = _replace_cs_in_stream(raw, transform, warn_threshold, gray_threshold)
                for w in ws:
                    warnings.append(f"Page {i + 1}: {w}")
                stream_obj.write(new_raw)
        except Exception as exc:
            warnings.append(f"Page {i + 1}: content stream processing skipped ({exc})")
    return warnings


# ---------------------------------------------------------------------------
# Main conversion
# ---------------------------------------------------------------------------

def convert_ai_rgb_to_cmyk(
    input_path: Path,
    output_path: Path,
    warn_threshold: float = DELTA_E_WARN_THRESHOLD_DEFAULT,
    gray_threshold: int = GRAY_THRESHOLD_DEFAULT,
) -> tuple[bool, int]:
    """Convert a single .ai file RGB→CMYK.

    Returns:
        (skipped, warning_count) — skipped=True if file was already CMYK.
    """
    if not input_path.exists():
        raise FileNotFoundError(f"Input file not found: {input_path}")

    print(f"Opening: {input_path}")
    try:
        pdf = pikepdf.open(str(input_path))
    except pikepdf.PdfError as exc:
        raise ValueError(
            f"Cannot open as PDF-compatible file (not PDF-compatible .ai?): {exc}"
        ) from exc

    if _is_already_cmyk(pdf):
        print("File appears to already be in CMYK. No conversion needed.")
        pdf.close()
        return True, 0

    print("Loading ICC profiles...")
    cmyk_profile = _load_cmyk_profile()
    transform = _build_rgb_to_cmyk_transform(cmyk_profile)

    all_warnings: list[str] = []

    print("Converting embedded raster images...")
    img_warnings = _convert_embedded_images(pdf, transform, warn_threshold)
    all_warnings.extend(img_warnings)

    print("Converting vector color operators in content streams...")
    cs_warnings = _process_content_streams(pdf, transform, warn_threshold, gray_threshold)
    all_warnings.extend(cs_warnings)

    print("Patching document color space metadata...")
    _patch_document_colorspace(pdf)

    print(f"Saving: {output_path}")
    pdf.save(str(output_path))
    pdf.close()

    if all_warnings:
        print(f"\n⚠️  {len(all_warnings)} warning(s):")
        for w in all_warnings:
            print(f"  • {w}")
    else:
        print("\n✓ Conversion complete, no significant color shifts detected.")

    return False, len(all_warnings)


# ---------------------------------------------------------------------------
# CLI helpers
# ---------------------------------------------------------------------------

def _resolve_output_path(input_path: Path, output_dir: Path) -> Path:
    """Derive output path by appending _cmyk before the extension."""
    return output_dir / f"{input_path.stem}_cmyk{input_path.suffix or '.ai'}"


def _expand_inputs(patterns: list[str]) -> list[Path]:
    """Expand shell-style glob patterns; non-glob strings treated as literal paths."""
    result: list[Path] = []
    for pattern in patterns:
        if any(c in pattern for c in ("*", "?", "[")):
            matched = sorted(_glob.glob(pattern))
            result.extend(Path(p) for p in matched)
        else:
            result.append(Path(pattern))
    return result


def _build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(
        description=(
            "Convert Illustrator (.ai) file color mode from RGB to CMYK.\n\n"
            "Single file:  ai_rgb_to_cmyk.py input.ai output.ai\n"
            "Multi-file:   ai_rgb_to_cmyk.py *.ai --output-dir ./out/"
        ),
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    parser.add_argument(
        "inputs",
        nargs="+",
        type=str,
        metavar="INPUT",
        help=(
            "Input .ai file(s) or glob pattern(s). "
            "For single-file mode without --output-dir, provide exactly two positional "
            "arguments: INPUT OUTPUT."
        ),
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=None,
        metavar="DIR",
        help=(
            "Output directory for multi-file mode. "
            "Each output file is named <stem>_cmyk<ext>. "
            "Created automatically if it does not exist."
        ),
    )
    parser.add_argument(
        "--delta-e-threshold",
        type=float,
        default=DELTA_E_WARN_THRESHOLD_DEFAULT,
        metavar="N",
        help=f"ΔE threshold for color shift warnings (default: {DELTA_E_WARN_THRESHOLD_DEFAULT})",
    )
    parser.add_argument(
        "--gray-threshold",
        type=int,
        default=GRAY_THRESHOLD_DEFAULT,
        metavar="N",
        help=(
            f"Gray detection threshold 0-255: if max(R,G,B)-min(R,G,B) <= N, "
            f"treat as gray and convert to K-only (default: {GRAY_THRESHOLD_DEFAULT})"
        ),
    )
    return parser


def main() -> None:
    parser = _build_parser()
    args = parser.parse_args()

    output_dir: Path | None = args.output_dir

    # --- Resolve (input_path, output_path) pairs ---
    if output_dir is None:
        # Single-file mode: exactly two positional arguments required.
        if len(args.inputs) == 1:
            print(
                "Error: specify an output file path as a second argument, "
                "or use --output-dir for multi-file mode.",
                file=sys.stderr,
            )
            sys.exit(1)
        if len(args.inputs) > 2:
            print(
                "Error: multiple input files require --output-dir.",
                file=sys.stderr,
            )
            sys.exit(1)
        # Exactly 2 positionals: treat as input + output
        file_pairs = [(Path(args.inputs[0]), Path(args.inputs[1]))]
    else:
        # Multi-file mode: expand all patterns, derive output paths.
        output_dir.mkdir(parents=True, exist_ok=True)
        input_paths = _expand_inputs(args.inputs)
        if not input_paths:
            print("Error: no input files matched the given pattern(s).", file=sys.stderr)
            sys.exit(1)
        file_pairs = [(p, _resolve_output_path(p, output_dir)) for p in input_paths]

    # --- Process each file ---
    success_count = 0
    skip_count = 0
    total_warnings = 0
    error_count = 0

    separator = "=" * 60
    for input_path, output_path in file_pairs:
        if len(file_pairs) > 1:
            print(f"\n{separator}")
            print(f"Processing: {input_path}  →  {output_path}")
        try:
            skipped, warning_count = convert_ai_rgb_to_cmyk(
                input_path, output_path, args.delta_e_threshold, args.gray_threshold
            )
            if skipped:
                skip_count += 1
            else:
                success_count += 1
                total_warnings += warning_count
        except FileNotFoundError as exc:
            print(f"  Error: {exc}", file=sys.stderr)
            error_count += 1
        except ValueError as exc:
            print(f"  Error: {exc}", file=sys.stderr)
            error_count += 1
        except RuntimeError as exc:
            print(f"  Error: {exc}", file=sys.stderr)
            error_count += 1
        except Exception as exc:  # noqa: BLE001
            print(f"  Unexpected error: {exc}", file=sys.stderr)
            error_count += 1

    # --- Summary ---
    total = len(file_pairs)
    print(f"\n{separator}")
    print(f"Summary: {total} file(s) processed")
    print(f"  ✓ Success : {success_count}")
    print(f"  ⤼ Skipped : {skip_count}")
    print(f"  ⚠  Warnings: {total_warnings}")
    print(f"  ✗ Errors  : {error_count}")

    if error_count > 0:
        sys.exit(1)


if __name__ == "__main__":
    main()
