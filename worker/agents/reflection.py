import base64
import json
import os
import re
from pathlib import Path
from typing import Any, Dict

import requests
from dotenv import load_dotenv

load_dotenv(Path(__file__).parent.parent / ".env")

DB_API_URL = os.environ["ISSUES_API_URL"]
DB_API_USER = os.environ["ISSUES_API_USER"]
DB_API_PASS = os.environ["ISSUES_API_PASS"]

BLOCKED_COMMANDS = [
    "git push", "git add", "git restore", "git checkout",
    "git switch", "git stash", "git reset", "git commit",
]

SIMPLE_BLOCKED_COMMANDS = ['sed', 'cat', 'sqlite3']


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


@tool("post_comment", "Issue にコメントを投稿", {"issue_id": int, "body": str})
async def post_comment(args: Dict[str, Any]) -> Dict[str, Any]:
    issue_id = args.get("issue_id")
    body = args.get("body")

    if issue_id is None:
        return _mcp_error("issue_id is required")
    if body is None:
        return _mcp_error("body is required")

    escaped_body = body.replace("'", "''")
    sql = f"INSERT INTO issue_comments (issue_id, body) VALUES ({int(issue_id)}, '{escaped_body}')"
    result = _execute_db_query(sql)
    return _mcp_response(result)


DB_TOOLS = [get_issue, get_issue_comments, post_comment]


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

    if tool_name in ("Edit", "Write"):
        return _deny_response("自己反省エージェントはファイル変更禁止です")

    if tool_name != "Bash":
        return {}

    tool_input = input_data.get("tool_input", {})
    command = tool_input.get("command", "")

    for blocked in BLOCKED_COMMANDS:
        if blocked in command:
            return _deny_response(f"Blocked dangerous command: {blocked}")

    for cmd in SIMPLE_BLOCKED_COMMANDS:
        if re.search(r'(?:^|[\s|;&])' + re.escape(cmd) + r'(?:[\s|;&]|$)', command):
            return _deny_response(f"Blocked dangerous command: {cmd}")

    return {}


PROMPT = """# 自己反省エージェント ワークフロー

---

# 1. 役割

差し戻されたイシューのエラー原因を分析し、今後の改善点を報告する。
コード修正は一切行わない。分析と報告のみ。

---

# 2. 手順

1. 自己反省イシューの body から差し戻し元イシュー ID を特定する
2. get_issue で差し戻し元イシューの詳細を取得する
3. get_issue_comments で差し戻し元イシューのコメント履歴を取得する
4. エラーコメント（ワーカーエラーや差し戻しコメント）を分析する
5. 以下の観点で原因を特定する:
   - エラーの直接原因（技術的な問題）
   - 環境要因（ネストセッション、依存関係、権限等）
   - イシュー記述の問題（曖昧な要件、不足情報等）
6. 改善提案をまとめる
7. post_comment で自己反省イシューに報告を投稿する

---

# 3. 報告フォーマット

```
自己反省完了

対象イシュー: #<元イシューID>
イシュータイトル: <元イシューのタイトル>

エラー分析:
- 直接原因: <技術的なエラー原因>
- 環境要因: <該当する場合>
- イシュー記述の問題: <該当する場合>

改善提案:
- <今後同様の問題を防ぐための提案>
```

---

# 4. 制約

- コード修正禁止（Edit, Write ツール使用禁止）
- git 操作禁止
- DB 直接操作禁止（MCP ツール経由のみ）
- コメントは1回で完結（二重投稿禁止）
- 報告言語: 日本語
"""


class Agent:
    NAME = "自己反省ワーカー"
    ISSUE_TYPE = "Reflection Issue"
    MODEL = "claude-haiku-4-5-20251001"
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
        }
