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
  imageQueue = [];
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

interface ImageEntry {
  data: Uint8Array;
  hash: string;
  nodeName: string;
  frameName: string;
}

var imageQueue: ImageEntry[] = [];
var imageTotal = 0;
var imageReceived = 0;

async function processImageExport(): Promise<void> {
  if (imageQueue.length === 0) {
    statusEl.textContent = '画像が見つかりませんでした';
    statusEl.style.color = '#ff8080';
    setUiState('idle');
    progressBar.style.display = 'none';
    return;
  }

  setUiState('zipping');
  statusEl.textContent = 'ZIP作成中...';
  var zip = new JSZip();

  var seenKeys: Record<string, boolean> = {};
  var usedPaths: Record<string, boolean> = {};
  var addedCount = 0;

  for (var i = 0; i < imageQueue.length; i++) {
    var entry = imageQueue[i];
    var data = entry.data instanceof Uint8Array ? entry.data : new Uint8Array(entry.data);

    // dedup key: frameName::hash (code.ts と整合)
    var dedupKey = entry.frameName + '::' + entry.hash;
    if (seenKeys[dedupKey]) continue;
    seenKeys[dedupKey] = true;

    // PNG判定 (89 50 4E 47), JPEG判定 (FF D8 FF)
    var ext = '.png';
    if (data.length >= 3 && data[0] === 0xFF && data[1] === 0xD8 && data[2] === 0xFF) {
      ext = '.jpg';
    }

    var folder = sanitizeFileName(entry.frameName);
    var safeName = sanitizeFileName(entry.nodeName);
    var basePath = folder + '/' + safeName;
    var filePath = basePath + ext;

    // 同名ファイルの衝突回避: 未使用名までインクリメント
    var counter = 1;
    while (usedPaths[filePath]) {
      counter++;
      filePath = basePath + '_' + counter + ext;
    }
    usedPaths[filePath] = true;

    zip.file(filePath, data);
    addedCount++;
  }

  var content = await zip.generateAsync({ type: 'blob' });
  downloadBlob(content, 'images.zip');

  statusEl.textContent = addedCount + '個の画像をZIPで書き出し完了';
  statusEl.style.color = '#80ff80';
  setUiState('idle');
  progressBar.style.display = 'none';
  imageQueue = [];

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
      imageQueue = [];
      break;
    case 'progress':
      statusEl.textContent = msg.message;
      updateProgress();
      break;
    case 'error':
      statusEl.textContent = msg.message;
      statusEl.style.color = '#ff8080';
      setUiState('idle');
      progressBar.style.display = 'none';
      break;
    case 'image-export-start':
      imageQueue = [];
      imageReceived = 0;
      imageTotal = msg.total;
      if (imageTotal === 0) {
        statusEl.textContent = '画像が見つかりませんでした';
        statusEl.style.color = '#ff8080';
        setUiState('idle');
        progressBar.style.display = 'none';
      }
      break;
    case 'image-data':
      imageQueue.push({
        data: msg.data instanceof Uint8Array ? msg.data : new Uint8Array(msg.data),
        hash: msg.hash,
        nodeName: msg.nodeName,
        frameName: msg.frameName,
      });
      imageReceived++;
      updateProgress();
      break;
    case 'image-skip':
      imageReceived++;
      statusEl.textContent = '画像取得スキップ: ' + (msg.nodeName || '') + ' (hash不明)';
      updateProgress();
      break;
    case 'image-export-done':
      progressBarFill.style.width = '100%';
      processImageExport().catch(function (err) {
        statusEl.textContent = err instanceof Error ? err.message : String(err);
        statusEl.style.color = '#ff8080';
        setUiState('idle');
        progressBar.style.display = 'none';
        imageQueue = [];
      });
      break;
    default: {
      const _exhaustive: never = msg;
      return _exhaustive;
    }
  }
});
