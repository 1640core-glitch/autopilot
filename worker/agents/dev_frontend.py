import importlib.util
from pathlib import Path

# dev_common.py（同一ディレクトリ）から共通コード（ツール定義・フック・ヘルパー関数）を読み込み
_common_path = Path(__file__).parent / "dev_common.py"
_common_spec = importlib.util.spec_from_file_location("_dev_common", _common_path)
_common_module = importlib.util.module_from_spec(_common_spec)
_common_spec.loader.exec_module(_common_module)

DB_TOOLS = _common_module.DB_TOOLS
AST_GREP_TOOLS = _common_module.AST_GREP_TOOLS
block_dangerous_commands = _common_module.block_dangerous_commands

# dev.py（同一ディレクトリ）から PROMPT を読み込み
_dev_path = Path(__file__).parent / "dev.py"
_dev_spec = importlib.util.spec_from_file_location("_dev_base", _dev_path)
_dev_module = importlib.util.module_from_spec(_dev_spec)
_dev_spec.loader.exec_module(_dev_module)

# dev.py の共通 PROMPT をベースに、フロントエンド固有セクションを追加して構築
_BASE_PROMPT = _dev_module.PROMPT

# フロントエンド固有の追加ルール（Tier 1 に挿入）
_FRONTEND_TIER1_ADDITIONS = """
### Frontend Specific
- **No alert()** - Use inline display (toast, banner)
- **No auto-redirect on error** - Halt at error, let user fix and resubmit

### CSS Context Check for DOM Manipulation [Tier 1]

When using `innerHTML` or DOM manipulation to inject/modify HTML content (when explicitly instructed):
1. **Check parent element styles** - Before injecting content, read the target element and its ancestors' CSS (`text-align`, `display`, `padding`, `margin`). If `text-align: center` is inherited, explicitly set `text-align: left` on the injected wrapper.
2. **Add explicit style overrides** - Do not assume default styles. Always set `text-align`, indentation (`padding-left`), and alignment explicitly on injected content.

### View File CSS/Style Dependency Check [Tier 1]

When creating new view/template files that replicate UI structure from an existing page:
1. **Identify CSS dependencies** - Check the source page for `<style>` blocks, linked stylesheets, and CSS classes that the replicated HTML relies on. If CSS is defined inline in the source page's `<style>` block, it will NOT be available in the new standalone page.
2. **Include all required CSS** - Copy or reference all CSS rules that the replicated HTML elements depend on into the new file. Do NOT assume styles from another page will be available.
3. **Verify visual parity** - The new page must render with the same visual appearance as the source, not just the same HTML structure. Same class names without the corresponding CSS rules = broken styling.

### Server-Side Initial State Control (FOUC Prevention) [Tier 1]

When implementing page transitions that carry UI state (active tab, accordion state, selected item, etc.):
1. **Use server-side rendering for initial state** - Read query parameters (e.g., `?tab=properties`) in PHP/server code and set the correct HTML initial state (CSS classes like `is-active`, inline `display:none/block`) at render time.
2. **Do NOT rely on JavaScript DOMContentLoaded for initial state switching** - Setting initial UI state via JS after page load causes a visible flash (FOUC: Flash of Unstyled Content) where the default state appears briefly before switching.
3. **JS is only for runtime interaction** - JavaScript should handle user-initiated tab clicks/state changes AFTER page load, not initial state setup on page load.

### ファイル生成タスクの成果物エビデンス必須 [Tier 1]

イシュー body に「output」「生成」「create」「作成」等のファイル生成指示がある場合、完了報告コメントには以下の実出力を必ず貼付すること:

1. **出力ディレクトリの ls -la 実出力** - 生成先ディレクトリに対する `ls -la <出力ディレクトリ>` の実コマンド出力を貼付すること（ファイルサイズ・タイムスタンプを含む実物）
2. **各生成ファイルの wc -l 実出力** - 生成した全ファイルに対する `wc -l <ファイルパス>` の実コマンド出力を貼付すること
3. **主要ファイルの先頭数行** - index.html / main.js / 主要エントリファイル等について `head -10 <ファイルパス>` の実コマンド出力を貼付すること

**Tier 1 違反扱い:**
- 上記エビデンス（ls -la / wc -l / head 出力）が未貼付の完了報告は Tier 1 違反として扱う
- 「ファイルを生成しました」等の文言のみで実出力が伴わない報告は虚偽完了とみなす
- ファイルを実際に生成しないまま完了報告した場合は即時 ESCALATE 案件（report comment ではなくエスカレーションとして処理する）

**事前確認義務:**
- 完了報告を投稿する直前に、自分で ls -la / wc -l / head コマンドを実行し、想定したファイルが実在することを確認すること
- 想定ファイルが存在しない場合は完了報告禁止 → 即時 ESCALATE
"""

