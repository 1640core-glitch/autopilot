import { PDFDocument, rgb } from "pdf-lib";

const outlineTextEl = document.getElementById("outline-text") as HTMLInputElement;
const addCropMarksEl = document.getElementById("add-crop-marks") as HTMLInputElement;
const bleedMmEl = document.getElementById("bleed-mm") as HTMLInputElement;
const bleedSettingEl = document.getElementById("bleed-setting") as HTMLElement;
const exportBtn = document.getElementById("export-btn") as HTMLButtonElement;
const progressEl = document.getElementById("progress") as HTMLElement;
const noSelectionEl = document.getElementById("no-selection") as HTMLElement;
const selectionDetailsEl = document.getElementById("selection-details") as HTMLElement;
const frameNameEl = document.getElementById("frame-name") as HTMLElement;
const frameSizeEl = document.getElementById("frame-size") as HTMLElement;
const errorMsgEl = document.getElementById("error-msg") as HTMLElement;

const PX_PER_MM = 72 / 25.4;

function pxToMm(px: number): string {
  return (px / PX_PER_MM).toFixed(1);
}

function showProgress(show: boolean): void {
  exportBtn.hidden = show;
  progressEl.hidden = !show;
}

function showError(message: string): void {
  errorMsgEl.textContent = message;
  errorMsgEl.hidden = false;
}

function clearError(): void {
  errorMsgEl.hidden = true;
  errorMsgEl.textContent = "";
}

addCropMarksEl.addEventListener("change", () => {
  bleedSettingEl.hidden = !addCropMarksEl.checked;
});

exportBtn.addEventListener("click", () => {
  clearError();
  const data = {
    outlineText: outlineTextEl.checked,
    addCropMarks: addCropMarksEl.checked,
    bleedMm: parseFloat(bleedMmEl.value),
  };
  parent.postMessage({ pluginMessage: { type: "export", data } }, "*");
  showProgress(true);
});

window.onmessage = (event: MessageEvent) => {
  const msg = event.data.pluginMessage;
  if (!msg) return;

  switch (msg.type) {
    case "selection-info": {
      const { name, width, height } = msg.data as { name: string; width: number; height: number };
      frameNameEl.textContent = name;
      frameSizeEl.textContent = `${pxToMm(width)} × ${pxToMm(height)} mm`;
      noSelectionEl.hidden = true;
      selectionDetailsEl.hidden = false;
      break;
    }
    case "no-selection": {
      noSelectionEl.hidden = false;
      selectionDetailsEl.hidden = true;
      break;
    }
    case "export-complete": {
      void handleExportComplete(msg.data as {
        bytes: number[];
        fileName: string;
        trimWidthPt: number;
        trimHeightPt: number;
        bleedMm: number;
        addCropMarks: boolean;
      });
      break;
    }
    case "export-error": {
      const { message } = msg.data as { message: string };
      showProgress(false);
      showError(message);
      break;
    }
  }
};

