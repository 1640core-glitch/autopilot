#!/usr/bin/env python3
import argparse
import asyncio
import base64
import importlib.util
import json
import os
import sys
import time
import traceback
from datetime import datetime
from enum import Enum
from pathlib import Path
from typing import Optional, Dict, Any, List

import requests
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

os.environ.setdefault("CLAUDE_CODE_STREAM_CLOSE_TIMEOUT", "600000")

# Unset CLAUDECODE to avoid nested session detection when launching Claude CLI
os.environ.pop("CLAUDECODE", None)

AGENTS_DIR = Path(os.environ.get("AGENTS_DIR", "")) if os.environ.get("AGENTS_DIR") else Path(__file__).parent / "agents"
DB_API_URL = os.environ["ISSUES_API_URL"]
DB_API_USER = os.environ["ISSUES_API_USER"]
DB_API_PASS = os.environ["ISSUES_API_PASS"]
POLLING_INTERVAL_FAST = 5
POLLING_INTERVAL_NORMAL = 30
POLLING_INTERVAL_SLOW = 60
FAST_POLL_COUNT = 6
IDLE_THRESHOLD_FOR_SLOW = 10

_TOOL_ACTIVITY_MAP = {
    "Bash": "コマンド実行中",
    "Read": "ファイル読み込み中",
    "Edit": "ファイル編集中",
    "Write": "ファイル編集中",
    "Grep": "コード検索中",
    "Glob": "ファイル探索中",
    "WebSearch": "ウェブ検索中",
    "WebFetch": "ウェブ取得中",
    "mcp__pm__create_issue": "サブタスク作成中",
    "mcp__pm__activate_issue": "イシュー起動中",
    "mcp__pm__approve_issue": "レビュー承認中",
    "mcp__pm__reject_issue": "レビュー差し戻し中",
    "mcp__db__post_comment": "報告投稿中",
}

AGENT_DISPLAY_NAMES = {
    "dev": "開発チーム",
    "dev_frontend": "フロントエンド開発チーム",
    "analyst": "分析チーム",
    "pm": "プロジェクトマネージャー",
    "review": "品質管理チーム",
    "architect": "アーキテクトチーム",
    "research": "リサーチチーム",
    "reflection": "振り返りチーム",
}

# ロール別 agent_type マッピング
ROLE_AGENT_TYPES = {
    "pm": ["pm"],
    "dev": ["dev", "dev_frontend", "analyst", "architect", "research", "review", "reflection"],
}


def _strip_ansi(text: str) -> str:
    import re
    return re.sub(r'\x1b\[[0-9;]*[A-Za-z]|\x1b[()][AB012]|\x1b[=>]|\r', '', text)


def load_agent_module(agent_type: str):
    agent_path = AGENTS_DIR / f"{agent_type}.py"
    if not agent_path.exists():
        raise FileNotFoundError(f"Agent module not found: {agent_path}")

    spec = importlib.util.spec_from_file_location(agent_type, agent_path)
    if spec is None or spec.loader is None:
        raise ImportError(f"Failed to load agent module: {agent_path}")

    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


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


class WorkerState(Enum):
    POLLING = "POLLING"
    TRY_ACQUIRE = "TRY_ACQUIRE"
    WORKING = "WORKING"
    SUBMIT = "SUBMIT"


