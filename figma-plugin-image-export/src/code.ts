// code.ts — Figma sandbox: 選択フレーム内の画像fillを収集してUIに送信

import { PluginMessage, UIMessage } from './messages';
import { sanitizeFileName } from './sanitize';

function postUI(msg: UIMessage): void {
  figma.ui.postMessage(msg);
}

figma.showUI(__html__, { width: 320, height: 300, title: 'Image Exporter' });

function getSelectedFrames(): FrameNode[] {
  var frames: FrameNode[] = [];
  for (var i = 0; i < figma.currentPage.selection.length; i++) {
    var n = figma.currentPage.selection[i];
    if (n.type === 'FRAME' || n.type === 'COMPONENT') {
      frames.push(n as FrameNode);
    }
  }
  return frames;
}

function sendSelectionInfo(): void {
  var frames = getSelectedFrames();
  if (frames.length > 0) {
    var names: string[] = [];
    for (var i = 0; i < frames.length; i++) names.push(frames[i].name);
    postUI({ type: 'selection', count: frames.length, names: names });
  } else {
    postUI({ type: 'no-selection' });
  }
}

sendSelectionInfo();
figma.on('selectionchange', sendSelectionInfo);

// 非表示でないノードのimage fillを再帰的に収集
interface ImageInfo {
  hash: string;
  nodeName: string;
  frameName: string;
}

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

figma.ui.onmessage = async function (msg: PluginMessage) {
  switch (msg.type) {
    case 'cancel-export':
      cancelRequested = true;
      return;
    case 'export-images':
      break;
    default: {
      const _exhaustive: never = msg;
      return _exhaustive;
    }
  }

  cancelRequested = false;
  var frames = getSelectedFrames();
  if (frames.length === 0) {
    postUI({ type: 'error', message: 'フレームを選択してください' });
    return;
  }

  try {
    // 全フレームから画像fillを収集
    var allImages: ImageInfo[] = [];
    for (var fi = 0; fi < frames.length; fi++) {
      if (cancelRequested) {
        postUI({ type: 'export-cancelled', message: 'キャンセルしました' });
        return;
      }
      collectImageFills(frames[fi], frames[fi].name, allImages);
    }

    // フレーム内でハッシュ重複排除
    var seenInFrame: Record<string, boolean> = {};
    var uniqueImages: ImageInfo[] = [];
    for (var ui = 0; ui < allImages.length; ui++) {
      var key = allImages[ui].frameName + '::' + allImages[ui].hash;
      if (!seenInFrame[key]) {
        seenInFrame[key] = true;
        uniqueImages.push(allImages[ui]);
      }
    }

    var total = uniqueImages.length;
    postUI({
      type: 'image-export-start',
      total: total,
    });

    // 並列取得（簡易セマフォ + Promise.all）
    const FETCH_CONCURRENCY = 6;
    var nextIndex = 0;
    var completed = 0;

    async function fetchWorker(): Promise<void> {
      while (true) {
        if (cancelRequested) return;
        var myIdx = nextIndex++;
        if (myIdx >= total) return;
        var info = uniqueImages[myIdx];
        var image = figma.getImageByHash(info.hash);
        if (image) {
          if (cancelRequested) return;
          var bytes = await image.getBytesAsync();
          if (cancelRequested) return;
          completed++;
          postUI({
            type: 'progress',
            message: '画像取得中... (' + completed + '/' + total + ') ' + info.nodeName,
          });
          postUI({
            type: 'image-data',
            data: bytes,
            hash: info.hash,
            nodeName: sanitizeFileName(info.nodeName),
            frameName: sanitizeFileName(info.frameName),
          });
        } else {
          completed++;
          postUI({
            type: 'progress',
            message: '画像取得中... (' + completed + '/' + total + ') ' + info.nodeName,
          });
          postUI({
            type: 'image-skip',
            hash: info.hash,
            nodeName: sanitizeFileName(info.nodeName),
            frameName: sanitizeFileName(info.frameName),
          });
        }
      }
    }

    var workerCount = Math.min(FETCH_CONCURRENCY, total);
    var workers: Promise<void>[] = [];
    for (var w = 0; w < workerCount; w++) workers.push(fetchWorker());
    await Promise.all(workers);

    if (cancelRequested) {
      postUI({ type: 'export-cancelled', message: 'キャンセルしました' });
      return;
    }

    postUI({ type: 'image-export-done' });
  } catch (error) {
    var errMsg = error instanceof Error ? error.message : String(error);
    postUI({ type: 'error', message: errMsg });
  }
};
