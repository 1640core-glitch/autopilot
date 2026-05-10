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

interface ShadowInfo {
  color: RGBColor;
  offsetX: number;
  offsetY: number;
  blur: number;
  spread: number;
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

const POSITION_TOLERANCE = 5;

interface MasterInfo {
  background: RGBColor | null;
  backgroundImage: Uint8Array | null;
  backgroundImageHash: number | null;
  masterElements: SlideElement[];
  slideOverrideBackground: Array<{ color: RGBColor | null; image: Uint8Array | null; imageHash: number | null } | null>;
}

// FNV-1a 32-bit hash for Uint8Array (image identity check).
function hashBytes(data: Uint8Array): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < data.length; i++) {
    h ^= data[i];
    h = (h + ((h << 1) + (h << 4) + (h << 7) + (h << 8) + (h << 24))) >>> 0;
  }
  return h >>> 0;
}

function rgbToHex(c: RGBColor): string {
  const clamp = (v: number) => Math.min(Math.max(v, 0), 1);
  const toHex = (v: number) => Math.round(clamp(v) * 255).toString(16).padStart(2, '0');
  return toHex(c.r) + toHex(c.g) + toHex(c.b);
}

function elementsMatch(a: SlideElement, b: SlideElement): boolean {
  if (a.type !== b.type) return false;
  if (Math.abs(a.x - b.x) > POSITION_TOLERANCE) return false;
  if (Math.abs(a.y - b.y) > POSITION_TOLERANCE) return false;
  if (Math.abs(a.w - b.w) > POSITION_TOLERANCE) return false;
  if (Math.abs(a.h - b.h) > POSITION_TOLERANCE) return false;
  if (a.type === 'text' && b.type === 'text') {
    return a.characters === b.characters;
  }
  if ((a.type === 'rect' || a.type === 'ellipse') && (b.type === 'rect' || b.type === 'ellipse')) {
    const fillMatch = (a.fill === null && b.fill === null) ||
      (a.fill !== null && b.fill !== null && rgbToHex(a.fill) === rgbToHex(b.fill));
    const strokeMatch = (a.stroke === null && b.stroke === null) ||
      (a.stroke !== null && b.stroke !== null && rgbToHex(a.stroke) === rgbToHex(b.stroke));
    return fillMatch && strokeMatch;
  }
  if (a.type === 'image' && b.type === 'image') {
    if (a.data.length !== b.data.length) return false;
    return a.hash === b.hash;
  }
  if (a.type === 'line' && b.type === 'line') {
    const strokeMatch = (a.stroke === null && b.stroke === null) ||
      (a.stroke !== null && b.stroke !== null && rgbToHex(a.stroke) === rgbToHex(b.stroke));
    return strokeMatch && Math.abs(a.strokeWidth - b.strokeWidth) <= 0.5;
  }
  return false;
}

function detectCommonMaster(slides: SlideData[]): MasterInfo | null {
  if (slides.length < 2) return null;

  const masterInfo: MasterInfo = {
    background: null,
    backgroundImage: null,
    backgroundImageHash: null,
    masterElements: [],
    slideOverrideBackground: new Array(slides.length).fill(null),
  };

  let bgResolved = false;

  if (slides.every(s => s.background !== null && s.backgroundImage === null)) {
    const firstHex = rgbToHex(slides[0].background!);
    if (slides.every(s => rgbToHex(s.background!) === firstHex)) {
      masterInfo.background = slides[0].background;
      bgResolved = true;
    }
  }

  if (!bgResolved && slides.every(s => s.backgroundImage !== null)) {
    const firstImg = slides[0].backgroundImage!;
    const firstHash = slides[0].backgroundImageHash;
    const allMatch = slides.every(s => {
      const img = s.backgroundImage!;
      return img.length === firstImg.length && s.backgroundImageHash === firstHash;
    });
    if (allMatch) {
      masterInfo.backgroundImage = slides[0].backgroundImage;
      masterInfo.backgroundImageHash = slides[0].backgroundImageHash;
      bgResolved = true;
    }
  }

  if (!bgResolved) {
    const bgKey = (s: SlideData): string => {
      if (s.backgroundImage) return `img:${s.backgroundImage.length}:${s.backgroundImageHash}`;
      if (s.background) return `color:${rgbToHex(s.background)}`;
      return 'none';
    };
    const freq = new Map<string, number>();
    for (const s of slides) {
      const k = bgKey(s);
      freq.set(k, (freq.get(k) ?? 0) + 1);
    }
    let majorityKey = '';
    let majorityCount = 0;
    for (const [k, c] of freq) {
      if (c > majorityCount) { majorityKey = k; majorityCount = c; }
    }
    if (majorityCount > slides.length / 2) {
      const majoritySlide = slides.find(s => bgKey(s) === majorityKey)!;
      if (majoritySlide.backgroundImage) {
        masterInfo.backgroundImage = majoritySlide.backgroundImage;
        masterInfo.backgroundImageHash = majoritySlide.backgroundImageHash;
      } else if (majoritySlide.background) {
        masterInfo.background = majoritySlide.background;
      }
      for (let i = 0; i < slides.length; i++) {
        if (bgKey(slides[i]) !== majorityKey) {
          masterInfo.slideOverrideBackground[i] = {
            color: slides[i].background,
            image: slides[i].backgroundImage,
            imageHash: slides[i].backgroundImageHash,
          };
        }
      }
    } else {
      for (let i = 0; i < slides.length; i++) {
        if (slides[i].background !== null || slides[i].backgroundImage !== null) {
          masterInfo.slideOverrideBackground[i] = {
            color: slides[i].background,
            image: slides[i].backgroundImage,
            imageHash: slides[i].backgroundImageHash,
          };
        }
      }
    }
  }

  for (const el of slides[0].elements) {
    if (el.type === 'ellipse') continue;
    if (el.type === 'text' && el.segments.length > 1) continue;
    const presentInAll = slides.slice(1).every(s => s.elements.some(e => elementsMatch(el, e)));
    if (presentInAll) masterInfo.masterElements.push(el);
  }

  if (masterInfo.background === null && masterInfo.backgroundImage === null && masterInfo.masterElements.length === 0) {
    return null;
  }
  return masterInfo;
}

