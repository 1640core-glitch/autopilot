# Hellas ローカルイシュー管理システム ガイド

## 概要

Hellas はローカルイシュー管理システムです。Claude Code と連携し、イシューの作成・管理・ワーカーによる自律実行を行います。

**基本方針: 作業はイシューを通じて実行する。** 直接コードを書くのではなく、イシューを作成してワーカーに委譲することで、安全かつトレーサブルな開発フローを実現します。

---

## システム構成

```
[ユーザー] → [Claude Code + MCP ツール] → [API サーバー (api.php + SQLite)]
                                                    ↑
                                            [ワーカー (worker.py)]
                                                    ↓
                                            [Claude Code SDK で自律実行]
```

1. ユーザーが Claude Code 経由で MCP ツールを使いイシューを作成（status: pending）
2. ワーカーが pending イシューをポーリングで検知し、楽観ロックで取得（status: assigned）
3. ワーカーが Claude Code SDK でイシューの作業を自律実行
4. 作業完了後、ワーカーがレビュー提出（status: review）
5. ユーザーがレビューし、承認（closed）または差し戻し（reject → pending）

---

## ステータス一覧

| ステータス | 説明 |
|-----------|------|
| pending | 未着手（ワーカーが取得可能） |
| assigned | 作業中（ワーカーが取得済み） |
| review | レビュー待ち |
| suspended | PM一時停止中（子イシュー完了待ち） |
| backlog | 保留 |
| closed | 完了 |

### ステータス遷移

```
pending → assigned → review → closed
                  ↘ suspended → pending（子イシュー完了時）
review → pending（差し戻し時）
backlog → pending（有効化時）
```

---

## MCP ツール一覧

### 通常ツール

| ツール名 | 概要 |
|---------|------|
| list_issues | イシュー一覧取得（ステータス・キーワードでフィルタ可能） |
| search_issues | イシュー検索（タイトル・body のキーワード検索） |
| get_issue | イシュー詳細取得（body・ステータス・working_dir 等） |
| get_issue_comments | イシューのコメント一覧取得 |
| create_issue | イシュー作成（working_dir 検証・禁止文字チェック・複合動詞禁止を自動実行） |
| close_issue | イシュークローズ（review 状態確認・差し戻しコメント確認を自動実行） |
| reject_issue | イシュー差し戻し（コメント投稿→pending 化の順序を保証。assigned 確認を自動実行） |
| post_comment | コメント投稿（assigned 確認・禁止文字チェックを自動実行） |
| activate_issue | イシュー有効化（前提イシューの closed 確認を自動実行。backlog→pending 遷移） |

### 管理者ツール

| ツール名 | 概要 |
|---------|------|
| force_update_status | ステータス強制変更（バリデーションなし。緊急時・管理用途のみ） |
| execute_sql | 任意 SQL 実行（SELECT 推奨。データ変更は自己責任） |

---

## イシュー作成ガイド

### 基本ルール

- **1タスク1イシュー**: 複数の作業を1つのイシューに詰め込まない
- **ゴールを明確に**: 完了条件を具体的に記述する（「調査する」ではなく「Xの一覧を報告する」）
- **必要な情報を全て body に記載**: ワーカーはイシュー body とコメントしか見えない

### イシュー body の書き方

- コードブロックは使わない
- 技術的な内容は日本語で説明する
- コマンド例やコード例は記載しない
- パスは必ずスラッシュ区切りで記載

### create_issue のパラメータ

| パラメータ | 必須 | 説明 |
|-----------|------|------|
| title | ○ | イシューのタイトル |
| body | ○ | 作業内容・ゴール・制約等 |
| working_dir | ○ | 作業対象ディレクトリ（スラッシュ区切り） |
| agent_type | - | エージェント種別（デフォルト: pm） |
| parent_id | - | 親イシュー ID（階層 PM 用） |

### agent_type 一覧

| 種別 | 用途 |
|------|------|
| dev | 実装・修正・調査 |
| pm | タスク分割・管理・複数イシューの統括 |
| analyst | 分析 |
| architect | 設計 |
| research | リサーチ |
| review | コードレビュー |
| reflection | 自己反省（差し戻し時に自動作成） |

### working_dir の指定

- 作業対象のディレクトリを指定する
- 複数ディレクトリに跨る場合は共通の親ディレクトリを指定
- ワーカーはこのディレクトリ内でのみ作業する

---

## イシュー分割ルール

1イシュー = 1ワーカーが1セッションで完了できる量

| 作業種別 | 上限ファイル数 | 超過時の対応 |
|---------|---------------|-------------|
| 実装・修正 | 5ファイル | 分割必須 |
| 調査・確認 | 10ファイル | 分割必須 |
| 軽微な修正（typo 等） | 15ファイル | 分割推奨 |

大きなタスクは PM イシュー（agent_type=pm）で分割・統括する。

---

## テーブルスキーマ

### issues

| カラム | 型 | 説明 |
|--------|-----|------|
| id | INTEGER | 自動採番 |
| title | TEXT | タイトル |
| body | TEXT | 本文 |
| status | TEXT | pending/assigned/review/suspended/backlog/closed |
| working_dir | TEXT | 作業ディレクトリ（スラッシュ区切り） |
| parent_id | INTEGER | 親イシュー ID（階層 PM 用） |
| created_at | TEXT | 作成日時 |
| updated_at | TEXT | 更新日時 |

### issue_comments

| カラム | 型 | 説明 |
|--------|-----|------|
| id | INTEGER | 自動採番 |
| issue_id | INTEGER | FK: issues.id |
| body | TEXT | コメント本文 |
| created_at | TEXT | 作成日時 |

### issue_links

| カラム | 型 | 説明 |
|--------|-----|------|
| id | INTEGER | 自動採番 |
| prev_id | INTEGER | 前提イシュー |
| next_id | INTEGER | 依存イシュー |
| created_at | TEXT | 作成日時 |

---

## ワーカーの仕組み

### 動作フロー

1. **POLLING**: 30秒間隔で pending イシューを検索
2. **TRY_ACQUIRE**: 楽観ロックで取得（UPDATE ... WHERE status='pending'、affected=1 で成功）
3. **WORKING**: Claude Code SDK でイシューの作業を自律実行
4. **SUBMIT**: 作業完了後、review ステータスに変更

### ワーカーの特性

- **ステートレス**: イシュー毎にコンテキストがリセットされる
- **イシュー body とコメントのみ参照可能**: CLAUDE.md や会話履歴は見えない
- **自律実行**: イシュー body の指示に従って独立して作業する

### 階層 PM（parent_id 方式）

大きなタスクは PM が子イシューに分割して管理する:

1. PM イシューが assigned になる
2. PM が子イシューを作成（parent_id = PM の issue_id）
3. PM が suspended になり、子イシューの完了を待つ
4. 全子イシューが review/closed → PM が pending に戻る
5. PM が子の成果を確認し、最終報告を submit

---

## 運用のコツ

- **積極的にイシューを使う**: 直接作業するより、イシューを作成してワーカーに委譲する方が安全でトレーサブル
- **イシュー body は具体的に**: ワーカーはコンテキストを持たないので、必要な情報を全て記載する
- **差し戻しを恐れない**: 不十分な成果は reject_issue で差し戻す。コメントで改善点を伝えればワーカーが修正する
- **競合に注意**: 同じファイルを触るイシューを同時に pending にしない。依存関係がある場合は backlog + activate_issue を使う
