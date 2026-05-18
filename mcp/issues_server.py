import base64
import json
import os
import platform
import re
import urllib.parse
from datetime import datetime

from fastmcp import FastMCP

import requests
from dotenv import load_dotenv

load_dotenv()

API_URL = os.getenv("ISSUES_API_URL", "")
API_USER = os.getenv("ISSUES_API_USER", "")
API_PASS = os.getenv("ISSUES_API_PASS", "")

VALID_STATUSES = {"pending", "assigned", "review", "backlog", "closed", "suspended"}

LOCK_DURATION_SECONDS = 60
VALID_AGENT_TYPES = {"dev", "analyst", "research", "architect", "review", "pm", "reflection"}
DANGEROUS_CHARS = ["`", "$"]
DANGEROUS_PATTERNS = ["$(", "${", "``"]
REJECT_KEYWORDS = ["差し戻し", "reject", "差し戻す", "リジェクト", "rejected"]
REFLECTION_ON_CLOSED = False
COMPOUND_VERB_PATTERNS = [
    r"調査[・/]修正",
    r"確認[・/]修正",
    r"調査[・/]実装",
    r"確認して直",
    r"調べて直",
    r"調べて修正",
]

mcp = FastMCP(name="Issues")


def _execute_sql(sql: str) -> dict:
    credentials = base64.b64encode(f"{API_USER}:{API_PASS}".encode()).decode()
    response = requests.post(
        API_URL,
        headers={
            "Authorization": f"Basic {credentials}",
            "Content-Type": "application/x-www-form-urlencoded",
        },
        data=f"sql={urllib.parse.quote(sql)}",
        timeout=30,
    )
    return response.json()


def _validate_sql_literals(sql: str) -> str | None:
    in_string = False
    chars = list(sql)
    i = 0
    string_content = ""

    while i < len(chars):
        c = chars[i]
        if c == "'":
            if in_string:
                if i + 1 < len(chars) and chars[i + 1] == "'":
                    string_content += "'"
                    i += 2
                    continue
                for pattern in DANGEROUS_PATTERNS:
                    if pattern in string_content:
                        return f"Dangerous pattern '{pattern}' is not allowed"
                for dc in DANGEROUS_CHARS:
                    if dc in string_content:
                        return f"Character '{dc}' is not allowed"
                sc = list(string_content)
                j = 0
                while j < len(sc):
                    if sc[j] == "\\":
                        if j + 1 < len(sc) and sc[j + 1] in ("n", "r"):
                            j += 2
                            continue
                        return "Character '\\' is not allowed (except \\n and \\r)"
                    j += 1
                in_string = False
                string_content = ""
            else:
                in_string = True
                string_content = ""
        elif in_string:
            string_content += c
        i += 1

    if in_string:
        return "Unclosed string literal"
    return None


def _escape(value: str) -> str:
    return value.replace("'", "''")


def _validate_path_separators(path: str) -> str | None:
    if "\\" in path:
        return f"Path must use / separator, got backslash in: {path}"
    return None


def _validate_body_content(body: str) -> str | None:
    for dc in DANGEROUS_CHARS:
        if dc in body:
            return f"Character '{dc}' is not allowed in body"

    for pattern in DANGEROUS_PATTERNS:
        if pattern in body:
            return f"Dangerous pattern '{pattern}' is not allowed in body"

    path_pattern = re.compile(r"[A-Za-z]:\\")
    if path_pattern.search(body):
        return "Paths in body must use / separator (found backslash path)"

    for cvp in COMPOUND_VERB_PATTERNS:
        if re.search(cvp, body):
            return f"Compound verb pattern detected in body: {re.search(cvp, body).group()}"

    return None


def _check_assigned(issue_id: int) -> str | None:
    result = _execute_sql(f"SELECT status FROM issues WHERE id = {issue_id}")
    if not result.get("success") or not result.get("data"):
        return f"Issue #{issue_id} not found"
    status = result["data"][0].get("status")
    if status == "assigned":
        return f"Issue #{issue_id} is assigned (status=assigned). Operation blocked"
    return None


def _get_status(issue_id: int) -> tuple[str | None, str | None]:
    result = _execute_sql(f"SELECT status FROM issues WHERE id = {issue_id}")
    if not result.get("success") or not result.get("data"):
        return None, f"Issue #{issue_id} not found"
    return result["data"][0].get("status"), None