figma.showUI(__html__, { width: 360, height: 480, title: 'Export to Google Slides' });

// Yield to event loop to prevent sandbox timeout on heavy processing
function yieldToMain(): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, 0));
}

let yieldCounter = 0;
async function maybeYield(): Promise<void> {
  yieldCounter++;
  if (yieldCounter % 20 === 0) {
    await yieldToMain();
  }
}

function getSelectedFrames(): FrameNode[] {
  return figma.currentPage.selection.filter(
    n => n.type === 'FRAME' || n.type === 'COMPONENT' || n.type === 'INSTANCE'
  ) as FrameNode[];
}

function sendSelectionInfo(): void {
  const frames = getSelectedFrames();
  if (frames.length > 0) {
    figma.ui.postMessage({ type: 'selection', count: frames.length, names: frames.map(f => f.name) });
  } else {
    figma.ui.postMessage({ type: 'no-selection' });
  }
}

sendSelectionInfo();
figma.on('selectionchange', sendSelectionInfo);

function getNodeOpacity(node: SceneNode): number {
  return ('opacity' in node && typeof node.opacity === 'number') ? node.opacity : 1;
}

function hasSolidFillOnly(node: MinimalFillsMixin): boolean {
  const fills = node.fills;
  if (!Array.isArray(fills) || fills.length === 0) return false;
  const visible = fills.filter((f: Paint) => f.visible !== false);
  return visible.length > 0 && visible.every((f: Paint) => f.type === 'SOLID');
}

function hasAnyVisibleFill(node: MinimalFillsMixin): boolean {
  const fills = node.fills;
  if (!Array.isArray(fills)) return false;
  return fills.some((f: Paint) => f.visible !== false);
}

function getFirstSolidFill(node: MinimalFillsMixin): RGBColor | null {
  const fills = node.fills;
  if (!Array.isArray(fills)) return null;
  for (const f of fills) {
    if (f.type === 'SOLID' && f.visible !== false) {
      const sp = f as SolidPaint;
      return { r: sp.color.r, g: sp.color.g, b: sp.color.b, a: sp.opacity ?? 1 };
    }
  }
  return null;
}

function getFirstSolidStroke(node: MinimalStrokesMixin): { color: RGBColor; width: number } | null {
  const strokes = node.strokes;
  if (!Array.isArray(strokes)) return null;
  for (const s of strokes) {
    if (s.type === 'SOLID' && s.visible !== false) {
      const sp = s as SolidPaint;
      const w = typeof node.strokeWeight === 'number' ? node.strokeWeight : 0;
      return {
        color: { r: sp.color.r, g: sp.color.g, b: sp.color.b, a: sp.opacity ?? 1 },
        width: w,
      };
    }
  }
  return null;
}

function getCornerRadius(node: SceneNode): number {
  const n = node as any;
  if ('cornerRadius' in node && typeof n.cornerRadius === 'number') {
    return n.cornerRadius as number;
  }
  if (
    typeof n.topLeftRadius === 'number' &&
    typeof n.topRightRadius === 'number' &&
    typeof n.bottomLeftRadius === 'number' &&
    typeof n.bottomRightRadius === 'number'
  ) {
    const tl = n.topLeftRadius as number;
    const tr = n.topRightRadius as number;
    const bl = n.bottomLeftRadius as number;
    const br = n.bottomRightRadius as number;
    if (tl === tr && tr === bl && bl === br) {
      return tl;
    }
    return 0;
  }
  return 0;
}

function getDropShadow(node: SceneNode): ShadowInfo | null {
  const effects = (node as any).effects;
  if (!Array.isArray(effects)) return null;
  for (const e of effects) {
    if (e.type === 'DROP_SHADOW' && e.visible !== false) {
      return {
        color: { r: e.color.r, g: e.color.g, b: e.color.b, a: e.color.a },
        offsetX: e.offset.x,
        offsetY: e.offset.y,
        blur: e.radius,
        spread: e.spread ?? 0,
      };
    }
  }
  return null;
}

function isBoldStyle(style: string): boolean {
  const s = style.toLowerCase();
  return s.includes('bold') || s.includes('heavy') || s.includes('black')
    || s.includes('extrabold') || s.includes('semibold') || s.includes('demibold')
    || s === 'w7' || s === 'w8' || s === 'w9';
}

function isItalicStyle(style: string): boolean {
  const s = style.toLowerCase();
  return s.includes('italic') || s.includes('oblique');
}

