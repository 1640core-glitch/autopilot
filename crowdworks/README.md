# crowdworks

CrowdWorks 案件のスカウト・評価・通知を行うツール。

## セットアップ手順

クリーンな環境変数で実行する必要があるため、`env -i` を使用して PYTHONHOME / PYTHONPATH の汚染を排除した状態でセットアップする。

```
cd /Users/nakamuratsubasa/Documents/hellas/crowdworks
env -i HOME="$HOME" PATH="/usr/bin:/bin" /usr/bin/python3 -m venv .venv
env -i HOME="$HOME" PATH="/usr/bin:/bin" .venv/bin/pip install -r requirements.txt
env -i HOME="$HOME" PATH="/usr/bin:/bin" .venv/bin/playwright install chromium
```

- 起点となる Python は `/usr/bin/python3` を使用すること。
- `env -i` によるクリーン環境での起動が必須。

## 実行手順

`ANTHROPIC_API_KEY` を環境変数に設定し、`.venv/bin/python` で `run.py` を起動する。

```
export ANTHROPIC_API_KEY="sk-ant-..."
cd /Users/nakamuratsubasa/Documents/hellas/crowdworks
env -i HOME="$HOME" PATH="/usr/bin:/bin" ANTHROPIC_API_KEY="$ANTHROPIC_API_KEY" .venv/bin/python run.py
```

## トラブルシュート

- **`/Users/nakamuratsubasa/Documents/hellas/worker/venv/bin/python` は使用禁止**: 当該 venv は zlib が利用不可であり、依存パッケージのインストール・実行に失敗する。必ず crowdworks/ 配下の `.venv` を使用すること。
- **`/usr/bin/python3` の直接実行は失敗する**: シェルの `PYTHONHOME` / `PYTHONPATH` によって環境が汚染され、import エラー等で起動できない。必ず `env -i` でクリーンな環境変数を渡してから実行すること。