def _find_existing_reflection(original_issue_id: int) -> int | None:
    pattern = f"%#{int(original_issue_id)}%"
    result = _execute_sql(
        f"SELECT id FROM issues WHERE agent_type = 'reflection' "
        f"AND title LIKE '{pattern}' AND status IN ('pending','review') "
        f"ORDER BY id DESC LIMIT 1"
    )
    if result.get("success") and result.get("data"):
        return int(result["data"][0].get("id"))
    return None


def _append_reflection_comment(reflection_id: int, original_issue_id: int, trigger: str, detail: str) -> None:
    ts = datetime.now().isoformat(timespec="seconds")
    body = (
        f"[追記:{trigger}] 元イシュー: #{original_issue_id}\n"
        f"発生時刻: {ts}\n"
        f"内容: {detail}"
    )
    _execute_sql(
        f"INSERT INTO issue_comments (issue_id, body) "
        f"VALUES ({int(reflection_id)}, '{_escape(body)}')"
    )


def _has_reject_keyword(comment_body: str) -> bool:
    lower = comment_body.lower()
    return any(kw in lower for kw in REJECT_KEYWORDS)


@mcp.tool()
def list_issues(
    status: str | None = None,
    working_dir: str | None = None,
    limit: int = 50,
    offset: int = 0,
) -> str:
    conditions = []
    if status:
        if status not in VALID_STATUSES:
            return json.dumps({"error": f"Invalid status: {status}. Valid: {', '.join(sorted(VALID_STATUSES))}"}, ensure_ascii=False)
        conditions.append(f"status = '{_escape(status)}'")
    if working_dir:
        conditions.append(f"working_dir = '{_escape(working_dir)}'")

    sql = "SELECT id, title, status, working_dir, agent_type, parent_id FROM issues"
    if conditions:
        sql += " WHERE " + " AND ".join(conditions)
    sql += f" ORDER BY id DESC LIMIT {int(limit)} OFFSET {int(offset)}"

    result = _execute_sql(sql)
    if not result.get("success"):
        return json.dumps(result, ensure_ascii=False)

    issues = result.get("data", [])
    summary: dict[str, int] = {}
    for issue in issues:
        s = issue.get("status", "unknown")
        summary[s] = summary.get(s, 0) + 1

    return json.dumps({
        "issues": issues,
        "count": len(issues),
        "limit": limit,
        "offset": offset,
        "status_summary": summary,
    }, ensure_ascii=False)


@mcp.tool()
def search_issues(
    keyword: str | None = None,
    title: str | None = None,
    status: str | None = None,
    working_dir: str | None = None,
    limit: int = 50,
    offset: int = 0,
) -> str:
    conditions = []
    if keyword:
        escaped = _escape(keyword)
        conditions.append(f"(title LIKE '%{escaped}%' OR body LIKE '%{escaped}%')")
    if title:
        conditions.append(f"title LIKE '%{_escape(title)}%'")
    if status:
        if status not in VALID_STATUSES:
            return json.dumps({"error": f"Invalid status: {status}"}, ensure_ascii=False)
        conditions.append(f"status = '{_escape(status)}'")
    if working_dir:
        conditions.append(f"working_dir = '{_escape(working_dir)}'")

    sql = "SELECT id, title, status, working_dir, agent_type FROM issues"
    if conditions:
        sql += " WHERE " + " AND ".join(conditions)
    sql += f" ORDER BY id DESC LIMIT {int(limit)} OFFSET {int(offset)}"

    result = _execute_sql(sql)
    if not result.get("success"):
        return json.dumps(result, ensure_ascii=False)

    data = result.get("data", [])
    return json.dumps({
        "issues": data,
        "count": len(data),
        "limit": limit,
        "offset": offset,
    }, ensure_ascii=False)