function extractTextSegments(t: TextNode): TextSegment[] {
  const segments: TextSegment[] = [];
  const len = t.characters.length;
  if (len === 0) return segments;

  // Fast path: uniform style across whole text (no mixed properties)
  if (t.fontSize !== figma.mixed && t.fontName !== figma.mixed && t.fills !== figma.mixed && t.lineHeight !== figma.mixed && t.letterSpacing !== figma.mixed) {
    const fs = t.fontSize as number;
    const fn = t.fontName as FontName;
    let color: RGBColor = { r: 0, g: 0, b: 0, a: 1 };
    const fills = t.fills as Paint[];
    if (fills.length > 0 && fills[0].type === 'SOLID') {
      const sp = fills[0] as SolidPaint;
      color = { r: sp.color.r, g: sp.color.g, b: sp.color.b, a: sp.opacity ?? 1 };
    } else {
      const gradStops = extractGradientStops(fills as readonly Paint[]);
      if (gradStops && gradStops.length > 0) color = gradStops[0].color;
    }
    let lhValue: number | null = null;
    if (t.lineHeight !== figma.mixed && t.lineHeight && typeof t.lineHeight === 'object') {
      const lh = t.lineHeight as LineHeight;
      if (lh.unit === 'PIXELS') lhValue = (lh as { unit: 'PIXELS'; value: number }).value;
      else if (lh.unit === 'PERCENT') lhValue = fs * ((lh as { unit: 'PERCENT'; value: number }).value / 100);
    }
    let lsValue = 0;
    if (t.letterSpacing !== figma.mixed && t.letterSpacing && typeof t.letterSpacing === 'object') {
      const ls = t.letterSpacing as LetterSpacing;
      if (ls.unit === 'PIXELS') lsValue = ls.value;
      else if (ls.unit === 'PERCENT') lsValue = fs * (ls.value / 100);
    }
    segments.push({
      text: t.characters,
      fontSize: fs,
      fontFamily: fn.family,
      bold: isBoldStyle(fn.style),
      italic: isItalicStyle(fn.style),
      color,
      lineHeight: lhValue,
      letterSpacing: lsValue,
    });
    return segments;
  }

  // Mixed styles: use binary search to find run boundaries efficiently
  let i = 0;
  while (i < len) {
    const fontSize = t.getRangeFontSize(i, i + 1);
    const fontName = t.getRangeFontName(i, i + 1);
    const fills = t.getRangeFills(i, i + 1);
    const lineHeight = t.getRangeLineHeight(i, i + 1);
    const letterSpacing = t.getRangeLetterSpacing(i, i + 1);

    const fs = (typeof fontSize === 'number') ? fontSize : 12;
    const fn = (fontName && typeof fontName === 'object' && 'family' in fontName)
      ? fontName as FontName
      : { family: 'Arial', style: 'Regular' };

    let color: RGBColor = { r: 0, g: 0, b: 0, a: 1 };
    if (Array.isArray(fills) && fills.length > 0 && fills[0].type === 'SOLID') {
      const sp = fills[0] as SolidPaint;
      color = { r: sp.color.r, g: sp.color.g, b: sp.color.b, a: sp.opacity ?? 1 };
    } else if (Array.isArray(fills) && fills.length > 0) {
      const gradStops = extractGradientStops(fills as readonly Paint[]);
      if (gradStops && gradStops.length > 0) color = gradStops[0].color;
    }

    let lhValue: number | null = null;
    if (lineHeight && typeof lineHeight === 'object' && 'unit' in lineHeight) {
      const lh = lineHeight as LineHeight;
      if (lh.unit === 'PIXELS') lhValue = (lh as { unit: 'PIXELS'; value: number }).value;
      else if (lh.unit === 'PERCENT') lhValue = fs * ((lh as { unit: 'PERCENT'; value: number }).value / 100);
    }

    let lsValue = 0;
    if (letterSpacing && typeof letterSpacing === 'object' && 'unit' in letterSpacing) {
      const ls = letterSpacing as LetterSpacing;
      if (ls.unit === 'PIXELS') lsValue = ls.value;
      else if (ls.unit === 'PERCENT') lsValue = fs * (ls.value / 100);
    }

    const bold = isBoldStyle(fn.style);
    const italic = isItalicStyle(fn.style);

    // Binary search for the end of this uniform run
    // Check if range [i, candidate) is uniform by querying getRangeFontSize/Name/Fills
    // If it returns a non-mixed value matching our start, the whole range is uniform
    let lo = i + 1;
    let hi = len;
    while (lo < hi) {
      const mid = (lo + hi + 1) >>> 1; // ceil
      let uniform = true;
      const rangeFs = t.getRangeFontSize(i, mid);
      if (typeof rangeFs !== 'number' || rangeFs !== fs) { uniform = false; }
      if (uniform) {
        const rangeFn = t.getRangeFontName(i, mid);
        if (!rangeFn || typeof rangeFn !== 'object' || !('family' in rangeFn)) {
          uniform = false;
        } else {
          const rfn = rangeFn as FontName;
          if (rfn.family !== fn.family || rfn.style !== fn.style) uniform = false;
        }
      }
      if (uniform) {
        const rangeFills = t.getRangeFills(i, mid);
        if (Array.isArray(rangeFills) && rangeFills.length > 0 && rangeFills[0].type === 'SOLID') {
          const nsp = rangeFills[0] as SolidPaint;
          if (Math.abs(nsp.color.r - color.r) >= 0.01 ||
              Math.abs(nsp.color.g - color.g) >= 0.01 ||
              Math.abs(nsp.color.b - color.b) >= 0.01) uniform = false;
        } else if (rangeFills === figma.mixed) {
          uniform = false;
        }
      }
      if (uniform) {
        lo = mid;
      } else {
        hi = mid - 1;
      }
    }
    const j = lo;

    segments.push({
      text: t.characters.substring(i, j),
      fontSize: fs,
      fontFamily: fn.family,
      bold,
      italic,
      color,
      lineHeight: lhValue,
      letterSpacing: lsValue,
    });

    i = j;
  }

  return segments;
}

const ICON_FONT_FAMILIES = [
  'font awesome 5 free',
  'font awesome 5 brands',
  'font awesome 5 pro',
  'font awesome 6 free',
  'font awesome 6 pro',
  'font awesome 6 brands',
  'material icons',
  'material symbols outlined',
  'material symbols rounded',
  'material symbols sharp',
  'ionicons',
  'phosphor',
];

function figmaCapToArrowType(cap: string): string {
  switch (cap) {
    case 'ARROW_LINES': return 'arrow';
    case 'ARROW_EQUILATERAL': return 'triangle';
    case 'TRIANGLE_FILLED': return 'triangle';
    case 'DIAMOND_FILLED': return 'diamond';
    case 'CIRCLE_FILLED': return 'oval';
    default: return 'none';
  }
}

function strokeDashesToLineDash(strokeDashes: number[] | undefined): string | undefined {
  if (!strokeDashes || strokeDashes.length === 0) return undefined;
  const dash = strokeDashes[0];
  if (typeof dash !== 'number' || dash <= 0) return undefined;
  if (dash <= 2) return 'sysDot';
  if (dash <= 6) return 'sysDash';
  return 'lgDash';
}

async function getConnectorEndpointPos(endpoint: any, frameBbox: Rect): Promise<{ x: number; y: number } | null> {
  if (!endpoint) return null;
  if ('position' in endpoint && endpoint.position) {
    return { x: endpoint.position.x - frameBbox.x, y: endpoint.position.y - frameBbox.y };
  }
  if ('endpointNodeId' in endpoint) {
    const target = await figma.getNodeByIdAsync(endpoint.endpointNodeId) as SceneNode | null;
    if (!target || !target.absoluteBoundingBox) return null;
    const tb = target.absoluteBoundingBox;
    const mag = endpoint.magnet ?? 'AUTO';
    let px = tb.x + tb.width / 2;
    let py = tb.y + tb.height / 2;
    if (mag === 'TOP') py = tb.y;
    else if (mag === 'BOTTOM') py = tb.y + tb.height;
    else if (mag === 'LEFT') px = tb.x;
    else if (mag === 'RIGHT') px = tb.x + tb.width;
    return { x: px - frameBbox.x, y: py - frameBbox.y };
  }
  return null;
}

