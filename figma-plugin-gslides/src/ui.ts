import pptxgen from 'pptxgenjs';

interface RGBColor { r: number; g: number; b: number; a: number; }

interface ShadowInfo {
  color: RGBColor;
  offsetX: number;
  offsetY: number;
  blur: number;
  spread: number;
}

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
  shadow?: ShadowInfo | null;
}

interface ShapeElement {
  type: 'rect' | 'ellipse';
  x: number; y: number; w: number; h: number;
  fill: RGBColor | null;
  stroke: RGBColor | null;
  strokeWidth: number;
  cornerRadius: number;
  opacity: number;
  shadow?: ShadowInfo | null;
}

interface ImageElement {
  type: 'image';
  x: number; y: number; w: number; h: number;
  data: Uint8Array;
  hash: number;
  opacity: number;
  shadow?: ShadowInfo | null;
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
  lineDash?: string;
  shadow?: ShadowInfo | null;
}

type SlideElement = TextElement | ShapeElement | ImageElement | LineElement;

interface SlideData {
  name: string;
  width: number;
  height: number;
  background: RGBColor | null;
  backgroundImage: Uint8Array | null;
  backgroundImageHash: number | null;
  elements: SlideElement[];
}

const selectionInfoEl = document.getElementById('selection-info') as HTMLElement;
const exportBtn = document.getElementById('export-btn') as HTMLButtonElement;
const statusEl = document.getElementById('status') as HTMLElement;
const progressBar = document.getElementById('progress-bar') as HTMLElement;
const progressBarFill = document.getElementById('progress-bar-fill') as HTMLElement;
const errorActions = document.getElementById('error-actions') as HTMLElement;
const retryBtn = document.getElementById('retry-btn') as HTMLButtonElement;
const copyErrorBtn = document.getElementById('copy-error-btn') as HTMLButtonElement;

let lastErrorMessage = '';

function showErrorActions(message: string): void {
  lastErrorMessage = message;
  errorActions.classList.add('visible');
}

function hideErrorActions(): void {
  lastErrorMessage = '';
  errorActions.classList.remove('visible');
}

function reportError(message: string): void {
  statusEl.textContent = message;
  statusEl.style.color = '#ff8080';
  streamPptx = null;
  exportBtn.disabled = false;
  progressBar.style.display = 'none';
  progressBarFill.style.width = '0%';
  showErrorActions(message);
}

function startExport(): void {
  exportBtn.disabled = true;
  statusEl.textContent = '処理中...';
  statusEl.style.color = '#aaaaaa';
  progressBar.style.display = 'block';
  progressBarFill.style.width = '0%';
  hideErrorActions();
  parent.postMessage({ pluginMessage: { type: 'start-export' } }, '*');
}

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
  'Orbitron', 'Zen Dots', 'Bebas Neue',
  // Japanese fonts
  'M PLUS 1p', 'M PLUS Rounded 1c', 'Kosugi', 'Kosugi Maru',
  'Sawarabi Gothic', 'Sawarabi Mincho', 'Shippori Mincho',
  'Zen Kaku Gothic New', 'Zen Maru Gothic', 'BIZ UDPGothic', 'BIZ UDGothic',
  'BIZ UDPMincho', 'BIZ UDMincho',
]);

// Fallback font for alphanumeric text when original font is unavailable
const ALPHA_NUM_FALLBACK_FONT = 'Zen Dots';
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

function calcParaLineSpacingPt(segs: TextSegment[], ptScale: number): number {
  let maxLhPx = 0;
  for (const seg of segs) {
    const lhPx = seg.lineHeight ?? (seg.fontSize * 1.2);
    if (lhPx > maxLhPx) maxLhPx = lhPx;
  }
  return Math.round(maxLhPx * ptScale * 0.95 * 10) / 10;
}

function buildShadowOpt(shadow: ShadowInfo, scale: number): any {
  // OOXML dir: clockwise from East (right). atan2 gives math angle (CCW from East).
  // Convert: negate to make clockwise, then normalize to 0-359.
  const rawAngle = Math.atan2(shadow.offsetY, shadow.offsetX) * (180 / Math.PI);
  const angle = ((rawAngle % 360) + 360) % 360;
  const distance = Math.sqrt(shadow.offsetX * shadow.offsetX + shadow.offsetY * shadow.offsetY) * scale * 72;
  const blur = shadow.blur * scale * 72;
  return {
    type: 'outer',
    color: rgbToHex(shadow.color),
    blur: Math.round(blur * 10) / 10,
    offset: Math.round(distance * 10) / 10,
    angle: Math.round(angle),
    opacity: Math.min(1, Math.max(0, shadow.color.a)),
  };
}

const MASTER_TITLE = 'COMMON_MASTER';

interface OverrideBackground { color: RGBColor | null; image: Uint8Array | null; imageHash: number | null; }