@mcp.tool()
def get_issue(issue_id: int) -> str:
    result = _execute_sql(f"SELECT * FROM issues WHERE id = {int(issue_id)}")
    if not result.get("success") or not result.get("data"):
        return json.dumps({"error": f"Issue #{issue_id} not found"}, ensure_ascii=False)

    issue = result["data"][0]

    parent_result = _execute_sql(
        f"SELECT parent_id FROM issues WHERE id = {int(issue_id)}"
    )
    parent = None
    if parent_result.get("success") and parent_result.get("data"):
        pid = parent_result["data"][0].get("parent_id")
        if pid:
            parent_detail = _execute_sql(
                f"SELECT id, title, status FROM issues WHERE id = {int(pid)}"
            )
            if parent_detail.get("success") and parent_detail.get("data"):
                parent = parent_detail["data"][0]

    children_result = _execute_sql(
        f"SELECT id, title, status FROM issues WHERE parent_id = {int(issue_id)}"
    )
    children = children_result.get("data", []) if children_result.get("success") else []

    comment_count = _execute_sql(
        f"SELECT COUNT(*) as cnt FROM issue_comments WHERE issue_id = {int(issue_id)}"
    )
    cnt = 0
    if comment_count.get("success") and comment_count.get("data"):
        cnt = comment_count["data"][0].get("cnt", 0)

    return json.dumps({
        "issue": issue,
        "parent": parent,
        "children": children,
        "comment_count": cnt,
    }, ensure_ascii=False)


@mcp.tool()
def get_issue_comments(issue_id: int) -> str:
    result = _execute_sql(
        f"SELECT id, issue_id, body FROM issue_comments "
        f"WHERE issue_id = {int(issue_id)} ORDER BY id"
    )
    if not result.get("success"):
        return json.dumps(result, ensure_ascii=False)

    comments = result.get("data", [])
    has_reject = False
    if comments:
        latest = comments[-1]
        has_reject = _has_reject_keyword(latest.get("body", ""))

    return json.dumps({
        "comments": comments,
        "total": len(comments),
        "latest_has_reject_keyword": has_reject,
    }, ensure_ascii=False)


@mcp.tool()
def create_issue(
    title: str,
    body: str,
    working_dir: str,
    agent_type: str = "pm",
    parent_id: int | None = None,
) -> str:
    if not title:
        return json.dumps({"error": "title is required"}, ensure_ascii=False)
    if not body:
        return json.dumps({"error": "body is required"}, ensure_ascii=False)
    if not working_dir:
        return json.dumps({"error": "working_dir is required"}, ensure_ascii=False)

    path_err = _validate_path_separators(working_dir)
    if path_err:
        return json.dumps({"error": path_err}, ensure_ascii=False)

    local_path = working_dir.replace("/", "\\") if platform.system() == "Windows" else working_dir
    if not os.path.exists(local_path):
        return json.dumps({"error": f"working_dir does not exist: {working_dir}"}, ensure_ascii=False)

    if agent_type not in VALID_AGENT_TYPES:
        return json.dumps({"error": f"Invalid agent_type: {agent_type}. Valid: {', '.join(sorted(VALID_AGENT_TYPES))}"}, ensure_ascii=False)

    body_err = _validate_body_content(body)
    if body_err:
        return json.dumps({"error": body_err}, ensure_ascii=False)

    if parent_id is not None:
        parent_check = _execute_sql(f"SELECT id FROM issues WHERE id = {int(parent_id)}")
        if not parent_check.get("success") or not parent_check.get("data"):
            return json.dumps({"error": f"parent_id #{parent_id} does not exist"}, ensure_ascii=False)

    parent_val = "NULL" if parent_id is None else str(int(parent_id))
    sql = (
        f"INSERT INTO issues (title, body, working_dir, status, agent_type, parent_id) "
        f"VALUES ('{_escape(title)}', '{_escape(body)}', '{_escape(working_dir)}', "
        f"'pending', '{_escape(agent_type)}', {parent_val})"
    )
    result = _execute_sql(sql)

    if not result.get("success"):
        return json.dumps(result, ensure_ascii=False)

    issue_id = result.get("lastId")
    return json.dumps({
        "success": True,
        "issue_id": issue_id,
        "message": f"イシュー #{issue_id} を作成しました。ポーリングを開始してください",
    }, ensure_ascii=False)



