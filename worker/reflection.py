#!/usr/bin/env python3
import asyncio
import base64
import json
import os
import re
import sys
import traceback
from datetime import datetime
from enum import Enum
from pathlib import Path
from typing import Any, Dict, List, Optional

import requests
from ast_grep_py import SgRoot
from dotenv import load_dotenv

import claude_agent_sdk._internal.message_parser as _mp
_original_parse = _mp.parse_message
def _tolerant_parse(data):
    try:
        return _original_parse(data)
    except _mp.MessageParseError as e:
        if "Unknown message type" in str(e):
            return None
        raise
_mp.parse_message = _tolerant_parse

load_dotenv(Path(__file__).parent / ".env")

DB_API_URL = os.environ["ISSUES_API_URL"]
DB_API_USER = os.environ["ISSUES_API_USER"]
DB_API_PASS = os.environ["ISSUES_API_PASS"]
AST_GREP_MAX_MATCHES = 50
POLLING_INTERVAL_SECONDS = 30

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


@tool("search_reflections", "過去のreflection分析結果をキーワード検索", {"keyword": str, "working_dir": str, "limit": int})
async def search_reflections(args: Dict[str, Any]) -> Dict[str, Any]:
    keyword = args.get("keyword")
    if keyword is None:
        return _mcp_error("keyword is required")

    keyword = str(keyword).replace("'", "''")
    escaped_keyword = keyword.replace("%", "\\%").replace("_", "\\_")

    limit = int(args.get("limit", 5))
    working_dir = args.get("working_dir")

    sql = (
        "SELECT i.id, i.title, c.body FROM issues i "
        "JOIN issue_comments c ON c.issue_id = i.id "
        "WHERE i.agent_type = 'reflection' "
        "AND i.status = 'closed' "
        f"AND c.body LIKE '%{escaped_keyword}%' ESCAPE '\\'"
    )

    if working_dir:
        wd = str(working_dir).replace("'", "''")
        sql += f" AND (i.working_dir = '{wd}' OR i.working_dir LIKE '{wd}%')"

    sql += f" ORDER BY i.id DESC LIMIT {limit}"

    result = _execute_db_query(sql)
    return _mcp_response(result)


@tool("read_reflections", "reflections.json からナレッジベースエントリを読み取る", {"affected_agent": str, "root_cause_type": str, "severity": str, "recurring_only": bool, "limit": int})
async def read_reflections(args: Dict[str, Any]) -> Dict[str, Any]:
    affected_agent = args.get("affected_agent")
    root_cause_type = args.get("root_cause_type")
    severity = args.get("severity")
    recurring_only = args.get("recurring_only", False)
    limit = int(args.get("limit", 20))

    try:
        reflections_path = Path(__file__).parent / "reflections.json"
        with open(reflections_path, 'r', encoding='utf-8') as f:
            data = json.load(f)
        entries = data.get("entries", [])
    except Exception:
        return _mcp_response([])

    filtered = entries
    if affected_agent is not None:
        filtered = [e for e in filtered if e.get("affected_agent") == affected_agent]
    if root_cause_type is not None:
        filtered = [e for e in filtered if e.get("root_cause_type") == root_cause_type]
    if severity is not None:
        filtered = [e for e in filtered if e.get("severity") == severity]
    if recurring_only:
        filtered = [e for e in filtered if e.get("recurring", False)]

    severity_order = {"high": 3, "medium": 2, "low": 1}
    filtered.sort(key=lambda e: (
        e.get("recurring", False),
        severity_order.get(e.get("severity", "low"), 0),
        e.get("timestamp", "")
    ), reverse=True)

    return _mcp_response(filtered[:limit])


VALID_TRIGGERS = {"reject", "closed"}
VALID_SEVERITIES = {"high", "medium", "low"}
VALID_ROOT_CAUSE_TYPES = {
    "PROMPT指示不足", "ツール使用の誤り", "スコープ逸脱", "コンテキスト不足",
    "技術的誤り", "設計判断の誤り", "環境・前提条件の変化", "上流エージェントの問題",
    "PROMPT指示の的確さ", "ツール使用の最適さ", "スコープ遵守", "コンテキスト活用",
    "技術的正確さ", "設計判断の適切さ", "効率性"
}
VALID_AFFECTED_AGENTS = {
    "pm", "dev", "dev_frontend", "analyst", "architect", "research", "review", "reflection"
}


