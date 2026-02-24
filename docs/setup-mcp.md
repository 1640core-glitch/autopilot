# MCP サーバーセットアップ手順

## 前提条件

- Python 3.13+
- Claude Code CLI (`claude` コマンド)

## 手順

### 1. venv 作成・パッケージインストール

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

### 2. .env 設定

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

### 3. Claude Code に MCP サーバー登録

Issues サーバー（必須）:

**Mac/Linux:**
```bash
claude mcp add -s user issues -- $(pwd)/venv/bin/python $(pwd)/issues_server.py
```

**Windows:**
```powershell
claude mcp add -s user issues -- D:\path\to\hellas\mcp\venv\Scripts\python.exe D:\path\to\hellas\mcp\issues_server.py
```

Gmail サーバー（任意）:

**Mac/Linux:**
```bash
claude mcp add -s user gmail -- $(pwd)/venv/bin/python $(pwd)/gmail_server.py
```

**Windows:**
```powershell
claude mcp add -s user gmail -- D:\path\to\hellas\mcp\venv\Scripts\python.exe D:\path\to\hellas\mcp\gmail_server.py
```

Calendar サーバー（任意）:

**Mac/Linux:**
```bash
claude mcp add -s user calendar -- $(pwd)/venv/bin/python $(pwd)/calendar_server.py
```

**Windows:**
```powershell
claude mcp add -s user calendar -- D:\path\to\hellas\mcp\venv\Scripts\python.exe D:\path\to\hellas\mcp\calendar_server.py
```

### 4. Google OAuth 認証（Gmail・Calendar 使用時のみ）

初回起動時にブラウザが開き、Google アカウントの認証を求められる。
認証後、`tokens/` ディレクトリにトークンファイルが保存される。

### 5. 動作確認

Claude Code を起動し、以下を試す:

```
list_issues で全イシュー一覧を取得して
```

イシュー一覧が返ってくれば正常動作。

## poll-review.py

イシューの review 待ちを監視するスクリプト。MCP サーバーとは独立して動作する。

```bash
# Mac/Linux
./venv/bin/python poll-review.py <issue_id>

# Windows
.\venv\Scripts\python.exe poll-review.py <issue_id>
```
