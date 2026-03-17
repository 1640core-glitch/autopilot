const exportBtn = document.getElementById('export-btn') as HTMLButtonElement;
const outlineTextEl = document.getElementById('outline-text') as HTMLInputElement;
const addCropMarksEl = document.getElementById('add-crop-marks') as HTMLInputElement;
const addBleedEl = document.getElementById('add-bleed') as HTMLInputElement;
const statusEl = document.getElementById('status') as HTMLElement;

exportBtn.addEventListener('click', () => {
  parent.postMessage(
    {
      pluginMessage: {
        type: 'export',
        outlineText: outlineTextEl.checked,
        addCropMarks: addCropMarksEl.checked,
        addBleed: addBleedEl.checked,
      },
    },
    '*'
  );
});

window.addEventListener('message', (event: MessageEvent) => {
  const msg = event.data.pluginMessage as
    | { type: 'progress'; message: string }
    | { type: 'error'; message: string }
    | { type: 'done' }
    | { type: 'download'; bytes: number[]; fileName: string }
    | undefined;

  if (!msg) return;

  switch (msg.type) {
    case 'progress':
      statusEl.textContent = msg.message;
      break;
    case 'error':
      statusEl.textContent = msg.message;
      break;
    case 'done':
      statusEl.textContent = '書き出し完了';
      break;
    case 'download': {
      const blob = new Blob([new Uint8Array(msg.bytes)], { type: 'application/pdf' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = msg.fileName;
      a.click();
      URL.revokeObjectURL(url);
      parent.postMessage({ pluginMessage: { type: 'done' } }, '*');
      break;
    }
  }
});
