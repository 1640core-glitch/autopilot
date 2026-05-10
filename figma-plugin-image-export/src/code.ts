// code.ts — Figma sandbox: 選択フレーム内の画像fillを収集してUIに送信

import { PluginMessage, UIMessage } from './messages';
import { sanitizeFileName } from './sanitize';

function postUI(msg: UIMessage): void {
  figma.ui.postMessage(msg);
}

figma.showUI(__html__, { width: 320, height: 300, title: 'Image Exporter' });

type TargetNode = SceneNode & ChildrenMixin;

function isTargetNode(n: SceneNode): n is TargetNode {
  return (
    n.type === 'FRAME' ||
    n.type === 'COMPONENT' ||
    n.type === 'INSTANCE' ||
    n.type === 'COMPONENT_SET' ||
    n.type === 'SECTION' ||
    n.type === 'GROUP'
  );
}

function getSelectedFrames(): TargetNode[] {
  const frames: TargetNode[] = [];
  for (const n of figma.currentPage.selection) {
    if (isTargetNode(n)) {
      frames.push(n);
    }
  }
  return frames;
}

function sendSelectionInfo(): void {
  const frames = getSelectedFrames();
  if (frames.length > 0) {
    const names: string[] = [];
    for (const f of frames) names.push(f.name);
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

let cancelRequested = false;

function collectImageFills(node: SceneNode, frameName: string, result: ImageInfo[]): void {
  if (cancelRequested) return;
  if (!node.visible) return;

  if ('fills' in node) {
    const fills = (node as GeometryMixin).fills;
    if (Array.isArray(fills)) {
      for (const fill of fills) {
        if (fill.type === 'IMAGE' && fill.visible !== false) {
          const imgFill = fill as ImagePaint;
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
    const children = (node as FrameNode).children;
    for (const child of children) {
      collectImageFills(child, frameName, result);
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
  const frames = getSelectedFrames();
  if (frames.length === 0) {
    postUI({ type: 'error', message: 'フレームを選択してください' });
    return;
  }

  try {
    // 全フレームから画像fillを収集
    const allImages: ImageInfo[] = [];
    for (const frame of frames) {
      if (cancelRequested) {
        postUI({ type: 'export-cancelled', message: 'キャンセルしました' });
        return;
      }
      collectImageFills(frame, frame.name, allImages);
    }

    // フレーム内でハッシュ重複排除
    const seenInFrame: Record<string, boolean> = {};
    const uniqueImages: ImageInfo[] = [];
    for (const img of allImages) {
      const key = img.frameName + '::' + img.hash;
      if (!seenInFrame[key]) {
        seenInFrame[key] = true;
        uniqueImages.push(img);
      }
    }

    const total = uniqueImages.length;
    postUI({
      type: 'image-export-start',
      total: total,
    });

    // 並列取得（簡易セマフォ + Promise.all）
    const FETCH_CONCURRENCY = 6;
    let nextIndex = 0;

    async function fetchWorker(): Promise<void> {
      while (true) {
        if (cancelRequested) return;
        const myIdx = nextIndex++;
        if (myIdx >= total) return;
        const info = uniqueImages[myIdx];
        const image = figma.getImageByHash(info.hash);
        if (image) {
          if (cancelRequested) return;
          const bytes = await image.getBytesAsync();
          if (cancelRequested) return;
          postUI({
            type: 'image-data',
            data: bytes,
            hash: info.hash,
            nodeName: sanitizeFileName(info.nodeName),
            frameName: sanitizeFileName(info.frameName),
          });
        } else {
          postUI({
            type: 'image-skip',
            hash: info.hash,
            nodeName: sanitizeFileName(info.nodeName),
            frameName: sanitizeFileName(info.frameName),
          });
        }
      }
    }

    const workerCount = Math.min(FETCH_CONCURRENCY, total);
    const workers: Promise<void>[] = [];
    for (let w = 0; w < workerCount; w++) workers.push(fetchWorker());
    await Promise.all(workers);

    if (cancelRequested) {
      postUI({ type: 'export-cancelled', message: 'キャンセルしました' });
      return;
    }

    postUI({ type: 'image-export-done' });
  } catch (error) {
    const errMsg = error instanceof Error ? error.message : String(error);
    postUI({ type: 'error', message: errMsg });
  }
};