function estimateTextWidthFromSegments(segments: TextSegment[]): number {
  // Build per-character font size map from segments
  const charFontSizes: { ch: string; fontSize: number; bold: boolean }[] = [];
  for (const seg of segments) {
    for (const ch of seg.text) {
      charFontSizes.push({ ch, fontSize: seg.fontSize, bold: seg.bold });
    }
  }

  // Calculate width per line
  let maxW = 0;
  let lw = 0;
  for (const { ch, fontSize, bold } of charFontSizes) {
    if (ch === '\n') {
      if (lw > maxW) maxW = lw;
      lw = 0;
      continue;
    }
    const cp = ch.codePointAt(0) ?? 0;
    const isCJK = (cp >= 0x3000 && cp <= 0x9FFF) ||
                  (cp >= 0xF900 && cp <= 0xFAFF) ||
                  (cp >= 0xFF00 && cp <= 0xFFEF) ||
                  (cp >= 0x20000 && cp <= 0x2A6DF);
    const boldFactor = bold ? 1.1 : 1.0;
    lw += (isCJK ? fontSize * 1.05 : fontSize * 0.62) * boldFactor;
  }
  if (lw > maxW) maxW = lw;
  return maxW * 1.05; // 5% safety buffer
}

interface GradientStop {
  color: RGBColor;
  position: number;
}

function extractGradientStops(fills: readonly Paint[]): GradientStop[] | null {
  for (const f of fills) {
    if (f.visible === false) continue;
    if (f.type === 'GRADIENT_LINEAR' || f.type === 'GRADIENT_RADIAL'
      || f.type === 'GRADIENT_ANGULAR' || f.type === 'GRADIENT_DIAMOND') {
      try {
        const gf = f as GradientPaint;
        const rawStops = gf.gradientStops;
        if (!rawStops || !(rawStops.length >= 1)) continue;
        const stops: GradientStop[] = [];
        for (let i = 0; i < rawStops.length; i++) {
          const s = rawStops[i];
          const c = s.color;
          stops.push({
            color: { r: c.r, g: c.g, b: c.b, a: c.a },
            position: s.position,
          });
        }
        if (stops.length >= 1) return stops;
      } catch (e) { continue; }
    }
  }
  return null;
}

function interpolateColor(stops: GradientStop[], t: number): RGBColor {
  if (stops.length === 0) return { r: 0, g: 0, b: 0, a: 1 };
  if (stops.length === 1) return stops[0].color;
  const clamped = Math.max(0, Math.min(1, t));
  // Find the two stops to interpolate between
  let low = stops[0];
  let high = stops[stops.length - 1];
  for (let i = 0; i < stops.length - 1; i++) {
    if (clamped >= stops[i].position && clamped <= stops[i + 1].position) {
      low = stops[i];
      high = stops[i + 1];
      break;
    }
  }
  const range = high.position - low.position;
  const factor = range > 0 ? (clamped - low.position) / range : 0;
  return {
    r: low.color.r + (high.color.r - low.color.r) * factor,
    g: low.color.g + (high.color.g - low.color.g) * factor,
    b: low.color.b + (high.color.b - low.color.b) * factor,
    a: low.color.a + (high.color.a - low.color.a) * factor,
  };
}

function isIconFont(family: string): boolean {
  return ICON_FONT_FAMILIES.includes(family.toLowerCase());
}

function nodeUsesIconFont(t: TextNode): boolean {
  if (t.fontName !== figma.mixed) {
    return isIconFont((t.fontName as FontName).family);
  }
  const len = t.characters.length;
  for (let i = 0; i < len; i++) {
    const fn = t.getRangeFontName(i, i + 1);
    if (fn && typeof fn === 'object' && 'family' in fn) {
      if (isIconFont((fn as FontName).family)) return true;
    }
  }
  return false;
}