class AutonomousWorker:
    def __init__(self, role: Optional[str] = None, feed_mode: bool = False):
        self.state = WorkerState.POLLING
        self.current_issue: Optional[Dict[str, Any]] = None
        self.role = role
        self.feed_mode = feed_mode
        self.idle_count = 0
        self.fast_poll_remaining = 0
        self._last_interval: Optional[int] = None
        self._last_activity_update: float = 0.0
        # ロール指定時は対象 agent_type を絞る
        if role and role in ROLE_AGENT_TYPES:
            self.agent_type_filter: Optional[List[str]] = ROLE_AGENT_TYPES[role]
        else:
            self.agent_type_filter = None

    def reset_memory(self):
        self.current_issue = None

    def _get_timestamp(self) -> str:
        return datetime.now().strftime("%H:%M:%S")

    def log_transition(self, from_state: WorkerState, to_state: WorkerState, message: str = ""):
        issue_info = f"(Issue #{self.current_issue['id']})" if self.current_issue else ""
        timestamp = self._get_timestamp()
        print(f"[{timestamp}] {from_state.value} → {to_state.value} {issue_info} {message}")
        self.state = to_state

    def log(self, message: str):
        if self.feed_mode:
            agent_type = self.current_issue.get('agent_type', '') if self.current_issue else ''
            display_name = AGENT_DISPLAY_NAMES.get(agent_type, agent_type)
            print(f"{display_name} > {message}")
        else:
            timestamp = self._get_timestamp()
            label = self.state.value
            print(f"[{timestamp}][{label}] {message}")

    def _get_poll_interval(self) -> int:
        if self.fast_poll_remaining > 0:
            return POLLING_INTERVAL_FAST
        if self.idle_count >= IDLE_THRESHOLD_FOR_SLOW:
            return POLLING_INTERVAL_SLOW
        return POLLING_INTERVAL_NORMAL

    async def run_once(self):
        try:
            if self.state == WorkerState.POLLING:
                await self.polling()
            elif self.state == WorkerState.TRY_ACQUIRE:
                await self.try_acquire()
            elif self.state == WorkerState.WORKING:
                await self.working()
            elif self.state == WorkerState.SUBMIT:
                await self.submit()
        except Exception as e:
            self.log(f"Error: {e}")
            traceback.print_exc()
            self.reset_memory()
            self.state = WorkerState.POLLING

    async def polling(self):
        agent_type_condition = "AND i.agent_type <> 'reflection'"
        if self.agent_type_filter:
            types_str = ", ".join(f"'{t}'" for t in self.agent_type_filter)
            agent_type_condition = f"AND i.agent_type IN ({types_str})"

        sql = f"""
            SELECT i.id, i.title, i.body, i.working_dir, i.agent_type
            FROM issues i
            WHERE i.status = 'pending'
              AND (i.locked_until IS NULL OR i.locked_until < strftime('%s','now'))
              {agent_type_condition}
            ORDER BY i.id
            LIMIT 1
        """.replace('\n', ' ').strip()

        result = _execute_db_query(sql)
        if not result.get('success') or not result.get('data'):
            return

        issue = result['data'][0]
        self.current_issue = issue
        self.log_transition(WorkerState.POLLING, WorkerState.TRY_ACQUIRE, f"Found Issue #{issue['id']}")

    async def try_acquire(self):
        issue_id = self.current_issue['id']

        sql = (
            f"UPDATE issues SET status = 'assigned' "
            f"WHERE id = {issue_id} AND status = 'pending' "
            f"AND (locked_until IS NULL OR locked_until < strftime('%s','now'))"
        )
        result = _execute_db_query(sql)

        if not result.get('success'):
            self.log(f"DB Error: {result.get('error', 'Unknown error')}")
            self.reset_memory()
            self.log_transition(WorkerState.TRY_ACQUIRE, WorkerState.POLLING, "(DB Error)")
            return

        affected = result.get('affected', 0)

        if affected == 1:
            self.log_transition(WorkerState.TRY_ACQUIRE, WorkerState.WORKING, f"(affected={affected})")
        else:
            self.log_transition(WorkerState.TRY_ACQUIRE, WorkerState.POLLING, f"(affected={affected})")
            self.reset_memory()

    async def working(self):
        issue_id = self.current_issue['id']
        title = self.current_issue['title']
        working_dir = self.current_issue['working_dir']

        self.log(f"Title: {title}")
        self.log(f"Working Dir: {working_dir}")

        try:
            await self.invoke_worker(issue_id, working_dir)
            self.log_transition(WorkerState.WORKING, WorkerState.SUBMIT)

        except Exception as e:
            self.log(f"Worker Error: {e}")
            traceback.print_exc()
            self._post_error_comment(issue_id, e)
            self._update_activity(issue_id, None)
            await self.update_status_to_review(issue_id)
            self.reset_memory()
            self.log_transition(WorkerState.WORKING, WorkerState.POLLING, "(Error)")

    def _post_error_comment(self, issue_id: int, exception: Exception) -> None:
        try:
            error_type = type(exception).__name__
            error_message = str(exception)
            tb_lines = traceback.format_exc().strip().split('\n')
            stack_summary = '\n'.join(tb_lines[-10:]) if len(tb_lines) > 10 else '\n'.join(tb_lines)

            comment_body = f"""⚠️ ワーカーエラー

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

    async def invoke_worker(self, issue_id: int, working_dir: str) -> None:
        agent_type = self.current_issue.get('agent_type', 'dev')

        module = load_agent_module(agent_type)
        agent = module.Agent

        self.log(f"Invoking {agent.NAME}...")
        self._update_activity(issue_id, "エージェント起動中...")

        body = self.current_issue.get('body', '')
        worker_prompt = self._build_worker_prompt(issue_id, working_dir, agent.PROMPT, agent, body)

        from claude_agent_sdk import ClaudeSDKClient, ClaudeAgentOptions, HookMatcher, create_sdk_mcp_server

        agent_options = agent.create_options(working_dir)
        hook_func = agent_options.get("hooks", {}).get("pre_tool_use")

        mcp_server_config = agent.get_mcp_servers()
        mcp_servers = {}
        allowed = [
            'Read', 'Write', 'Edit', 'Bash', 'Glob', 'Grep', 'WebSearch', 'WebFetch',
        ]

        for server_name, server_config in mcp_server_config.items():
            server_type = server_config.get("type")
            if server_type in ("http", "sse", "stdio"):
                tool_names = server_config.pop("allowed_tools", [])
                mcp_servers[server_name] = server_config
                safe_name = server_name.replace("-", "_")
                for tool_name in tool_names:
                    allowed.append(f"mcp__{safe_name}__{tool_name}")
            else:
                tools = server_config.get("tools", [])
                mcp_servers[server_name] = create_sdk_mcp_server(
                    name=server_name,
                    version="1.0.0",
                    tools=tools
                )
                for tool_func in tools:
                    tool_name = getattr(tool_func, 'name', None)
                    if tool_name:
                        allowed.append(f"mcp__{server_name}__{tool_name}")

        hooks = {}
        if hook_func:
            hooks = {
                'PreToolUse': [
                    HookMatcher(matcher='Bash', hooks=[hook_func]),
                ],
            }

        agent_model = getattr(agent, 'MODEL', None)

        options = ClaudeAgentOptions(
            allowed_tools=allowed,
            disallowed_tools=['TodoWrite', 'Task'],
            permission_mode='bypassPermissions',
            cwd=working_dir,
            mcp_servers=mcp_servers,
            hooks=hooks,
            max_buffer_size=10_000_000,
            model=agent_model,
            extra_args={"no-session-persistence": None},
        )

        async with ClaudeSDKClient(options=options) as client:
            await client.query(worker_prompt)

            async for message in client.receive_response():
                if message is None:
                    continue
                await self._process_worker_message(message)

    async def _process_worker_message(self, message) -> None:
        from claude_agent_sdk import AssistantMessage, TextBlock, ToolUseBlock

        if isinstance(message, AssistantMessage):
            for block in message.content:
                if isinstance(block, TextBlock):
                    for line in block.text.split('\n'):
                        if self.feed_mode:
                            feed_msg = self._convert_pm_phase_line(line)
                            if feed_msg is not None:
                                self.log(feed_msg)
                        else:
                            self.log(f"  {line}")
                elif isinstance(block, ToolUseBlock):
                    log_msg = self._format_tool_log(block.name, block.input)
                    self.log(log_msg)
                    activity = _TOOL_ACTIVITY_MAP.get(block.name)
                    if activity and self.current_issue:
                        self._update_activity(self.current_issue['id'], activity)

    def _convert_pm_phase_line(self, line: str) -> Optional[str]:
        import re
        if 'PM_PHASE: PIPELINE_EXEC' in line:
            child_match = re.search(r'子イシュー[：:]\s*(.*)', line)
            if child_match:
                ids = re.findall(r'#(\d+)', child_match.group(1))
            else:
                ids = re.findall(r'#(\d+)', line)
            id_str = ', '.join(f'#{i}' for i in ids) if ids else ''
            return _strip_ansi(f"タスクをサブチームに割り振りました（子イシュー: {id_str}）")
        if 'PM_PHASE: REVIEW' in line:
            return "成果物をレビュー中"
        if 'PM_PHASE: COMPLETED' in line:
            return "全タスクが完了しました"
        return None

    def _infer_module_context(self, file_path: str) -> str:
        import re
        comp_match = re.search(r'[/\\]components[/\\]([^/\\]+)', file_path)
        if comp_match:
            return f'{comp_match.group(1)}コンポーネント'
        if '.test.' in file_path or '.spec.' in file_path:
            return 'テストコード'
        parts = re.split(r'[/\\]', file_path.rstrip('/\\'))
        if len(parts) >= 2 and parts[-2]:
            return f'{parts[-2]}モジュール'
        return Path(file_path).name

    def _format_tool_log(self, tool_name: str, tool_input: Dict[str, Any]) -> str:
        def truncate(value: str, max_len: int = 100) -> str:
            if len(value) > max_len:
                return value[:max_len] + "..."
            return value

        if self.feed_mode:
            return self._format_tool_log_feed(tool_name, tool_input, truncate)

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
            "mcp__ast_grep__ast_grep_search": lambda: f'''  [Tool: ast_grep.search] pattern="{truncate(tool_input.get("pattern", ""), 50)}"''',
            "mcp__ast_grep__ast_grep_rewrite": lambda: f'''  [Tool: ast_grep.rewrite] pattern="{truncate(tool_input.get("pattern", ""), 40)}"''',
            "mcp__pm__create_issue": lambda: f'''  [Tool: pm.create_issue] title="{truncate(tool_input.get("title", ""), 50)}"''',
            "mcp__pm__activate_issue": lambda: f'''  [Tool: pm.activate_issue] issue_id={tool_input.get("issue_id", "")}''',
            "mcp__pm__approve_issue": lambda: f'''  [Tool: pm.approve_issue] issue_id={tool_input.get("issue_id", "")}''',
            "mcp__pm__reject_issue": lambda: f'''  [Tool: pm.reject_issue] issue_id={tool_input.get("issue_id", "")}''',
        }

        formatter = dispatch_table.get(tool_name)
        if formatter:
            return formatter()

        param_count = len(tool_input) if isinstance(tool_input, dict) else 0
        return f'''  [Tool: {tool_name}] (params: {param_count})'''

    def _format_tool_log_feed(self, tool_name: str, tool_input: Dict[str, Any], truncate) -> str:
        command = _strip_ansi(tool_input.get("command", ""))
        first_token = command.split()[0] if command.split() else ""

        if tool_name == "Bash":
            if first_token in ("npm",):
                sub = command.split()[1] if len(command.split()) > 1 else ""
                run_target = command.split()[2] if len(command.split()) > 2 else ""
                if sub == "run" and run_target == "build":
                    return "ビルドを実行中"
                if sub == "run" and run_target == "test":
                    return "テストを実行中"
            if first_token == "pytest":
                return "テストを実行中"
            if first_token == "git":
                return "バージョン管理操作"
            if first_token in ("ls", "find"):
                return "ファイル構造を確認中"
            return f"コマンドを実行中: {truncate(command, 60)}"

        if tool_name in ("Read", "Write", "Edit"):
            file_path = tool_input.get("file_path", "")
            module = self._infer_module_context(file_path)
            if tool_name == "Read":
                return f"{module}を確認中"
            return f"{module}を編集中"

        if tool_name == "Grep":
            return f"コードを検索中: {tool_input.get('pattern', '')}"

        if tool_name == "Glob":
            return f"ファイルを探索中: {tool_input.get('pattern', '')}"

        if tool_name in ("mcp__db__get_issue", "mcp__db__get_issue_comments"):
            return f"イシュー #{tool_input.get('issue_id', '')} を確認中"

        if tool_name == "mcp__db__post_comment":
            return f"イシュー #{tool_input.get('issue_id', '')} に報告を投稿中"

        if tool_name == "mcp__pm__create_issue":
            return f"タスク「{truncate(tool_input.get('title', ''), 30)}」を作成中"

        if tool_name in ("mcp__pm__activate_issue", "mcp__pm__approve_issue", "mcp__pm__reject_issue"):
            return f"イシュー #{tool_input.get('issue_id', '')} のステータスを更新中"

        if tool_name == "WebSearch":
            return _strip_ansi(f"Web検索中: {tool_input.get('query', '')}")

        if tool_name == "WebFetch":
            return _strip_ansi(f"Webページ取得中: {tool_input.get('url', '')}")

        if tool_name == "mcp__figma__get_design_context":
            return "デザインコンテキスト取得中"

        if tool_name == "mcp__figma__get_screenshot":
            return "スクリーンショット取得中"

        param_count = len(tool_input) if isinstance(tool_input, dict) else 0
        return f"コマンドを実行中: {tool_name} (params: {param_count})"

    def _update_activity(self, issue_id: int, message: Optional[str]) -> None:
        if message is not None:
            now = time.monotonic()
            if now - self._last_activity_update < 1.0:
                return
            self._last_activity_update = now
        if message is None:
            sql = f"UPDATE issues SET activity = NULL WHERE id = {issue_id}"
        else:
            escaped = message.replace("'", "''")
            sql = f"UPDATE issues SET activity = '{escaped}' WHERE id = {issue_id}"
        try:
            _execute_db_query(sql)
        except Exception as e:
            self.log(f"Activity update failed (ignored): {e}")

    def _find_claude_md(self, working_dir: str) -> str:
        home_dir = Path.home()
        current = Path(working_dir).resolve()
        for _ in range(4):
            for candidate in [current / "CLAUDE.md", current / ".claude" / "CLAUDE.md"]:
                if candidate.is_file() and current != home_dir:
                    try:
                        with open(candidate, encoding="utf-8", errors="replace") as f:
                            lines = []
                            for line in f:
                                if len(lines) >= 200:
                                    break
                                lines.append(line)
                            return "".join(lines)
                    except OSError:
                        continue
            parent = current.parent
            if parent == current:
                break
            current = parent
        return ""

    def _build_worker_prompt(self, issue_id: int, working_dir: str, agent_prompt: str, agent, body: str) -> str:
        comments_text = ""
        sql = f"SELECT body FROM issue_comments WHERE issue_id = {int(issue_id)} ORDER BY id"
        result = _execute_db_query(sql)
        if result.get('success') and result.get('data'):
            for i, row in enumerate(result['data'], 1):
                comments_text += f"\n--- コメント #{i} ---\n{row['body']}\n"

        comments_section = comments_text if comments_text else "\nなし\n"

        claude_md_content = self._find_claude_md(working_dir)
        claude_md_section = ""
        if claude_md_content:
            claude_md_section = f"""
