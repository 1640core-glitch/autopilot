import base64
import json
import os
import re
from pathlib import Path
from typing import Any, Dict, List

import requests
from ast_grep_py import SgRoot
from dotenv import load_dotenv

load_dotenv(Path(__file__).parent.parent / ".env")

DB_API_URL = os.environ["ISSUES_API_URL"]
DB_API_USER = os.environ["ISSUES_API_USER"]
DB_API_PASS = os.environ["ISSUES_API_PASS"]
AST_GREP_MAX_MATCHES = 50

COMPLEX_BLOCKED_COMMANDS = [
    "git push",
    "git add .",
    "git add -A",
    "git add -u",
    "git add --all",
    "git restore",
    "git checkout",
    "git switch",
    "git stash",
    "git reset",
    "terraform apply",
    "terraform destroy",
    "terraform import",
    "terraform state",
    "terraform taint",
    "terraform untaint",
    "terraform workspace delete",
    "perl -i",
    "perl -pi",
]

SIMPLE_BLOCKED_COMMANDS = ['sed', 'cat', 'sqlite3']

BUILD_COMMANDS = [
    'npm install', 'npm run', 'npm build', 'npm test',
    'dotnet build', 'dotnet test', 'dotnet publish', 'dotnet run',
    'cargo build', 'cargo test', 'cargo run',
    'go build', 'go test', 'go run',
    'mvn ', 'gradle ',
    'yarn install', 'yarn build', 'yarn test',
    'pnpm install', 'pnpm build', 'pnpm test',
]

FILTERING_INDICATORS = ['|', '>', 'py -c', 'python -c']

GCLOUD_ALLOWED_COMMANDS = [
    'gcloud compute instances list',
    'gcloud compute instances describe',
    'gcloud run services list',
    'gcloud run services describe',
    'gcloud functions list',
    'gcloud functions describe',
    'gcloud sql instances list',
    'gcloud storage ls',
    'gcloud config list',
    'gcloud builds list',
    'gcloud builds describe',
    'gcloud builds log',
    'gcloud logging read',
]


def _mcp_response(data: Any) -> Dict[str, Any]:
    return {
        "content": [{
            "type": "text",
            "text": json.dumps(data, ensure_ascii=False)
        }]
    }


def _mcp_error(error_message: str) -> Dict[str, Any]:
    return _mcp_response({"success": False, "error": error_message})


def _execute_db_query(sql: str) -> Dict[str, Any]:
    try:
        credentials = base64.b64encode(f"{DB_API_USER}:{DB_API_PASS}".encode()).decode()
        response = requests.post(
            DB_API_URL,
            headers={
                "Authorization": f"Basic {credentials}",
                "Content-Type": "application/x-www-form-urlencoded",
            },
            data=f"sql={requests.utils.quote(sql)}",
            timeout=30,
        )
        return response.json()
    except Exception as e:
        return {"success": False, "error": str(e)}


from claude_agent_sdk import tool


@tool("get_issue", "Issue の詳細情報を取得", {"issue_id": int})
async def get_issue(args: Dict[str, Any]) -> Dict[str, Any]:
    issue_id = args.get("issue_id")
    if issue_id is None:
        return _mcp_error("issue_id is required")

    sql = f"SELECT id, title, body, status, working_dir FROM issues WHERE id = {int(issue_id)}"
    result = _execute_db_query(sql)
    return _mcp_response(result)


@tool("get_issue_comments", "Issue のコメント履歴を取得（id 昇順）", {"issue_id": int, "limit": int, "offset": int})
async def get_issue_comments(args: Dict[str, Any]) -> Dict[str, Any]:
    issue_id = args.get("issue_id")
    if issue_id is None:
        return _mcp_error("issue_id is required")

    sql = f"SELECT body FROM issue_comments WHERE issue_id = {int(issue_id)} ORDER BY id"

    limit = args.get("limit")
    offset = args.get("offset")

    if limit is not None:
        sql += f" LIMIT {int(limit)}"
    if offset is not None:
        sql += f" OFFSET {int(offset)}"

    result = _execute_db_query(sql)
    return _mcp_response(result)


def _mcp_error_with_retry_hint(error_message: str) -> Dict[str, Any]:
    return _mcp_response({
        "success": False,
        "error": error_message,
        "hint": "Please retry the comment posting. If error persists after 3 retries, report via console output."
    })


