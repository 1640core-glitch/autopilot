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

const PX_PER_MM = 96 / 25.4;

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
      showProgress(false);
      clearError();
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
