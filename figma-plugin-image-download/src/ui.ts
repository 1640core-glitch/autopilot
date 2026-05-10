import JSZip from 'jszip';

var exportBtn = document.getElementById('export-btn') as HTMLButtonElement;
var cancelBtn = document.getElementById('cancel-btn') as HTMLButtonElement;
var statusEl = document.getElementById('status') as HTMLElement;
var selectionInfoEl = document.getElementById('selection-info') as HTMLElement;
var progressBar = document.getElementById('progress-bar') as HTMLElement;
var progressBarFill = document.getElementById('progress-bar-fill') as HTMLElement;
var phaseLabelEl = document.getElementById('phase-label') as HTMLElement;

var statusTimeoutId: number | null = null;
function setStatus(text: string, color: string): void {
  if (statusTimeoutId !== null) {
    clearTimeout(statusTimeoutId);
    statusTimeoutId = null;
  }
  statusEl.textContent = text;
  statusEl.style.color = color;
}
function scheduleStatusClear(ms: number): void {
  if (statusTimeoutId !== null) clearTimeout(statusTimeoutId);
  statusTimeoutId = window.setTimeout(function () {
    statusEl.textContent = '';
    statusEl.style.color = '#aaaaaa';
    statusTimeoutId = null;
  }, ms);
}

function setPhase(phase: '' | 'collect' | 'convert' | 'zip', current: number, total: number): void {
  if (!phase) {
    phaseLabelEl.textContent = '';
    progressBarFill.style.width = '0%';
    return;
  }
  var label = phase === 'collect' ? '収集' : phase === 'convert' ? '変換' : 'zip 圧縮';
  phaseLabelEl.textContent = label + ' (' + current + '/' + total + ')';
  var pct = total > 0 ? Math.round((current / total) * 100) : 0;
  progressBarFill.style.width = pct + '%';
}

function resetUiToReady(): void {
  exportBtn.disabled = false;
  exportBtn.style.display = 'block';
  cancelBtn.style.display = 'none';
  progressBar.style.display = 'none';
  progressBarFill.style.width = '0%';
  phaseLabelEl.textContent = '';
}

var cancelRequested = false;
var qualityRow = document.getElementById('quality-row') as HTMLElement;
var qualityInput = document.getElementById('quality-input') as HTMLInputElement;
var qualityDisplay = document.getElementById('quality-display') as HTMLElement;
var dedupCheckbox = document.getElementById('dedup-checkbox') as HTMLInputElement;

function getSelectedFormat(): 'original' | 'png' | 'jpg' {
  var radios = document.querySelectorAll('input[name="format"]') as NodeListOf<HTMLInputElement>;
  for (var i = 0; i < radios.length; i++) {
    if (radios[i].checked) return radios[i].value as 'original' | 'png' | 'jpg';
  }
  return 'original';
}

document.querySelectorAll('input[name="format"]').forEach(function (radio) {
  (radio as HTMLInputElement).addEventListener('change', function () {
    qualityRow.style.display = getSelectedFormat() === 'jpg' ? 'flex' : 'none';
  });
});

qualityInput.addEventListener('input', function () {
  qualityDisplay.textContent = qualityInput.value;
});

exportBtn.addEventListener('click', function () {
  exportBtn.disabled = true;
  exportBtn.style.display = 'none';
  cancelBtn.style.display = 'block';
  cancelBtn.disabled = false;
  cancelRequested = false;
  setStatus('画像を収集中...', '#aaaaaa');
  progressBar.style.display = 'block';
  progressBarFill.style.width = '0%';
  phaseLabelEl.textContent = '';
  imageQueue = [];
  imageTotal = 0;
  currentFormat = getSelectedFormat();
  currentQuality = parseFloat(qualityInput.value);
  currentDedup = dedupCheckbox.checked;
  parent.postMessage(
    { pluginMessage: { type: 'export-images', dedup: dedupCheckbox.checked } },
    '*'
  );
});

