// UI -> code (sandbox)
export type PluginMessage =
  | { type: 'cancel-export' }
  | { type: 'export-images' };

// code (sandbox) -> UI
export type UIMessage =
  | { type: 'selection'; count: number; names: string[] }
  | { type: 'no-selection' }
  | { type: 'error'; message: string }
  | { type: 'export-cancelled'; message: string }
  | { type: 'image-export-start'; total: number }
  | { type: 'progress'; message: string }
  | { type: 'image-data'; data: Uint8Array; hash: string; nodeName: string; frameName: string }
  | { type: 'image-skip'; hash: string; nodeName: string; frameName: string }
  | { type: 'image-export-done' };
