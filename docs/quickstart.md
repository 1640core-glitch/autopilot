# Hellas クイックスタートガイド

## 1. Hellas の概要

Hellas はローカルイシュー管理システムです。Claude Code と連携し、イシューの作成・管理・ワーカーによる自律実行を行います。

主な特徴:

- **イシュー駆動の開発フロー**: 作業はイシューを通じて実行する。イシューを作成してワーカーに委譲することで、安全かつトレーサブルな開発を実現
- **自律実行ワーカー**: ワーカーが pending イシューを自動検知し、Claude Code SDK で自律的に作業を実行
- **MCP ツール連携**: Claude Code から自然言語でイシュー操作が可能
- **Web UI (Tasks Dashboard)**: カンバンビュー・テーブルビューでイシューの状態を可視化

```
[ユーザー] → [Claude Code + MCP ツール] → [API サーバー (api.php + SQLite)]
                                                    ↑
                                            [ワーカー (worker.py)]
                                                    ↓
                                            [Claude Code SDK で自律実行]
```

---

## 2. セットアップ手順

### 前提条件

- Python 3.13+
- Node.js (Web UI 用)
- Claude Code CLI (`claude` コマンド、認証済み)

### 2.1 MCP サーバーのセットアップ

```bash
cd mcp
python3 -m venv venv
```

**Mac/Linux:**
```bash
./venv/bin/pip install -r requirements.txt
```

**Windows:**
```powershell
.\venv\Scripts\pip.exe install -r requirements.txt
```

`.env` を設定:

```bash
cp .env.example .env
```

`.env` を編集:

```
ISSUES_API_URL=https://<your-domain>/api.php
ISSUES_API_USER=<Basic認証ユーザー>
ISSUES_API_PASS=<Basic認証パスワード>
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
```

- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` は Gmail・Calendar を使う場合のみ設定

Claude Code に MCP サーバーを登録:

**Mac/Linux:**
```bash
claude mcp add -s user issues -- $(pwd)/venv/bin/python $(pwd)/issues_server.py
```

**Windows:**
```powershell
claude mcp add -s user issues -- D:\path\to\hellas\mcp\venv\Scripts\python.exe D:\path\to\hellas\mcp\issues_server.py
```

### 2.2 ワーカーのセットアップ

```bash
cd worker
python3 -m venv venv
```

**Mac/Linux:**
```bash
./venv/bin/pip install -r requirements.txt
```

**Windows:**
```powershell
.\venv\Scripts\pip.exe install -r requirements.txt
```

`.env` を設定:

```bash
cp .env.example .env
```

`.env` を編集:

```
ISSUES_API_URL=https://<your-domain>/api.php
ISSUES_API_USER=<Basic認証ユーザー>
ISSUES_API_PASS=<Basic認証パスワード>
AGENTS_DIR=
```

- `AGENTS_DIR` は空欄で OK（デフォルト: `./agents`）

ワーカーを起動:

**Mac/Linux:**
```bash
chmod +x worker.sh
./worker.sh
```

**Windows:**
```powershell
powershell -ExecutionPolicy Bypass -File worker.ps1
```

Reflection ワーカー（任意、差し戻し時の自己反省用）を別ターミナルで起動:

**Mac/Linux:**
```bash
chmod +x reflection.sh
./reflection.sh
```

**Windows:**
```powershell
powershell -ExecutionPolicy Bypass -File reflection.ps1
```

### 2.3 Web UI のセットアップ

```bash
cd web
npm install
npm run dev
```

ブラウザで表示された URL（通常 `http://localhost:5173`）にアクセスして Tasks Dashboard を開く。

### 2.4 動作確認

Claude Code を起動し、以下を試す:

```
list_issues で全イシュー一覧を取得して
```

イシュー一覧が返ってくれば MCP サーバーは正常動作。
ワーカーのターミナルに `POLLING → TRY_ACQUIRE` が出れば、ワーカーも正常動作。

---

## 3. Hellas でできること

### 3.1 イシュー管理

Claude Code から MCP ツールを使ってイシューを操作する。