interface MasterInfo {
  background: RGBColor | null;
  backgroundImage: Uint8Array | null;
  backgroundImageHash: number | null;
  masterElements: SlideElement[];
  slideOverrideBackground: Array<OverrideBackground | null>;
}

function elementToMasterObject(el: SlideElement, scale: number): object | null {
  if (el.type === 'ellipse') return null;
  if (el.type === 'image') {
    return {
      image: {
        data: `data:image/png;base64,${uint8ArrayToBase64(el.data)}`,
        x: el.x * scale,
        y: el.y * scale,
        w: el.w * scale,
        h: el.h * scale,
      },
    };
  }
  if (el.type === 'rect') {
    return {
      rect: {
        x: el.x * scale,
        y: el.y * scale,
        w: el.w * scale,
        h: el.h * scale,
        fill: el.fill
          ? { color: rgbToHex(el.fill), transparency: Math.round((1 - el.fill.a) * 100) || undefined }
          : { type: 'none' },
        line: el.stroke
          ? { color: rgbToHex(el.stroke), width: Math.max(Math.round(el.strokeWidth * scale * 72), 1) }
          : { type: 'none' },
      },
    };
  }
  if (el.type === 'line') {
    return {
      line: {
        x: el.x * scale,
        y: el.y * scale,
        w: el.w * scale,
        h: el.h * scale,
        line: {
          color: el.stroke ? rgbToHex(el.stroke) : '000000',
          width: Math.max(Math.round(el.strokeWidth * scale * 72), 1),
          beginArrowType: el.beginArrowType,
          endArrowType: el.endArrowType,
          dashType: el.lineDash as any,
        },
      },
    };
  }
  if (el.type === 'text') {
    if (el.segments.length > 1) return null;
    return {
      text: {
        text: el.characters,
        options: {
          x: el.x * scale,
          y: el.y * scale,
          w: el.w * scale,
          h: el.h * scale,
          fontSize: Math.round(el.fontSize * scale * 72 * 10) / 10,
          fontFace: resolveFontFamily(el.fontFamily, el.characters),
          bold: el.bold,
          italic: el.italic,
          color: rgbToHex(el.color),
          align: el.align,
        },
      },
    };
  }
  return null;
}

// Streaming pptxgen state — populated on export-start, mutated per export-slide,
// finalized on export-done. No pendingSlides accumulation.
let streamPptx: pptxgen | null = null;
let streamSlideW = 10;
let streamFileName = 'slides.pptx';
let streamProcessed = 0;
let streamTotal = 0;

function initStreamPptx(firstWidth: number, firstHeight: number, firstName: string,
                        totalSlides: number, masterInfo: MasterInfo | null): void {
  const pptx = new pptxgen();
  const SLIDE_W = 10;
  const slideH = SLIDE_W * (firstHeight / firstWidth);
  pptx.defineLayout({ name: 'CUSTOM', width: SLIDE_W, height: slideH });
  pptx.layout = 'CUSTOM';

  if (masterInfo) {
    const scale = SLIDE_W / firstWidth;
    const masterObjects: any[] = [];
    for (const el of masterInfo.masterElements) {
      const obj = elementToMasterObject(el, scale);
      if (obj) masterObjects.push(obj);
    }
    const masterProps: any = { title: MASTER_TITLE };
    if (masterInfo.backgroundImage) {
      masterProps.background = { data: `data:image/png;base64,${uint8ArrayToBase64(masterInfo.backgroundImage)}` };
    } else if (masterInfo.background) {
      masterProps.background = { color: rgbToHex(masterInfo.background) };
    }
    if (masterObjects.length > 0) masterProps.objects = masterObjects;
    pptx.defineSlideMaster(masterProps);
  }

  streamPptx = pptx;
  streamSlideW = SLIDE_W;
  streamTotal = totalSlides;
  streamProcessed = 0;
  streamFileName = totalSlides === 1 ? firstName + '.pptx' : 'slides.pptx';
}

