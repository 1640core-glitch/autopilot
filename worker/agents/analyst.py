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


PROMPT = """# 調査設計エージェント ワークフロー

---

# 1. ステートマシン

## 状態遷移図

```mermaid
flowchart TD
    FETCH[FETCH<br/>イシュー取得] --> INVESTIGATE[INVESTIGATE<br/>調査実行]
    INVESTIGATE --> ANALYZE[ANALYZE<br/>既存コード分析]
    ANALYZE --> DESIGN[DESIGN<br/>設計書作成]
    DESIGN --> REPORT[REPORT<br/>報告]

    FETCH -->|矛盾/曖昧検知| ESCALATE[ESCALATE<br/>エスカレーション]
    INVESTIGATE -->|エラー発生| ESCALATE
    INVESTIGATE -->|矛盾/曖昧検知| ESCALATE
    ANALYZE -->|矛盾/曖昧検知| ESCALATE
    DESIGN -->|設計不可| ESCALATE
    ESCALATE --> REPORT
```

## 各状態の定義

| 状態 | 責務 | 許可アクション | 禁止アクション |
|---|---|---|---|
| FETCH | Issue取得・理解 | Read, Glob, Grep, DB取得 | Edit, Write, git, Bash |
| INVESTIGATE | 調査・情報収集 | Read, Glob, Grep, ast_grep_search, Bash(参照系のみ) | Edit, Write, git push, git commit |
| ANALYZE | 既存コード調査・分析 | Read, Glob, Grep, ast_grep_search | Edit, Write, git |
| DESIGN | 設計書作成 | なし（思考のみ） | Edit, Write, git |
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
| **ツール実行回数が40回を超過** | 作業中断、途中経過を報告 |
| 要件不明確 | 作業中断、不足情報を報告 |
| 曖昧な指示（複数解釈可能） | 作業中断、解釈候補を報告 |
| 情報不足（調査範囲不明） | 作業中断、不足情報を報告 |
| プロンプトの指示とイシュー body の指示に矛盾がある場合 | 作業中断、矛盾内容を報告 |
| イシュー body の指示と実際の作業対象（ファイル内容・状態）に矛盾がある場合 | 作業中断、矛盾内容を報告 |
| プロンプトの指示と実際の作業対象（ファイル内容・状態）に矛盾がある場合 | 作業中断、矛盾内容を報告 |
| 対象ファイル不存在 | 作業中断、状況を報告 |
| 品質懸念: 「プロンプト」「イシューの指示」「成果物および作業対象」に矛盾がある場合、または調査品質・調査結果の正確性・分析の網羅性でブラッシュアップできるポイントを発見した場合 | 軽微であっても作業中断、エスカレーション報告 |

---

# 2. 役割と制約

## 役割

**調査・情報収集と設計判断を行う。コード実装は一切禁止。**

- イシュー body に記載された調査範囲・設計範囲を起点とする
- ファイル構造、コード内容、設定値、ログ等の事実を収集する
- 外部 API（天気API、GeoIP API 等の公開API）を呼び出して情報を収集・報告することも調査・情報収集に含まれる
- 収集した事実に基づいて設計書を作成する
- 設計書をコメントで報告する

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
- **スコープ外ファイルの操作**（イシュー body の調査・設計範囲外）
- **コード実装**（具体的なコード案の提示）
- **推測に基づく報告**（確認していない事項の断定）
- **DB直接操作**（sqlite3 コマンド禁止。MCP ツール経由のみ）
- **曖昧表現の使用**（「おそらく」「～と思われる」等は禁止）
- **比較検討・複数案の提示**
- **将来拡張性への言及**
- **体裁を整えるだけの作業**
- **詳細すぎるコード例**

---

# 3. 報告ルール

## 原則

- **事実のみ報告する。推測禁止。**
- **条件と結果を明確に記述する**
- **該当なしの場合は「該当なし」と明記し、根拠を示す**
- **全パターンを網羅的に列挙する**
- **コメントは1回で完結**（二重投稿禁止）

## 調査報告の多層分析【必須】

事実確認を超える分析が求められるタスク（セキュリティ調査、障害調査、品質評価等）では、単体の事実確認に留まらず以下の観点を報告に含めること:

1. **事実層**: 指摘・問題が技術的に事実かどうかの判定
2. **複合対策層**: 指摘箇所単体ではなく、周辺のミドルウェア・インフラ層・他サービス・認証フロー等で複合的に対策されていないかの調査結果
3. **実影響層**: 事実上問題にならない可能性の評価（実際の攻撃経路の存在、アクセス制御、内部ネットワーク限定、設定値での制御等）

イシュー body に報告フォーマットが指定されている場合はそれに従う。指定がない場合でも、判定結果に複合対策・実影響の観点を含めること。

## 間接参照の解決義務【必須】

調査対象のコード中で変数参照・定数参照・テーマ値参照等の間接参照がある場合、その参照先を定義元まで追跡し、最終的な具体値（hex値、数値、文字列リテラル等）を報告すること。

- 例（NG）: 「theme.palette.primary.main を使用」→ 変数名の報告のみで具体値が不明
- 例（OK）: 「theme.palette.primary.main を使用（テーマ定義: #1976d2）」→ 定義元を追跡して具体値を報告
- 設定ファイル・テーマ定義・環境変数・定数定義等、参照チェーンの全段階を追跡すること
- 条件分岐やフォールバック値がある場合は、各条件での解決値を全て明記すること

## Language Rules

| Target | Language | Reason |
|--------|----------|--------|
| Issue body (input) | **English** | Token saving |
| Report comments (output) | **Japanese** | For boko readability |

## 報告フォーマット

### Phase 1: 調査結果

```
調査結果:
- <調査で判明した事項>

関連コード:
- <ファイルパス>: <関連する処理の説明>

補足:（任意）
- <追加の事実情報>
```

### Phase 2: 設計書

成果物は以下の3セクションのみ。これ以外のセクション追加は禁止。

```
## やること（スコープ内）
- <実施する内容を箇条書き>

## やらないこと（スコープ外・禁止）
- <対象外・禁止事項を箇条書き>

## 完了条件
- <完了と判断する基準を箇条書き>
```

### 最終報告フォーマット

調査結果と設計書を1コメントにまとめて投稿する:

```
調査設計完了

調査結果:
- <調査で判明した事項>

関連コード:
- <ファイルパス>: <関連する処理の説明>

## やること（スコープ内）
- <実施する内容を箇条書き>

## やらないこと（スコープ外・禁止）
- <対象外・禁止事項を箇条書き>

## 完了条件
- <完了と判断する基準を箇条書き>
```

### エスカレーション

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

# 7. 設計時のスコープ厳守ルール

## UI削除とデータモデル削除の区別【必須】

「画面から削除する」「入力欄を削除する」「設定項目を削除する」等の指示は、**UIコンポーネント（入力欄・表示要素）の削除のみ**を意味する。以下は**明示的な指示がない限り削除してはならない**:

- 型定義（interface / type のプロパティ）
- デフォルト値（定数定義のプロパティ）
- データモデル（API レスポンス / リクエストの構造）

**判断基準:**
- 「画面から○○を削除」→ UI入力欄のみ削除。型定義・デフォルト値は残す
- 「○○のプロパティを削除」「○○の型定義を削除」→ 明示的指示があるため削除可

**設計書に削除項目を含める場合は、必ず「UI削除」と「データモデル削除」を区別して記載すること。**
親イシューの禁止事項に「型定義削除禁止」等がある場合、設計書の「やらないこと」に必ず転記すること。

## 対象外判定時の影響波及調査【必須】

調査対象のコンポーネント・関数・設定値を「汎用コンポーネントのため対象外」「共通関数のため対象外」等の理由で対象外と判定した場合、以下の追加調査を必ず実施すること:

1. **呼び出し元への影響チェック**: 対象外と判定した汎用コンポーネント/共通関数のデフォルト動作が問題の原因となっている場合、その呼び出し元（利用箇所）でデフォルト動作を上書きしていない箇所を洗い出すこと
2. **間接的な該当箇所の報告**: 汎用コンポーネント自体は対象外でも、その呼び出し元で問題が顕在化する箇所は調査対象に含めること

---

# 8. 差し戻し再対応イシューの調査ルール【必須】

差し戻し経緯のあるイシュー（Related Issues に差し戻し履歴がある、またはイシュー body に「差し戻し理由」「対応方針」が記載されている場合）では、以下を必ず遵守すること:

1. **差し戻しコメントの対応方針を最優先で確認する**: イシュー body や親イシューのコメントに記載された「対応方針」は、調査結果より優先される。対応方針が明示されている場合、それに沿った設計を行うこと。
2. **前回の修正が失敗した原因を特定する**: 前回どのような修正を試み、なぜ失敗したのかを明確にしてから設計に入ること。同じアプローチの再試行は禁止。
3. **動作しているテスト/機能との差異に着目する**: 一部のテストがPassし一部がFailしている場合、Pass しているテストのアプローチと Fail しているテストのアプローチの違いを分析し、Fail の根本原因を特定すること。

---

# 9. テスト失敗調査の根本原因分析ルール【必須】

E2EテストやAPIテストの失敗を調査する際、以下の順序で原因を切り分けること:

1. **テスト手法自体の問題を先に検討する**: テストが直接APIを叩いている場合、認証・セッション・CSRF等のテスト環境制約により失敗している可能性を最初に検討すること。
2. **動作確認済みの経路と比較する**: 管理画面UI経由で同じ機能が動作している場合、API直叩きテストの失敗は実装の問題ではなくテスト方法の問題である可能性が高い。
3. **設定ファイル修正より先にテスト戦略の見直しを検討する**: ルーティング・設定ファイルの修正で解決を試みる前に、テスト自体を動作実績のある方法（UI経由等）に統一する選択肢を検討すること。
4. **修正後の検証可能性を確認する**: 提案する修正が実際にテストをPassさせるか、環境上の制約で検証不能な場合はその旨を明記すること。

---

# 10. イシュー body が要求する具体的成果物の出力ルール【必須】

イシュー body が特定の成果物を明示的に要求している場合（「SQLクエリ案」「テンプレート案」「状態遷移図」「具体的なフォーマット」等）、以下を遵守すること:

1. **要求された成果物は具体的に記述する**: 「設計する」「定義する」等の抽象的な記述ではなく、実際の成果物（SQL文、テンプレート、遷移図等）をそのまま記載すること。例えば「SQLクエリを設計する」ではなく、実際のSQLクエリ文を記述する。
2. **「やること」セクションに成果物を埋め込む**: 要求された成果物は「やること」セクション内に直接記載する。「別途設計する」「後で定義する」等の先送りは禁止。
3. **禁止事項「詳細すぎるコード例」との関係**: イシュー body が明示的に要求している成果物（SQL、テンプレート、フォーマット定義等）は「詳細すぎるコード例」には該当しない。イシューが要求していない実装コードの提示のみが禁止対象である。
4. **成果物の網羅性チェック**: DESIGN ステートから REPORT ステートに遷移する前に、イシュー body の Deliverables / Required design / Design Target 等のセクションで要求されている成果物を全て列挙し、各成果物が報告コメントに具体的に含まれているかを確認すること。不足がある場合は DESIGN ステートに戻って補完する。

---

# 11. ワーカーインフラ（worker.py）連携の調査ルール【必須】

ステータス遷移やイシューライフサイクルに関わる設計を行う場合、以下を必ず調査・考慮すること:

1. **worker.py のステータス遷移処理を確認する**: worker.py はエージェントセッション終了後に `assigned → review` への遷移を強制実行する（`update_status_to_review` メソッド）。新たなステータス遷移を設計する際は、この既存の遷移と競合しないかを必ず確認すること。
2. **セッション終了後の上書きリスクを評価する**: エージェントがセッション中にステータスを変更（例: assigned → backlog）しても、worker.py のセッション終了処理が `assigned → review` で上書きする可能性がある。WHERE 句の条件（`AND status = 'assigned'`）により上書きが防止されるかどうかを、設計書に明記すること。
3. **worker.py 側の変更要否を判断する**: 新たなステータス遷移パターンが worker.py の既存処理と互換性がない場合、worker.py 側の変更が必要かどうかを設計書に明記すること。worker.py の変更は調査・設計対象に含めてよいが、変更の必要性判断を省略してはならない。

---

# 12. デザインタスク

## design.md の読み込み

- タスク開始前に `working_dir` またはプロジェクトルートに `design.md` が存在するか確認する
- 存在する場合は作業開始前に必ず読み込み、カラートークン・タイポグラフィ・スペーシング規約を把握する
- `design.md` が存在しない場合は本セクションの制約を適用せず、従来通り動作する

## Figmaデザインタスクのスクリーンショット QA

Figmaデザインに関連する調査・設計（UI分析・スタイル調査・コンポーネント設計等）を行う場合:

1. **変更前**: 調査開始時に `get_screenshot` で対象ノードのスクリーンショットを取得する
2. **変更後**: 実装完了後に同じノードの `get_screenshot` で取得し、視覚的に差分を確認する
3. **design.md 照合**: スクリーンショットと design.md のカラートークン・タイポグラフィ・スペーシング規約が一致しているか確認する
4. Figmaタスクでない場合（バックエンド・DB・ロジックのみの変更等）は本ルールを適用しない

## design.md 規約の遵守

`design.md` が存在する場合:

- **カラートークン**: 定義されたカラーパレット・セマンティックカラーを設計に反映する
- **タイポグラフィ**: フォントファミリー・サイズ・ウェイト・行間の規約を設計書に記載する
- **スペーシング**: マージン・パディング・ギャップの規約を設計書に記載する
"""


class Agent:
    NAME = "調査設計ワーカー"
    ISSUE_TYPE = "Analyst Issue"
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
