import JSZip from 'jszip';

var exportBtn = document.getElementById('export-btn') as HTMLButtonElement;
var statusEl = document.getElementById('status') as HTMLElement;
var selectionInfoEl = document.getElementById('selection-info') as HTMLElement;
var progressBar = document.getElementById('progress-bar') as HTMLElement;
var progressBarFill = document.getElementById('progress-bar-fill') as HTMLElement;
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
  statusEl.textContent = '画像を収集中...';
  statusEl.style.color = '#aaaaaa';
  progressBar.style.display = 'block';
  progressBarFill.style.width = '0%';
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
  return '.png';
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
    statusEl.textContent = '画像が見つかりませんでした';
    statusEl.style.color = '#ff8080';
    exportBtn.disabled = false;
    progressBar.style.display = 'none';
    return;
  }

  statusEl.textContent = 'ZIP作成中...';
  var zip = new JSZip();

  var addedCount = 0;
  var folderIndex: Record<string, number> = {};
  var folderImageCount: Record<string, number> = {};
  var folderOrder: string[] = [];

  for (var i = 0; i < imageQueue.length; i++) {
    var entry = imageQueue[i];
    var rawData = entry.data instanceof Uint8Array ? entry.data : new Uint8Array(entry.data);

    var converted = await convertImage(rawData, currentFormat, currentQuality);

    var ext: string;
    if (currentFormat === 'original') {
      ext = detectExtension(rawData);
    } else if (currentFormat === 'png') {
      ext = '.png';
    } else {
      ext = '.jpg';
    }

    var folder = entry.frameName.replace(/[\\/:*?"<>|]/g, '_');
    if (!(folder in folderIndex)) {
      folderOrder.push(folder);
      folderIndex[folder] = folderOrder.length;
      folderImageCount[folder] = 0;
    }
    folderImageCount[folder]++;
    addedCount++;

    var imgNum = String(folderImageCount[folder]).padStart(2, '0');
    var filePath = folder + '/' + folder + '-image_' + imgNum + ext;

    zip.file(filePath, converted);
  }

  var content = await zip.generateAsync({ type: 'blob' });
  downloadBlob(content, 'images.zip');

  statusEl.textContent = addedCount + '個の画像をZIPで書き出し完了';
  statusEl.style.color = '#80ff80';
  exportBtn.disabled = false;
  progressBar.style.display = 'none';
  imageQueue = [];

  setTimeout(function () {
    statusEl.textContent = '';
    statusEl.style.color = '#aaaaaa';
  }, 5000);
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
        selectionInfoEl.textContent = count + '個のフレームを選択中';
      }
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
      if (imageTotal > 0) {
        var pct = Math.round((imageQueue.length / imageTotal) * 100);
        progressBarFill.style.width = pct + '%';
      }
      break;
    case 'error':
      statusEl.textContent = msg.message;
      statusEl.style.color = '#ff8080';
      exportBtn.disabled = false;
      progressBar.style.display = 'none';
      break;
    case 'image-export-start':
      imageQueue = [];
      imageTotal = msg.total as number;
      if (imageTotal === 0) {
        statusEl.textContent = '画像が見つかりませんでした';
        statusEl.style.color = '#ff8080';
        exportBtn.disabled = false;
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
      break;
    case 'image-export-done':
      progressBarFill.style.width = '100%';
      processImageExport().catch(function (err) {
        statusEl.textContent = err instanceof Error ? err.message : String(err);
        statusEl.style.color = '#ff8080';
        exportBtn.disabled = false;
        progressBar.style.display = 'none';
        imageQueue = [];
      });
      break;
  }
});