function renderSlideToPptx(slideData: SlideData, useMaster: boolean,
                           overrideBackground: OverrideBackground | null): void {
  const pptx = streamPptx!;
  const SLIDE_W = streamSlideW;
  {
    const scale = SLIDE_W / slideData.width; // inches per figma px
    const ptScale = scale * 72; // convert figma px to PPTX points (1 inch = 72pt)
    const slide = useMaster ? pptx.addSlide({ masterName: MASTER_TITLE }) : pptx.addSlide();

    // Background
    if (useMaster) {
      if (overrideBackground !== null) {
        if (overrideBackground.image) {
          (slide as any).background = { data: `data:image/png;base64,${uint8ArrayToBase64(overrideBackground.image)}` };
        } else if (overrideBackground.color) {
          (slide as any).background = { color: rgbToHex(overrideBackground.color) };
        }
      }
    } else {
      if (slideData.backgroundImage) {
        // Full-frame background image (for gradient/image backgrounds)
        const base64 = uint8ArrayToBase64(slideData.backgroundImage);
        slide.background = { data: `data:image/png;base64,${base64}` } as any;
      } else if (slideData.background) {
        slide.background = { color: rgbToHex(slideData.background) };
      }
    }

    for (const el of slideData.elements) {
      const x = el.x * scale;
      const y = el.y * scale;
      const w = Math.max(el.w * scale, 0.01);
      const h = Math.max(el.h * scale, 0.01);

      if (el.type === 'text') {
        // Vertical alignment: respect Figma's textAlignVertical setting.
        const valign: 'top' | 'middle' | 'bottom' =
          el.textAlignVertical === 'CENTER' ? 'middle'
          : el.textAlignVertical === 'BOTTOM' ? 'bottom'
          : 'top';

        // Build text runs from segments for rich text support
        const hasMultipleStyles = el.segments && el.segments.length >= 1;

        // Enable word wrap for fixed-width text (NONE/HEIGHT/TRUNCATE).
        // Only disable wrap for WIDTH_AND_HEIGHT where the box grows with content.
        const shouldWrap = el.textAutoResize !== 'WIDTH_AND_HEIGHT';

        // Google Slides enforces minimum internal padding (~0.05" per side)
        // on text boxes even when PPTX specifies zero insets. Compensate by
        // widening the box and shifting x to keep text visually aligned.
        // An additional 3% font-metrics buffer accounts for metric differences
        // between the original font and Noto Sans JP substitution.
        const insetPad = shouldWrap ? 0.1 : 0;
        const fontMetricsBuf = shouldWrap ? w * 0.03 : 0;
        const totalBuf = insetPad + fontMetricsBuf;
        let textX = x;
        let textW = w;
        if (shouldWrap) {
          textW = w + totalBuf;
          // Adjust x based on alignment so visible text position stays correct
          if (el.align === 'center') textX = x - totalBuf / 2;
          else if (el.align === 'right') textX = x - totalBuf;
          // left/justify: keep x as-is, extend rightward
        }

        // Line spacing: always set explicitly to match Figma.
        // Figma AUTO lineHeight ≈ fontSize * 1.2. Use el.fontSize (not max
        // across segments) to avoid inflating spacing for mixed-size text.
        // 0.95 factor compensates for PPTX spcPts/font-metrics interaction
        // that renders wider than Figma, especially for CJK fonts.
        const lineHeightPx = el.lineHeight ?? (el.fontSize * 1.2);
        const lineSpacingPt = Math.round(lineHeightPx * ptScale * 0.95 * 10) / 10;

        const textOpts: any = {
          x: textX, y, w: textW, h,
          autoFit: false,
          align: el.align as any,
          valign,
          wrap: shouldWrap,
          lineSpacing: lineSpacingPt,
          paraSpaceBefore: 0,
          paraSpaceAfter: 0,
          margin: [0, 0, 0, 0],
        };
        if (el.shadow) textOpts.shadow = buildShadowOpt(el.shadow, scale);

        if (hasMultipleStyles && el.segments) {
          // Split each segment at newlines to identify paragraph boundaries.
          // A "piece" is a sub-string of a segment; isBreak=true means a new
          // paragraph starts after this piece.
          const pieces: Array<{ text: string; seg: TextSegment; isBreak: boolean }> = [];
          for (const seg of el.segments) {
            const parts = seg.text.split('\n');
            parts.forEach((part, i) => {
              pieces.push({ text: part, seg, isBreak: i < parts.length - 1 });
            });
          }

          // Group pieces into paragraphs separated by newlines.
          const paragraphs: Array<Array<{ text: string; seg: TextSegment }>> = [];
          let currentPara: Array<{ text: string; seg: TextSegment }> = [];
          for (const piece of pieces) {
            currentPara.push({ text: piece.text, seg: piece.seg });
            if (piece.isBreak) {
              paragraphs.push(currentPara);
              currentPara = [];
            }
          }
          if (currentPara.length > 0) paragraphs.push(currentPara);

          // Build text runs with per-paragraph lineSpacing derived from the
          // maximum font size (or explicit lineHeight) within each paragraph.
          const textRuns: any[] = [];
          const lastParaIdx = paragraphs.length - 1;
          for (let pi = 0; pi < paragraphs.length; pi++) {
            const para = paragraphs[pi];
            const paraLineSpacingPt = calcParaLineSpacingPt(para.map(p => p.seg), ptScale);
            const lastRunIdx = para.length - 1;
            for (let ri = 0; ri < para.length; ri++) {
              const { text, seg } = para[ri];
              textRuns.push({
                text,
                options: {
                  fontSize: Math.round(seg.fontSize * ptScale * 10) / 10,
                  fontFace: resolveFontFamily(seg.fontFamily, seg.text),
                  bold: seg.bold,
                  italic: seg.italic,
                  color: rgbToHex(seg.color),
                  charSpacing: seg.letterSpacing > 0 ? Math.round(seg.letterSpacing * ptScale * 100) / 100 : undefined,
                  transparency: Math.round((1 - el.opacity) * 100) || undefined,
                  lineSpacing: paraLineSpacingPt,
                  breakLine: ri === lastRunIdx && pi !== lastParaIdx,
                },
              });
            }
          }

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
        if (el.shadow) shapeOpts.shadow = buildShadowOpt(el.shadow, scale);
        slide.addShape(shapeType as any, shapeOpts);
      } else if (el.type === 'image') {
        const base64 = uint8ArrayToBase64(el.data);
        const imageOpts: any = {
          data: `data:image/png;base64,${base64}`,
          x, y, w, h,
          transparency: el.opacity < 1 ? Math.round((1 - el.opacity) * 100) : undefined,
        };
        if (el.shadow) imageOpts.shadow = buildShadowOpt(el.shadow, scale);
        slide.addImage(imageOpts as any);
      } else if (el.type === 'line') {
        const lineEl = el as LineElement;
        const lx = lineEl.x * scale;
        const ly = lineEl.y * scale;
        const lw = Math.max(lineEl.w * scale, 0);
        const lh = Math.max(lineEl.h * scale, 0);
        const strokeColor = lineEl.stroke ? rgbToHex(lineEl.stroke) : '000000';
        const strokeWidthPt = Math.max(Math.round(lineEl.strokeWidth * ptScale), 1);
        const lineProps: any = {
          color: strokeColor,
          width: strokeWidthPt,
          beginArrowType: lineEl.beginArrowType as any,
          endArrowType: lineEl.endArrowType as any,
        };
        if (lineEl.lineDash) lineProps.dashType = lineEl.lineDash;
        const lineShapeOpts: any = {
          x: lx, y: ly, w: lw, h: lh,
          line: lineProps,
          flipH: lineEl.flipH || undefined,
          flipV: lineEl.flipV || undefined,
          transparency: lineEl.opacity < 1 ? Math.round((1 - lineEl.opacity) * 100) : undefined,
        };
        if (lineEl.shadow) lineShapeOpts.shadow = buildShadowOpt(lineEl.shadow, scale);
        slide.addShape('line' as any, lineShapeOpts as any);
      }
    }
  }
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
    case 'export-start': {
      try {
        initStreamPptx(
          msg.firstWidth as number,
          msg.firstHeight as number,
          msg.firstName as string,
          msg.totalSlides as number,
          (msg.masterInfo as MasterInfo | null) ?? null,
        );
        statusEl.textContent = `処理中: 0/${msg.totalSlides}`;
      } catch (e) {
        reportError(e instanceof Error ? e.message : String(e));
      }
      break;
    }
    case 'export-slide': {
      if (!streamPptx) break;
      try {
        renderSlideToPptx(
          msg.slide as SlideData,
          msg.useMaster as boolean,
          (msg.overrideBackground as OverrideBackground | null) ?? null,
        );
        streamProcessed++;
        const pct = streamTotal > 0 ? (streamProcessed / streamTotal) * 100 : 0;
        progressBarFill.style.width = pct + '%';
        statusEl.textContent = `処理中: ${streamProcessed}/${streamTotal}`;
      } catch (e) {
        reportError(e instanceof Error ? e.message : String(e));
      }
      break;
    }
    case 'export-done': {
      if (!streamPptx) break;
      statusEl.textContent = 'PPTX書き出し中...';
      try {
        await streamPptx.writeFile({ fileName: streamFileName });
        progressBarFill.style.width = '100%';
        statusEl.textContent = `${streamProcessed}スライドをエクスポート完了`;
        statusEl.style.color = '#80ff80';
        streamPptx = null;
        exportBtn.disabled = false;
        progressBar.style.display = 'none';
      } catch (e) {
        reportError(e instanceof Error ? e.message : String(e));
      }
      break;
    }
    case 'error':
      reportError(msg.message);
      break;
  }
});

exportBtn.addEventListener('click', () => {
  startExport();
});

retryBtn.addEventListener('click', () => {
  startExport();
});

copyErrorBtn.addEventListener('click', async () => {
  if (!lastErrorMessage) return;
  const original = copyErrorBtn.textContent;
  try {
    await navigator.clipboard.writeText(lastErrorMessage);
    copyErrorBtn.textContent = 'コピーしました';
  } catch (e) {
    console.error('Failed to copy error message', e);
    copyErrorBtn.textContent = 'コピー失敗';
  }
  setTimeout(() => { copyErrorBtn.textContent = original; }, 1500);
});