=== プロジェクトコンテキスト (CLAUDE.md) ===
{claude_md_content}
"""

        reflections_section = ""
        try:
            reflections_path = Path(__file__).parent / "reflections.json"
            if reflections_path.exists():
                with open(reflections_path, 'r', encoding='utf-8') as f:
                    data = json.load(f)
                entries = data.get("entries", [])
                agent_type = getattr(agent, 'ISSUE_TYPE', '')
                filtered = [e for e in entries if e.get("affected_agent") == agent_type]
                severity_order = {"high": 3, "medium": 2, "low": 1}
                filtered.sort(key=lambda e: (
                    e.get("recurring", False),
                    severity_order.get(e.get("severity", "low"), 0),
                    e.get("timestamp", "")
                ), reverse=True)
                top = filtered[:20]
                if top:
                    lines = ["=== 過去の振り返り知見 ===", "以下は過去の振り返り分析から抽出された、あなたのエージェントタイプに関連する知見です。作業時に参考にしてください。", ""]
                    for i, entry in enumerate(top, 1):
                        rec = "recurring" if entry.get("recurring") else ""
                        lines.append(f"{i}. [{entry.get('severity', 'low')}] {entry.get('root_cause_type', '')} (issue #{entry.get('issue_id', '?')}, {rec})")
                        lines.append(f"   {entry.get('summary', '')}")
                        lines.append(f"   改善提案: {entry.get('prompt_suggestion', '')}")
                        lines.append("")
                    reflections_section = "\n".join(lines)
                    reflection_ids = ",".join(str(e.get("id", "")) for e in top if e.get("id") is not None)
                    if reflection_ids:
                        _execute_db_query(
                            f"INSERT INTO issue_reflections_applied (issue_id, reflection_ids) VALUES ({int(issue_id)}, '{reflection_ids}')"
                        )
        except Exception:
            pass

        return f"""{agent_prompt}
{reflections_section}
{claude_md_section}
=== DB操作用カスタムツール ===