cancelBtn.addEventListener('click', function () {
  cancelRequested = true;
  cancelBtn.disabled = true;
  setStatus('キャンセル中...', '#aaaaaa');
  parent.postMessage({ pluginMessage: { type: 'cancel' } }, '*');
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

// convertImage 並列度上限。Canvas decode/encode の同時実行数を 3〜5 の範囲で 4 に固定。
var CONVERT_CONCURRENCY = 4;

var imageQueue: ImageEntry[] = [];
var imageTotal = 0;
var currentFormat: 'original' | 'png' | 'jpg' = 'original';
var currentQuality = 0.8;
var currentDedup = true;

function detectExtension(data: Uint8Array): string {
  if (
    data.length >= 4 &&
    data[0] === 0x89 &&
    data[1] === 0x50 &&
    data[2] === 0x4e &&
    data[3] === 0x47
  ) {
    return '.png';
  }
  if (data.length >= 3 && data[0] === 0xff && data[1] === 0xd8 && data[2] === 0xff) {
    return '.jpg';
  }
  if (
    data.length >= 6 &&
    data[0] === 0x47 &&
    data[1] === 0x49 &&
    data[2] === 0x46 &&
    data[3] === 0x38 &&
    (data[4] === 0x37 || data[4] === 0x39) &&
    data[5] === 0x61
  ) {
    return '.gif';
  }
  if (
    data.length >= 12 &&
    data[0] === 0x52 &&
    data[1] === 0x49 &&
    data[2] === 0x46 &&
    data[3] === 0x46 &&
    data[8] === 0x57 &&
    data[9] === 0x45 &&
    data[10] === 0x42 &&
    data[11] === 0x50
  ) {
    return '.webp';
  }
  var svgIdx = 0;
  if (data.length >= 3 && data[0] === 0xef && data[1] === 0xbb && data[2] === 0xbf) {
    svgIdx = 3;
  }
  while (
    svgIdx < data.length &&
    (data[svgIdx] === 0x20 ||
      data[svgIdx] === 0x09 ||
      data[svgIdx] === 0x0a ||
      data[svgIdx] === 0x0d)
  ) {
    svgIdx++;
  }
  if (data.length - svgIdx >= 4) {
    var isSvgTag =
      data[svgIdx] === 0x3c &&
      data[svgIdx + 1] === 0x73 &&
      data[svgIdx + 2] === 0x76 &&
      data[svgIdx + 3] === 0x67;
    if (isSvgTag) return '.svg';
    var isXmlDecl =
      data.length - svgIdx >= 5 &&
      data[svgIdx] === 0x3c &&
      data[svgIdx + 1] === 0x3f &&
      data[svgIdx + 2] === 0x78 &&
      data[svgIdx + 3] === 0x6d &&
      data[svgIdx + 4] === 0x6c;
    if (isXmlDecl) {
      var limit = Math.min(data.length, svgIdx + 1024);
      for (var j = svgIdx; j < limit - 3; j++) {
        if (
          data[j] === 0x3c &&
          data[j + 1] === 0x73 &&
          data[j + 2] === 0x76 &&
          data[j + 3] === 0x67
        ) {
          return '.svg';
        }
      }
    }
  }
  return '.png';
}

function sanitizeFolderName(name: string): string {
  var cleaned = '';
  for (var i = 0; i < name.length; i++) {
    var code = name.charCodeAt(i);
    // Unicode 制御文字除去 (C0: 0x00-0x1F, DEL: 0x7F, C1: 0x80-0x9F)
    if (code < 0x20 || code === 0x7f || (code >= 0x80 && code <= 0x9f)) continue;
    cleaned += name.charAt(i);
  }
  // ファイルシステム禁止文字を _ に置換
  cleaned = cleaned.replace(/[\\/:*?"<>|]/g, '_');
  // 先頭末尾の空白・ドットを trim
  cleaned = cleaned.replace(/^[\s.]+|[\s.]+$/g, '');
  // 空フォルダ名フォールバック
  if (cleaned.length === 0) cleaned = 'untitled';
  // Windows 予約名は prefix 付与
  if (/^(CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(\.|$)/i.test(cleaned)) {
    cleaned = '_' + cleaned;
  }
  // 255 byte 制限 (UTF-8)
  var encoder = new TextEncoder();
  var bytes = encoder.encode(cleaned);
  if (bytes.length > 255) {
    while (bytes.length > 255 && cleaned.length > 0) {
      cleaned = cleaned.slice(0, -1);
      bytes = encoder.encode(cleaned);
    }
    cleaned = cleaned.replace(/[\s.]+$/g, '');
    if (cleaned.length === 0) cleaned = 'untitled';
  }
  return cleaned;
}

async function convertImage(
  data: Uint8Array,
  format: 'original' | 'png' | 'jpg',
  quality: number
): Promise<Uint8Array> {
  if (format === 'original') {
    return data;
  }
  return new Promise(function (resolve, reject) {
    var blob = new Blob([data]);
    var url = URL.createObjectURL(blob);
    var img = new Image();
    img.onload = function () {
      URL.revokeObjectURL(url);
      var canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth;
      canvas.height = img.naturalHeight;
      var ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.drawImage(img, 0, 0);
      var mimeType = format === 'png' ? 'image/png' : 'image/jpeg';
      canvas.toBlob(
        function (result) {
          if (!result) {
            reject(new Error('Canvas toBlob failed'));
            return;
          }
          result
            .arrayBuffer()
            .then(function (buf) {
              resolve(new Uint8Array(buf));
            })
            .catch(reject);
        },
        mimeType,
        quality
      );
    };
    img.onerror = function () {
      URL.revokeObjectURL(url);
      reject(new Error('Image load failed'));
    };
    img.src = url;
  });
}

async function processImageExport(): Promise<void> {
  if (imageQueue.length === 0) {
    setStatus('画像が見つかりませんでした', '#ff8080');
    resetUiToReady();
    return;
  }

  var zip = new JSZip();

  var addedCount = 0;
  var folderIndex: Record<string, number> = {};
  var folderImageCount: Record<string, number> = {};
  var folderOrder: string[] = [];
  var totalDigits = String(imageQueue.length).length;

  setStatus('画像を変換中...', '#aaaaaa');
  setPhase('convert', 0, imageQueue.length);

  // ファイルパス（フォルダ採番）はキュー順で確定的に決める必要があるため、
  // 先にメタデータを順次計算し、その後 convert を並列化する。
  interface ConvertTask {
    rawData: Uint8Array;
    filePath: string;
  }
  var tasks: ConvertTask[] = [];
  for (var mi = 0; mi < imageQueue.length; mi++) {
    var qEntry = imageQueue[mi];
    var qRaw = qEntry.data instanceof Uint8Array ? qEntry.data : new Uint8Array(qEntry.data);

    var qExt: string;
    if (currentFormat === 'original') {
      qExt = detectExtension(qRaw);
    } else if (currentFormat === 'png') {
      qExt = '.png';
    } else {
      qExt = '.jpg';
    }

    var qFolder = sanitizeFolderName(qEntry.frameName);
    if (!(qFolder in folderIndex)) {
      folderOrder.push(qFolder);
      folderIndex[qFolder] = folderOrder.length;
      folderImageCount[qFolder] = 0;
    }
    folderImageCount[qFolder]++;
    var qNum = String(folderImageCount[qFolder]).padStart(totalDigits, '0');
    tasks.push({ rawData: qRaw, filePath: qFolder + '/' + qFolder + '-image_' + qNum + qExt });
  }

  var nextConvertIdx = 0;
  var convertedCount = 0;
  var convertError: any = null;

  async function convertWorker(): Promise<void> {
    while (true) {
      if (cancelRequested || convertError) return;
      var idx = nextConvertIdx++;
      if (idx >= tasks.length) return;
      var t = tasks[idx];
      try {
        var out = await convertImage(t.rawData, currentFormat, currentQuality);
        zip.file(t.filePath, out);
        convertedCount++;
        setPhase('convert', convertedCount, tasks.length);
      } catch (e) {
        convertError = e;
        return;
      }
    }
  }

  var convertPool: Promise<void>[] = [];
  var convertPoolSize = Math.min(CONVERT_CONCURRENCY, tasks.length);
  for (var cw = 0; cw < convertPoolSize; cw++) convertPool.push(convertWorker());
  await Promise.all(convertPool);

  if (cancelRequested) {
    setStatus('キャンセルされました', '#ff8080');
    resetUiToReady();
    imageQueue = [];
    scheduleStatusClear(5000);
    return;
  }
  if (convertError) {
    throw convertError;
  }

  addedCount = convertedCount;

  if (cancelRequested) {
    setStatus('キャンセルされました', '#ff8080');
    resetUiToReady();
    imageQueue = [];
    scheduleStatusClear(5000);
    return;
  }

  setStatus('ZIPを圧縮中...', '#aaaaaa');
  setPhase('zip', 0, 100);
  var content = await zip.generateAsync({ type: 'blob' }, function (metadata) {
    setPhase('zip', Math.round(metadata.percent), 100);
  });
  downloadBlob(content, 'images.zip');

  setStatus(addedCount + '個の画像をZIPで書き出し完了', '#80ff80');
  resetUiToReady();
  imageQueue = [];

  scheduleStatusClear(5000);
}

window.addEventListener('message', function (event: MessageEvent) {
  var msg = event.data.pluginMessage;
  if (!msg) return;

  switch (msg.type) {
    case 'selection': {
      var count = msg.count as number;
      var names = msg.names as string[];
      if (count === 1) {
        selectionInfoEl.textContent = names[0];
      } else {
        selectionInfoEl.textContent = count + '個のレイヤーを選択中';
      }
      selectionInfoEl.style.color = '#ffffff';
      exportBtn.disabled = false;
      break;
    }
    case 'no-selection':
      selectionInfoEl.textContent = 'レイヤーを選択してください';
      selectionInfoEl.style.color = '#888888';
      exportBtn.disabled = true;
      break;
    case 'phase': {
      var ph = msg.phase as 'collect' | 'convert' | 'zip';
      var cur = msg.current as number;
      var tot = msg.total as number;
      setPhase(ph, cur, tot);
      if (ph === 'collect') {
        var label = msg.nodeName ? '画像取得中: ' + msg.nodeName : '画像を収集中...';
        setStatus(label, '#aaaaaa');
      }
      break;
    }
    case 'cancelled':
      setStatus('キャンセルされました', '#ff8080');
      resetUiToReady();
      imageQueue = [];
      imageTotal = 0;
      scheduleStatusClear(5000);
      break;
    case 'error':
      setStatus(msg.message, '#ff8080');
      resetUiToReady();
      break;
    case 'image-export-start':
      imageQueue = [];
      imageTotal = msg.total as number;
      if (imageTotal === 0) {
        setStatus('画像が見つかりませんでした', '#ff8080');
        resetUiToReady();
      }
      break;
    case 'image-data':
      imageQueue.push({
        data: msg.data instanceof Uint8Array ? msg.data : new Uint8Array(msg.data),
        hash: msg.hash,
        nodeName: msg.nodeName,
        frameName: msg.frameName,
      });
      break;
    case 'image-export-done':
      processImageExport().catch(function (err) {
        setStatus(err instanceof Error ? err.message : String(err), '#ff8080');
        resetUiToReady();
        imageQueue = [];
      });
      break;
  }
});