async function traverseNode(node: SceneNode, frame: FrameNode, elements: SlideElement[], clipRect?: { x: number, y: number, w: number, h: number }): Promise<void> {
  if (!node.visible) return;
  await maybeYield();

  const bbox = node.absoluteBoundingBox;
  const frameBbox = frame.absoluteBoundingBox;
  if (!bbox || !frameBbox) return;
  let x = bbox.x - frameBbox.x;
  let y = bbox.y - frameBbox.y;
  let w = bbox.width;
  let h = bbox.height;
  const opacity = getNodeOpacity(node);

  const origX = x; const origY = y; const origW = w; const origH = h;
  if (clipRect) {
    if (x + w <= clipRect.x || x >= clipRect.x + clipRect.w ||
        y + h <= clipRect.y || y >= clipRect.y + clipRect.h) {
      return;
    }
    const newX = Math.max(x, clipRect.x);
    const newY = Math.max(y, clipRect.y);
    const newW = Math.min(x + w, clipRect.x + clipRect.w) - newX;
    const newH = Math.min(y + h, clipRect.y + clipRect.h) - newY;
    x = newX; y = newY; w = newW; h = newH;
    // TEXT nodes: preserve original x/w so the wrap width is not narrowed by the
    // clip rect. The parent auto-layout frame may be smaller than the text box
    // after fill-width expansion, and we must not let that shrink the text width
    // (which would cause extra line breaks in Google Slides / PPTX).
    if (node.type === 'TEXT') { x = origX; w = origW; }
  }

  // TEXT node
  if (node.type === 'TEXT') {
    const t = node as TextNode;

    if (nodeUsesIconFont(t)) {
      try {
        const bytes = await (node as any).exportAsync({ format: 'PNG', constraint: { type: 'SCALE', value: 1 } });
        elements.push({ type: 'image', x: origX, y: origY, w: origW, h: origH, data: bytes, hash: hashBytes(bytes), opacity, shadow: getDropShadow(node) });
      } catch (e) { /* skip */ }
      return;
    }

    // Gradient fills: create per-character color segments (pseudo-gradient)
    // Check both node-level fills and per-character fills (figma.mixed case)
    let gradientStops: GradientStop[] | null = null;
    const textFills = t.fills;
    if (Array.isArray(textFills) && textFills.length > 0) {
      gradientStops = extractGradientStops(textFills as readonly Paint[]);
    } else if (textFills === figma.mixed) {
      // Per-character fills: check first character for gradient
      if (t.characters.length > 0) {
        try {
          const charFills = t.getRangeFills(0, 1);
          if (Array.isArray(charFills) && charFills.every(f => f && typeof f === 'object' && 'type' in f)) {
            gradientStops = extractGradientStops(charFills as readonly Paint[]);
          }
        } catch (e) { /* skip */ }
      }
    }
    if (gradientStops && gradientStops.length >= 1) {
      // Build per-character segments with interpolated colors
      const fontSize = t.fontSize === figma.mixed ? 12 : (t.fontSize as number);
      const fontName = t.fontName === figma.mixed
        ? { family: 'Arial', style: 'Regular' }
        : (t.fontName as FontName);
      const bold = isBoldStyle(fontName.style);
      const italic = isItalicStyle(fontName.style);
      const rawAlign = t.textAlignHorizontal;
      const align: TextAlign = rawAlign === 'LEFT' ? 'left'
        : rawAlign === 'CENTER' ? 'center'
        : rawAlign === 'RIGHT' ? 'right'
        : rawAlign === 'JUSTIFIED' ? 'justify'
        : 'left';

      let lhValue: number | null = null;
      if (t.lineHeight !== figma.mixed && t.lineHeight && typeof t.lineHeight === 'object') {
        const lh = t.lineHeight as LineHeight;
        if (lh.unit === 'PIXELS') lhValue = (lh as { unit: 'PIXELS'; value: number }).value;
        else if (lh.unit === 'PERCENT') lhValue = fontSize * ((lh as { unit: 'PERCENT'; value: number }).value / 100);
      }

      let lsValue = 0;
      if (t.letterSpacing !== figma.mixed && t.letterSpacing && typeof t.letterSpacing === 'object') {
        const ls = t.letterSpacing as LetterSpacing;
        if (ls.unit === 'PIXELS') lsValue = ls.value;
        else if (ls.unit === 'PERCENT') lsValue = fontSize * (ls.value / 100);
      }

      const chars = t.characters;
      const totalChars = chars.replace(/\n/g, '').length;
      const gradSegments: TextSegment[] = [];
      let charIndex = 0;
      for (let ci = 0; ci < chars.length; ci++) {
        const ch = chars[ci];
        if (ch === '\n') {
          gradSegments.push({ text: '\n', fontSize, fontFamily: fontName.family, bold, italic, color: gradientStops![0].color, lineHeight: lhValue, letterSpacing: lsValue });
          continue;
        }
        const progress = totalChars > 1 ? charIndex / (totalChars - 1) : 0;
        const color = interpolateColor(gradientStops!, progress);
        // Try to merge with previous segment if same color (within threshold)
        const prev = gradSegments.length > 0 ? gradSegments[gradSegments.length - 1] : null;
        const sameColor = prev && prev.text !== '\n'
          && Math.abs(prev.color.r - color.r) < 0.05
          && Math.abs(prev.color.g - color.g) < 0.05
          && Math.abs(prev.color.b - color.b) < 0.05;
        if (sameColor && prev) {
          prev.text += ch;
        } else {
          // Get per-character font info if available
          let chFontSize = fontSize;
          let chFontFamily = fontName.family;
          let chBold = bold;
          let chItalic = italic;
          try {
            const cfs = t.getRangeFontSize(ci, ci + 1);
            if (typeof cfs === 'number') chFontSize = cfs;
            const cfn = t.getRangeFontName(ci, ci + 1);
            if (cfn && typeof cfn === 'object' && 'family' in cfn) {
              const fn = cfn as FontName;
              chFontFamily = fn.family;
              chBold = isBoldStyle(fn.style);
              chItalic = isItalicStyle(fn.style);
            }
          } catch (e) { /* use defaults */ }
          gradSegments.push({ text: ch, fontSize: chFontSize, fontFamily: chFontFamily, bold: chBold, italic: chItalic, color, lineHeight: lhValue, letterSpacing: lsValue });
        }
        charIndex++;
      }

      const textAutoResize = t.textAutoResize as 'NONE' | 'HEIGHT' | 'WIDTH_AND_HEIGHT' | 'TRUNCATE';
      const textAlignVertical = t.textAlignVertical as 'TOP' | 'CENTER' | 'BOTTOM';
      // Only expand width for WIDTH_AND_HEIGHT mode (text box grows with content).
      // For NONE/HEIGHT/TRUNCATE the width is fixed by the parent — use bbox width as-is.
      let finalW = w;
      let finalX = x;
      if (textAutoResize === 'WIDTH_AND_HEIGHT') {
        const estimatedW = estimateTextWidthFromSegments(gradSegments);
        finalW = Math.max(w, estimatedW);
        if (finalW > w) {
          if (align === 'center') finalX = x - (finalW - w) / 2;
          else if (align === 'right') finalX = x - (finalW - w);
        }
      }

      elements.push({
        type: 'text', x: finalX, y, w: finalW, h,
        characters: chars, fontSize, fontFamily: fontName.family,
        bold, italic, color: gradSegments[0]?.color ?? { r: 0, g: 0, b: 0, a: 1 },
        align, lineHeight: lhValue, letterSpacing: lsValue,
        segments: gradSegments, opacity, textAutoResize, textAlignVertical,
        shadow: getDropShadow(node),
      });
      return;
    }
    // Non-gradient non-solid fills (e.g., image fills) -> PNG fallback
    if (textFills === figma.mixed || (Array.isArray(textFills) && textFills.length > 0)) {
      let hasImageFill = false;
      if (Array.isArray(textFills)) {
        hasImageFill = (textFills as Paint[]).some((f: Paint) => f.visible !== false && f.type === 'IMAGE');
      }
      if (hasImageFill) {
        try {
          const bytes = await (node as any).exportAsync({ format: 'PNG', constraint: { type: 'SCALE', value: 1 } });
          elements.push({ type: 'image', x: origX, y: origY, w: origW, h: origH, data: bytes, hash: hashBytes(bytes), opacity, shadow: getDropShadow(node) });
        } catch (e) { /* skip */ }
        return;
      }
    }

    const fontSize = t.fontSize === figma.mixed ? 12 : (t.fontSize as number);
    const fontName = t.fontName === figma.mixed
      ? { family: 'Arial', style: 'Regular' }
      : (t.fontName as FontName);
    let color: RGBColor = { r: 0, g: 0, b: 0, a: 1 };
    const fills = t.fills;
    if (Array.isArray(fills) && fills.length > 0 && fills[0].type === 'SOLID') {
      const s = fills[0] as SolidPaint;
      color = { r: s.color.r, g: s.color.g, b: s.color.b, a: s.opacity ?? 1 };
    } else if (fills === figma.mixed && t.characters.length > 0) {
      try {
        const charFills = t.getRangeFills(0, 1);
        if (Array.isArray(charFills) && charFills.length > 0 && charFills[0].type === 'SOLID') {
          const s = charFills[0] as SolidPaint;
          color = { r: s.color.r, g: s.color.g, b: s.color.b, a: s.opacity ?? 1 };
        }
      } catch (e) { /* skip */ }
    }
    const bold = isBoldStyle(fontName.style);
    const italic = isItalicStyle(fontName.style);
    const rawAlign = t.textAlignHorizontal;
    const align: TextAlign = rawAlign === 'LEFT' ? 'left'
      : rawAlign === 'CENTER' ? 'center'
      : rawAlign === 'RIGHT' ? 'right'
      : rawAlign === 'JUSTIFIED' ? 'justify'
      : 'left';

    let lhValue: number | null = null;
    if (t.lineHeight !== figma.mixed && t.lineHeight && typeof t.lineHeight === 'object') {
      const lh = t.lineHeight as LineHeight;
      if (lh.unit === 'PIXELS') lhValue = (lh as { unit: 'PIXELS'; value: number }).value;
      else if (lh.unit === 'PERCENT') lhValue = fontSize * ((lh as { unit: 'PERCENT'; value: number }).value / 100);
    }

    let lsValue = 0;
    if (t.letterSpacing !== figma.mixed && t.letterSpacing && typeof t.letterSpacing === 'object') {
      const ls = t.letterSpacing as LetterSpacing;
      if (ls.unit === 'PIXELS') lsValue = ls.value;
      else if (ls.unit === 'PERCENT') lsValue = fontSize * (ls.value / 100);
    }

    const segments = extractTextSegments(t);
    const textAutoResize = t.textAutoResize as 'NONE' | 'HEIGHT' | 'WIDTH_AND_HEIGHT' | 'TRUNCATE';
    const textAlignVertical = t.textAlignVertical as 'TOP' | 'CENTER' | 'BOTTOM';

    // Only expand width for WIDTH_AND_HEIGHT mode (text box grows with content).
    // For NONE/HEIGHT/TRUNCATE the width is fixed by the parent — use bbox width as-is.
    let finalW = w;
    let finalX = x;
    if (textAutoResize === 'WIDTH_AND_HEIGHT') {
      const estimatedW = segments.length > 0
        ? estimateTextWidthFromSegments(segments)
        : estimateTextWidthFromSegments([{ text: t.characters, fontSize, fontFamily: fontName.family, bold, italic, color, lineHeight: lhValue, letterSpacing: lsValue }]);
      finalW = Math.max(w, estimatedW);
      if (finalW > w) {
        if (align === 'center') finalX = x - (finalW - w) / 2;
        else if (align === 'right') finalX = x - (finalW - w);
      }
    }

    elements.push({
      type: 'text', x: finalX, y, w: finalW, h,
      characters: t.characters, fontSize, fontFamily: fontName.family,
      bold, italic, color, align, lineHeight: lhValue, letterSpacing: lsValue,
      segments, opacity, textAutoResize, textAlignVertical,
      shadow: getDropShadow(node),
    });
    return;
  }

  // RECTANGLE / ELLIPSE with solid-only fills -> native shape
  if (node.type === 'RECTANGLE' || node.type === 'ELLIPSE') {
    const s = node as RectangleNode | EllipseNode;
    if (hasSolidFillOnly(s) || !hasAnyVisibleFill(s)) {
      const fill = getFirstSolidFill(s);
      const strokeInfo = getFirstSolidStroke(s);
      const cornerRadius = getCornerRadius(node);
      elements.push({
        type: node.type === 'RECTANGLE' ? 'rect' : 'ellipse',
        x, y, w, h,
        fill, stroke: strokeInfo ? strokeInfo.color : null,
        strokeWidth: strokeInfo ? strokeInfo.width : 0,
        cornerRadius, opacity,
        shadow: getDropShadow(node),
      });
      return;
    }
    // Non-solid fills (gradient, image) -> export as PNG
    try {
      const bytes = await (node as any).exportAsync({ format: 'PNG', constraint: { type: 'SCALE', value: 1 } });
      elements.push({ type: 'image', x: origX, y: origY, w: origW, h: origH, data: bytes, hash: hashBytes(bytes), opacity, shadow: getDropShadow(node) });
    } catch (e) { /* skip */ }
    return;
  }

  // LINE node -> native PPTX line with arrow support
  if (node.type === 'LINE') {
    const lineNode = node as LineNode;
    const strokeInfo = getFirstSolidStroke(lineNode as unknown as MinimalStrokesMixin);

    let beginArrowType = 'none';
    let endArrowType = 'none';
    const strokeCap = (lineNode as any).strokeCap;
    if (strokeCap !== figma.mixed) {
      const t = figmaCapToArrowType(strokeCap as string);
      beginArrowType = t;
      endArrowType = t;
    } else {
      const vn = (lineNode as any).vectorNetwork;
      if (vn && vn.vertices && vn.vertices.length >= 2) {
        const v0Cap = vn.vertices[0]?.strokeCap;
        const v1Cap = vn.vertices[vn.vertices.length - 1]?.strokeCap;
        if (v0Cap) beginArrowType = figmaCapToArrowType(v0Cap as string);
        if (v1Cap) endArrowType = figmaCapToArrowType(v1Cap as string);
      }
    }

    const transform = (lineNode as SceneNode).absoluteTransform;
    const flipH = transform[0][0] < -0.001;
    const flipV = transform[1][1] < -0.001;
    const lineDash = strokeDashesToLineDash((lineNode as any).strokeDashes);

    elements.push({
      type: 'line',
      x, y, w, h,
      stroke: strokeInfo ? strokeInfo.color : null,
      strokeWidth: strokeInfo ? strokeInfo.width : 1,
      opacity,
      beginArrowType,
      endArrowType,
      flipH,
      flipV,
      lineDash,
      shadow: getDropShadow(node),
    });
    return;
  }

  // CONNECTOR node -> native PPTX line with connector arrow caps
  if (node.type === 'CONNECTOR') {
    const connNode = node as any;
    const strokeInfo = getFirstSolidStroke(connNode);
    const startCap: string = connNode.connectorStartStrokeCap ?? 'NONE';
    const endCap: string = connNode.connectorEndStrokeCap ?? 'NONE';

    const startPos = await getConnectorEndpointPos(connNode.connectorStart, frameBbox);
    const endPos = await getConnectorEndpointPos(connNode.connectorEnd, frameBbox);
    let flipH = false;
    let flipV = false;
    if (startPos && endPos) {
      flipH = startPos.x > endPos.x + 0.001;
      flipV = startPos.y > endPos.y + 0.001;
    } else {
      const transform = (node as SceneNode).absoluteTransform;
      flipH = transform[0][0] < -0.001;
      flipV = transform[1][1] < -0.001;
    }

    const lineDash = strokeDashesToLineDash(connNode.strokeDashes);

    elements.push({
      type: 'line',
      x, y, w, h,
      stroke: strokeInfo ? strokeInfo.color : null,
      strokeWidth: strokeInfo ? strokeInfo.width : 1,
      opacity,
      beginArrowType: figmaCapToArrowType(startCap),
      endArrowType: figmaCapToArrowType(endCap),
      flipH,
      flipV,
      lineDash,
      shadow: getDropShadow(node),
    });
    return;
  }

  // VECTOR node: check if it's a simple line (2 vertices, 1 segment) -> native PPTX line
  if (node.type === 'VECTOR') {
    const vecNode = node as VectorNode;
    const vn = vecNode.vectorNetwork;
    if (vn && vn.vertices && vn.vertices.length === 2 && vn.segments && vn.segments.length === 1) {
      // Simple line vector -> render as native line
      const strokeInfo = getFirstSolidStroke(vecNode);
      const lineDash = strokeDashesToLineDash((vecNode as any).strokeDashes);

      let beginArrow = 'none';
      let endArrow = 'none';
      if (vn.vertices[0]?.strokeCap) beginArrow = figmaCapToArrowType(vn.vertices[0].strokeCap as string);
      if (vn.vertices[1]?.strokeCap) endArrow = figmaCapToArrowType(vn.vertices[1].strokeCap as string);

      const transform = (vecNode as SceneNode).absoluteTransform;
      const flipH = transform[0][0] < -0.001;
      const flipV = transform[1][1] < -0.001;

      elements.push({
        type: 'line',
        x, y, w, h,
        stroke: strokeInfo ? strokeInfo.color : null,
        strokeWidth: strokeInfo ? strokeInfo.width : 1,
        opacity,
        beginArrowType: beginArrow,
        endArrowType: endArrow,
        flipH,
        flipV,
        lineDash,
        shadow: getDropShadow(node),
      });
      return;
    }
    // Complex vector -> export as PNG
    try {
      const bytes = await (node as any).exportAsync({ format: 'PNG', constraint: { type: 'SCALE', value: 1 } });
      elements.push({ type: 'image', x: origX, y: origY, w: origW, h: origH, data: bytes, hash: hashBytes(bytes), opacity, shadow: getDropShadow(node) });
    } catch (e) { /* skip */ }
    return;
  }

  // STAR / POLYGON / BOOLEAN_OPERATION -> export as PNG
  if (node.type === 'STAR' || node.type === 'POLYGON' || node.type === 'BOOLEAN_OPERATION') {
    try {
      const bytes = await (node as any).exportAsync({ format: 'PNG', constraint: { type: 'SCALE', value: 1 } });
      elements.push({ type: 'image', x: origX, y: origY, w: origW, h: origH, data: bytes, hash: hashBytes(bytes), opacity, shadow: getDropShadow(node) });
    } catch (e) { /* skip */ }
    return;
  }

  // FRAME / GROUP / COMPONENT / INSTANCE / COMPONENT_SET
  if ('children' in node) {
    const container = node as FrameNode;

    // Render the container's own fill/stroke as a shape or image FIRST (background)
    if ('fills' in container) {
      if (hasSolidFillOnly(container)) {
        const fill = getFirstSolidFill(container);
        const strokeInfo = ('strokes' in container) ? getFirstSolidStroke(container as any) : null;
        const cornerRadius = getCornerRadius(node);
        if (fill || strokeInfo) {
          elements.push({
            type: 'rect', x, y, w, h,
            fill, stroke: strokeInfo ? strokeInfo.color : null,
            strokeWidth: strokeInfo ? strokeInfo.width : 0,
            cornerRadius, opacity,
            shadow: getDropShadow(node),
          });
        }
      } else if (hasAnyVisibleFill(container)) {
        // Non-solid background (gradient, image): export background only as JPG, then recurse children
        // This preserves text editability even when the container has a gradient fill
        const containerShadow = getDropShadow(node);
        const childVisibility: boolean[] = [];
        for (const child of container.children) {
          childVisibility.push(child.visible);
          child.visible = false;
        }
        const savedEffects = ('effects' in container) ? (container as any).effects : undefined;
        if (savedEffects) (container as any).effects = [];
        try {
          const bytes = await (node as any).exportAsync({ format: 'PNG', constraint: { type: 'SCALE', value: 1 } });
          elements.push({ type: 'image', x: origX, y: origY, w: origW, h: origH, data: bytes, hash: hashBytes(bytes), opacity, shadow: containerShadow });
        } catch (e) { /* skip */ } finally {
          if (savedEffects) (container as any).effects = savedEffects;
          for (let i = 0; i < container.children.length; i++) {
            container.children[i].visible = childVisibility[i];
          }
        }
      }
    }

    // Independent stroke output: when fill is non-solid (or absent), stroke is not included
    // in the rect above (hasSolidFillOnly path). Output a transparent-fill rect for the stroke.
    if ('strokes' in container && !hasSolidFillOnly(container)) {
      const strokeInfo = getFirstSolidStroke(container as any);
      if (strokeInfo) {
        const cornerRadius = getCornerRadius(node);
        elements.push({
          type: 'rect', x, y, w, h,
          fill: null,
          stroke: strokeInfo.color,
          strokeWidth: strokeInfo.width,
          cornerRadius, opacity,
          shadow: null,
        });
      }
    }

    // Recurse children
    const childClipRect = ('clipsContent' in container && (container as any).clipsContent)
      ? { x, y, w, h }
      : clipRect;
    for (const child of container.children) {
      await traverseNode(child, frame, elements, childClipRect);
    }
    return;
  }

  // Fallback: export as PNG
  try {
    const bytes = await (node as any).exportAsync({ format: 'PNG', constraint: { type: 'SCALE', value: 1 } });
    elements.push({ type: 'image', x: origX, y: origY, w: origW, h: origH, data: bytes, hash: hashBytes(bytes), opacity, shadow: getDropShadow(node) });
  } catch (e) { /* skip */ }
}

