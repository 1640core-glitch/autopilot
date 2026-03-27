import pptxgen from 'pptxgenjs';

interface RGBColor { r: number; g: number; b: number; a: number; }

type TextAlign = 'left' | 'center' | 'right' | 'justify';

interface TextSegment {
  text: string;
  fontSize: number;
  fontFamily: string;
  bold: boolean;
  italic: boolean;
  color: RGBColor;
  lineHeight: number | null;
  letterSpacing: number;
}

interface TextElement {
  type: 'text';
  x: number; y: number; w: number; h: number;
  characters: string;
  fontSize: number;
  fontFamily: string;
  bold: boolean;
  italic: boolean;
  color: RGBColor;
  align: TextAlign;
  lineHeight: number | null;
  letterSpacing: number;
  segments: TextSegment[];
  opacity: number;
  textAutoResize: 'NONE' | 'HEIGHT' | 'WIDTH_AND_HEIGHT' | 'TRUNCATE';
  textAlignVertical: 'TOP' | 'CENTER' | 'BOTTOM';
}

interface ShapeElement {
  type: 'rect' | 'ellipse';
  x: number; y: number; w: number; h: number;
  fill: RGBColor | null;
  stroke: RGBColor | null;
  strokeWidth: number;
  cornerRadius: number;
  opacity: number;
}

interface ImageElement {
  type: 'image';
  x: number; y: number; w: number; h: number;
  data: number[];
  opacity: number;
}

interface LineElement {
  type: 'line';
  x: number; y: number; w: number; h: number;
  stroke: RGBColor | null;
  strokeWidth: number;
  opacity: number;
  beginArrowType: string;
  endArrowType: string;
  flipH: boolean;
  flipV: boolean;
}

type SlideElement = TextElement | ShapeElement | ImageElement | LineElement;

interface SlideData {
  name: string;
  width: number;
  height: number;
  background: RGBColor | null;
  backgroundImage: number[] | null;
  elements: SlideElement[];
}

const selectionInfoEl = document.getElementById('selection-info') as HTMLElement;
const exportBtn = document.getElementById('export-btn') as HTMLButtonElement;
const statusEl = document.getElementById('status') as HTMLElement;
const progressBar = document.getElementById('progress-bar') as HTMLElement;

function rgbToHex(c: RGBColor): string {
  const clamp = (v: number) => Math.min(Math.max(v, 0), 1);
  const toHex = (v: number) => Math.round(clamp(v) * 255).toString(16).padStart(2, '0');
  return toHex(c.r) + toHex(c.g) + toHex(c.b);
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 8192;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...Array.from(chunk));
  }
  return btoa(binary);
}

// Font size conversion: Figma px -> PPTX points
// pptxgenjs fontSize is in points (1pt = 1/72 inch).
// Coordinates are scaled by: scale = SLIDE_W / frameWidth (inches per px)
// Font size must be scaled identically: fontSizePt = figmaFontSizePx * scale * 72
// This is computed per-slide since frameWidth varies.

// Google Slides safe fonts (commonly available)
const GOOGLE_SLIDES_SAFE_FONTS = new Set([
  'Arial', 'Helvetica', 'Times New Roman', 'Georgia', 'Verdana', 'Courier New',
  'Trebuchet MS', 'Comic Sans MS', 'Impact', 'Lucida Console', 'Tahoma',
  'Palatino Linotype', 'Book Antiqua', 'Garamond',
  // Google Fonts commonly available
  'Roboto', 'Open Sans', 'Lato', 'Montserrat', 'Oswald', 'Raleway',
  'Poppins', 'Noto Sans', 'Noto Sans JP', 'Noto Serif', 'Noto Serif JP',
  'Source Sans Pro', 'PT Sans', 'PT Serif', 'Ubuntu', 'Playfair Display',
  'Merriweather', 'Nunito', 'Rubik', 'Work Sans', 'Inter', 'DM Sans',
  'Orbitron', 'Bebas Neue',
  // Japanese fonts
  'M PLUS 1p', 'M PLUS Rounded 1c', 'Kosugi', 'Kosugi Maru',
  'Sawarabi Gothic', 'Sawarabi Mincho', 'Shippori Mincho',
  'Zen Kaku Gothic New', 'Zen Maru Gothic', 'BIZ UDPGothic', 'BIZ UDGothic',
  'BIZ UDPMincho', 'BIZ UDMincho',
]);

// Fallback font for alphanumeric text when original font is unavailable
const ALPHA_NUM_FALLBACK_FONT = 'Orbitron';
// Fallback for Japanese text
const JP_FALLBACK_FONT = 'Noto Sans JP';

function isAlphaNumeric(text: string): boolean {
  return /^[\x00-\x7F]*$/.test(text);
}

function resolveFontFamily(fontFamily: string, text: string): string {
  if (GOOGLE_SLIDES_SAFE_FONTS.has(fontFamily)) return fontFamily;
  // Unknown font: fallback based on content
  if (isAlphaNumeric(text)) return ALPHA_NUM_FALLBACK_FONT;
  return JP_FALLBACK_FONT;
}

