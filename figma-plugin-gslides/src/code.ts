interface RGBColor { r: number; g: number; b: number; a: number; }

type TextAlign = 'left' | 'center' | 'right' | 'justify';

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
}

interface ShapeElement {
  type: 'rect' | 'ellipse';
  x: number; y: number; w: number; h: number;
  fill: RGBColor | null;
  stroke: RGBColor | null;
  strokeWidth: number;
  cornerRadius: number;
}

interface ImageElement {
  type: 'image';
  x: number; y: number; w: number; h: number;
  data: number[];
}

interface SlideData {
  name: string;
  width: number;
  height: number;
  background: RGBColor | null;
  elements: (TextElement | ShapeElement | ImageElement)[];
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

async function traverseNode(node: SceneNode, frame: FrameNode, elements: (TextElement | ShapeElement | ImageElement)[]): Promise<void> {
  if (!node.visible) return;

  const bbox = node.absoluteBoundingBox;
  const frameBbox = frame.absoluteBoundingBox;
  if (!bbox || !frameBbox) return;
  const x = bbox.x - frameBbox.x;
  const y = bbox.y - frameBbox.y;
  const w = bbox.width;
  const h = bbox.height;

  if (node.type === 'TEXT') {
    const t = node as TextNode;
    const fontSize = t.fontSize === figma.mixed ? 12 : (t.fontSize as number);
    const fontName = t.fontName === figma.mixed
      ? { family: 'Arial', style: 'Regular' }
      : (t.fontName as FontName);
    const fills = t.fills;
    let color: RGBColor = { r: 0, g: 0, b: 0, a: 1 };
    if (Array.isArray(fills) && fills.length > 0 && fills[0].type === 'SOLID') {
      const s = fills[0] as SolidPaint;
      color = { r: s.color.r, g: s.color.g, b: s.color.b, a: s.opacity ?? 1 };
    }
    const bold = fontName.style.toLowerCase().includes('bold');
    const italic = fontName.style.toLowerCase().includes('italic');
    const rawAlign = t.textAlignHorizontal;
    const align: TextAlign = rawAlign === 'LEFT' ? 'left'
      : rawAlign === 'CENTER' ? 'center'
      : rawAlign === 'RIGHT' ? 'right'
      : rawAlign === 'JUSTIFIED' ? 'justify'
      : 'left';
    elements.push({ type: 'text', x, y, w, h, characters: t.characters, fontSize, fontFamily: fontName.family, bold, italic, color, align });
    return;
  }

  if (node.type === 'RECTANGLE' || node.type === 'ELLIPSE') {
    const s = node as RectangleNode | EllipseNode;
    const fills = s.fills;
    const hasNonSolid = Array.isArray(fills) && fills.some((f: Paint) => f.type !== 'SOLID');
    if (!hasNonSolid) {
      let fill: RGBColor | null = null;
      if (Array.isArray(fills) && fills.length > 0 && fills[0].type === 'SOLID' && fills[0].visible !== false) {
        const sp = fills[0] as SolidPaint;
        fill = { r: sp.color.r, g: sp.color.g, b: sp.color.b, a: sp.opacity ?? 1 };
      }
      const strokes = s.strokes;
      let stroke: RGBColor | null = null;
      if (Array.isArray(strokes) && strokes.length > 0 && strokes[0].type === 'SOLID' && strokes[0].visible !== false) {
        const sp = strokes[0] as SolidPaint;
        stroke = { r: sp.color.r, g: sp.color.g, b: sp.color.b, a: sp.opacity ?? 1 };
      }
      const cornerRadius = ('cornerRadius' in s && typeof (s as any).cornerRadius === 'number') ? (s as any).cornerRadius as number : 0;
      const strokeWidth = typeof s.strokeWeight === 'number' ? s.strokeWeight : 0;
      elements.push({ type: node.type === 'RECTANGLE' ? 'rect' : 'ellipse', x, y, w, h, fill, stroke, strokeWidth, cornerRadius });
      return;
    }
  }

  if (['FRAME', 'GROUP', 'COMPONENT', 'INSTANCE', 'COMPONENT_SET'].includes(node.type)) {
    if ('children' in node) {
      for (const child of (node as FrameNode).children) {
        await traverseNode(child, frame, elements);
      }
    }
    return;
  }

  try {
    const bytes = await (node as any).exportAsync({ format: 'PNG' });
    elements.push({ type: 'image', x, y, w, h, data: Array.from(bytes) });
  } catch (e) {
    // Skip nodes that cannot be exported
  }
}

async function buildSlideData(frame: FrameNode): Promise<SlideData> {
  let background: RGBColor | null = null;
  const fills = frame.fills;
  if (Array.isArray(fills)) {
    for (const f of fills) {
      if (f.type === 'SOLID' && f.visible !== false) {
        background = { r: f.color.r, g: f.color.g, b: f.color.b, a: f.opacity ?? 1 };
        break;
      }
    }
  }

  const elements: (TextElement | ShapeElement | ImageElement)[] = [];
  await traverseNode(frame, frame, elements);

  return { name: frame.name, width: frame.width, height: frame.height, background, elements };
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
