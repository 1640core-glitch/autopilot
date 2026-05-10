# 兄弟プラグイン共通化レポート

対象:
- `figma-plugin-image-export`（以下 export）
- `figma-plugin-image-download`（以下 download）

両プラグインのソース（`src/code.ts`, `src/ui.ts`, `src/messages.ts`, `src/sanitize.ts`）を比較し、共通点・差分・共通化余地を整理する。本レポートは調査・提案のみで、コード統合・抽出実装は行わない。

## 1. 共通点

両プラグインはほぼ同一のサンドボックス側収集ロジックと UI メッセージプロトコルを共有している。

### 1.1 サンドボックス側（code.ts）

- **選択フレーム判定**: `getSelectedFrames()` は両者とも `figma.currentPage.selection` から FRAME / COMPONENT 系ノードを抽出し、`sendSelectionInfo()` で UI に `selection` / `no-selection` を送信。`figma.on('selectionchange', ...)` も同形。
  - export: `figma-plugin-image-export/src/code.ts` `getSelectedFrames` / `sendSelectionInfo`
  - download: `figma-plugin-image-download/src/code.ts` `getSelectedFrames` / `sendSelectionInfo`
- **画像 fill 収集**: `collectImageFills(node, frameName, result)` は両者で実装が一致。`node.visible` チェック、`'fills' in node` 判定、`fill.type === 'IMAGE' && fill.visible !== false`、`imgFill.imageHash` 取得、`'children' in node` の再帰、`cancelRequested` ガードまで同一構造。
  - export: `code.ts` `collectImageFills`
  - download: `code.ts` `collectImageFills`
- **ImageInfo 型**: `{ hash, nodeName, frameName }` の3フィールド構造が両者で一致。
- **dedup キー**: `frameName + '::' + hash` を使った同一フレーム内重複排除ロジックが一致（download 側はオプション化されているが既定は同一挙動）。
- **並列 getBytesAsync ワーカー**: ワーカー関数 + `Promise.all` セマフォパターン（`FETCH_CONCURRENCY` 定数 + `nextIndex++`）を共有。
- **キャンセル機構**: `cancelRequested` フラグ、UI からのキャンセル受信、try/catch エラー通知パターンが一致。

### 1.2 UI メッセージ型（messages.ts）

両プラグインで同一意味のメッセージが定義されている:

| メッセージ | export | download |
| --- | --- | --- |
| `selection` (count, names) | ○ | ○ |
| `no-selection` | ○ | ○ |
| `error` (message) | ○ | ○ |
| `image-export-start` (total) | ○ | ○ |
| `image-data` (data, hash, nodeName, frameName) | ○ | ○ |
| `image-export-done` | ○ | ○ |
| キャンセル開始 | `cancel-export` | `cancel` |
| 画像書き出し要求 | `export-images` | `export-images` (+ dedup) |
| キャンセル完了通知 | `export-cancelled` | `cancelled` |

参照: `figma-plugin-image-export/src/messages.ts`, `figma-plugin-image-download/src/messages.ts`

### 1.3 ファイル名サニタイズ

両者とも以下の規則を実装:

- ファイルシステム禁止文字 `\ / : * ? " < > |` を `_` に置換
- 制御文字（`0x00-0x1F`, `0x7F`）除去
- 先頭末尾の空白・ドット trim
- 空文字フォールバック（`untitled`）
- Windows 予約名（`CON / PRN / AUX / NUL / COM1-9 / LPT1-9`）回避
- UTF-8 255 byte 制限

参照:
- export: `figma-plugin-image-export/src/sanitize.ts` `sanitizeFileName`
- download: `figma-plugin-image-download/src/ui.ts` `sanitizeFolderName`

### 1.4 UI 出力

両者とも `JSZip` で ZIP 化し、`downloadBlob` でブラウザの `<a download>` を介してダウンロードさせる。

## 2. 差分

### 2.1 サンドボックス側