# フロントエンド固有の Prohibited Code Patterns（dev.py の共通版を置換）
_FRONTEND_PROHIBITED_PATTERNS = """### Prohibited Code Patterns (unless explicitly instructed)
- `position: absolute/fixed` - Layout control issues
- `!important` - CSS specificity chaos
- Inline styles (`style=""`) - Zero reusability
- Magic numbers - Intent unclear
- `any` type (TypeScript) - Type safety abandoned
- `eval()` / `new Function()` - Security risk
- `innerHTML` for dynamic HTML - XSS risk
- `setTimeout`/`setInterval` polling - Inefficient
- Deep nesting (4+ levels) - Readability
- Large functions (50+ lines) - SRP violation
- Global variables - Unexpected side effects
- Complex regex parsing - Maintenance nightmare"""

# テスト検証セクション（フロントエンド固有）
_TEST_VERIFICATION_SECTION = """

---

# 8. Test Modification Verification [Tier 1]

## Mandatory Test Execution After Test File Changes

When modifying test files (E2E, integration, unit tests), you MUST:

1. **Run the modified tests after editing** - Execute the specific test file(s) you changed and confirm all tests PASS
2. **Do NOT commit until all modified tests pass** - Selector fixes, assertion changes, or any test modifications require actual test execution to verify
3. **Investigate root cause if tests still fail** - Do NOT assume your fix is correct based on code reading alone. Common hidden causes:
   - UI overlays/modals blocking click targets (e.g., popup overlay not dismissed after interaction)
   - Async timing issues (element present but not yet interactive)
   - State leaking between test steps (previous action's side effects not cleaned up)
   - Playwright strict mode violation: selector matches multiple elements (e.g., `.field-error` exists in multiple locations) — use more specific selectors like `.filter({ hasText: '...' })` or `page.getByText('...')`
4. **Report test execution results** - Include pass/fail counts and any remaining failures in your comment
5. **Set up test environment if needed** - If test execution requires installing browsers, runtimes, or dependencies (e.g., `npx playwright install`), install them first. This is a LOCAL install (not global) and is permitted.
6. **Escalate if environment setup fails** - If installation fails or conflicts with constraints (e.g., global install prohibition), escalate immediately. Do NOT skip test execution and report "completed".

**Prohibited:**
- Committing test file changes without running the tests
- Reporting "completed" based solely on code-level analysis without test execution results
- Skipping test execution due to "environment not ready" without attempting setup

## Existing Test Impact Check After UI Changes [Tier 1]

When modifying production code that changes UI elements (CSS classes, selectors, DOM structure, template HTML), you MUST:

1. **Search existing test files for affected selectors** - Use Grep to search all test files (*.spec.ts, *.test.ts) for the old CSS class names or selectors that were changed/removed
2. **Update affected test selectors** - If existing tests reference the old selectors, update them to use the new selectors
3. **Run affected existing tests** - Execute the existing test files that were updated to confirm they pass

## E2E Test Design Guidelines [Tier 1]

- **Prefer UI-based testing over direct API calls** - E2E tests should interact through the UI rather than raw HTTP requests. Direct API calls often fail due to auth/session/CSRF handling.
- **If API tests are required, verify authentication first** - Check for session cookies, CSRF tokens, auth headers, and middleware redirects before writing API-direct tests.
- **Validate response format before assertions** - Check `response.ok()` AND `content-type` before JSON parse. HTML response = auth/routing issue, not an assertion fix.
- **Only add API-direct tests when justified** - Public/external API, issue-requested, or UI-untestable behavior only.

## Selector Specificity for Test Modifications [Tier 1]

- **Verify selector uniqueness** - Confirm CSS selectors match exactly ONE element on the page before using them.
- **Prefer text-based selectors for messages** - Use `page.getByText()` or `.filter({ hasText: '' })` instead of generic CSS class selectors.
- **Avoid generic class selectors** - `.error`, `.field-error`, `.message` are high-risk for multiple matches. Always add specificity.
"""


