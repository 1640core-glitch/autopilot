# Hellas

ローカルイシュー管理システム。Claude Code と連携し、イシューの作成・管理・ワーカーによる自律実行を行う。

## 構成

```
hellas/
├── server/     API サーバー（PHP + SQLite）
├── mcp/        MCP サーバー（イシュー管理ツール群）
├── worker/     ワーカー（イシューを自律実行）
├── web/        Web UI（イシュー管理画面）
└── docs/       ドキュメント
```

## 前提条件

- Python 3.13+
- Claude Code CLI（`claude` コマンド、認証済み）
- API サーバーが稼働していること（server/ を Web サーバーに配置済み）

## セットアップ

以下の2つをセットアップする。具体的な設定値やパス、コマンドは各ディレクトリ内のソースコードを直接確認して、環境に合わせて対応すること。

### 1. MCP サーバー（mcp/）

イシュー管理の MCP ツールを Claude Code に登録する。

1. `mcp/` に Python venv を作成し、`requirements.txt` のパッケージをインストール
2. `mcp/.env.example` を参考に `mcp/.env` を作成（API 接続情報を設定）
3. `claude mcp add` で issues サーバーを登録（`issues_server.py` を実行するよう設定）

詳細: [docs/setup-mcp.md](docs/setup-mcp.md)

### 2. ワーカー（worker/）

イシューをポーリングして自律実行するワーカーを起動する。

1. `worker/` に Python venv を作成し、`requirements.txt` のパッケージをインストール
2. `worker/.env.example` を参考に `worker/.env` を作成（API 接続情報を設定）
3. 起動スクリプト（`.sh` または `.ps1`）でワーカーを起動

詳細: [docs/setup-worker.md](docs/setup-worker.md)

### 3. Web UI（web/、任意）

イシューの一覧・詳細を確認する管理画面。

1. `web/` で `npm install` → `npm run dev`
2. `web/.env.example` を参考に `web/.env` を作成（API URL を設定）

## ドキュメント

- [ガイド](docs/guide.md) — システム概要・MCP ツール一覧・運用ガイド
- [MCP セットアップ](docs/setup-mcp.md) — MCP サーバーのセットアップ手順
- [ワーカーセットアップ](docs/setup-worker.md) — ワーカーのセットアップ手順
