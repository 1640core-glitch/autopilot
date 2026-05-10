import JSZip from 'jszip';
import { PluginMessage, UIMessage } from './messages';
import { sanitizeFileName } from './sanitize';

function requireEl<T extends HTMLElement>(id: string): T {
  var el = document.getElementById(id);
  if (!el) throw new Error('Required element not found: #' + id);
  return el as T;
}

var exportBtn = requireEl<HTMLButtonElement>('export-btn');
var cancelBtn = requireEl<HTMLButtonElement>('cancel-btn');
var statusEl = requireEl<HTMLElement>('status');
var selectionInfoEl = requireEl<HTMLElement>('selection-info');
var progressBar = requireEl<HTMLElement>('progress-bar');
var progressBarFill = requireEl<HTMLElement>('progress-bar-fill');

function postPlugin(msg: PluginMessage): void {
  parent.postMessage({ pluginMessage: msg }, '*');
}

type UiState = 'idle' | 'exporting' | 'zipping';
var uiState: UiState = 'idle';

function setUiState(next: UiState): void {
  uiState = next;
  if (next === 'idle') {
    exportBtn.disabled = false;
    cancelBtn.disabled = true;
  } else {
    exportBtn.disabled = true;
    cancelBtn.disabled = false;
  }
}

cancelBtn.addEventListener('click', function () {
  if (uiState === 'idle') return;
  cancelBtn.disabled = true;
  statusEl.textContent = 'キャンセル中...';
  postPlugin({ type: 'cancel-export' });
});

exportBtn.addEventListener('click', function () {
  setUiState('exporting');
  statusEl.textContent = '画像を収集中...';
  statusEl.style.color = '#aaaaaa';
  progressBar.style.display = 'block';
  progressBarFill.style.width = '0%';
  resetZipState();
  imageTotal = 0;
  imageReceived = 0;
  postPlugin({ type: 'export-images' });
});