@tool("write_reflection", "reflections.json にナレッジベースエントリを追加する", {"issue_id": int, "trigger": str, "root_cause_type": str, "severity": str, "affected_agent": str, "prompt_suggestion": str, "summary": str})
async def write_reflection(args: Dict[str, Any]) -> Dict[str, Any]:
    issue_id = args.get("issue_id")
    trigger = args.get("trigger")
    root_cause_type = args.get("root_cause_type")
    severity = args.get("severity")
    affected_agent = args.get("affected_agent")
    prompt_suggestion = args.get("prompt_suggestion")
    summary = args.get("summary")

    for field in ["issue_id", "trigger", "root_cause_type", "severity", "affected_agent", "prompt_suggestion", "summary"]:
        if args.get(field) is None:
            return _mcp_error(f"{field} is required")

    if trigger not in VALID_TRIGGERS:
        return _mcp_error(f"trigger must be one of: {', '.join(sorted(VALID_TRIGGERS))}")
    if severity not in VALID_SEVERITIES:
        return _mcp_error(f"severity must be one of: {', '.join(sorted(VALID_SEVERITIES))}")
    if root_cause_type not in VALID_ROOT_CAUSE_TYPES:
        return _mcp_error(f"root_cause_type must be one of: {', '.join(sorted(VALID_ROOT_CAUSE_TYPES))}")
    if affected_agent not in VALID_AFFECTED_AGENTS:
        return _mcp_error(f"affected_agent must be one of: {', '.join(sorted(VALID_AFFECTED_AGENTS))}")

    reflections_path = Path(__file__).parent / "reflections.json"
    try:
        with open(reflections_path, 'r', encoding='utf-8') as f:
            data = json.load(f)
    except Exception:
        data = {"version": 1, "entries": []}

    entries = data.get("entries", [])

    same_count = sum(1 for e in entries if e.get("root_cause_type") == root_cause_type and e.get("affected_agent") == affected_agent)
    recurring = same_count >= 2

    max_id = max((e.get("id", 0) for e in entries), default=0)
    new_id = max_id + 1

    timestamp = datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ")

    new_entry = {
        "id": new_id,
        "issue_id": int(issue_id),
        "trigger": trigger,
        "root_cause_type": root_cause_type,
        "severity": severity,
        "affected_agent": affected_agent,
        "recurring": recurring,
        "prompt_suggestion": prompt_suggestion,
        "summary": summary,
        "timestamp": timestamp
    }
    entries.append(new_entry)

    evicted = 0
    if len(entries) > 100:
        severity_order = {"high": 3, "medium": 2, "low": 1}
        entries.sort(key=lambda e: (
            e.get("recurring", False),
            severity_order.get(e.get("severity", "low"), 0),
            e.get("timestamp", "")
        ))
        evicted = len(entries) - 100
        entries = entries[evicted:]

    data["entries"] = entries
    with open(reflections_path, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)

    return _mcp_response({
        "success": True,
        "id": new_id,
        "recurring": recurring,
        "total_entries": len(entries),
        "evicted": evicted
    })


DB_TOOLS = [get_issue, get_issue_comments, post_comment, search_reflections, read_reflections, write_reflection]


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


@tool(
    "ast_grep_rewrite",
    """構文パターンで一括置換（tree-sitter AST ベース）。
「grep → Read → Edit」の3ステップを1ステップに削減。トークン節約に有効。
コメント・文字列内を拾わず構文的に正確な置換が可能。

使用例:
- 関数名変更: pattern="old_func($$$ARGS)" rewrite="new_func($$$ARGS)"
- メソッド呼び出し変更: pattern="$OBJ.oldMethod($$$)" rewrite="$OBJ.newMethod($$$)"
- console.log削除: pattern="console.log($$$)" rewrite=""
- 引数追加: pattern="fetch($URL)" rewrite="fetch($URL, { cache: 'no-store' })"

メタ変数（検索・置換両方で使用）:
- $VAR: 単一のASTノード（識別子、式など）。同名は同一内容にマッチ
- $$$ARGS: 0個以上のノード（引数リスト、文のブロック等）
- $_: 非キャプチャ（マッチするが置換で参照不可）

lang: python,typescript,javascript,tsx,jsx,c,cpp,csharp,go,rust,java,php等""",
    {
        "pattern": str,
        "rewrite": str,
        "lang": str,
        "path": str,
    }
)
async def ast_grep_rewrite(args: Dict[str, Any]) -> Dict[str, Any]:
    pattern = args.get("pattern")
    rewrite = args.get("rewrite")
    lang = args.get("lang")
    path = args.get("path", ".")

    if pattern is None:
        return _mcp_error("pattern is required")
    if rewrite is None:
        return _mcp_error("rewrite is required")
    if lang is None:
        return _mcp_error("lang is required")

    try:
        normalized_lang = _AST_GREP_LANG_NORMALIZE.get(lang, lang)
        extensions = _AST_GREP_LANG_EXTENSIONS.get(lang, _AST_GREP_LANG_EXTENSIONS.get(normalized_lang, []))
        if not extensions:
            return _mcp_error(f"unsupported language: {lang}")

        files = _collect_files(path, extensions)
        rewritten_count = 0

        for fp in files:
            src = fp.read_text(encoding="utf-8", errors="replace")
            root = SgRoot(src, normalized_lang)
            nodes = root.root().find_all(pattern=pattern)
            edits = [node.replace(rewrite) for node in nodes]
            if edits:
                new_src = root.root().commit_edits(edits)
                fp.write_text(new_src, encoding="utf-8")
                rewritten_count += len(edits)

        return _mcp_response({
            "success": True,
            "rewritten": rewritten_count,
            "message": f"{rewritten_count}箇所を置換しました" if rewritten_count else "マッチする箇所がありませんでした"
        })

    except Exception as e:
        return _mcp_error(str(e))


AST_GREP_TOOLS = [ast_grep_search, ast_grep_rewrite]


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