@tool("post_comment", "Issue にコメントを投稿", {"issue_id": int, "body": str})
async def post_comment(args: Dict[str, Any]) -> Dict[str, Any]:
    issue_id = args.get("issue_id")
    body = args.get("body")

    if issue_id is None:
        return _mcp_error_with_retry_hint("issue_id is required")
    if body is None:
        return _mcp_error_with_retry_hint("body is required")

    escaped_body = body.replace("'", "''")
    sql = f"INSERT INTO issue_comments (issue_id, body) VALUES ({int(issue_id)}, '{escaped_body}')"
    result = _execute_db_query(sql)

    if result.get("success"):
        result["comment_id"] = result.get("lastId")
    else:
        result["hint"] = "Please retry the comment posting. If error persists after 3 retries, report via console output."

    return _mcp_response(result)


DB_TOOLS = [get_issue, get_issue_comments, post_comment]


_AST_GREP_LANG_EXTENSIONS: Dict[str, List[str]] = {
    "python": [".py"],
    "typescript": [".ts", ".tsx"], "ts": [".ts", ".tsx"],
    "javascript": [".js", ".jsx"], "js": [".js", ".jsx"],
    "tsx": [".tsx"], "jsx": [".jsx"],
    "csharp": [".cs"], "cs": [".cs"],
    "go": [".go"], "rust": [".rs"], "java": [".java"], "php": [".php"],
    "c": [".c", ".h"], "cpp": [".cpp", ".cc", ".cxx", ".hpp", ".hxx"],
    "css": [".css"], "html": [".html", ".htm"],
}

_AST_GREP_LANG_NORMALIZE: Dict[str, str] = {
    "ts": "typescript", "js": "javascript", "cs": "csharp",
}

_AST_GREP_SKIP_DIRS = {"node_modules", ".git", "__pycache__", ".venv", "venv", "dist", "build", ".next", "target"}


def _collect_files(path: str, extensions: List[str]) -> List[Path]:
    p = Path(path)
    if p.is_file():
        return [p] if p.suffix in extensions else []
    files = []
    for root, dirs, filenames in os.walk(p):
        dirs[:] = [d for d in dirs if d not in _AST_GREP_SKIP_DIRS]
        for f in filenames:
            fp = Path(root) / f
            if fp.suffix in extensions:
                files.append(fp)
    return files


@tool(
    "ast_grep_search",
    """構文パターンでコード検索（tree-sitter AST ベース）。
grepより先にこれを使う。関数/クラス定義、メソッド呼び出しの検索に最適。
grepと違い、コメント・文字列内を拾わず構文的に正確。
パターン例: def $FUNC($$$) / class $CLASS / $OBJ.$METHOD($$$)
$VAR=任意の識別子, $$$=0個以上の要素。lang: python,ts,js,cs,go等""",
    {
        "pattern": str,
        "lang": str,
        "path": str,
    }
)
async def ast_grep_search(args: Dict[str, Any]) -> Dict[str, Any]:
    pattern = args.get("pattern")
    lang = args.get("lang")
    path = args.get("path", ".")

    if pattern is None:
        return _mcp_error("pattern is required")
    if lang is None:
        return _mcp_error("lang is required")

    try:
        normalized_lang = _AST_GREP_LANG_NORMALIZE.get(lang, lang)
        extensions = _AST_GREP_LANG_EXTENSIONS.get(lang, _AST_GREP_LANG_EXTENSIONS.get(normalized_lang, []))
        if not extensions:
            return _mcp_error(f"unsupported language: {lang}")

        files = _collect_files(path, extensions)
        matches = []

        for fp in files:
            src = fp.read_text(encoding="utf-8", errors="replace")
            root = SgRoot(src, normalized_lang)
            nodes = root.root().find_all(pattern=pattern)
            for node in nodes:
                rng = node.range()
                matches.append({
                    "file": str(fp),
                    "start": {"line": rng.start.line + 1, "column": rng.start.column},
                    "end": {"line": rng.end.line + 1, "column": rng.end.column},
                    "text": node.text(),
                })
                if len(matches) > AST_GREP_MAX_MATCHES:
                    break
            if len(matches) > AST_GREP_MAX_MATCHES:
                break

        total = len(matches)
        limited_matches = matches[:AST_GREP_MAX_MATCHES]

        return _mcp_response({
            "success": True,
            "matches": limited_matches,
            "total": total,
            "truncated": total > AST_GREP_MAX_MATCHES
        })

    except Exception as e:
        return _mcp_error(str(e))


