figma.showUI(__html__, { width: 360, height: 420, title: 'Image Download' });

function getSelectedFrames(): SceneNode[] {
  var frames: SceneNode[] = [];
  for (var i = 0; i < figma.currentPage.selection.length; i++) {
    var n = figma.currentPage.selection[i];
    if (
      n.type === 'FRAME' ||
      n.type === 'COMPONENT' ||
      n.type === 'INSTANCE' ||
      n.type === 'COMPONENT_SET' ||
      n.type === 'SECTION' ||
      n.type === 'GROUP' ||
      typeof (n as any).exportAsync === 'function'
    ) {
      frames.push(n);
    }
  }
  return frames;
}

function sendSelectionInfo(): void {
  var frames = getSelectedFrames();
  if (frames.length > 0) {
    var names: string[] = [];
    for (var i = 0; i < frames.length; i++) names.push(frames[i].name);
    figma.ui.postMessage({ type: 'selection', count: frames.length, names: names });
  } else {
    figma.ui.postMessage({ type: 'no-selection' });
  }
}

sendSelectionInfo();
figma.on('selectionchange', sendSelectionInfo);

interface ImageInfo {
  hash: string;
  nodeName: string;
  frameName: string;
}

// getBytesAsync 並列度上限。Figma plugin host の負荷を考慮し 3〜5 の範囲で 4 に固定。
var FETCH_CONCURRENCY = 4;

var cancelRequested = false;

function collectImageFills(node: SceneNode, frameName: string, result: ImageInfo[]): void {
  if (cancelRequested) return;
  if (!node.visible) return;

  if ('fills' in node) {
    var fills = (node as GeometryMixin).fills;
    if (Array.isArray(fills)) {
      for (var i = 0; i < fills.length; i++) {
        if (fills[i].type === 'IMAGE' && fills[i].visible !== false) {
          var imgFill = fills[i] as ImagePaint;
          if (imgFill.imageHash) {
            result.push({
              hash: imgFill.imageHash,
              nodeName: node.name,
              frameName: frameName,
            });
          }
        }
      }
    }
  }

  if ('children' in node) {
    var children = (node as FrameNode).children;
    for (var c = 0; c < children.length; c++) {
      collectImageFills(children[c], frameName, result);
    }
  }
}

figma.ui.onmessage = async function (msg: any) {
  if (msg.type === 'cancel') {
    cancelRequested = true;
    return;
  }
  if (msg.type !== 'export-images') return;

  cancelRequested = false;
  var frames = getSelectedFrames();
  if (frames.length === 0) {
    figma.ui.postMessage({ type: 'error', message: 'レイヤーを選択してください' });
    return;
  }

  var dedup = msg.dedup !== false;

  try {
    figma.ui.postMessage({ type: 'phase', phase: 'collect', current: 0, total: frames.length });
    var allImages: ImageInfo[] = [];
    for (var fi = 0; fi < frames.length; fi++) {
      if (cancelRequested) {
        figma.ui.postMessage({ type: 'cancelled' });
        return;
      }
      collectImageFills(frames[fi], frames[fi].name, allImages);
      figma.ui.postMessage({
        type: 'phase',
        phase: 'collect',
        current: fi + 1,
        total: frames.length,
      });
    }
    if (cancelRequested) {
      figma.ui.postMessage({ type: 'cancelled' });
      return;
    }

    var uniqueImages: ImageInfo[];
    if (dedup) {
      var seenInFrame: Record<string, boolean> = {};
      uniqueImages = [];
      for (var ui = 0; ui < allImages.length; ui++) {
        var key = allImages[ui].frameName + '::' + allImages[ui].hash;
        if (!seenInFrame[key]) {
          seenInFrame[key] = true;
          uniqueImages.push(allImages[ui]);
        }
      }
    } else {
      uniqueImages = allImages;
    }

    // 採用方針: (a) total を実送信件数に揃える。
    // getImageByHash が null を返すエントリを事前に除外し、
    // フィルタ後の件数を total として通知することで total と実 image-data 送信数を一致させる。
    var sendable: { info: ImageInfo; image: Image }[] = [];
    for (var pi = 0; pi < uniqueImages.length; pi++) {
      var img = figma.getImageByHash(uniqueImages[pi].hash);
      if (img) {
        sendable.push({ info: uniqueImages[pi], image: img });
      }
    }

    figma.ui.postMessage({
      type: 'image-export-start',
      total: sendable.length,
    });

    // 既知 hash 早期スキップ: 同一 hash に対する getBytesAsync を 1 回に集約する。
    // COMPONENT_SET 等の走査で複数 ImageFill が同一 hash を共有するケースで getBytesAsync 自体を回避する。
    var hashImage: Record<string, Image> = {};
    var uniqueHashes: string[] = [];
    for (var si = 0; si < sendable.length; si++) {
      var sh = sendable[si].info.hash;
      if (!(sh in hashImage)) {
        hashImage[sh] = sendable[si].image;
        uniqueHashes.push(sh);
      }
    }

    var hashBytes: Record<string, Uint8Array> = {};
    var nextFetchIdx = 0;
    var fetchError: any = null;

    async function fetchWorker(): Promise<void> {
      while (true) {
        if (cancelRequested || fetchError) return;
        var idx = nextFetchIdx++;
        if (idx >= uniqueHashes.length) return;
        var h = uniqueHashes[idx];
        try {
          hashBytes[h] = await hashImage[h].getBytesAsync();
        } catch (e) {
          fetchError = e;
          return;
        }
      }
    }

    var fetchPool: Promise<void>[] = [];
    var poolSize = Math.min(FETCH_CONCURRENCY, uniqueHashes.length);
    for (var w = 0; w < poolSize; w++) fetchPool.push(fetchWorker());
    await Promise.all(fetchPool);

    if (cancelRequested) {
      figma.ui.postMessage({ type: 'cancelled' });
      return;
    }
    if (fetchError) {
      throw fetchError;
    }

    for (var ii = 0; ii < sendable.length; ii++) {
      if (cancelRequested) {
        figma.ui.postMessage({ type: 'cancelled' });
        return;
      }
      var info = sendable[ii].info;
      figma.ui.postMessage({
        type: 'phase',
        phase: 'collect',
        current: ii + 1,
        total: sendable.length,
        nodeName: info.nodeName,
      });

      figma.ui.postMessage({
        type: 'image-data',
        data: hashBytes[info.hash],
        hash: info.hash,
        nodeName: info.nodeName,
        frameName: info.frameName,
      });
    }

    figma.ui.postMessage({ type: 'image-export-done' });
  } catch (error) {
    var errMsg = error instanceof Error ? error.message : String(error);
    figma.ui.postMessage({ type: 'error', message: errMsg });
  }
};