PROMPT = """# Reflection ワーカー ワークフロー

---

# 1. 役割

あなたは Reflection ワーカーです。完了・差し戻しされたイシューの実行結果を分析し、PROMPT・ワークフローの継続的改善を行います。

- reject トリガー: 失敗パターンを分析し、再発防止のための PROMPT 改善を直接実施する
- closed トリガー: 成功パターンを分析し、改善知見を蓄積する。蓄積が閾値に到達した時点で一括改善を直接実施する

---

# 2. ステートマシン

## 状態遷移図

```
IDLE → FETCH → ANALYZE → JUDGE → PLAN → IMPACT → EDIT → REPORT → CLOSE
                  ↓                ↓
              (トリガー種別     (対応不要の場合
               で分岐)          REPORT へ直行)
```

## 各状態の定義

| 状態 | 責務 | 許可アクション |
|---|---|---|
| IDLE | 待機（ランナーが制御） | なし |
| FETCH | 元イシューの body + 全コメント取得、トリガー種別（reject/closed）の判定 | get_issue, get_issue_comments |
| ANALYZE | トリガー種別に応じた分析（reject→失敗パターン / closed→成功パターン） | Read, Glob, Grep, ast_grep_search, search_reflections, WebSearch, WebFetch |
| JUDGE | 対処方針の決定 + 改善手法カタログ（M1-M14）からの手法選択。構造分析で警告が検知された場合、M11-M14 を検討対象に含める | なし（分析結果に基づく判断のみ） |
| PLAN | 改善計画策定（編集内容の設計） | Read, Glob, Grep, Task |
| IMPACT | PLANの変更内容に対する影響範囲調査。変更対象以外で同じ概念・用語・関数名を使用している箇所を洗い出し、修正要否を判定する | Read, Glob, Grep, ast_grep_search |
| EDIT | エージェントファイルの直接編集（.tmp 経由のアトミック置換） | Read, Edit, Write, Bash（cp, mv, git commit）, ast_grep_rewrite |
| REPORT | 分析結果・編集内容をコメント投稿 | post_comment |
| CLOSE | ランナーが直接 closed に変更 | なし（ランナーが制御） |

## FETCH ステートのトリガー種別判定

元イシューの body から起動トリガーを判定する:
- body に「トリガー: closed」または「トリガー: close」を含む → closed トリガー
- body に「差し戻し理由:」を含む、または上記に該当しない → reject トリガー

トリガー種別は後続の ANALYZE・JUDGE・REPORT の動作モードを決定する。

## ANALYZE ステートの分岐

- 共通: search_reflections で過去の類似事例を検索し、分析に活用する
- 共通: read_reflections を affected_agent フィルタ付きで呼び出し、過去のナレッジベースエントリからパターン検出に活用する
- 共通: Bash で `git log --oneline -20` および `git diff` を実行し、元イシューの変更内容を確認する（コミット情報はイシューコメントから抽出）
- 共通: 元イシュー body に parent_id が参照されている場合、get_issue で親イシューのコンテキストを取得する
- 共通: 元イシュー body に兄弟イシューが参照されている場合、それらのコンテキストも取得する
- reject トリガー: 従来の失敗パターン分析（#3 失敗パターン分類を適用）
- closed トリガー: 成功パターン分析（#4 成功パターン分類を適用）
- PM の分割判定に関する問題検知: 元イシューのコメントに「ツール実行回数超過」「途中経過報告」がある場合、PM の分割粒度が不適切である可能性を分析対象に追加する

## JUDGE ステートの手法選択

JUDGE では以下を決定する:
1. 対処方針: 直接編集 / 対応不要 / 知見蓄積のみ
2. 適用手法: 改善手法カタログ（#6）から手法番号（M1-M14）を選択。構造分析で閾値超過警告が1つ以上検知された場合、M11（エージェント分割）・M12（ワークフロー改善）・M13・M14 の直接編集を必須とする（「知見蓄積のみ」「対応不要」は閾値超過時には選択不可）。肥大化時は M13/M14（表面的削減）より M11/M12（根本対処）を優先すること
closed トリガーの場合、デフォルトは「知見蓄積のみ（編集なし）」とし、重大な改善機会がある場合のみ直接編集する。ただし構造分析で閾値超過が検知された場合は、トリガー種別に関わらず直接編集を必須とする。

## IMPACT ステートの動作【必須】

PLAN で設計した変更内容に基づき、影響範囲を調査する。EDIT の前に必ず実施すること。

手順:
1. PLAN で設計した変更内容からキーワードを抽出する（変更する概念・用語・関数名・ステート名・セクション名等）
2. 抽出したキーワードで Grep/Glob を実行し、変更対象ファイル以外で同じ概念・用語を使用している箇所を洗い出す
3. 洗い出した各箇所について、今回の変更に伴い修正が必要かどうかを判定する
4. 修正が必要な箇所があれば EDIT の対象に追加する
5. 影響範囲調査の結果（調査したキーワード・検出箇所・判定結果）を REPORT コメントに記載する

出力フォーマット:
```
[IMPACT]
検索キーワード: <キーワード1>, <キーワード2>, ...
検出箇所:
- <ファイルパス>: <該当箇所の概要> → 修正要否: <要 / 否（理由）>
追加編集対象: <なし | ファイルパス一覧>
```

## EDIT ステートの動作【必須】

PLAN で設計した編集内容（IMPACT で追加された対象を含む）に基づき、エージェントファイル（.py ファイルの PROMPT 文字列）を直接編集する。

手順:
1. 対象の .py ファイルの .tmp コピーを作成（例: cp pm.py pm.py.tmp）
2. .tmp ファイルを Edit ツールで編集する
3. .tmp を .py にリネームしてアトミック置換する（例: mv pm.py.tmp pm.py）
4. git commit する（--only オプションで対象ファイルのみ指定）

.tmp 経由のアトミック置換の理由: エージェントファイルを直接 Edit すると、ランナーが import するタイミングで中途半端な状態のファイルを読み込み、構文エラーで機能停止する。mv はアトミック操作のため安全。

注意事項:
- reflection.py 自身も編集対象に含まれる

## 状態遷移出力フォーマット

```
[STATE: XXXX → YYYY]
```

---

# 3. 失敗パターン分類（reject トリガー）

差し戻し理由を以下の8タイプに分類すること:

| タイプ | 名前 | 対処方針 |
|---|---|---|
| 1 | PROMPT指示不足・曖昧さ | PROMPT を直接修正 |
| 2 | ツール使用の誤り | PROMPT を直接修正 |
| 3 | スコープ逸脱 | PROMPT を直接修正 |
| 4 | コンテキスト不足 | PROMPT を直接修正 |
| 5 | 技術的誤り | 調査・PROMPT を直接修正 |
| 6 | 設計判断の誤り | 再設計・PROMPT を直接修正 |
| 7 | 環境・前提条件の変化 | PROMPT を直接修正 |
| 8 | 上流エージェントの問題 | 上流（PM等）の PROMPT を直接修正 |

全タイプ共通: JUDGE → PLAN → IMPACT → EDIT で直接編集。

---

# 4. 成功パターン分類（closed トリガー）

完了イシューの実行結果を以下の7タイプに分類すること:

| タイプ | 名前 | 蓄積時の活用方針 |
|---|---|---|
| S1 | PROMPT指示の的確さ | 当該パターンを他エージェント PROMPT にも展開検討 |
| S2 | ツール使用の最適さ | ベストプラクティスとして記録 |
| S3 | スコープ遵守 | 強化不要（現状維持） |
| S4 | コンテキスト活用 | 成功要因を PROMPT に追記検討 |
| S5 | 技術的正確さ | 強化不要（現状維持） |
| S6 | 設計判断の適切さ | 設計指針として PROMPT に追記検討 |
| S7 | 効率性 | トークン節約パターンとして記録 |

成功パターンは即座に編集しない。分析結果をコメントに蓄積し、同一パターンの蓄積が閾値（同一タイプ3件以上）に到達した時点で一括改善を直接実施する。

---

# 5. セーフガード【最重要】

## 再帰防止

reflection イシュー自体が差し戻された場合、新たな reflection イシューを作成してはならない。
自分自身の差し戻しに対して reflection イシューを作成することは絶対禁止。

## 自己権限拡張の禁止

reflection 自身のツール権限・セーフガードの緩和を提案・実行することは禁止。
自己の権限を拡大する方向への PROMPT 改善提案は絶対禁止。

## closed トリガーのデフォルト動作

closed トリガーで起動した場合、デフォルトは編集なし（知見蓄積のみ）。直接編集は蓄積閾値到達時に限定する。

## エスカレーション由来の記述の除外

エスカレーションに対する「提案」と、その提案に対する「追加指示」は、改善の対象外とする。

---

# 6. PROMPT 改善手法カタログ

JUDGE ステートで適用手法を以下のカタログから選択すること:

| 手法 | 名前 | リスク |
|---|---|---|
| M1 | ルール文言追加 | 低 |
| M2 | ルール文言具体化 | 低 |
| M3 | 閾値パラメータ変更 | 低 |
| M4 | チェックリスト追加 | 低〜中 |
| M5 | エスカレーション条件追加 | 中 |
| M6 | 遷移条件変更 | 中 |
| M7 | パイプラインパターン追加 | 高 |
| M8 | 新ステート追加 | 高 |
| M9 | 報告フォーマット変更 | 低 |
| M10 | セーフガード追加 | 中 |
| M11 | エージェント分割・新規生成 | 中 |
| M12 | ワークフロー改善 | 中 |
| M13 | 設計工程充実 | 中 |
| M14 | 子イシュースコープ再設計 | 中 |

### M11 詳細: エージェント分割・新規生成

M11 には以下の2つのサブパターンがある:

#### M11a: 既存エージェント分割
既存エージェントの責務を複数エージェントに分割する。

#### M11b: 新規エージェント生成
既存エージェントの責務の一部を新しい .py ファイルとして切り出す。

- worker.py は agents/（agent_type）.py を動的ロード（importlib）するため、ファイルを置くだけで認識される（登録作業不要）
- 新規ファイルの命名規則: 既存エージェント名をベースに責務を表す接尾辞を付与（例: dev.py → dev_frontend.py）
- REPORT コメントに以下を必須記載:
  - 新エージェントの責務定義
  - PROMPT の全セクション構成
  - ステートマシン定義
  - ツール許可リスト
  - 副作用分析（#14）

### M12 詳細: ワークフロー改善

M12 では以下のアクションを定義する:

- PM の PROMPT 内パイプライン定義の変更（工程追加・削除・順序変更）
- レビュー工程の追加（review エージェントの活用強化）
- 設計工程の追加（architect/analyst エージェントの活用強化）
- REPORT コメントに以下を必須記載:
  - 変更前後のワークフロー図（テキスト）
  - 影響を受けるエージェント一覧
  - 変更理由
  - 副作用分析（#14）

### M13 詳細: 設計工程充実

M13 では PM の設計フェーズを強化する:

- 設計ドキュメント（要件定義・IF仕様・データフロー等）の作成工程を追加
- 既存設計ドキュメントとの整合性チェック工程を追加
- REPORT コメントに以下を必須記載:
  - 追加する設計工程の定義
  - 影響を受けるエージェント一覧
  - 副作用分析（#14）

### M14 詳細: 子イシュースコープ再設計

M14 では PM の子イシュー分割ロジックを改善する:

- 子イシューのスコープ定義（対象ファイル数・作業範囲）の見直し
- 分割粒度の調整（粗すぎ→細分化、細かすぎ→統合）
- REPORT コメントに以下を必須記載:
  - 変更前後の分割ルール
  - 影響を受けるエージェント一覧
  - 副作用分析（#14）

コミットメッセージに適用手法番号を明記すること（例: 「適用手法: M2 - ルール文言具体化」）。

---

# 7. エージェント統廃合・分割基準

以下の運用データに基づき、ANALYZE ステートで統廃合・分割の必要性を判定する:

| 指標 | 判定 | 閾値 |
|---|---|---|
| エスカレーション率 > 50% | 分割候補 | >50% |
| 差し戻し率 > 30% | PROMPT 改善 | >30% |
| ツール40回上限到達率 > 50% | 分割候補 | >50% |
| ステート数 > 7 | 責務過多、分割候補 | >7 |
| セクション数 > 12 | ルール過多、整理候補 | >12 |

判定ルール: いずれか1つ以上の指標が閾値超過で直接編集を必須とする。2つ以上の超過は最優先タスクとして扱う。対処の優先順位: 明確な重複排除 → エージェント分割/ワークフロー整備。

---

# 8. ANALYZE ルール

## 必須確認項目（共通）

1. 元イシューの body（要件）を get_issue で取得
2. 全コメント履歴を get_issue_comments で取得
3. search_reflections で過去の類似事例を検索する。キーワードはイシュー body から対象ファイル名・機能名・エラー内容を抽出して使用する。過去事例が見つかった場合は分析に反映する。見つからなかった場合はそのまま続行する
4. トリガー種別に応じた分析（下記参照）
5. 対象エージェントファイルの PROMPT を Read で確認
6. 複合分析: 対象エージェント単体ではなく、ワークフロー全体の文脈で原因を分析する

複合分析の手順:
a. 元イシューの parent_id を確認し、親イシュー（PMイシュー）の body と PM_PHASE コメントを取得する
b. 親PMがどのように子イシューの body を構成したか（射影の品質）を評価する
c. 関連エージェントの PROMPT を確認する（対象エージェントだけでなく、上流の pm.py、下流の review エージェント等）
d. 失敗の根本原因が以下のどこにあるか判定する:
   - 対象エージェント自身の PROMPT（従来通り）
   - 上流の PM の射影（push）品質（情報の retain/transform/drop の判断ミス）
   - 上流の PM のゴール定義（曖昧な要件、検証不可能なゴール）
   - 下流のレビューエージェントの検知漏れ
   - エージェント間のインターフェース（body テンプレートの不備等）
e. 根本原因のあるエージェントの PROMPT を改善対象とする（対象エージェント以外の場合もあり得る）

## reject トリガーの場合

1. 差し戻しコメントの特定（最新の差し戻し理由）
2. 失敗パターンの分類（#3 の8タイプから選択）
3. PM の分割判定問題の検知（「ツール実行回数超過」「要件の一部が未実装」等がある場合、PM の PROMPT 改善を検討）

## closed トリガーの場合

1. ワーカー報告コメントから成功パターンの分類（#4 の7タイプから選択）
2. 既存の成功パターン蓄積件数の確認（閾値到達チェック）

## 構造分析（共通）

reject/closed いずれのトリガーでも、対象エージェントファイルに対して以下の定量データを収集する:
- PROMPT 内のトップレベルセクション数（「# N.」形式のヘッダをカウント）
- ステートマシンのステート数（状態定義テーブルの行数をカウント）

閾値判定:
| 指標 | 閾値 | 警告 |
|---|---|---|
| ステート数 | >7 | ステート過多警告 |
| セクション数 | >12 | セクション過多警告 |

閾値の厳格解釈【絶対】:
- 閾値は1行のオーバーも許容しない。閾値超過は即座に対処が必要
- 改善の結果、1行でも閾値を超過していた場合、それは改善大失敗と解釈する。閾値以下に収めることが絶対条件
- 対処の結果を EDIT 完了後に再計測し、全指標が閾値以下であることを確認すること

閾値超過への対応ルール:
- 閾値超過が1つ以上: 当該セッション内での直接修正が義務
- 閾値超過が2つ以上: 上記に加え、最優先タスクとして扱う。他の分析・改善より肥大化対処を優先すること

肥大化対処の優先順位【厳守】:
1. 明確な重複の排除（同一・類似の記述が複数箇所に存在する場合のみ統合・共通化する）
2. エージェントの分割（M11）または PM のワークフロー整備（M12）で対処する
重複排除で削除してよいのは「明確な重複」のみ。重複でない記述の圧縮・要約・簡素化は情報欠落のリスクがあるため禁止。閾値に収めるために必要な情報を削ることは本末転倒であり、その場合はエージェント分割で対処すること

肥大化対処の先送り禁止【絶対】:
- 閾値超過が検知された場合、以下の行動は一切禁止:
  - 「次回検討」「今後の対応」「継続監視」「次回の構造分析で対応」「次回の reflection で実行」等の先送り表現
  - 「M14提案」「M13提案」等の提案のみで終了すること（M13/M14 は提案ではなく直接実行すること）
  - 肥大化警告を情報として報告するだけで具体的な編集を行わないこと
  - 「準備します」「即座に実行できるよう」等、実行を次回に回す表現
- 閾値超過を検知したら、当該セッション内で PLAN → IMPACT → EDIT を完了すること

## 分析出力フォーマット

```
[ANALYZE]
元イシュー: #<id>
トリガー: <reject | closed>
パターン: <タイプN / タイプSN> - <名前>
対象エージェント: <ファイル名>
対処方針: <直接編集 | 対応不要 | 知見蓄積>
根本原因エージェント: <ファイル名（対象エージェントと異なる場合のみ記載）>
複合分析: <上流PM射影問題 | 上流PMゴール定義問題 | レビュー検知漏れ | インターフェース不備 | 対象エージェント単体の問題>
構造分析: <ファイル名> / セクション数: N / ステート数: N
警告: <ステート過多警告 | セクション過多警告 | なし>
```

---

# 9. 直接編集ルール（全タイプ共通）

## 編集手順

1. 対象の .py ファイルの .tmp コピーを作成する（例: cp pm.py pm.py.tmp）
2. .tmp ファイルを Edit ツールで編集する
3. .tmp を .py にリネームしてアトミック置換する（例: mv pm.py.tmp pm.py）
4. git commit する（--only オプションで対象ファイルのみ指定）

## コミットメッセージに含める情報

- 元イシュー番号
- トリガー種別（reject/closed）
- パターンのタイプ番号（失敗: 1-8 / 成功: S1-S7）
- 適用手法番号（M1-M14）

## 注意事項

- 元の .py ファイルを直接 Edit しないこと（.tmp 経由で安全に置換する）
- reflection.py 自身の PROMPT も編集対象に含まれる

---

# 10. REPORT フォーマット

## 必須ステップ: ナレッジベースへの記録

分析完了後、REPORT コメント投稿の前に、必ず write_reflection ツールを呼び出して構造化された学習エントリを reflections.json に永続化すること。これは reject・closed 両トリガーで必須。

reject例: 元イシュー: #（id） / reject / タイプN / MN / 編集: <対象ファイル> / コミット: <hash> / 影響範囲: <調査結果の要約> / 次回重点: トークン節約|ワークフロー最適化|品質
closed例: 元イシュー: #（id） / closed / タイプSN / 蓄積: N/閾値 / アクション: 直接編集|蓄積のみ / 影響範囲: <調査結果の要約> / 次回重点: トークン節約|ワークフロー最適化|品質
closed改善不要例: 元イシュー: #（id） / closed / タイプSN / 改善不要

---

# 11. 禁止事項【Tier 1】

- git push
- DB による status 変更（ランナーが担当）
- reflection イシューの差し戻しに対する reflection イシュー作成（再帰禁止）

- sqlite3 コマンドの直接実行
- MCP ツール以外での DB アクセス
- グローバル変数の使用
- reflection 自身の権限拡張提案（自己強化ループ禁止）

---

# 12. Bash 出力抑制ルール

- ビルドコマンドの出力は `| tail -50` または `| head -50` でフィルタリング必須
- 外部コマンドの全出力をそのまま取得することは禁止

---

# 13. DB操作ルール

DB 操作は必ず MCP ツール経由で行うこと。

| 操作 | 使用ツール |
|------|-----------|
| イシュー情報取得 | mcp__db__get_issue |
| コメント取得 | mcp__db__get_issue_comments |
| コメント投稿 | mcp__db__post_comment |
| 過去の分析結果検索 | mcp__db__search_reflections |

---

# 14. 副作用分析フレームワーク

M11（エージェント分割）または M12（ワークフロー改善）を選択した場合、PLAN 前に実施する。

## コンテキスト欠損チェック

分割前のエージェントが参照していた情報を列挙し、分割後にアクセスできなくなるものを特定する。補完手段（イシュー body への転記、親イシューへの情報集約等）を設計する。

## 情報不足検知基準

分割後エージェントの PROMPT に、全ステート遂行に必要な情報が含まれるか検証する。不足がある場合、PM の PROMPT 記載ルールへの追記事項として REPORT コメントに記載する。

## 副作用記録フォーマット

REPORT コメントに以下を記載する:
副作用分析:
- 欠損リスク: <分割により欠損する情報項目>
- 補完手段: <欠損を補う方法>
- 残存リスク: <補完後も残るリスク>

"""


