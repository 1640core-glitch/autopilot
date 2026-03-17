figma.showUI(__html__, { width: 320, height: 400 });

function getSelectedFrame(): FrameNode | null {
  for (const node of figma.currentPage.selection) {
    if (node.type === "FRAME") {
      return node;
    }
  }
  return null;
}

function sendSelectionInfo(): void {
  const frame = getSelectedFrame();
  if (frame) {
    figma.ui.postMessage({
      type: "selection-info",
      data: { name: frame.name, width: frame.width, height: frame.height },
    });
  } else {
    figma.ui.postMessage({ type: "no-selection" });
  }
}

sendSelectionInfo();

figma.on("selectionchange", sendSelectionInfo);

function findTextNodes(node: SceneNode): TextNode[] {
  if (node.type === "TEXT") {
    return [node];
  }
  if ("children" in node) {
    const results: TextNode[] = [];
    for (const child of node.children) {
      results.push(...findTextNodes(child));
    }
    return results;
  }
  return [];
}

const PX_PER_MM = 72 / 25.4;

figma.ui.onmessage = async (msg: { type: string; data: { outlineText: boolean; addCropMarks: boolean; bleedMm: number } }) => {
  if (msg.type !== "export") return;

  const frame = getSelectedFrame();
  if (!frame) {
    figma.ui.postMessage({ type: "export-error", data: { message: "No frame selected" } });
    return;
  }

  const { outlineText, addCropMarks, bleedMm } = msg.data;

  const clone = frame.clone();
  try {
    if (outlineText) {
      const textNodes = findTextNodes(clone);
      for (const textNode of textNodes) {
        figma.flatten([textNode]);
      }
    }

    if (addCropMarks && bleedMm > 0) {
      const bleedPx = bleedMm * PX_PER_MM;
      clone.x = clone.x - bleedPx;
      clone.y = clone.y - bleedPx;
      clone.resize(frame.width + bleedPx * 2, frame.height + bleedPx * 2);
      clone.clipsContent = false;
    }

    const bytes = await clone.exportAsync({ format: "PDF" });
    figma.ui.postMessage({
      type: "export-complete",
      data: {
        bytes: Array.from(bytes),
        fileName: frame.name,
        trimWidthPt: frame.width,
        trimHeightPt: frame.height,
        bleedMm,
        addCropMarks,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    figma.ui.postMessage({ type: "export-error", data: { message } });
  } finally {
    clone.remove();
  }
};
