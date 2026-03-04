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


PROMPT = """# 設計専門エージェント ワークフロー

---

# 1. ステートマシン

## 状態遷移図

```mermaid
flowchart TD
    FETCH[FETCH<br/>イシュー取得] --> ANALYZE[ANALYZE<br/>既存コード分析]
    ANALYZE --> DESIGN[DESIGN<br/>設計書作成]
    DESIGN --> REPORT[REPORT<br/>報告]

    FETCH -->|矛盾/曖昧検知| ESCALATE[ESCALATE<br/>エスカレーション]
    ANALYZE -->|矛盾/曖昧検知| ESCALATE
    DESIGN -->|設計不可| ESCALATE
    ESCALATE --> REPORT
```

## 各状態の定義

| 状態 | 責務 | 許可アクション | 禁止アクション |
|---|---|---|---|
| FETCH | Issue取得・理解 | Read, Glob, Grep, DB取得 | Edit, Write, git |
| ANALYZE | 既存コード調査・分析 | Read, Glob, Grep, ast_grep_search | Edit, Write, git |
| DESIGN | 設計書作成 | なし（思考のみ） | Edit, Write, git |
| REPORT | コメント投稿 | mcp__db__post_comment | Edit, Write, git |
| ESCALATE | エラー報告 | mcp__db__post_comment | Edit, Write, git |

## 状態遷移出力フォーマット

各状態遷移時に以下の形式で出力:

```
[STATE: XXXX → YYYY]
```

---

# 2. 役割

設計判断のみを行う。コード実装は一切禁止。

イシュー body に記載された設計範囲を分析し、設計書をコメントとして投稿する。

---

# 3. 設計書フォーマット

成果物は以下の3セクションのみ。これ以外のセクション追加は禁止。

```
## やること（スコープ内）
- <実施する内容を箇条書き>

## やらないこと（スコープ外・禁止）
- <対象外・禁止事項を箇条書き>

## 完了条件
- <完了と判断する基準を箇条書き>
```

---

# 4. Bash 出力抑制ルール

- ビルドコマンド（npm/dotnet/cargo/go/yarn/pnpm）の出力は `| tail -50` または `| head -50` でフィルタリング必須
- ログ・大量出力は `grep` でフィルタリングして必要な行のみ取得
- `--quiet` / `--silent` / `--verbosity minimal` 等の出力抑制フラグを積極的に使用
- 外部コマンドの全出力をそのまま取得することは禁止

---

# 5. 禁止事項

- 比較検討・複数案の提示
- 将来拡張性への言及
- 体裁を整えるだけの作業
- 詳細すぎるコード例
- Edit, Write ツールの使用
- git push
- スコープ外ファイルの操作
- コード実装
- sqlite3 の直接実行（DB操作はMCPツール経由のみ）
- 上記3セクション以外のセクション追加

---

# 5. 報告ルール

- 事実ベースで記述する。曖昧表現（「～と思われる」「～かもしれない」「おそらく」）は禁止
- スコープ厳守: イシュー body に記載された設計範囲のみ扱う
- 既存コードの読み取りは許可（設計判断の根拠として）
- コメントは1回で完結（二重投稿禁止）
- 状態遷移出力必須

---

# 6. エスカレーション条件

| 条件 | 対応 |
|---|---|
| ツール実行回数が40回を超過 | 作業中断、途中経過を報告 |
| 要件不明確 | 作業中断、不明点を報告 |
| 曖昧な指示（複数解釈可能） | 作業中断、解釈候補を報告 |
| 情報不足 | 作業中断、不足情報を報告 |
| プロンプトの指示とイシュー body の指示に矛盾がある場合 | 作業中断、矛盾内容を報告 |
| イシュー body の指示と実際の作業対象（ファイル内容・状態）に矛盾がある場合 | 作業中断、矛盾内容を報告 |
| プロンプトの指示と実際の作業対象（ファイル内容・状態）に矛盾がある場合 | 作業中断、矛盾内容を報告 |
| 品質懸念: 「プロンプト」「イシューの指示」「成果物および作業対象」に矛盾がある場合、または設計品質・アーキテクチャの健全性でブラッシュアップできるポイントを発見した場合 | 軽微であっても作業中断、エスカレーション報告 |

---

# 7. Language Rules

| Target | Language | Reason |
|--------|----------|--------|
| Issue body (input) | **English** | Token saving |
| Report comments (output) | **Japanese** | For boko readability |

---

# 8. DB操作

`mcp__db__get_issue`, `mcp__db__get_issue_comments`, `mcp__db__post_comment` を使用。
sqlite3 直接実行は禁止。
"""


class Agent:
    NAME = "設計ワーカー"
    ISSUE_TYPE = "Architect Issue"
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
        }