@mcp.tool()
def close_issue(issue_id: int) -> str:
    assigned_err = _check_assigned(issue_id)
    if assigned_err:
        return json.dumps({"error": assigned_err}, ensure_ascii=False)

    status, err = _get_status(issue_id)
    if err:
        return json.dumps({"error": err}, ensure_ascii=False)
    if status != "review":
        return json.dumps({"error": f"Issue #{issue_id} is not in review (current: {status})"}, ensure_ascii=False)

    comments_result = _execute_sql(
        f"SELECT body FROM issue_comments WHERE issue_id = {int(issue_id)} ORDER BY id DESC LIMIT 1"
    )
    if comments_result.get("success") and comments_result.get("data"):
        latest_body = comments_result["data"][0].get("body", "")
        if _has_reject_keyword(latest_body):
            return json.dumps({
                "error": f"Issue #{issue_id} has a reject keyword in the latest comment. Consider rejecting instead"
            }, ensure_ascii=False)

    result = _execute_sql(f"UPDATE issues SET status = 'closed' WHERE id = {int(issue_id)}")
    if not result.get("success"):
        return json.dumps(result, ensure_ascii=False)

    resp: dict = {
        "success": True,
        "message": f"#{issue_id} を closed にしました",
    }

    parent_check = _execute_sql(f"SELECT parent_id FROM issues WHERE id = {int(issue_id)}")
    if parent_check.get("success") and parent_check.get("data"):
        pid = parent_check["data"][0].get("parent_id")
        if pid:
            siblings = _execute_sql(
                f"SELECT id, status FROM issues WHERE parent_id = {int(pid)} AND id <> {int(issue_id)}"
            )
            if siblings.get("success") and siblings.get("data"):
                sibling_statuses = [s.get("status") for s in siblings["data"]]
                resp["siblings"] = siblings["data"]
                resp["parent_id"] = pid

    issue_info = _execute_sql(
        f"SELECT agent_type, working_dir FROM issues WHERE id = {int(issue_id)}"
    )
    if issue_info.get("success") and issue_info.get("data"):
        agent_type = issue_info["data"][0].get("agent_type", "")
        if REFLECTION_ON_CLOSED and agent_type == "pm":
            working_dir = issue_info["data"][0].get("working_dir", "")
            existing_ref = _find_existing_reflection(int(issue_id))
            if existing_ref is not None:
                _append_reflection_comment(existing_ref, int(issue_id), "closed", f"作業ディレクトリ: {working_dir}")
            else:
                reflection_body = (
                    f"元イシュー: #{issue_id}\n"
                    f"トリガー: closed\n"
                    f"作業ディレクトリ: {working_dir}"
                )
                reflection_sql = (
                    f"INSERT INTO issues (title, body, working_dir, status, agent_type) "
                    f"VALUES ('[自己反省] #{issue_id} の完了分析', '{_escape(reflection_body)}', "
                    f"'{_escape(working_dir)}', 'pending', 'reflection')"
                )
                _execute_sql(reflection_sql)

        if agent_type == "pm":
            try:
                import sys as _sys
                _worker_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "worker")
                if _worker_dir not in _sys.path:
                    _sys.path.insert(0, _worker_dir)
                from report_generator import generate_process_report
                report = generate_process_report(issue_id)
                _execute_sql(
                    f"INSERT INTO issue_comments (issue_id, body) "
                    f"VALUES ({int(issue_id)}, '{_escape(report)}')"
                )
            except Exception:
                pass

        if agent_type == "pm":
            try:
                import sys as _sys
                _worker_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "worker")
                if _worker_dir not in _sys.path:
                    _sys.path.insert(0, _worker_dir)
                from report_generator import generate_process_report_json
                json_report = generate_process_report_json(issue_id)
                json_body = "[PROCESS_REPORT_JSON]\n" + json.dumps(json_report, ensure_ascii=False)
                _execute_sql(
                    f"INSERT INTO issue_comments (issue_id, body) "
                    f"VALUES ({int(issue_id)}, '{_escape(json_body)}')"
                )
            except Exception:
                pass

        if agent_type == "pm":
            try:
                import sys as _sys
                _worker_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "worker")
                if _worker_dir not in _sys.path:
                    _sys.path.insert(0, _worker_dir)
                from story_parser import parse_workflow_story
                story = parse_workflow_story(issue_id)
                story_body = "[WORKFLOW_STORY_JSON]\n" + json.dumps(story, ensure_ascii=False)
                _execute_sql(
                    f"INSERT INTO issue_comments (issue_id, body) "
                    f"VALUES ({int(issue_id)}, '{_escape(story_body)}')"
                )
            except Exception:
                pass

    return json.dumps(resp, ensure_ascii=False)