async function buildSlideData(frame: FrameNode): Promise<SlideData> {
  let background: RGBColor | null = null;
  let backgroundImage: Uint8Array | null = null;
  let backgroundImageHash: number | null = null;
  const fills = frame.fills;

  if (Array.isArray(fills)) {
    const visibleFills = fills.filter((f: Paint) => f.visible !== false);
    const allSolid = visibleFills.length > 0 && visibleFills.every((f: Paint) => f.type === 'SOLID');

    if (allSolid) {
      for (const f of visibleFills) {
        if (f.type === 'SOLID') {
          background = { r: f.color.r, g: f.color.g, b: f.color.b, a: f.opacity ?? 1 };
          break;
        }
      }
    } else if (visibleFills.length > 0) {
      // Frame has non-solid background (gradient, image) -> export background only, then recurse children
      const childVisibility: boolean[] = [];
      for (const child of frame.children) {
        childVisibility.push(child.visible);
        child.visible = false;
      }
      const savedEffects = (frame as any).effects;
      if (savedEffects) (frame as any).effects = [];
      try {
        const bytes = await frame.exportAsync({ format: 'PNG', constraint: { type: 'SCALE', value: 1 } });
        backgroundImage = bytes;
        backgroundImageHash = hashBytes(bytes);
      } catch (e) { /* skip */ } finally {
        if (savedEffects) (frame as any).effects = savedEffects;
        for (let i = 0; i < frame.children.length; i++) {
          frame.children[i].visible = childVisibility[i];
        }
      }
    }
  }

  const elements: SlideElement[] = [];

  for (const child of frame.children) {
    await traverseNode(child, frame, elements);
  }

  return { name: frame.name, width: frame.width, height: frame.height, background, backgroundImage, backgroundImageHash, elements };
}

