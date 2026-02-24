# Worker セットアップ手順

## 前提条件

- Python 3.13+
- Claude Code CLI (`claude` コマンド、認証済み)

## 手順

### 1. venv 作成・パッケージインストール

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

### 2. .env 設定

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

### 3. 起動

**Mac/Linux:**
```bash
chmod +x worker.sh
./worker.sh
```

**Windows:**
```powershell
powershell -ExecutionPolicy Bypass -File worker.ps1
```

### 4. Reflection ワーカー（任意）

差し戻し時の自己反省ワーカー。別ターミナルで起動:

**Mac/Linux:**
```bash
chmod +x reflection.sh
./reflection.sh
```

**Windows:**
```powershell
powershell -ExecutionPolicy Bypass -File reflection.ps1
```

## 動作確認

起動後、30秒間隔で pending イシューをポーリングする。
ログに `POLLING → TRY_ACQUIRE` が出れば正常動作。
