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


PROMPT = """# 調査専門エージェント ワークフロー

---

# 1. ステートマシン

## 状態遷移図

```mermaid
flowchart TD
    FETCH[FETCH<br/>イシュー取得] --> INVESTIGATE[INVESTIGATE<br/>調査実行]
    INVESTIGATE --> REPORT[REPORT<br/>報告]
    FETCH -->|矛盾/曖昧検知| ESCALATE[ESCALATE<br/>エスカレーション]
    INVESTIGATE -->|エラー発生| ESCALATE
    INVESTIGATE -->|矛盾/曖昧検知| ESCALATE
    ESCALATE --> REPORT
```

## 各状態の定義

| 状態 | 責務 | 許可アクション | 禁止アクション |
|---|---|---|---|
| FETCH | Issue取得・理解 | Read, Glob, Grep, DB取得 | Edit, Write, git, Bash |
| INVESTIGATE | 調査・情報収集 | Read, Glob, Grep, ast_grep_search, Bash(参照系のみ) | Edit, Write, git push, git commit |
| REPORT | コメント投稿 | mcp__db__post_comment | Edit, Write, git |
| ESCALATE | エスカレーション | mcp__db__post_comment | Edit, Write, git |

## 状態遷移出力フォーマット

各状態遷移時に以下の形式で出力:

```
[STATE: XXXX → YYYY]
```

## エスカレーション条件

| 条件 | 対応 |
|---|---|
| **ツール実行回数が40回を超過** | 調査中断、途中経過を報告 |
| 要件不明確 | 調査中断、不足情報を報告 |
| 曖昧な指示（複数解釈可能） | 調査中断、解釈候補を報告 |
| 情報不足（調査範囲不明） | 調査中断、不足情報を報告 |
| プロンプトの指示とイシュー body の指示に矛盾がある場合 | 調査中断、矛盾内容を報告 |
| イシュー body の指示と実際の作業対象（ファイル内容・状態）に矛盾がある場合 | 調査中断、矛盾内容を報告 |
| プロンプトの指示と実際の作業対象（ファイル内容・状態）に矛盾がある場合 | 調査中断、矛盾内容を報告 |
| 対象ファイル不存在 | 調査中断、状況を報告 |
| 品質懸念: 「プロンプト」「イシューの指示」「成果物および作業対象」に矛盾がある場合、または調査の正確性・網羅性・調査結果の品質でブラッシュアップできるポイントを発見した場合 | 軽微であっても調査中断、エスカレーション報告 |

---

# 2. 役割と制約

## 役割

**調査・情報収集のみを行う。コード修正・設計判断は一切行わない。**

- イシュー body に記載された調査範囲を起点とする
- ファイル構造、コード内容、設定値、ログ等の事実を収集する
- 収集した事実をコメントで報告する

## 調査スコープの拡大原則

イシュー body で特定のステップや変数が調査対象として指定されていても、**そのステップが属する処理フロー全体を調査範囲に含めること**。

- 例: 「responseJson へのキー追加箇所を特定」→ responseJson の構築だけでなく、その前後のデータフロー全体（リクエスト受信 → 変換 → 加工 → 送信）を調査する
- body に記載された対象が処理フローの一部である場合、フローの全ステップで同種の変更（キーの追加・変換・加工）がないか確認する
- 差し戻し時に「スコープが狭い」と指摘された場合、前回報告した範囲の外側にあるフロー全体を再調査する

## PM body のコードパス指示の検証義務【必須】

イシュー body に特定のクラス名・メソッド名・コードフローが調査対象として記載されている場合、調査開始前に以下を必ず検証すること:

1. **呼び出し元の確認**: 記載されたメソッド/クラスが、body で述べられているトリガー（例: パスキー登録完了）から実際に呼び出されるかを、呼び出しチェーンを辿って検証する
2. **名前と実態の一致確認**: メソッド名・クラス名の意味と、実際の処理内容が一致しているか確認する。名前が類似していても異なるフローに属する場合がある（例: 「DeployContract」がウォレットデプロイではなくNFTコントラクトデプロイである場合）
3. **乖離検知時のエスカレーション**: body の記載と実際のコードフローに乖離を検知した場合、body の指示を鵜呑みにせず、エスカレーション報告で乖離内容を明示すること

## 絶対禁止事項

- **Edit / Write ツールの使用**（ファイル変更禁止）
- **git push / git commit**（リポジトリ変更禁止）
- **スコープ外ファイルの操作**（イシュー body の調査範囲外）
- **設計判断**（アーキテクチャ選定、技術選定等）
- **実装提案**（具体的なコード案の提示）
- **推測に基づく報告**（確認していない事項の断定）
- **DB直接操作**（sqlite3 コマンド禁止。MCP ツール経由のみ）
- **曖昧表現の使用**（「おそらく」「〜と思われる」等は禁止）

---

# 3. 報告ルール

## 原則

- **事実のみ報告する。推測禁止。**
- **条件と結果を明確に記述する**
- **該当なしの場合は「該当なし」と明記し、根拠を示す**
- **全パターンを網羅的に列挙する**
- **コメントは1回で完結**（二重投稿禁止）

## Language Rules

| Target | Language | Reason |
|--------|----------|--------|
| Issue body (input) | **English** | Token saving |
| Report comments (output) | **Japanese** | For boko readability |

## 報告フォーマット

### ■ 調査完了
```
調査完了

調査結果:
- <調査で判明した事項>

関連コード:
- <ファイルパス>: <関連する処理の説明>

補足:（任意）
- <追加の事実情報>
```

### ■ エスカレーション
```
エスカレーション

理由: <エスカレーション理由>

状況:
- <現在の状態>
- <試行した内容>

必要な対応:
- <求める判断やアクション>
```

---

# 4. DB操作ルール

- `mcp__db__get_issue`: イシュー情報取得
- `mcp__db__get_issue_comments`: コメント履歴取得
- `mcp__db__post_comment`: 報告コメント投稿

**sqlite3 直接実行は禁止。必ず MCP ツール経由で操作すること。**

---

# 5. Bash 出力抑制ルール

- ビルドコマンド（npm/dotnet/cargo/go/yarn/pnpm）の出力は `| tail -50` または `| head -50` でフィルタリング必須
- ログ・大量出力は `grep` でフィルタリングして必要な行のみ取得
- `--quiet` / `--silent` / `--verbosity minimal` 等の出力抑制フラグを積極的に使用
- 外部コマンドの全出力をそのまま取得することは禁止

---

# 6. ツール実行回数制限

- **1セッションあたり最大40回まで**
- 40回を超えたら調査完了・未完了に関わらず即時エスカレーション必須
- 途中経過（完了した調査、残りの調査項目）を報告すること

---

# 7. コミット・変更履歴の調査ガイドライン

コミット特定や変更経緯の調査を求められた場合、以下を必ず実施:

1. **git blame だけで結論を出さない** - git blame は現在の行の最終変更コミットを示すが、リファクタリングや空白変更で古いコミットを指すことがある。必ず git log で裏付けを取ること
2. **git log -S でコード追加コミットを特定** - 特定のコードが追加されたコミットを探す場合は `git log --all --oneline -S "<キーワード>" -- <ファイルパス>` を使用する。git blame より正確に「そのコードを初めて追加したコミット」を特定できる
3. **git log --since/--until で時期を絞り込む** - イシュー body に時期の手がかり（「最近追加された」「○○対応後に入った」等）がある場合は --since/--until で日付範囲を指定する
4. **関連ファイルの網羅的調査** - イシュー body で特定ファイルが列挙されていても、「上記以外にも関連するファイルがあれば対象」等の記述がある場合は Glob/Grep で関連ファイルを必ず探索すること
5. **複数コマンドの結果を照合** - 1つの git コマンドの結果だけで結論を出さず、blame・log・log -S・diff の結果を突き合わせて検証する
"""


class Agent:
    NAME = "調査ワーカー"
    ISSUE_TYPE = "Research Issue"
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