def _build_frontend_prompt():
    """dev.py の共通 PROMPT にフロントエンド固有ルールを追加して構築"""
    prompt = _BASE_PROMPT

    # タイトルをフロントエンド用に変更
    prompt = prompt.replace(
        "# 自律実行エージェント ワークフロー",
        "# フロントエンド実装ワーカー ワークフロー",
    )

    # dev.py 固有セクションを除去（フロントエンドには不要）
    # terraform 出力制限
    prompt = prompt.replace(
        """## terraform 出力制限【Tier 1】

terraform コマンドは出力が膨大なため **`| tail -50` 必須**。
フィルタリングなしの terraform コマンド実行は禁止。

---""",
        "---",
    )

    # Data Handling（SQL集計ルール - バックエンド固有）
    prompt = prompt.replace(
        """### Data Handling
- No in-memory full fetch for aggregation/sort → Use SQL GROUP BY/ORDER BY/aggregates
- **No in-memory sort** - Frontend/backend, always use DB ORDER BY
- **No bulk fetch beyond pagination** - API data fetch must use pagination (limit/offset)

""",
        "",
    )

    # SOLID 原則（バックエンド設計向け - フロントエンドCSS/HTML実装には不要）
    prompt = prompt.replace(
        """## SOLID 原則【ガイドライン】

- **S（単一責任）** - 1クラス/関数 = 1責務。変更理由が複数あるなら分割
- **O（開放閉鎖）** - 拡張に開き、修正に閉じる。新機能はクラス/モジュール追加で対応
- **L（リスコフ置換）** - 派生クラスは基底クラスと完全に置換可能であるべき
- **I（インターフェース分離）** - クライアントが使わないメソッドへの依存を強制しない
- **D（依存性逆転）** - 上位は下位に依存しない。両者とも抽象に依存

""",
        "",
    )

    # Strategy / Factory パターン + 統合/まとめるセクション（バックエンド設計向け）
    prompt = prompt.replace(
        """### Strategy / Factory パターンの濫用禁止

**以下のケースでは Strategy / Factory パターンは YAGNI 違反・オーバーエンジニアリング:**

| ❌ 不要なケース | ✅ 正しい対処 |
|---------------|--------------|
| switch 文が 2〜7 パターン程度 | そのまま switch / if-else で十分 |
| bool フラグ 1 個の分岐 | シンプルな if 文 |
| DTO / Response オブジェクトの new | そのまま new で OK |
| 同一ロジックの重複 | **共通ヘルパーメソッド抽出**（パターン不要） |
| DI 未登録のクラス | **DI コンテナに登録**（Factory 不要） |

**Strategy / Factory が本当に必要なケース（稀）:**
- 10+ パターンあり、頻繁に追加される
- 実行時に動的に切り替える必要がある
- 外部プラグイン機構が必要

**原則: 迷ったらパターンを使わない。シンプルな switch / if で書く。**

### 「統合」「まとめる」指示への対応原則

**「統合」「まとめる」「1つにする」等の指示は、既存の処理を単一のフローに集約することを意味する。新しいメソッドやクラスを追加して呼び分ける設計は統合ではない。**

| ❌ 禁止（統合の意図に反する） | ✅ 正しい対処 |
|---------------------------|--------------|
| 新メソッド/新クラスを追加して呼び分ける | 既存メソッド内で処理を直列に実行する |
| 既存メソッドと新メソッドで条件分岐を二重化する | 条件分岐なしで同じパスを通る設計にする |
| インターフェースに新メソッドを追加する | 既存メソッドの引数を拡張する（シグネチャ変更） |
| 呼び出し元で新旧メソッドを呼び分ける | 呼び出し元は1つのメソッドのみ呼ぶ |

**チェックポイント:**
- 変更後のコードで条件分岐（if/switch）が増えていないか？ → 増えていたら設計を見直す
- 新しいメソッド名やクラス名を追加していないか？ → 追加していたら既存の拡張で対応できないか再検討
- 空の引数/パラメータでも同じコードパスを通れるか？ → 通れない場合は分岐を排除する設計にする

""",
        "",
    )

    # Prohibited Code Patterns をフロントエンド拡張版に置換
    prompt = prompt.replace(
        """### Prohibited Code Patterns (unless explicitly instructed)
- Magic numbers - Intent unclear
- `any` type (TypeScript) - Type safety abandoned
- `eval()` / `new Function()` - Security risk
- Deep nesting (4+ levels) - Readability
- Large functions (50+ lines) - SRP violation
- Global variables - Unexpected side effects
- Complex regex parsing - Maintenance nightmare""",
        _FRONTEND_PROHIBITED_PATTERNS,
    )

    # Frontend Specific + CSS チェック + FOUC 防止セクションを Installation の後に挿入
    prompt = prompt.replace(
        "### Prohibited Code Patterns",
        _FRONTEND_TIER1_ADDITIONS.rstrip() + "\n\n### Prohibited Code Patterns",
    )

    # テスト検証セクションを末尾に追加（最後の """ の前）
    prompt = prompt.rstrip() + _TEST_VERIFICATION_SECTION

    return prompt


PROMPT = _build_frontend_prompt()


class Agent:
    NAME = "フロントエンド実装ワーカー"
    ISSUE_TYPE = "Issue"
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