figma.ui.onmessage = async (msg: any) => {
  if (msg.type !== 'start-export') return;
  const frames = getSelectedFrames().sort((a, b) => {
    const numA = parseInt(a.name.match(/\d+/)?.[0] ?? '', 10);
    const numB = parseInt(b.name.match(/\d+/)?.[0] ?? '', 10);
    const hasNumA = !isNaN(numA);
    const hasNumB = !isNaN(numB);
    if (hasNumA && hasNumB) {
      return numA !== numB ? numA - numB : a.name.localeCompare(b.name);
    }
    if (!hasNumA && !hasNumB) {
      return a.name.localeCompare(b.name);
    }
    return hasNumA ? -1 : 1;
  });
  if (frames.length === 0) {
    figma.ui.postMessage({ type: 'error', message: 'フレームを選択してください' });
    return;
  }
  try {
    yieldCounter = 0;
    const totalFrames = frames.length;
    // Pass 1: build all slides (single Figma traversal) so master detection
    // can be performed up-front before any addSlide call on the UI side.
    const slides: SlideData[] = [];
    for (let idx = 0; idx < totalFrames; idx++) {
      const frame = frames[idx];
      figma.ui.postMessage({ type: 'progress', message: `処理中 (${idx + 1}/${totalFrames}): ${frame.name}` });
      slides.push(await buildSlideData(frame));
      await yieldToMain();
    }

    const masterInfo = detectCommonMaster(slides);
    const useMaster = masterInfo !== null;

    // Pass 2: stream per-slide payloads. UI generates pptxgen instance on
    // export-start (with masterInfo bytes) and addSlide per export-slide.
    figma.ui.postMessage({
      type: 'export-start',
      totalSlides: totalFrames,
      firstWidth: slides[0].width,
      firstHeight: slides[0].height,
      firstName: slides[0].name,
      masterInfo,
    });

    for (let i = 0; i < totalFrames; i++) {
      const s = slides[i];
      let elements: SlideElement[] = s.elements;
      let overrideBackground: { color: RGBColor | null; image: Uint8Array | null } | null = null;
      if (useMaster) {
        const masterEls = masterInfo!.masterElements;
        elements = s.elements.filter(el => !masterEls.some(m => elementsMatch(m, el)));
        overrideBackground = masterInfo!.slideOverrideBackground[i];
      }
      figma.ui.postMessage({
        type: 'export-slide',
        index: i,
        useMaster,
        overrideBackground,
        slide: {
          name: s.name,
          width: s.width,
          height: s.height,
          background: useMaster ? null : s.background,
          backgroundImage: useMaster ? null : s.backgroundImage,
          elements,
        },
      });
      // Drop reference to allow GC of large PNG buffers
      slides[i] = null as any;
      await yieldToMain();
    }
    figma.ui.postMessage({ type: 'export-done', totalSlides: totalFrames });
  } catch (e) {
    figma.ui.postMessage({ type: 'error', message: e instanceof Error ? e.message : String(e) });
  }
};