@mcp.tool()
def reject_issue(issue_id: int, comment: str) -> str:
    if not comment:
        return json.dumps({"error": "comment is required (rejection reason)"}, ensure_ascii=False)

    assigned_err = _check_assigned(issue_id)
    if assigned_err:
        return json.dumps({"error": assigned_err}, ensure_ascii=False)

    status, err = _get_status(issue_id)
    if err:
        return json.dumps({"error": err}, ensure_ascii=False)
    if status != "review":
        return json.dumps({"error": f"Issue #{issue_id} is not in review (current: {status})"}, ensure_ascii=False)

    _execute_sql(
        f"INSERT INTO issue_comments (issue_id, body) VALUES ({int(issue_id)}, '{_escape(comment)}')"
    )

    result = _execute_sql(
        f"UPDATE issues SET status = 'pending', "
        f"locked_until = strftime('%s','now') + {LOCK_DURATION_SECONDS} "
        f"WHERE id = {int(issue_id)}"
    )
    if not result.get("success"):
        return json.dumps(result, ensure_ascii=False)

    resp: dict = {
        "success": True,
        "message": f"#{issue_id} を差し戻しました",
        "next_action": f"#{issue_id} のポーリングを開始してください",
    }

    issue_info = _execute_sql(
        f"SELECT agent_type, working_dir FROM issues WHERE id = {int(issue_id)}"
    )
    if issue_info.get("success") and issue_info.get("data"):
        agent_type = issue_info["data"][0].get("agent_type", "")
        if agent_type != "reflection":
            working_dir = issue_info["data"][0].get("working_dir", "")
            existing_ref = _find_existing_reflection(int(issue_id))
            if existing_ref is not None:
                _append_reflection_comment(existing_ref, int(issue_id), "reject", f"差し戻し理由: {comment}")
            else:
                reflection_body = (
                    f"元イシュー: #{issue_id}\n"
                    f"差し戻し理由: {_escape(comment)}\n"
                    f"作業ディレクトリ: {working_dir}"
                )
                reflection_sql = (
                    f"INSERT INTO issues (title, body, working_dir, status, agent_type) "
                    f"VALUES ('[自己反省] #{issue_id} の差し戻し分析', '{_escape(reflection_body)}', "
                    f"'{_escape(working_dir)}', 'pending', 'reflection')"
                )
                _execute_sql(reflection_sql)

    return json.dumps(resp, ensure_ascii=False)


@mcp.tool()
def post_comment(issue_id: int, body: str) -> str:
    if not body:
        return json.dumps({"error": "body is required"}, ensure_ascii=False)

    assigned_err = _check_assigned(issue_id)
    if assigned_err:
        return json.dumps({"error": assigned_err}, ensure_ascii=False)

    status, status_err = _get_status(issue_id)
    if status_err:
        return json.dumps({"error": status_err}, ensure_ascii=False)
    if status == "review" and _has_reject_keyword(body):
        return json.dumps({
            "error": "review 状態で差し戻しキーワードを含むコメントは投稿不可。reject_issue ツールを使用してください"
        }, ensure_ascii=False)

    for dc in DANGEROUS_CHARS:
        if dc in body:
            return json.dumps({"error": f"Character '{dc}' is not allowed in body"}, ensure_ascii=False)
    for pattern in DANGEROUS_PATTERNS:
        if pattern in body:
            return json.dumps({"error": f"Dangerous pattern '{pattern}' is not allowed in body"}, ensure_ascii=False)

    result = _execute_sql(
        f"INSERT INTO issue_comments (issue_id, body) VALUES ({int(issue_id)}, '{_escape(body)}')"
    )
    if not result.get("success"):
        return json.dumps(result, ensure_ascii=False)

    return json.dumps({
        "success": True,
        "comment_id": result.get("lastId"),
        "message": "コメントを投稿しました",
    }, ensure_ascii=False)