async function generatePptx(slides: SlideData[]): Promise<void> {
  const pptx = new pptxgen();

  // Use standard 10-inch wide slide (Google Slides / PowerPoint default)
  const SLIDE_W = 10;

  if (slides.length > 0) {
    const first = slides[0];
    const slideH = SLIDE_W * (first.height / first.width);
    pptx.defineLayout({ name: 'CUSTOM', width: SLIDE_W, height: slideH });
    pptx.layout = 'CUSTOM';
  }

  for (const slideData of slides) {
    const scale = SLIDE_W / slideData.width; // inches per figma px
    const ptScale = scale * 72; // convert figma px to PPTX points (1 inch = 72pt)
    const slide = pptx.addSlide();

    // Background
    if (slideData.backgroundImage) {
      // Full-frame background image (for gradient/image backgrounds)
      const bytes = new Uint8Array(slideData.backgroundImage);
      const base64 = uint8ArrayToBase64(bytes);
      slide.background = { data: `data:image/png;base64,${base64}` } as any;
    } else if (slideData.background) {
      slide.background = { color: rgbToHex(slideData.background) };
    }

    for (const el of slideData.elements) {
      const x = el.x * scale;
      const y = el.y * scale;
      const w = Math.max(el.w * scale, 0.01);
      const h = Math.max(el.h * scale, 0.01);

      if (el.type === 'text') {
        // Line spacing: derive absolute pt value from Figma's explicit lineHeight,
        // or fall back to the bounding-box height divided by the number of hard-newline
        // lines.  Providing an explicit value avoids PPTX default single-spacing, which
        // uses font-specific metrics that differ from Figma's.
        const newlineCount = Math.max(1, (el.characters || '').split('\n').length);
        const lineHeightPx = el.lineHeight ?? (el.h / newlineCount);
        const lineSpacingPt = Math.round(lineHeightPx * ptScale * 10) / 10;

        // Vertical alignment: respect Figma's textAlignVertical setting.
        const valign: 'top' | 'middle' | 'bottom' =
          el.textAlignVertical === 'CENTER' ? 'middle'
          : el.textAlignVertical === 'BOTTOM' ? 'bottom'
          : 'top';

        // Build text runs from segments for rich text support
        const hasMultipleStyles = el.segments && el.segments.length > 1;

        // Figma visual line count: compare bounding box height to line height.
        // If Figma rendered N lines, PPTX should render the same N lines, not more.
        // PPTX font metrics render CJK/Latin text slightly wider, causing extra wrapping.
        // Fix: calculate Figma's visual line count and compare to hard newline count.
        // If they match (no soft wrapping in Figma), set wrap:false to prevent PPTX
        // from introducing soft wraps due to wider font metrics.
        const estimatedLineHeightPx = el.lineHeight ?? el.fontSize * 1.4;
        const figmaVisualLines = Math.max(1, Math.round(el.h / estimatedLineHeightPx));
        const hardNewlines = ((el.characters || '').match(/\n/g) || []).length;
        const hardLineCount = hardNewlines + 1;
        // If Figma's visual line count matches the hard line count,
        // there's no soft wrapping in Figma → disable wrap to prevent PPTX from adding any.
        // Also disable wrap for WIDTH_AND_HEIGHT auto-resize (Figma auto-sizes to content).
        const noSoftWrapInFigma =
          el.textAutoResize === 'WIDTH_AND_HEIGHT' ||
          figmaVisualLines <= hardLineCount;

        // Use spAutoFit (fit:'resize') so PPTX auto-expands the text box height to fit
        // all rendered content.  PPTX font metrics (ascender/descender/line gap) differ
        // from Figma's, causing the text to require slightly more vertical space than the
        // Figma bounding box.  spAutoFit lets PPTX determine the exact required height
        // using its own metrics, preventing the last line from being clipped.
        // x, y, w and font size are unchanged; only h may grow to accommodate overflow.
        const textOpts: any = {
          x, y, w, h,
          fit: 'resize',
          align: el.align as any,
          valign,
          wrap: !noSoftWrapInFigma,
          lineSpacing: lineSpacingPt,
          paraSpaceBefore: 0,
          paraSpaceAfter: 0,
          margin: [0, 0, 0, 0],
        };

        if (hasMultipleStyles && el.segments) {
          const textRuns: any[] = el.segments.map(seg => ({
            text: seg.text,
            options: {
              fontSize: Math.round(seg.fontSize * ptScale * 10) / 10,
              fontFace: resolveFontFamily(seg.fontFamily, seg.text),
              bold: seg.bold,
              italic: seg.italic,
              color: rgbToHex(seg.color),
              charSpacing: seg.letterSpacing > 0 ? Math.round(seg.letterSpacing * ptScale * 100) / 100 : undefined,
              transparency: Math.round((1 - el.opacity) * 100) || undefined,
            },
          }));

          slide.addText(textRuns, textOpts);
        } else {
          const fontSizePt = Math.round(el.fontSize * ptScale * 10) / 10;
          slide.addText(el.characters || ' ', {
            ...textOpts,
            fontSize: fontSizePt,
            fontFace: resolveFontFamily(el.fontFamily, el.characters),
            bold: el.bold,
            italic: el.italic,
            color: rgbToHex(el.color),
            charSpacing: el.letterSpacing > 0 ? Math.round(el.letterSpacing * ptScale * 100) / 100 : undefined,
            transparency: Math.round((1 - el.opacity) * 100) || undefined,
          });
        }
      } else if (el.type === 'rect' || el.type === 'ellipse') {
        const shapeType = el.type === 'ellipse'
          ? 'ellipse'
          : (el.cornerRadius > 0 ? 'roundRect' : 'rect');
        const shapeOpts: any = {
          x, y, w, h,
          fill: el.fill ? { color: rgbToHex(el.fill), transparency: Math.round((1 - el.fill.a) * 100) || undefined } : { type: 'none' },
          line: el.stroke
            ? { color: rgbToHex(el.stroke), width: Math.max(Math.round(el.strokeWidth * ptScale), 1), transparency: Math.round((1 - el.stroke.a) * 100) || undefined }
            : { type: 'none' },
        };
        if (el.opacity < 1) {
          // Apply node-level opacity via fill transparency
          if (shapeOpts.fill && shapeOpts.fill.color) {
            const fillTrans = shapeOpts.fill.transparency || 0;
            shapeOpts.fill.transparency = Math.min(100, fillTrans + Math.round((1 - el.opacity) * 100));
          }
        }
        if (el.type === 'rect' && el.cornerRadius > 0) {
          shapeOpts.rectRadius = el.cornerRadius * scale;
        }
        slide.addShape(shapeType as any, shapeOpts);
      } else if (el.type === 'image') {
        const bytes = new Uint8Array(el.data);
        const base64 = uint8ArrayToBase64(bytes);
        slide.addImage({
          data: `data:image/png;base64,${base64}`,
          x, y, w, h,
          transparency: el.opacity < 1 ? Math.round((1 - el.opacity) * 100) : undefined,
        } as any);
      } else if (el.type === 'line') {
        const lineEl = el as LineElement;
        const lx = lineEl.x * scale;
        const ly = lineEl.y * scale;
        const lw = Math.max(lineEl.w * scale, 0);
        const lh = Math.max(lineEl.h * scale, 0);
        const strokeColor = lineEl.stroke ? rgbToHex(lineEl.stroke) : '000000';
        const strokeWidthPt = Math.max(Math.round(lineEl.strokeWidth * ptScale), 1);
        slide.addShape('line' as any, {
          x: lx, y: ly, w: lw, h: lh,
          line: {
            color: strokeColor,
            width: strokeWidthPt,
            beginArrowType: lineEl.beginArrowType as any,
            endArrowType: lineEl.endArrowType as any,
          },
          flipH: lineEl.flipH || undefined,
          flipV: lineEl.flipV || undefined,
          transparency: lineEl.opacity < 1 ? Math.round((1 - lineEl.opacity) * 100) : undefined,
        } as any);
      }
    }
  }

  const fileName = slides.length === 1 ? slides[0].name + '.pptx' : 'slides.pptx';
  await pptx.writeFile({ fileName });
}