async function handleExportComplete(data: {
  bytes: number[];
  fileName: string;
  trimWidthPt: number;
  trimHeightPt: number;
  bleedMm: number;
  addCropMarks: boolean;
}): Promise<void> {
  try {
    const pdfBytes = new Uint8Array(data.bytes);
    const pdfDoc = await PDFDocument.load(pdfBytes);
    const page = pdfDoc.getPages()[0];

    if (data.addCropMarks) {
      const mmToPt = (mm: number) => mm * 72 / 25.4;

      const trimW = data.trimWidthPt;
      const trimH = data.trimHeightPt;
      const bleedPt = data.bleedMm * 72 / 25.4;
      const markLenPt = mmToPt(10);
      const markOffsetPt = mmToPt(13);

      const totalW = trimW + 2 * bleedPt + 2 * markOffsetPt;
      const totalH = trimH + 2 * bleedPt + 2 * markOffsetPt;

      const contentOffsetX = markOffsetPt;
      const contentOffsetY = markOffsetPt;

      page.setMediaBox(0, 0, totalW, totalH);
      page.translateContent(contentOffsetX, contentOffsetY);

      const trimX = markOffsetPt + bleedPt;
      const trimY = markOffsetPt + bleedPt;

      page.setTrimBox(trimX, trimY, trimX + trimW, trimY + trimH);
      page.setBleedBox(
        markOffsetPt,
        markOffsetPt,
        markOffsetPt + trimW + 2 * bleedPt,
        markOffsetPt + trimH + 2 * bleedPt,
      );

      const lineOpts = { thickness: 0.283, color: rgb(0, 0, 0) };

      const rightX = trimX + trimW;
      const topY = trimY + trimH;
      const centerX = trimX + trimW / 2;
      const centerY = trimY + trimH / 2;

      const lines: Array<{ start: { x: number; y: number }; end: { x: number; y: number } }> = [
        { start: { x: trimX - markLenPt, y: trimY }, end: { x: trimX, y: trimY } },
        { start: { x: trimX, y: trimY - markLenPt }, end: { x: trimX, y: trimY } },
        { start: { x: trimX - bleedPt - markLenPt, y: trimY - bleedPt }, end: { x: trimX - bleedPt, y: trimY - bleedPt } },
        { start: { x: trimX - bleedPt, y: trimY - bleedPt - markLenPt }, end: { x: trimX - bleedPt, y: trimY - bleedPt } },

        { start: { x: rightX, y: trimY }, end: { x: rightX + markLenPt, y: trimY } },
        { start: { x: rightX, y: trimY - markLenPt }, end: { x: rightX, y: trimY } },
        { start: { x: rightX + bleedPt, y: trimY - bleedPt }, end: { x: rightX + bleedPt + markLenPt, y: trimY - bleedPt } },
        { start: { x: rightX + bleedPt, y: trimY - bleedPt - markLenPt }, end: { x: rightX + bleedPt, y: trimY - bleedPt } },

        { start: { x: trimX - markLenPt, y: topY }, end: { x: trimX, y: topY } },
        { start: { x: trimX, y: topY }, end: { x: trimX, y: topY + markLenPt } },
        { start: { x: trimX - bleedPt - markLenPt, y: topY + bleedPt }, end: { x: trimX - bleedPt, y: topY + bleedPt } },
        { start: { x: trimX - bleedPt, y: topY + bleedPt }, end: { x: trimX - bleedPt, y: topY + bleedPt + markLenPt } },

        { start: { x: rightX, y: topY }, end: { x: rightX + markLenPt, y: topY } },
        { start: { x: rightX, y: topY }, end: { x: rightX, y: topY + markLenPt } },
        { start: { x: rightX + bleedPt, y: topY + bleedPt }, end: { x: rightX + bleedPt + markLenPt, y: topY + bleedPt } },
        { start: { x: rightX + bleedPt, y: topY + bleedPt }, end: { x: rightX + bleedPt, y: topY + bleedPt + markLenPt } },

        { start: { x: centerX, y: trimY - bleedPt - markLenPt }, end: { x: centerX, y: trimY + markLenPt } },
        { start: { x: centerX - markLenPt, y: trimY - bleedPt }, end: { x: centerX + markLenPt, y: trimY - bleedPt } },

        { start: { x: centerX, y: topY - markLenPt }, end: { x: centerX, y: topY + bleedPt + markLenPt } },
        { start: { x: centerX - markLenPt, y: topY + bleedPt }, end: { x: centerX + markLenPt, y: topY + bleedPt } },

        { start: { x: trimX - bleedPt - markLenPt, y: centerY }, end: { x: trimX + markLenPt, y: centerY } },
        { start: { x: trimX - bleedPt, y: centerY - markLenPt }, end: { x: trimX - bleedPt, y: centerY + markLenPt } },

        { start: { x: rightX - markLenPt, y: centerY }, end: { x: rightX + bleedPt + markLenPt, y: centerY } },
        { start: { x: rightX + bleedPt, y: centerY - markLenPt }, end: { x: rightX + bleedPt, y: centerY + markLenPt } },
      ];

      for (const line of lines) {
        page.drawLine({ ...line, ...lineOpts });
      }
    }

    pdfDoc.setCreator("Figma AI Exporter Plugin");
    pdfDoc.setProducer("pdf-lib");

    const finalBytes = await pdfDoc.save();
    const blob = new Blob([finalBytes], { type: "application/pdf" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = data.fileName + ".ai";
    a.click();
    URL.revokeObjectURL(url);
    showProgress(false);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    showError(message);
    showProgress(false);
  }
}