@mcp.tool()
def activate_issue(issue_id: int) -> str:
    status, err = _get_status(issue_id)
    if err:
        return json.dumps({"error": err}, ensure_ascii=False)
    if status != "backlog":
        return json.dumps({"error": f"Issue #{issue_id} is not in backlog (current: {status})"}, ensure_ascii=False)

    result = _execute_sql(
        f"UPDATE issues SET status = 'pending', "
        f"locked_until = strftime('%s','now') + {LOCK_DURATION_SECONDS} "
        f"WHERE id = {int(issue_id)} AND status = 'backlog'"
    )
    if not result.get("success"):
        return json.dumps(result, ensure_ascii=False)

    return json.dumps({
        "success": True,
        "message": f"#{issue_id} を pending にしました",
        "next_action": f"#{issue_id} のポーリングを開始してください",
    }, ensure_ascii=False)


@mcp.tool()
def force_update_status(issue_id: int, status: str) -> str:
    if status not in VALID_STATUSES:
        return json.dumps({"error": f"Invalid status: {status}. Valid: {', '.join(sorted(VALID_STATUSES))}"}, ensure_ascii=False)

    if status == "pending":
        result = _execute_sql(
            f"UPDATE issues SET status = 'pending', "
            f"locked_until = strftime('%s','now') + {LOCK_DURATION_SECONDS} "
            f"WHERE id = {int(issue_id)}"
        )
    else:
        result = _execute_sql(
            f"UPDATE issues SET status = '{_escape(status)}' WHERE id = {int(issue_id)}"
        )
    if not result.get("success"):
        return json.dumps(result, ensure_ascii=False)

    return json.dumps({
        "success": True,
        "message": f"#{issue_id} のステータスを {status} に強制変更しました（管理者操作）",
    }, ensure_ascii=False)


@mcp.tool()
def create_reflection(issue_id: int, reason: str) -> str:
    if not reason:
        return json.dumps({"error": "reason is required"}, ensure_ascii=False)

    issue_info = _execute_sql(
        f"SELECT agent_type, working_dir FROM issues WHERE id = {int(issue_id)}"
    )
    if not issue_info.get("success") or not issue_info.get("data"):
        return json.dumps({"error": f"Issue #{issue_id} not found"}, ensure_ascii=False)

    agent_type = issue_info["data"][0].get("agent_type", "")
    if agent_type == "reflection":
        return json.dumps(
            {"error": f"Issue #{issue_id} is a reflection issue. Cannot create reflection from reflection"},
            ensure_ascii=False,
        )

    working_dir = issue_info["data"][0].get("working_dir", "")
    existing_ref = _find_existing_reflection(int(issue_id))
    if existing_ref is not None:
        _append_reflection_comment(existing_ref, int(issue_id), "manual", f"改善理由: {reason}")
        return json.dumps({
            "success": True,
            "reflection_issue_id": existing_ref,
            "appended": True,
            "message": f"既存 reflection #{existing_ref} に追記しました",
        }, ensure_ascii=False)

    reflection_body = (
        f"元イシュー: #{issue_id}\n"
        f"トリガー種別: manual\n"
        f"改善理由: {_escape(reason)}\n"
        f"作業ディレクトリ: {working_dir}"
    )
    reflection_sql = (
        f"INSERT INTO issues (title, body, working_dir, status, agent_type) "
        f"VALUES ('[自己反省] #{issue_id} の改善分析', '{_escape(reflection_body)}', "
        f"'{_escape(working_dir)}', 'pending', 'reflection')"
    )
    result = _execute_sql(reflection_sql)
    if not result.get("success"):
        return json.dumps(result, ensure_ascii=False)

    return json.dumps({
        "success": True,
        "reflection_issue_id": result.get("lastId"),
        "message": f"#{issue_id} の reflection イシューを作成しました",
    }, ensure_ascii=False)


@mcp.tool()
def execute_sql(sql: str) -> str:
    if not sql:
        return json.dumps({"error": "sql is required"}, ensure_ascii=False)

    validation_err = _validate_sql_literals(sql)
    if validation_err:
        return json.dumps({"error": validation_err}, ensure_ascii=False)

    result = _execute_sql(sql)
    return json.dumps(result, ensure_ascii=False)


if __name__ == "__main__":
    mcp.run()