function downloadBlob(blob: Blob, fileName: string): void {
  var url = URL.createObjectURL(blob);
  var a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

interface ZipEntry {
  path: string;
  data: Uint8Array;
}

var entries: ZipEntry[] = [];
var seenKeys: Record<string, boolean> = {};
var usedPaths: Record<string, boolean> = {};
var imageTotal = 0;
var imageReceived = 0;

function resetZipState(): void {
  entries = [];
  seenKeys = {};
  usedPaths = {};
}

function detectExtension(data: Uint8Array): string {
  // PNG判定 (89 50 4E 47), JPEG判定 (FF D8 FF)
  if (data.length >= 3 && data[0] === 0xFF && data[1] === 0xD8 && data[2] === 0xFF) {
    return '.jpg';
  }
  return '.png';
}

function resolveFileName(
  frameName: string,
  nodeName: string,
  ext: string,
  usedNames: Record<string, boolean>,
): string {
  var folder = sanitizeFileName(frameName);
  var safeName = sanitizeFileName(nodeName);
  var basePath = folder + '/' + safeName;
  var filePath = basePath + ext;
  var counter = 1;
  while (usedNames[filePath]) {
    counter++;
    filePath = basePath + '_' + counter + ext;
  }
  usedNames[filePath] = true;
  return filePath;
}

async function buildZip(
  zipEntries: ZipEntry[],
  onUpdate: (percent: number) => void,
): Promise<Blob> {
  var zip = new JSZip();
  for (var i = 0; i < zipEntries.length; i++) {
    zip.file(zipEntries[i].path, zipEntries[i].data);
  }
  return zip.generateAsync({ type: 'blob' }, function (metadata) {
    onUpdate(Math.round(metadata.percent));
  });
}

function addImageToZip(
  rawData: Uint8Array | ArrayBuffer,
  hash: string,
  nodeName: string,
  frameName: string,
): void {
  var data = rawData instanceof Uint8Array ? rawData : new Uint8Array(rawData);

  // dedup key: frameName::hash (code.ts と整合)
  var dedupKey = frameName + '::' + hash;
  if (seenKeys[dedupKey]) return;
  seenKeys[dedupKey] = true;

  var ext = detectExtension(data);
  var filePath = resolveFileName(frameName, nodeName, ext, usedPaths);
  entries.push({ path: filePath, data: data });
}

async function finalizeZip(): Promise<void> {
  if (entries.length === 0) {
    statusEl.textContent = '画像が見つかりませんでした';
    statusEl.style.color = '#ff8080';
    setUiState('idle');
    progressBar.style.display = 'none';
    resetZipState();
    return;
  }

  setUiState('zipping');
  statusEl.textContent = 'ZIP作成中... 0%';

  var addedCount = entries.length;
  var content = await buildZip(entries, function (pct) {
    progressBarFill.style.width = pct + '%';
    statusEl.textContent = 'ZIP作成中... ' + pct + '%';
  });
  downloadBlob(content, 'images.zip');

  statusEl.textContent = addedCount + '個の画像をZIPで書き出し完了';
  statusEl.style.color = '#80ff80';
  setUiState('idle');
  progressBar.style.display = 'none';
  resetZipState();

  setTimeout(function () {
    statusEl.textContent = '';
    statusEl.style.color = '#aaaaaa';
  }, 5000);
}

function updateProgress(): void {
  if (imageTotal > 0) {
    var pct = Math.round((imageReceived / imageTotal) * 100);
    progressBarFill.style.width = pct + '%';
  }
}

window.addEventListener('message', function (event: MessageEvent) {
  var msg = event.data.pluginMessage as UIMessage | undefined;
  if (!msg) return;

  switch (msg.type) {
    case 'selection': {
      if (msg.count === 1) {
        selectionInfoEl.textContent = msg.names[0];
      } else {
        selectionInfoEl.textContent = msg.count + '個のフレームを選択中';
      }
      selectionInfoEl.style.color = '#ffffff';
      // exporting/zipping 中は disabled を変更しない
      if (uiState === 'idle') {
        exportBtn.disabled = false;
      }
      break;
    }
    case 'no-selection':
      selectionInfoEl.textContent = 'フレームを選択してください';
      selectionInfoEl.style.color = '#888888';
      if (uiState === 'idle') {
        exportBtn.disabled = true;
      }
      break;
    case 'export-cancelled':
      statusEl.textContent = msg.message || 'キャンセルしました';
      statusEl.style.color = '#ffaa55';
      setUiState('idle');
      progressBar.style.display = 'none';
      resetZipState();
      break;
    case 'progress':
      // 進捗表示は image-data / image-skip 受信時に UI 側で生成するため未使用
      break;
    case 'error':
      statusEl.textContent = msg.message;
      statusEl.style.color = '#ff8080';
      setUiState('idle');
      progressBar.style.display = 'none';
      break;
    case 'image-export-start':
      resetZipState();
      imageReceived = 0;
      imageTotal = msg.total;
      // total=0 の通知は finalizeZip の entries.length===0 経路に集約（U3）
      break;
    case 'image-data':
      addImageToZip(msg.data, msg.hash, msg.nodeName, msg.frameName);
      imageReceived++;
      statusEl.textContent =
        '画像取得中... (' + imageReceived + '/' + imageTotal + ') ' + (msg.nodeName || '');
      updateProgress();
      break;
    case 'image-skip':
      imageReceived++;
      statusEl.textContent =
        '画像取得スキップ (' +
        imageReceived +
        '/' +
        imageTotal +
        '): ' +
        (msg.nodeName || '') +
        ' (hash不明)';
      updateProgress();
      break;
    case 'image-export-done':
      progressBarFill.style.width = '100%';
      finalizeZip().catch(function (err) {
        statusEl.textContent = err instanceof Error ? err.message : String(err);
        statusEl.style.color = '#ff8080';
        setUiState('idle');
        progressBar.style.display = 'none';
        resetZipState();
      });
      break;
    default: {
      const _exhaustive: never = msg;
      return _exhaustive;
    }
  }
});