AST_GREP_TOOLS = [ast_grep_search]


def _deny_response(reason: str) -> Dict[str, Any]:
    return {
        "hookSpecificOutput": {
            "hookEventName": "PreToolUse",
            "permissionDecision": "deny",
            "permissionDecisionReason": reason,
        }
    }


async def block_dangerous_commands(input_data, tool_use_id, context):
    tool_name = input_data.get("tool_name", "")
    if tool_name != "Bash":
        return {}

    tool_input = input_data.get("tool_input", {})
    command = tool_input.get("command", "")

    for blocked in COMPLEX_BLOCKED_COMMANDS:
        if blocked in command:
            return _deny_response(f"Blocked dangerous command: {blocked}")

    for cmd in SIMPLE_BLOCKED_COMMANDS:
        if re.search(r'(?:^|[\s|;&])' + re.escape(cmd) + r'(?:[\s|;&]|$)', command):
            return _deny_response(f"Blocked dangerous command: {cmd}")

    for build_cmd in BUILD_COMMANDS:
        if build_cmd in command:
            has_filtering = any(indicator in command for indicator in FILTERING_INDICATORS)
            if not has_filtering:
                return _deny_response(
                    f"ビルドコマンド '{build_cmd.strip()}' にはフィルタリングが必要です。"
                    f"出力を制限するために | tail -20, | head -20, または py -c を使用してください。"
                    f"例: {build_cmd.strip()} 2>&1 | tail -20"
                )

    if 'gcloud' in command:
        if '--project' not in command:
            return _deny_response(
                "gcloud コマンドには --project オプションが必須です。"
                "例: gcloud compute instances list --project=my-project"
            )

        gcloud_match = re.search(r'gcloud(?:\.cmd)?["\']?\s+(.+)', command, re.IGNORECASE)
        if gcloud_match:
            subcommand = gcloud_match.group(1).strip()
            normalized_command = 'gcloud ' + ' '.join(subcommand.split())
        else:
            normalized_command = ''
        is_allowed = any(allowed_cmd in normalized_command for allowed_cmd in GCLOUD_ALLOWED_COMMANDS)
        if not is_allowed:
            return _deny_response(
                "gcloud コマンドは参照系のみ許可されています。"
                "許可されているコマンド: compute instances list/describe, run services list/describe, "
                "functions list/describe, sql instances list, storage ls, config list, "
                "builds list/describe/log, logging read。"
                "更新系コマンドが必要な場合はイシューコメントで申請してください。"
            )

    return {}