window.addEventListener('message', async (event: MessageEvent) => {
  const msg = event.data.pluginMessage;
  if (!msg) return;

  switch (msg.type) {
    case 'selection': {
      const count = msg.count as number;
      const names = msg.names as string[];
      selectionInfoEl.textContent = count === 1 ? names[0] : `${count}個のフレームを選択中`;
      selectionInfoEl.style.color = '#ffffff';
      exportBtn.disabled = false;
      break;
    }
    case 'no-selection':
      selectionInfoEl.textContent = 'フレームを選択してください';
      selectionInfoEl.style.color = '#888888';
      exportBtn.disabled = true;
      break;
    case 'progress':
      statusEl.textContent = msg.message;
      break;
    case 'export-data': {
      const slides = msg.slides as SlideData[];
      statusEl.textContent = 'PPTX生成中...';
      try {
        await generatePptx(slides);
        statusEl.textContent = `${slides.length}スライドをエクスポート完了`;
        statusEl.style.color = '#80ff80';
      } catch (e) {
        statusEl.textContent = e instanceof Error ? e.message : String(e);
        statusEl.style.color = '#ff8080';
      }
      exportBtn.disabled = false;
      progressBar.style.display = 'none';
      break;
    }
    case 'error':
      statusEl.textContent = msg.message;
      statusEl.style.color = '#ff8080';
      exportBtn.disabled = false;
      progressBar.style.display = 'none';
      break;
  }
});

exportBtn.addEventListener('click', () => {
  exportBtn.disabled = true;
  statusEl.textContent = '処理中...';
  statusEl.style.color = '#aaaaaa';
  progressBar.style.display = 'block';
  parent.postMessage({ pluginMessage: { type: 'start-export' } }, '*');
});