| 操作 | ツール名 | 概要 |
|------|---------|------|
| 作成 | `create_issue` | イシュー作成（working_dir 検証・禁止文字チェック・複合動詞禁止を自動実行） |
| 一覧 | `list_issues` | ステータス・キーワードでフィルタ可能 |
| 検索 | `search_issues` | タイトル・body のキーワード検索 |
| 詳細 | `get_issue` | body・ステータス・working_dir 等を取得 |
| コメント | `post_comment` | イシューにコメントを投稿 |
| 承認 | `close_issue` | review 状態のイシューをクローズ |
| 差し戻し | `reject_issue` | コメント投稿→pending 化（改善点を伝える） |
| 有効化 | `activate_issue` | backlog→pending に遷移（前提イシューの closed 確認付き） |

管理者ツール:

| ツール名 | 概要 |
|---------|------|
| `force_update_status` | ステータス強制変更（バリデーションなし。緊急時のみ） |
| `execute_sql` | 任意 SQL 実行（SELECT 推奨） |

### 3.2 ワーカーによる自律実行

ワーカー (`worker.py`) は以下のフローで動作する:

1. **POLLING**: 30秒間隔で pending イシューを検索
2. **TRY_ACQUIRE**: 楽観ロックで取得（`UPDATE ... WHERE status='pending'`、affected=1 で成功）
3. **WORKING**: Claude Code SDK でイシューの作業を自律実行
4. **SUBMIT**: 作業完了後、review ステータスに変更

ワーカーの特性:

- **ステートレス**: イシュー毎にコンテキストがリセットされる
- **イシュー body とコメントのみ参照可能**: CLAUDE.md や会話履歴は見えない
- **自律実行**: イシュー body の指示に従って独立して作業する

### 3.3 エージェント種別

| 種別 | 用途 |
|------|------|
| `dev` | 実装・修正・調査 |
| `pm` | タスク分割・管理・複数イシューの統括 |
| `analyst` | 分析 |
| `architect` | 設計 |
| `research` | リサーチ |
| `review` | コードレビュー |

使い分けの目安:

- 具体的なコード実装・修正 → `dev`
- 大きなタスクを分割して管理 → `pm`
- コードベースの分析・調査 → `analyst` または `research`
- アーキテクチャ設計 → `architect`
- コードレビュー → `review`

### 3.4 階層PMによる大規模タスク管理

大きなタスクは PM が子イシューに分割して管理する:

1. PM イシュー（`agent_type=pm`）が assigned になる
2. PM が子イシューを作成（`parent_id` = PM の issue_id）
3. PM が suspended になり、子イシューの完了を待つ
4. 全子イシューが review/closed → PM が pending に戻る
5. PM が子の成果を確認し、最終報告を submit

### 3.5 poll-review.py によるレビュー待ち監視

特定のイシューが review になるのを待機するスクリプト。30秒間隔でステータスをチェックし、review になったら通知する。

**Mac/Linux:**
```bash
cd mcp
./venv/bin/python poll-review.py <issue_id>
```

**Windows:**
```powershell
cd mcp
.\venv\Scripts\python.exe poll-review.py <issue_id>
```

---

## 4. Tasks Dashboard（Web UI）

### 4.1 ヘッダー

| ボタン | 機能 |
|--------|------|
| **New Issue** | 新規イシュー作成フォームを表示 |
| **Refresh** | イシュー一覧を手動更新 |
| **Auto ON/OFF** | 15秒間隔の自動更新を切り替え（カウントダウン表示付き） |
| **Light/Dark** | ダーク/ライトテーマを切り替え |

### 4.2 Issue Board（カンバンビュー）

アクティブなイシュー（closed 以外）をグリッド形式で表示する。

- **行**: `working_dir` ごとにグループ化（プロジェクト名を表示）
- **列**: ステータスごと（Backlog → Pending → Assigned → Suspended → Review）
- **色分け**:
  - Backlog: グレー（slate）
  - Pending: グレー（gray）
  - Assigned: 青（blue）、作業中は黄色リング付き
  - Suspended: アンバー（amber）
  - Review: 紫（purple）
  - Closed: 緑（green）
- イシューをクリックすると詳細モーダルが開く

### 4.3 Issue List（テーブルビュー）

全イシューをテーブル形式で表示する。

- **ステータスフィルタ**: All / Pending / Assigned / Suspended / Review / Backlog / Closed のボタンで絞り込み
- **検索ボックス**: キーワードでイシューを検索（リアルタイムフィルタリング）
- **テーブル列**: Status、Issue（ID + タイトル）、Created、Updated
- **ページネーション**: 10/25/50件ずつ表示、ページ切り替え
- **ハイライト**: ステータスが変わったイシューを視覚的に強調

### 4.4 イシュー詳細モーダル