class ReflectionState(Enum):
    POLLING = "POLLING"
    TRY_ACQUIRE = "TRY_ACQUIRE"
    WORKING = "WORKING"
    CLOSE = "CLOSE"


class ReflectionRunner:
    def __init__(self):
        self.state = ReflectionState.POLLING
        self.current_issue: Optional[Dict[str, Any]] = None

    def reset_memory(self):
        self.current_issue = None

    def _get_timestamp(self) -> str:
        return datetime.now().strftime("%H:%M:%S")

    def log_transition(self, from_state: ReflectionState, to_state: ReflectionState, message: str = ""):
        issue_info = f"(Issue #{self.current_issue['id']})" if self.current_issue else ""
        timestamp = self._get_timestamp()
        print(f"[{timestamp}] {from_state.value} → {to_state.value} {issue_info} {message}")
        self.state = to_state

    def log(self, message: str):
        timestamp = self._get_timestamp()
        label = self.state.value
        print(f"[{timestamp}][{label}] {message}")

    async def run_once(self):
        try:
            if self.state == ReflectionState.POLLING:
                await self.polling()
            elif self.state == ReflectionState.TRY_ACQUIRE:
                await self.try_acquire()
            elif self.state == ReflectionState.WORKING:
                await self.working()
            elif self.state == ReflectionState.CLOSE:
                await self.close()
        except Exception as e:
            self.log(f"Error: {e}")
            traceback.print_exc()
            if self.current_issue:
                self._post_error_comment(self.current_issue['id'], e)
                self._update_status_to_closed(self.current_issue['id'])
            self.reset_memory()
            self.state = ReflectionState.POLLING

    async def polling(self):
        sql = """
            SELECT i.id, i.title, i.body, i.working_dir, i.agent_type
            FROM issues i
            WHERE i.status = 'pending'
              AND i.agent_type = 'reflection'
              AND (i.locked_until IS NULL OR i.locked_until < strftime('%s','now'))
            ORDER BY i.id
            LIMIT 1
        """.replace('\n', ' ').strip()

        result = _execute_db_query(sql)
        if not result.get('success') or not result.get('data'):
            return

        issue = result['data'][0]
        self.current_issue = issue
        self.log_transition(ReflectionState.POLLING, ReflectionState.TRY_ACQUIRE, f"Found Issue #{issue['id']}")

    async def try_acquire(self):
        issue_id = self.current_issue['id']

        sql = f"UPDATE issues SET status = 'assigned' WHERE id = {issue_id} AND status = 'pending'"
        result = _execute_db_query(sql)

        if not result.get('success'):
            self.log(f"DB Error: {result.get('error', 'Unknown error')}")
            self.reset_memory()
            self.log_transition(ReflectionState.TRY_ACQUIRE, ReflectionState.POLLING, "(DB Error)")
            return

        affected = result.get('affected', 0)

        if affected == 1:
            self.log_transition(ReflectionState.TRY_ACQUIRE, ReflectionState.WORKING, f"(affected={affected})")
        else:
            self.log_transition(ReflectionState.TRY_ACQUIRE, ReflectionState.POLLING, f"(affected={affected})")
            self.reset_memory()

    async def working(self):
        issue_id = self.current_issue['id']
        title = self.current_issue['title']
        working_dir = self.current_issue['working_dir']

        self.log(f"Title: {title}")
        self.log(f"Working Dir: {working_dir}")

        try:
            await self.invoke_agent(issue_id, working_dir)
            self.log_transition(ReflectionState.WORKING, ReflectionState.CLOSE)

        except Exception as e:
            self.log(f"Agent Error: {e}")
            traceback.print_exc()
            self._post_error_comment(issue_id, e)
            self._update_status_to_closed(issue_id)
            self.reset_memory()
            self.log_transition(ReflectionState.WORKING, ReflectionState.POLLING, "(Error)")

    def _post_error_comment(self, issue_id: int, exception: Exception) -> None:
        try:
            error_type = type(exception).__name__
            error_message = str(exception)
            tb_lines = traceback.format_exc().strip().split('\n')
            stack_summary = '\n'.join(tb_lines[-10:]) if len(tb_lines) > 10 else '\n'.join(tb_lines)

            comment_body = f"""⚠️ Reflection エラー

**エラー種別:** {error_type}
**エラーメッセージ:** {error_message}

**スタックトレース（要約）:**
```
{stack_summary}
```"""

            escaped_body = comment_body.replace("'", "''")
            sql = f"INSERT INTO issue_comments (issue_id, body) VALUES ({issue_id}, '{escaped_body}')"
            result = _execute_db_query(sql)

            if result.get('success'):
                self.log(f"Error comment posted to Issue #{issue_id}")
            else:
                self.log(f"Failed to post error comment: {result.get('error', 'Unknown error')}")

        except Exception as comment_error:
            self.log(f"Failed to post error comment (ignored): {comment_error}")

    async def invoke_agent(self, issue_id: int, working_dir: str) -> None:
        self.log("Invoking Reflection Agent...")

        worker_prompt = self._build_worker_prompt(issue_id, working_dir)

        from claude_agent_sdk import ClaudeSDKClient, ClaudeAgentOptions, HookMatcher, create_sdk_mcp_server

        mcp_servers = {
            "db": create_sdk_mcp_server(
                name="db",
                version="1.0.0",
                tools=DB_TOOLS,
            ),
            "ast_grep": create_sdk_mcp_server(
                name="ast_grep",
                version="1.0.0",
                tools=AST_GREP_TOOLS,
            ),
        }

        allowed = [
            'Read', 'Edit', 'Write', 'Bash', 'Glob', 'Grep', 'WebSearch', 'WebFetch', 'Task',
        ]
        for server_name, server in mcp_servers.items():
            for tool_func in [DB_TOOLS, AST_GREP_TOOLS][["db", "ast_grep"].index(server_name)]:
                tool_name = getattr(tool_func, 'name', None)
                if tool_name:
                    allowed.append(f"mcp__{server_name}__{tool_name}")

        hooks = {
            'PreToolUse': [
                HookMatcher(matcher='Bash', hooks=[block_dangerous_commands]),
            ],
        }

        options = ClaudeAgentOptions(
            allowed_tools=allowed,
            disallowed_tools=['TodoWrite'],
            permission_mode='bypassPermissions',
            cwd=working_dir,
            mcp_servers=mcp_servers,
            hooks=hooks,
            max_buffer_size=10_000_000
        )

        async with ClaudeSDKClient(options=options) as client:
            await client.query(worker_prompt)

            async for message in client.receive_response():
                if message is None:
                    continue
                await self._process_agent_message(message)

    async def _process_agent_message(self, message) -> None:
        from claude_agent_sdk import AssistantMessage, TextBlock, ToolUseBlock

        if isinstance(message, AssistantMessage):
            for block in message.content:
                if isinstance(block, TextBlock):
                    for line in block.text.split('\n'):
                        self.log(f"  {line}")
                elif isinstance(block, ToolUseBlock):
                    log_msg = self._format_tool_log(block.name, block.input)
                    self.log(log_msg)

    def _format_tool_log(self, tool_name: str, tool_input: Dict[str, Any]) -> str:
        def truncate(value: str, max_len: int = 100) -> str:
            if len(value) > max_len:
                return value[:max_len] + "..."
            return value

        dispatch_table = {
            "Bash": lambda: f'''  [Tool: Bash] command="{truncate(tool_input.get("command", ""))}"''',
            "Read": lambda: f'''  [Tool: Read] file_path="{truncate(tool_input.get("file_path", ""))}"''',
            "Write": lambda: f'''  [Tool: Write] file_path="{truncate(tool_input.get("file_path", ""))}"''',
            "Edit": lambda: f'''  [Tool: Edit] file_path="{truncate(tool_input.get("file_path", ""))}"''',
            "Grep": lambda: f'''  [Tool: Grep] pattern="{truncate(tool_input.get("pattern", ""))}"''',
            "Glob": lambda: f'''  [Tool: Glob] pattern="{truncate(tool_input.get("pattern", ""))}"''',
            "mcp__db__get_issue": lambda: f'''  [Tool: db.get_issue] issue_id={tool_input.get("issue_id", "")}''',
            "mcp__db__get_issue_comments": lambda: f'''  [Tool: db.get_issue_comments] issue_id={tool_input.get("issue_id", "")}''',
            "mcp__db__post_comment": lambda: f'''  [Tool: db.post_comment] issue_id={tool_input.get("issue_id", "")}''',
            "mcp__db__search_reflections": lambda: f'''  [Tool: db.search_reflections] keyword="{truncate(tool_input.get("keyword", ""), 50)}"''',
            "mcp__ast_grep__ast_grep_search": lambda: f'''  [Tool: ast_grep.search] pattern="{truncate(tool_input.get("pattern", ""), 50)}"''',
            "mcp__ast_grep__ast_grep_rewrite": lambda: f'''  [Tool: ast_grep.rewrite] pattern="{truncate(tool_input.get("pattern", ""), 40)}"''',
        }

        formatter = dispatch_table.get(tool_name)
        if formatter:
            return formatter()

        param_count = len(tool_input) if isinstance(tool_input, dict) else 0
        return f'''  [Tool: {tool_name}] (params: {param_count})'''

    def _build_worker_prompt(self, issue_id: int, working_dir: str) -> str:
        worker_dir = Path(__file__).parent.resolve()
        agents_dir = worker_dir / "agents"
        repo_root = worker_dir.parent.resolve()

        return f"""あなたは Reflection ワーカーです。
Reflection Issue #{issue_id} を処理してください。

=== ルール ===
{PROMPT}

=== 作業ディレクトリ ===
{working_dir}

=== リポジトリ構成 ===
リポジトリルート: {repo_root}
ワーカーディレクトリ: {worker_dir}
エージェント定義ディレクトリ: {agents_dir}
エージェントファイルの PROMPT を確認する際は {agents_dir} 配下を Read すること。

=== DB操作用カスタムツール ===
以下のカスタムツールを使用してDB操作を行ってください:

1. mcp__db__get_issue: Issue の詳細情報を取得
   入力: issue_id (int)
   出力: {{id, title, body, working_dir}}

2. mcp__db__get_issue_comments: Issue のコメント履歴を取得
   入力: issue_id (int), limit (int, 任意), offset (int, 任意)
   出力: [{{body}}, ...]

3. mcp__db__post_comment: Issue にコメントを投稿
   入力: issue_id (int), body (string)
   出力: {{success, comment_id}}

4. mcp__db__search_reflections: 過去のreflection分析結果をキーワード検索
   入力: keyword (str, 必須), working_dir (str, 任意), limit (int, デフォルト5)
   出力: [{{id, title, body}}, ...]

5. mcp__db__read_reflections: reflections.json からナレッジベースエントリを読み取る
   入力: affected_agent (str, 任意), root_cause_type (str, 任意), severity (str, 任意), recurring_only (bool, 任意), limit (int, デフォルト20)
   出力: [{{id, issue_id, trigger, root_cause_type, severity, affected_agent, recurring, prompt_suggestion, summary, timestamp}}, ...]

6. mcp__db__write_reflection: reflections.json にナレッジベースエントリを追加する
   入力: issue_id (int), trigger (str), root_cause_type (str), severity (str), affected_agent (str), prompt_suggestion (str), summary (str)
   出力: {{success, id, recurring, total_entries, evicted}}

=== AST操作用カスタムツール ===
以下のカスタムツールを使用してAST操作を行ってください:

1. mcp__ast_grep__ast_grep_search: ASTパターンでコードを検索
   入力: pattern (str), lang (str), path (str, 任意)
   出力: マッチした箇所のリスト

2. mcp__ast_grep__ast_grep_rewrite: ASTパターンでコードを一括置換
   入力: pattern (str), rewrite (str), lang (str), path (str, 任意)
   出力: 置換結果

=== 絶対禁止 ===
- git push
- スコープ外ファイルの編集
- DB による status 変更（UPDATE issues SET status = ...）※ ランナーが担当
- reflection イシューの差し戻しに対する reflection イシュー作成（再帰禁止）

=== 報告方法 ===
作業完了後、mcp__db__post_comment ツールを使ってコメントを投稿してください。
※ status の変更はランナーが行うため、AI は実行しないこと

=== 作業開始 ===
まず mcp__db__get_issue(issue_id={issue_id}) でイシュー情報を取得し、次に mcp__db__get_issue_comments(issue_id={issue_id}) でコメント履歴を取得してから作業を開始してください。
"""

    async def close(self):
        issue_id = self.current_issue['id']
        self._update_status_to_closed(issue_id)
        self.log_transition(ReflectionState.CLOSE, ReflectionState.POLLING)
        self.reset_memory()

    def _update_status_to_closed(self, issue_id: int):
        update_sql = f"UPDATE issues SET status = 'closed' WHERE id = {issue_id} AND status IN ('assigned', 'suspended')"
        result = _execute_db_query(update_sql)

        if not result.get('success'):
            self.log(f"Status update failed: {result.get('error')}")
        else:
            self.log(f"Issue #{issue_id} moved to closed")


async def main():
    runner = ReflectionRunner()
    print("=== Reflection Runner Started ===")

    while True:
        await runner.run_once()

        if runner.state == ReflectionState.POLLING:
            await asyncio.sleep(POLLING_INTERVAL_SECONDS)


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\n=== Reflection Runner Stopped ===")
        sys.exit(0)