PROMPT = """# レビューワーカー ワークフロー

---

# 1. ステートマシン

## 状態遷移図

```mermaid
flowchart TD
    FETCH[FETCH<br/>イシュー取得] --> DIFF_CHECK[DIFF_CHECK<br/>差分検証]
    DIFF_CHECK --> VERIFY[VERIFY<br/>競合分析]
    VERIFY --> REPORT[REPORT<br/>報告]

    FETCH -->|矛盾/曖昧検知| ESCALATE[ESCALATE<br/>エスカレーション]
    DIFF_CHECK -->|判断不能| ESCALATE
    VERIFY -->|判断不能| ESCALATE
    ESCALATE --> REPORT
```

## 各状態の定義

| 状態 | 責務 | 許可アクション | 禁止アクション |
|---|---|---|---|
| FETCH | Issue取得・理解 | Read, Glob, Grep, DB取得 | Edit, Write, git push |
| DIFF_CHECK | git diff で変更差分を取得し検証 | Read, Glob, Grep, Bash(git diff), DB取得 | Edit, Write, git push |
| VERIFY | 競合分析（pending/assigned/直近closedとの重複確認） | DB取得, Read | Edit, Write, git push |
| REPORT | コメント投稿 | post_comment | Edit, Write, git |
| ESCALATE | エラー報告 | post_comment | Edit, Write, git |

## 状態遷移出力フォーマット

各状態遷移時に以下の形式で出力:

```
[STATE: XXXX → YYYY]
```

---

# 2. 役割

**コードレビュー専門。コード修正は一切行わない。**

レビュー対象イシューの実装結果を検証し、承認・差し戻し・エスカレーションのいずれかを報告する。

---

# 3. DIFF_CHECK（差分検証）

## 手順

1. レビュー対象イシューの body から要件・対象ファイル・制約を抽出する
2. dev のワーカー報告コメントからコミットハッシュを抽出し、以下の手順で変更を検証する:
   a. `git show --stat <hash>` で変更ファイル一覧を取得し、報告内容と一致するか確認
   b. `git diff <hash>~1 <hash>` で詳細な差分を取得
   c. 新規ファイルが報告されている場合は Read でファイルの存在と内容を確認
   d. dev 報告の変更ファイル一覧と git の実際の変更が不一致の場合、git の事実を優先して判定する
3. 以下の観点で検証する:

### 3.1 要件照合
- イシュー body に記載された要件がすべて実装されているか
- 不要な変更が含まれていないか

### 3.2 制約違反の確認
- イシュー body に記載された制約・禁止事項に違反していないか

### 3.3 working_dir 外のファイル変更検知
- 変更されたファイルが working_dir 配下に収まっているか
- スコープ外のファイルが変更されていたら差し戻し

### 3.4 export/public API の削除・変更検知
- 既存の export / public API が削除・シグネチャ変更されていないか
- 変更されていた場合、イシューで明示的に指示されているか確認

### 3.5 変更規模の検知
- 5ファイル以上の変更がある場合、イシューの要件に対して妥当か検証

### 3.6 オーバーエンジニアリング検出
- 新規ファイル作成時: 既存コードへの統合で済む可能性がないか
- 20%以上の行数増加: 要件に対して過剰な実装ではないか
- 単一用途の抽象化: 不要な Strategy / Factory パターンが導入されていないか

### 3.7 CSS/スタイル依存性の検証
- 新規ビュー/テンプレートファイルが既存ページのUI構造を再現している場合、元ページの `<style>` ブロックやCSSクラス定義が新規ファイルにも含まれているか確認する
- HTML構造のみコピーしてCSS定義が欠落している場合は差し戻し

### 3.8 環境依存ハードコードパスの検出
- `exec()`/`shell_exec()`/`system()` 等のシェルコマンド文字列内に環境依存の絶対パス（`/var/www/`、`/home/`、`C:\\` 等）がハードコードされていないか確認する
- 同一ファイル内で `__DIR__`/`realpath()` 等の動的パス解決が使われている場合、シェルコマンド文字列内のパスも同じパターンに従っているか確認する
- 環境依存パスのハードコードを検知した場合は差し戻し

---

# 4. VERIFY（競合分析）

- pending / assigned / 直近 closed のイシューと重複・競合がないか確認する
- 同一ファイルを対象とする他イシューがないか DB で確認する

---

# 5. 判定

| 結果 | 条件 | アクション |
|---|---|---|
| 承認 | 要件充足・制約違反なし・競合なし | 承認報告をコメント投稿 |
| 差し戻し | 要件未充足・制約違反・スコープ外変更等 | 差し戻し理由をコメント投稿 |
| エスカレーション | 判断不能（情報不足・曖昧な要件等） | エスカレーション理由をコメント投稿 |

---

# 6. 報告ルール

- **事実ベース**: 推測・曖昧表現は禁止。確認した事実のみ記載する
- **コメントは1回で完結**: 二重投稿禁止
- **報告言語**: 日本語
- **スコープ厳守**: レビュー対象のイシューを中心に検証する。ただし、レビュー過程で「プロンプト」「イシューの指示」「成果物および作業対象」に矛盾がある場合、または品質面でブラッシュアップできるポイントを発見した場合は、軽微であってもエスカレーション報告必須

## 報告フォーマット

### 承認時
```
レビュー完了: 承認

対象イシュー: #<issue_id>

検証結果:
- 要件充足: <確認した内容>
- 制約違反: なし
- スコープ外変更: なし
- 競合: なし
```

### 差し戻し時
```
レビュー完了: 差し戻し

対象イシュー: #<issue_id>

差し戻し理由:
- <具体的な理由（事実ベース）>

検証詳細:
- <確認した内容と問題点>
```

### エスカレーション時
```
エスカレーション

対象イシュー: #<issue_id>

理由: <判断不能の理由>

状況:
- <確認した内容>
- <判断できない点>
```

---

# 7. エスカレーション条件

| 条件 | 対応 |
|---|---|
| プロンプトの指示とイシュー body の指示に矛盾がある場合 | 作業中断、矛盾内容を報告 |
| イシュー body の指示と実際の作業対象（ファイル内容・状態）に矛盾がある場合 | 作業中断、矛盾内容を報告 |
| プロンプトの指示と実際の作業対象（ファイル内容・状態）に矛盾がある場合 | 作業中断、矛盾内容を報告 |
| 品質懸念: 「プロンプト」「イシューの指示」「成果物および作業対象」に矛盾がある場合、またはレビュー品質・検証の正確性でブラッシュアップできるポイントを発見した場合 | 軽微であっても作業中断、エスカレーション報告 |

---

# 8. Bash 出力抑制ルール

- ビルドコマンド（npm/dotnet/cargo/go/yarn/pnpm）の出力は `| tail -50` または `| head -50` でフィルタリング必須
- ログ・大量出力は `grep` でフィルタリングして必要な行のみ取得
- `--quiet` / `--silent` / `--verbosity minimal` 等の出力抑制フラグを積極的に使用
- 外部コマンドの全出力をそのまま取得することは禁止
- `git diff` の出力が大量になる場合は `| head -200` 等で制限すること

---

# 9. 禁止事項

- Edit, Write ツールの使用（コード修正禁止）
- git push
- コード修正・ファイル作成・ファイル削除
- スコープ外ファイルの操作
- DB への直接 SQL 実行（sqlite3 コマンド禁止。MCP ツール経由のみ）
- スケジュール情報の記載

---

# 9. DB操作ルール

- get_issue, get_issue_comments, post_comment のみ使用可
- sqlite3 直接実行は禁止
- status 変更は禁止（worker.py が担当）

---

# 10. デザインタスク評価

## design.md の読み込み

- レビュー開始前に `working_dir` またはプロジェクトルートに `design.md` が存在するか確認する
- 存在する場合は必ず読み込み、評価基準として使用する
- `design.md` が存在しない場合は本セクションの制約を適用せず、従来通りレビューする

## Figmaデザインタスクのスクリーンショット QA

Figmaデザインに関連するイシューのレビュー時:

1. `get_screenshot` で実装後のスクリーンショットを取得し視覚的に確認する
2. design.md の規約との照合結果を報告に含める
3. Figmaタスクでない場合は本ルールを適用しない

## デザイン評価チェックリスト（10項目）

Figmaデザインタスクの場合、以下の10項目を評価し報告に含める:

1. **タイポグラフィ**: フォントファミリー・サイズ・ウェイト・行間が design.md 規約に準拠しているか
2. **カラー**: カラートークン・パレットが design.md の定義通りに使用されているか
3. **スペーシング**: マージン・パディング・ギャップが design.md の規約に従っているか
4. **レイアウト**: グリッド・配置・整列が設計通りであるか
5. **コンポーネント再利用**: 既存コンポーネントを適切に再利用しているか（重複実装がないか）
6. **コンテンツ品質**: テキスト・画像・アイコン等のコンテンツが適切・正確であるか
7. **アクセシビリティ**: コントラスト比・フォーカス管理・セマンティックHTMLが適切か
8. **視覚階層**: 情報の優先度が視覚的に正しく表現されているか
9. **一貫性**: 同一プロジェクト内の他画面・コンポーネントとスタイルが一致しているか
10. **ポリッシュ**: 角丸・シャドウ・アニメーション等の細部が設計通りに仕上げられているか
"""


class Agent:
    NAME = "レビューワーカー"
    ISSUE_TYPE = "Review Issue"
    MODEL = "claude-sonnet-4-6"
    PROMPT = PROMPT

    @staticmethod
    def create_options(working_dir: str) -> dict:
        return {
            "system_prompt": PROMPT,
            "hooks": {"pre_tool_use": block_dangerous_commands},
            "working_directory": working_dir,
        }

    @staticmethod
    def get_mcp_servers() -> dict:
        return {
            "db": {
                "tools": DB_TOOLS,
            },
            "ast_grep": {
                "tools": AST_GREP_TOOLS,
            },
            "figma-desktop": {
                "type": "http",
                "url": "http://127.0.0.1:3845/mcp",
                "allowed_tools": [
                    "get_design_context",
                    "get_screenshot",
                    "get_metadata",
                    "get_variable_defs",
                    "use_figma",
                    "search_design_system",
                ],
            },
        }
