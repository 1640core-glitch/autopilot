import pptxgen from 'pptxgenjs';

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

async function generatePptx(slides: SlideData[]): Promise<void> {
  const pptx = new pptxgen();

  if (slides.length > 0) {
    const first = slides[0];
    const slideW = 13.33;
    const slideH = slideW * (first.height / first.width);
    pptx.defineLayout({ name: 'CUSTOM', width: slideW, height: slideH });
    pptx.layout = 'CUSTOM';
  }

  for (const slideData of slides) {
    const scale = 13.33 / slideData.width;
    const slide = pptx.addSlide();

    if (slideData.background) {
      slide.background = { color: rgbToHex(slideData.background) };
    }

    for (const el of slideData.elements) {
      const x = el.x * scale;
      const y = el.y * scale;
      const w = Math.max(el.w * scale, 0.01);
      const h = Math.max(el.h * scale, 0.01);

      if (el.type === 'text') {
        slide.addText(el.characters || ' ', {
          x, y, w, h,
          fontSize: el.fontSize,
          fontFace: el.fontFamily,
          bold: el.bold,
          italic: el.italic,
          color: rgbToHex(el.color),
          align: el.align as any,
          valign: 'top',
          wrap: true,
        });
      } else if (el.type === 'rect' || el.type === 'ellipse') {
        const shapeType = el.type === 'ellipse'
          ? 'ellipse'
          : (el.cornerRadius > 0 ? 'roundRect' : 'rect');
        const shapeOpts: any = {
          x, y, w, h,
          fill: el.fill ? { color: rgbToHex(el.fill) } : { type: 'none' },
          line: el.stroke
            ? { color: rgbToHex(el.stroke), width: Math.round(el.strokeWidth * 0.75) }
            : { type: 'none' },
        };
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
        });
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
