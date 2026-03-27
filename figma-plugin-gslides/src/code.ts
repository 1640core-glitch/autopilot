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

figma.showUI(__html__, { width: 360, height: 480, title: 'Export to Google Slides' });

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
  if ('cornerRadius' in node && typeof (node as any).cornerRadius === 'number') {
    return (node as any).cornerRadius as number;
  }
  return 0;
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

    // Find end of this run (same style)
    let j = i + 1;
    while (j < len) {
      const nextFs = t.getRangeFontSize(j, j + 1);
      const nextFn = t.getRangeFontName(j, j + 1);
      if (typeof nextFs !== 'number' || nextFs !== fs) break;
      if (!nextFn || typeof nextFn !== 'object' || !('family' in nextFn)) break;
      const nfn = nextFn as FontName;
      if (nfn.family !== fn.family || nfn.style !== fn.style) break;
      j++;
    }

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
    case 'ARROW_LINES': return 'open';
    case 'ARROW_EQUILATERAL': return 'block';
    case 'TRIANGLE_FILLED': return 'block';
    case 'DIAMOND_FILLED': return 'diamond';
    case 'CIRCLE_FILLED': return 'oval';
    default: return 'none';
  }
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

async function traverseNode(node: SceneNode, frame: FrameNode, elements: SlideElement[]): Promise<void> {
  if (!node.visible) return;

  const bbox = node.absoluteBoundingBox;
  const frameBbox = frame.absoluteBoundingBox;
  if (!bbox || !frameBbox) return;
  const x = bbox.x - frameBbox.x;
  const y = bbox.y - frameBbox.y;
  const w = bbox.width;
  const h = bbox.height;
  const opacity = getNodeOpacity(node);

  // TEXT node
  if (node.type === 'TEXT') {
    const t = node as TextNode;

    if (nodeUsesIconFont(t)) {
      try {
        const bytes = await (node as any).exportAsync({ format: 'PNG', constraint: { type: 'SCALE', value: 2 } });
        elements.push({ type: 'image', x, y, w, h, data: Array.from(bytes), opacity });
      } catch (e) { /* skip */ }
      return;
    }

    // Gradient or non-solid fills cannot be reproduced as PPTX text color → export as image
    const textFills = t.fills;
    if (Array.isArray(textFills) && textFills.length > 0) {
      const visibleFills = (textFills as Paint[]).filter((f: Paint) => f.visible !== false);
      if (visibleFills.length > 0 && visibleFills.some((f: Paint) => f.type !== 'SOLID')) {
        try {
          const bytes = await (node as any).exportAsync({ format: 'PNG', constraint: { type: 'SCALE', value: 2 } });
          elements.push({ type: 'image', x, y, w, h, data: Array.from(bytes), opacity });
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

    elements.push({
      type: 'text', x, y, w, h,
      characters: t.characters, fontSize, fontFamily: fontName.family,
      bold, italic, color, align, lineHeight: lhValue, letterSpacing: lsValue,
      segments, opacity, textAutoResize, textAlignVertical,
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
      });
      return;
    }
    // Non-solid fills (gradient, image) -> export as PNG
    try {
      const bytes = await (node as any).exportAsync({ format: 'PNG', constraint: { type: 'SCALE', value: 2 } });
      elements.push({ type: 'image', x, y, w, h, data: Array.from(bytes), opacity });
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
    const a = transform[0][0];
    const b = transform[1][0];
    const flipH = a < -0.001;
    const flipV = b < -0.001;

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
    });
    return;
  }

  // VECTOR / other shape nodes -> export as PNG
  if (node.type === 'VECTOR' || node.type === 'STAR' || node.type === 'POLYGON' || node.type === 'BOOLEAN_OPERATION') {
    try {
      const bytes = await (node as any).exportAsync({ format: 'PNG', constraint: { type: 'SCALE', value: 2 } });
      elements.push({ type: 'image', x, y, w, h, data: Array.from(bytes), opacity });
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
          });
        }
      } else if (hasAnyVisibleFill(container)) {
        // Container has gradient/image fill -> export entire container as PNG background
        // But still recurse children on top, so we only export the container itself
        // We use exportAsync on the node with children hidden? No, just export as image.
        // Actually for containers with non-solid fills, export the fill as an image
        try {
          const bytes = await (node as any).exportAsync({ format: 'PNG', constraint: { type: 'SCALE', value: 2 } });
          elements.push({ type: 'image', x, y, w, h, data: Array.from(bytes), opacity });
          // Don't recurse children since the PNG includes everything
          return;
        } catch (e) { /* skip, fall through to recurse children */ }
      }
    }

    // Recurse children
    for (const child of container.children) {
      await traverseNode(child, frame, elements);
    }
    return;
  }

  // Fallback: export as PNG
  try {
    const bytes = await (node as any).exportAsync({ format: 'PNG', constraint: { type: 'SCALE', value: 2 } });
    elements.push({ type: 'image', x, y, w, h, data: Array.from(bytes), opacity });
  } catch (e) { /* skip */ }
}

async function buildSlideData(frame: FrameNode): Promise<SlideData> {
  let background: RGBColor | null = null;
  let backgroundImage: number[] | null = null;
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
      // Frame has non-solid background (gradient, image) -> export frame background as image
      // Create a temporary clone to export just the background
      try {
        // Export the entire frame as a background image, then overlay elements
        const bytes = await frame.exportAsync({ format: 'PNG', constraint: { type: 'SCALE', value: 2 } });
        backgroundImage = Array.from(bytes);
      } catch (e) { /* skip */ }
    }
  }

  const elements: SlideElement[] = [];

  if (!backgroundImage) {
    // Only traverse children if we didn't capture the whole frame as background
    for (const child of frame.children) {
      await traverseNode(child, frame, elements);
    }
  }

  return { name: frame.name, width: frame.width, height: frame.height, background, backgroundImage, elements };
}

figma.ui.onmessage = async (msg: any) => {
  if (msg.type !== 'start-export') return;
  const frames = getSelectedFrames();
  if (frames.length === 0) {
    figma.ui.postMessage({ type: 'error', message: 'フレームを選択してください' });
    return;
  }
  try {
    const slides: SlideData[] = [];
    for (const frame of frames) {
      figma.ui.postMessage({ type: 'progress', message: `処理中: ${frame.name}` });
      slides.push(await buildSlideData(frame));
    }
    figma.ui.postMessage({ type: 'export-data', slides });
  } catch (e) {
    figma.ui.postMessage({ type: 'error', message: e instanceof Error ? e.message : String(e) });
  }
};