イシューをクリックすると開くモーダル画面:

- イシュー ID・タイトル
- ステータス変更ドロップダウン（直接ステータスを変更可能）
- Description（body を Markdown レンダリング）
- Working Directory
- 作成日時
- コメント一覧
- コメント投稿フォーム

### 4.5 Dashboard での典型的な操作パターン

| 操作 | 手順 |
|------|------|
| 進捗確認 | Issue Board でステータス分布を確認。Assigned（青）が作業中のイシュー |
| レビュー | Issue Board で Review（紫）のイシューをクリック → 詳細を確認 → 承認またはコメントで差し戻し |
| 新規作成 | ヘッダーの New Issue ボタン → フォームに入力 → 作成 |
| 検索 | Issue List の検索ボックスにキーワード入力、またはステータスフィルタで絞り込み |

---

## 5. 基本的なワークフロー

### 5.1 イシュー作成からレビューまでの流れ

```
1. イシュー作成（status: pending）
      ↓
2. ワーカーが検知・取得（status: assigned）
      ↓
3. ワーカーが自律実行
      ↓
4. 作業完了・レビュー提出（status: review）
      ↓
5. ユーザーがレビュー
      ↓
   ├→ 承認（status: closed）
   └→ 差し戻し（status: pending → 2に戻る）
```

### 5.2 イシュー作成のコツ

- **1タスク1イシュー**: 複数の作業を1つのイシューに詰め込まない
- **ゴールを明確に**: 完了条件を具体的に記述する（「調査する」ではなく「Xの一覧を報告する」）
- **body に全情報を記載**: ワーカーはイシュー body とコメントしか見えない（CLAUDE.md や会話履歴は参照不可）
- **禁止事項**: コードブロック不可、バッククォート不可、`$` 記号不可、バックスラッシュパス不可、複合動詞（「調査/修正」等）不可

### 5.3 イシュー分割の目安

1イシュー = 1ワーカーが1セッションで完了できる量

| 作業種別 | 上限ファイル数 | 超過時の対応 |
|---------|---------------|-------------|
| 実装・修正 | 5ファイル | 分割必須 |
| 調査・確認 | 10ファイル | 分割必須 |
| 軽微な修正（typo 等） | 15ファイル | 分割推奨 |

大きなタスクは PM イシュー（`agent_type=pm`）で分割・統括する。

### 5.4 依存関係の管理

同じファイルを触るイシューを同時に pending にしない。依存関係がある場合:

1. 先に実行するイシューを pending で作成
2. 後続イシューを **backlog** で作成
3. 先行イシューが closed になったら `activate_issue` で後続を pending に遷移

---

## 6. よくある操作パターン

### 6.1 Claude Code からの操作例

```
# イシュー一覧を確認
list_issues でステータスが review のイシューを一覧表示して

# イシュー作成
create_issue でタイトル「XXXの修正」、bodyに修正内容、working_dirに対象ディレクトリを指定して作成して

# イシュー検索
search_issues でキーワード「認証」を含むイシューを検索して

# イシュー詳細
get_issue でイシュー#5の詳細を表示して

# コメント
post_comment でイシュー#5にコメントを投稿して

# 承認
close_issue でイシュー#5を承認して

# 差し戻し
reject_issue でイシュー#5を差し戻して（コメント: ○○を修正してください）

# 有効化
activate_issue でイシュー#10を有効化して
```

### 6.2 管理者操作

```
# ステータス強制変更（緊急時のみ）
force_update_status でイシュー#5のステータスを pending に変更して

# SQL 実行
execute_sql で SELECT count(*) FROM issues WHERE status='review' を実行して
```

### 6.3 ステータス遷移の早見表

| 遷移 | 操作 | 説明 |
|------|------|------|
| → pending | `create_issue` | 新規作成 |
| → backlog | `create_issue` (status指定) | 保留として作成 |
| pending → assigned | ワーカー自動取得 | 楽観ロック |
| assigned → review | ワーカー自動提出 | 作業完了時 |
| assigned → suspended | ワーカー（PM） | 子イシュー完了待ち |
| suspended → pending | 自動 | 全子イシュー完了時 |
| review → closed | `close_issue` | 承認 |
| review → pending | `reject_issue` | 差し戻し |
| backlog → pending | `activate_issue` | 前提イシュー完了後に有効化 |
| 任意 → 任意 | `force_update_status` | 管理者による強制変更 |
