import { PDFDocument, PDFName, PDFPage, rgb } from 'pdf-lib';

interface ExportOptions {
  type: 'export';
  outlineText: boolean;
  addCropMarks: boolean;
  addBleed: boolean;
}

figma.showUI(__html__, { width: 280, height: 220, title: 'AI Exporter' });

const BLEED_PT = 3 * 72 / 25.4;
const MARK_LENGTH = 10 * 72 / 25.4;
const MARK_OFFSET = 5;
const MARK_GAP = 1;

function setBox(
  page: PDFPage,
  boxName: string,
  x1: number,
  y1: number,
  x2: number,
  y2: number
): void {
  const arr = page.doc.context.obj([x1, y1, x2, y2]);
  page.node.set(PDFName.of(boxName), arr);
}

function drawCropMarks(page: PDFPage, width: number, height: number): void {
  const o = MARK_OFFSET;
  const g = MARK_GAP;
  const ml = MARK_LENGTH;
  const color = rgb(0, 0, 0);
  const thickness = 0.5;

  // Top-left corner (0, height)
  page.drawLine({ start: { x: -(ml + o), y: height + o }, end: { x: -o, y: height + o }, thickness, color });
  page.drawLine({ start: { x: -(ml + o), y: height + o + g }, end: { x: -o, y: height + o + g }, thickness, color });
  page.drawLine({ start: { x: -o, y: height + o }, end: { x: -o, y: height + o + ml }, thickness, color });
  page.drawLine({ start: { x: -(o + g), y: height + o }, end: { x: -(o + g), y: height + o + ml }, thickness, color });

  // Top-right corner (width, height)
  page.drawLine({ start: { x: width + o, y: height + o }, end: { x: width + o + ml, y: height + o }, thickness, color });
  page.drawLine({ start: { x: width + o, y: height + o + g }, end: { x: width + o + ml, y: height + o + g }, thickness, color });
  page.drawLine({ start: { x: width + o, y: height + o }, end: { x: width + o, y: height + o + ml }, thickness, color });
  page.drawLine({ start: { x: width + o + g, y: height + o }, end: { x: width + o + g, y: height + o + ml }, thickness, color });

  // Bottom-left corner (0, 0)
  page.drawLine({ start: { x: -(ml + o), y: -o }, end: { x: -o, y: -o }, thickness, color });
  page.drawLine({ start: { x: -(ml + o), y: -(o + g) }, end: { x: -o, y: -(o + g) }, thickness, color });
  page.drawLine({ start: { x: -o, y: -o }, end: { x: -o, y: -(o + ml) }, thickness, color });
  page.drawLine({ start: { x: -(o + g), y: -o }, end: { x: -(o + g), y: -(o + ml) }, thickness, color });

  // Bottom-right corner (width, 0)
  page.drawLine({ start: { x: width + o, y: -o }, end: { x: width + o + ml, y: -o }, thickness, color });
  page.drawLine({ start: { x: width + o, y: -(o + g) }, end: { x: width + o + ml, y: -(o + g) }, thickness, color });
  page.drawLine({ start: { x: width + o, y: -o }, end: { x: width + o, y: -(o + ml) }, thickness, color });
  page.drawLine({ start: { x: width + o + g, y: -o }, end: { x: width + o + g, y: -(o + ml) }, thickness, color });

  // Top center (width/2, height)
  const cx = width / 2;
  page.drawLine({ start: { x: cx - g / 2, y: height + o }, end: { x: cx - g / 2, y: height + o + ml }, thickness, color });
  page.drawLine({ start: { x: cx + g / 2, y: height + o }, end: { x: cx + g / 2, y: height + o + ml }, thickness, color });

  // Bottom center (width/2, 0)
  page.drawLine({ start: { x: cx - g / 2, y: -o }, end: { x: cx - g / 2, y: -(o + ml) }, thickness, color });
  page.drawLine({ start: { x: cx + g / 2, y: -o }, end: { x: cx + g / 2, y: -(o + ml) }, thickness, color });

  // Left center (0, height/2)
  const cy = height / 2;
  page.drawLine({ start: { x: -o, y: cy - g / 2 }, end: { x: -(o + ml), y: cy - g / 2 }, thickness, color });
  page.drawLine({ start: { x: -o, y: cy + g / 2 }, end: { x: -(o + ml), y: cy + g / 2 }, thickness, color });

  // Right center (width, height/2)
  page.drawLine({ start: { x: width + o, y: cy - g / 2 }, end: { x: width + o + ml, y: cy - g / 2 }, thickness, color });
  page.drawLine({ start: { x: width + o, y: cy + g / 2 }, end: { x: width + o + ml, y: cy + g / 2 }, thickness, color });
}

figma.ui.onmessage = async (msg: unknown) => {
  const options = msg as ExportOptions;
  if (options.type !== 'export') return;

  const selection = figma.currentPage.selection;
  if (selection.length !== 1) {
    figma.ui.postMessage({ type: 'error', message: 'フレームを1つ選択してください' });
    return;
  }

  const node = selection[0];
  if (node.type !== 'FRAME' && node.type !== 'COMPONENT') {
    figma.ui.postMessage({ type: 'error', message: '選択はフレームまたはコンポーネントにしてください' });
    return;
  }

  figma.ui.postMessage({ type: 'progress', message: 'PDFを書き出し中...' });

  try {
    let pdfBytes: Uint8Array;
    if (options.outlineText) {
      pdfBytes = await node.exportAsync({ format: 'PDF' });
    } else {
      // TODO: editable text requires svg2pdf.js integration
      await node.exportAsync({ format: 'SVG_STRING', svgOutlineText: false });
      pdfBytes = await node.exportAsync({ format: 'PDF' });
    }

    figma.ui.postMessage({ type: 'progress', message: 'PDF処理中...' });

    const doc = await PDFDocument.load(pdfBytes);
    const page = doc.getPage(0);
    const { width, height } = page.getSize();

    setBox(page, 'TrimBox', 0, 0, width, height);
    if (options.addBleed) {
      setBox(page, 'BleedBox', -BLEED_PT, -BLEED_PT, width + BLEED_PT, height + BLEED_PT);
      setBox(page, 'MediaBox', -BLEED_PT - 10, -BLEED_PT - 10, width + BLEED_PT + 10, height + BLEED_PT + 10);
    } else {
      setBox(page, 'MediaBox', 0, 0, width, height);
    }

    if (options.addCropMarks) {
      drawCropMarks(page, width, height);
    }

    figma.ui.postMessage({ type: 'progress', message: '書き出し中...' });

    const outBytes = await doc.save();
    const fileName = `${node.name}.ai`;
    figma.ui.postMessage({ type: 'download', bytes: Array.from(outBytes), fileName });
    figma.ui.postMessage({ type: 'done' });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    figma.ui.postMessage({ type: 'error', message });
  }
};