mcp__db__post_comment: Issue にコメントを投稿
  入力: issue_id (int), body (string)
  出力: {{success, comment_id}}

=== 出力ルール ===
トークン使用量の節約を常に意識すること。
作業中の実況・独り言は一切禁止。ツール呼び出しと最終報告コメントのみ出力せよ。
「確認します」「次に〜します」「わかりました」等の中間発言は全てトークンの無駄。

=== 絶対禁止 ===
- git push
- スコープ外ファイルの編集
- DB による status 変更（UPDATE issues SET status = ...）※ worker.py が担当

=== 報告方法 ===
作業完了後、mcp__db__post_comment ツールを使ってコメントを投稿してください。
※ status の変更は worker.py が行うため、AI は実行しないこと

=== 以下、今回の作業内容 ===

あなたは{agent.NAME}です。
{agent.ISSUE_TYPE} #{issue_id} を処理してください。

作業ディレクトリ: {working_dir}

--- イシュー内容 ---
{body}

--- コメント履歴 ---
{comments_section}

=== 作業開始 ===
イシュー内容とコメント履歴は上記に記載済みです。内容を確認して作業を開始してください。
"""

    async def submit(self):
        issue_id = self.current_issue['id']
        self._update_activity(issue_id, None)
        if self._check_has_unfinished_children(issue_id):
            self._update_status_to_suspended(issue_id)
        else:
            await self.update_status_to_review(issue_id)
            await self._notify_parent_if_ready(issue_id)
        self.log_transition(WorkerState.SUBMIT, WorkerState.POLLING)
        self.reset_memory()

    def _check_has_unfinished_children(self, issue_id: int) -> bool:
        sql = f"SELECT 1 FROM issues WHERE parent_id = {issue_id} AND status <> 'closed' LIMIT 1"
        result = _execute_db_query(sql)
        return bool(result.get('success') and result.get('data'))

    def _update_status_to_suspended(self, issue_id: int):
        update_sql = f"UPDATE issues SET status = 'suspended' WHERE id = {issue_id} AND status = 'assigned'"
        result = _execute_db_query(update_sql)
        if not result.get('success'):
            self.log(f"Status update to suspended failed: {result.get('error')}")
        else:
            self.log(f"Issue #{issue_id} moved to suspended")

    def _validate_completion_comment(self, issue_id: int):
        missing = []
        sql = (
            f"SELECT body FROM issue_comments WHERE issue_id = {issue_id} "
            f"ORDER BY id DESC LIMIT 1"
        )
        result = _execute_db_query(sql)
        if not result.get('success') or not result.get('data'):
            return False, ['完了報告コメント不在']
        body = result['data'][0].get('body', '') or ''

        if len(body) < 50:
            missing.append('本文50文字未満')

        keywords = ['作業完了', '調査完了', 'PMタスク完了', 'ESCALATE', 'エラー']
        if not any(k in body for k in keywords):
            missing.append('完了/エラーキーワード不在')

        import re as _re
        evidence_checks = [
            ('ls ' in body),
            ('wc -l' in body),
            (bool(_re.search(r'\d+\s*行', body))),
            ('diff' in body),
            ('/Users/' in body),
            ('コミット:' in body),
            ('分割イシュー:' in body),
        ]
        if not any(evidence_checks):
            missing.append('エビデンス指標不在')

        return (len(missing) == 0), missing

    def _get_agent_type(self, issue_id: int):
        sql = f"SELECT agent_type FROM issues WHERE id = {issue_id}"
        result = _execute_db_query(sql)
        if result.get('success') and result.get('data'):
            return result['data'][0].get('agent_type')
        return None

    async def update_status_to_review(self, issue_id: int, force: bool = False):
        # force=True 時は api.php の Evidence マーカー必須チェックをバイパスする
        # (worker.py のループ検知強制遷移経路用 — #107)
        if not force:
            agent_type = self._get_agent_type(issue_id)
            if agent_type != 'pm':
                ok, missing = self._validate_completion_comment(issue_id)
                if ok:
                    self.log(f"Issue #{issue_id} completion validation passed")
                else:
                    self.log(f"WARN: Issue #{issue_id} completion validation failed: {missing}")
                    warn_body = (
                        f"[VALIDATION] 完了報告エビデンス不足: {', '.join(missing)}\n\n"
                        f"Hellas システムによる自動検証。worker は本コメント投稿後 review に遷移します。"
                    )
                    escaped = warn_body.replace("'", "''")
                    _execute_db_query(
                        f"INSERT INTO issue_comments (issue_id, body) VALUES ({issue_id}, '{escaped}')"
                    )

        bypass = " /* hellas:force_review */" if force else ""
        update_sql = f"UPDATE issues SET status = 'review' WHERE id = {issue_id} AND status = 'assigned'{bypass}"
        result = _execute_db_query(update_sql)

        if not result.get('success'):
            self.log(f"Status update failed: {result.get('error')}")
        else:
            self.log(f"Issue #{issue_id} moved to review")

    async def _notify_parent_if_ready(self, issue_id: int):
        parent_sql = f"SELECT parent_id FROM issues WHERE id = {issue_id}"
        parent_result = _execute_db_query(parent_sql)
        if not parent_result.get('success') or not parent_result.get('data'):
            return

        parent_id = parent_result['data'][0].get('parent_id')
        if not parent_id:
            return

        siblings_sql = (
            f"SELECT 1 FROM issues "
            f"WHERE parent_id = {parent_id} "
            f"AND status NOT IN ('review','closed','backlog') "
            f"AND id <> {issue_id} "
            f"LIMIT 1"
        )
        siblings_result = _execute_db_query(siblings_sql)
        if not siblings_result.get('success'):
            return

        if siblings_result.get('data'):
            return

        wake_sql = f"UPDATE issues SET status = 'pending', locked_until = 0 WHERE id = {parent_id} AND status = 'suspended'"
        wake_result = _execute_db_query(wake_sql)

        if wake_result.get('success') and wake_result.get('affected', 0) == 1:
            self.log(f"Parent Issue #{parent_id} woken up (all children ready)")
        else:
            self.log(f"Parent Issue #{parent_id} not woken (status mismatch or already pending)")


def parse_args():
    parser = argparse.ArgumentParser(description="Hellas Autonomous Worker")
    parser.add_argument(
        "--role",
        choices=list(ROLE_AGENT_TYPES.keys()),
        default=None,
        help="ワーカーのロール。pm=PM担当のみ、dev=作業担当のみ。未指定で全種別処理",
    )
    parser.add_argument(
        "--feed",
        action="store_true",
        default=False,
        help="チームメンバーの活動報告形式でツール呼び出しログを出力する",
    )
    return parser.parse_args()


async def main():
    args = parse_args()
    worker = AutonomousWorker(role=args.role, feed_mode=args.feed)

    role_label = f" (role={args.role})" if args.role else ""
    print(f"=== Autonomous Worker Started{role_label} ===")

    prev_state = None
    while True:
        await worker.run_once()

        if worker.state == WorkerState.POLLING:
            if prev_state == WorkerState.SUBMIT:
                worker.fast_poll_remaining = FAST_POLL_COUNT
                worker.idle_count = 0
                pass  # 処理完了直後は即ポーリング
            else:
                if prev_state == WorkerState.TRY_ACQUIRE:
                    worker.idle_count = 0
                elif prev_state == WorkerState.POLLING:
                    worker.idle_count += 1
                    if worker.fast_poll_remaining > 0:
                        worker.fast_poll_remaining -= 1

                interval = worker._get_poll_interval()
                if interval != worker._last_interval:
                    worker.log(f"Polling interval changed to {interval}s")
                    worker._last_interval = interval
                await asyncio.sleep(interval)
        prev_state = worker.state


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\n=== Worker Stopped ===")
        sys.exit(0)