| 項目 | export | download |
| --- | --- | --- |
| 選択ノード判定 | FRAME / COMPONENT のみ | FRAME / COMPONENT / INSTANCE / COMPONENT_SET / SECTION / GROUP / `exportAsync` を持つノード |
| dedup の切替 | 常に有効（hard-coded） | `msg.dedup` で UI から切替可 |
| 進捗 phase 通知 | `image-export-start` のみ | `phase` メッセージで `collect` 進捗を逐次通知 |
| `getImageByHash` null 件の事前除外 | なし（送信時に `image-skip` 通知） | あり（`sendable[]` で先にフィルタ）→ `total` を実送信件数に揃える |
| 同一 hash の getBytesAsync 重複回避 | なし（毎回呼ぶ） | あり（`hashImage` / `uniqueHashes` で 1 回に集約） |
| FETCH_CONCURRENCY | 6 | 4 |
| ファイル名サニタイズ | code.ts → UI 送信時に適用 | code.ts では未適用、UI 側で適用 |

### 2.2 UI 側

| 項目 | export | download |
| --- | --- | --- |
| 出力フォーマット変換 | 元データそのまま（PNG/JPG ヘッダ判定のみ） | `original` / `png` / `jpg` を Canvas で再エンコード（quality 指定可） |
| 進捗 phase | `idle` / `exporting` / `zipping` の3状態 | `collect` / `convert` / `zip` の phase 通知に基づくバー |
| ZIP ファイル名 | 固定 `images.zip` | `<最初のフレーム名>_<timestamp>.zip` |
| ファイル命名規則 | `<frame>/<nodeName>[_N].ext`（衝突時連番） | `<frame>/<frame>-image_<連番>.ext`（フォルダ内ゼロ埋め通し番号） |
| 拡張子検出 | PNG/JPG のみ | PNG/JPG/SVG（バイト列スキャンで判定） |
| dedup 二重防御 | code.ts のキーを UI 側でも `seenKeys` で再チェック | `seenHashes` Set でフェイルセーフ |
| 依存 | `jszip` | `jszip`（Canvas API 追加利用） |

## 3. 結論：共通化余地

### 3.1 抽出候補（高優先）

以下は両者でロジックがほぼ完全一致しており、共通モジュールへ切り出す価値がある:

1. **`collectImageFills` + `ImageInfo` 型**
   `cancelRequested` を関数引数の取消トークン化することで、純粋関数として共有可能。
2. **dedup ヘルパー**（`frameName + '::' + hash` キー）
3. **ファイル名サニタイズ**
   export 側 `sanitize.ts` がより堅牢（サロゲートペア対応、拡張子分離考慮）なため、これを標準として download 側を置き換えるのが妥当。
4. **共通メッセージ型の最小スキーマ**
   `selection` / `no-selection` / `image-export-start` / `image-data` / `image-export-done` / `error` の6種は同一意味で抽出可能。キャンセル系（`cancel-export` vs `cancel`、`export-cancelled` vs `cancelled`）は命名統一が前提。
5. **並列 getBytesAsync ワーカー**
   `FETCH_CONCURRENCY` を引数化すれば共有可能。download 側の「同一 hash 集約」「null 事前除外」最適化は上位互換のため、共通実装はこちらをベースとするのが望ましい。

### 3.2 抽出非推奨（低優先）

- **UI 側のファイル命名・ZIP 構築・進捗 UI**
  仕様（命名規則・phase・フォーマット変換）が大きく異なるため、共通化はインターフェース層（`buildZip(entries)` など）に留めるのが現実的。
- **選択ノード判定**
  対象ノード種別の方針自体が両プラグインで異なる仕様判断であり、共通化は逆に保守性を下げる。

### 3.3 推奨アプローチ（別案件で検討）

1. リポジトリ直下に `figma-plugin-shared/`（または monorepo workspace）を新設し、上記 3.1 を TypeScript モジュールとして抽出。
2. 両プラグインの `src/code.ts` から共有モジュールを import する形に置換。
3. メッセージ型のキャンセル命名を統一（`cancel` / `cancelled` を推奨）。
4. download 側の最適化（hash 集約・null 事前除外）を共通実装の標準とし、export 側へ機能取り込み。

実装は本案件のスコープ外。本レポートは抽出候補と方針提示までに留める。
