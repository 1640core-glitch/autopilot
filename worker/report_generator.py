import base64
import json
import os
import urllib.parse
from collections import deque
from datetime import datetime
from pathlib import Path

import requests
from dotenv import load_dotenv

load_dotenv(Path(__file__).parent / ".env")

_API_URL = os.getenv("ISSUES_API_URL", "")
_API_USER = os.getenv("ISSUES_API_USER", "")
_API_PASS = os.getenv("ISSUES_API_PASS", "")

REJECT_KEYWORDS = ["差し戻し", "reject", "差し戻す", "リジェクト", "rejected"]


def _sql(sql: str) -> dict:
    credentials = base64.b64encode(f"{_API_USER}:{_API_PASS}".encode()).decode()
    response = requests.post(
        _API_URL,
        headers={
            "Authorization": f"Basic {credentials}",
            "Content-Type": "application/x-www-form-urlencoded",
        },
        data=f"sql={urllib.parse.quote(sql)}",
        timeout=30,
    )
    return response.json()


def _has_reject(body: str) -> bool:
    lower = body.lower()
    return any(kw in lower for kw in REJECT_KEYWORDS)


def _duration(created_at: str, updated_at: str) -> str:
    try:
        fmt = "%Y-%m-%d %H:%M:%S"
        t1 = datetime.strptime(created_at[:19], fmt)
        t2 = datetime.strptime(updated_at[:19], fmt)
        delta = t2 - t1
        total_seconds = int(delta.total_seconds())
        if total_seconds < 0:
            total_seconds = 0
        hours, rem = divmod(total_seconds, 3600)
        minutes, seconds = divmod(rem, 60)
        if hours > 0:
            return f"{hours}h{minutes}m"
        elif minutes > 0:
            return f"{minutes}m{seconds}s"
        else:
            return f"{seconds}s"
    except Exception:
        return "?"


def _build_tree_lines(issue_id: int, all_issues: dict, indent: int) -> list:
    lines = []
    if issue_id not in all_issues:
        return lines
    issue = all_issues[issue_id]
    dur = _duration(issue.get("created_at", ""), issue.get("updated_at", ""))
    prefix = "  " * indent
    lines.append(f"{prefix}{issue_id} [{issue.get('agent_type', '')}] {issue.get('title', '')} ({dur})")
    children = sorted(iid for iid, iss in all_issues.items() if iss.get("parent_id") == issue_id)
    for child_id in children:
        lines.extend(_build_tree_lines(child_id, all_issues, indent + 1))
    return lines


def generate_process_report(root_issue_id: int) -> str:
    try:
        root_result = _sql(
            f"SELECT id, title, agent_type, status, created_at, updated_at, parent_id "
            f"FROM issues WHERE id = {int(root_issue_id)}"
        )
        if not root_result.get("success") or not root_result.get("data"):
            return f"[PROCESS REPORT ERROR] Issue #{root_issue_id} not found"

        root = root_result["data"][0]

        all_issues: dict = {}
        queue: deque = deque([root_issue_id])
        visited: set = set()

        while queue:
            current_id = queue.popleft()
            if current_id in visited:
                continue
            visited.add(current_id)

            issue_result = _sql(
                f"SELECT id, title, agent_type, status, created_at, updated_at, parent_id "
                f"FROM issues WHERE id = {int(current_id)}"
            )
            if issue_result.get("success") and issue_result.get("data"):
                all_issues[current_id] = issue_result["data"][0]

            children_result = _sql(f"SELECT id FROM issues WHERE parent_id = {int(current_id)}")
            if children_result.get("success") and children_result.get("data"):
                for child in children_result["data"]:
                    child_id = child["id"]
                    if child_id not in visited:
                        queue.append(child_id)

        issue_reject_counts: dict = {}
        issue_last_comment: dict = {}

        for issue_id in all_issues:
            comments_result = _sql(
                f"SELECT body, created_at FROM issue_comments "
                f"WHERE issue_id = {int(issue_id)} ORDER BY id"
            )
            comments = []
            if comments_result.get("success") and comments_result.get("data"):
                comments = comments_result["data"]
            issue_reject_counts[issue_id] = sum(1 for c in comments if _has_reject(c.get("body", "")))
            issue_last_comment[issue_id] = comments[-1].get("body", "") if comments else ""

        reflections_path = Path(__file__).parent / "reflections.json"
        applied_count = 0
        if reflections_path.exists():
            with open(reflections_path, "r", encoding="utf-8") as f:
                reflections_data = json.load(f)
            entries = reflections_data.get("entries", [])
            issue_ids_in_tree = set(all_issues.keys())
            applied_count = sum(1 for e in entries if e.get("issue_id") in issue_ids_in_tree)

        tree_lines = _build_tree_lines(root_issue_id, all_issues, 0)

        total_rejects = sum(issue_reject_counts.values())
        reject_issue_ids = sorted(iid for iid, cnt in issue_reject_counts.items() if cnt > 0)
        reject_ids_str = ", ".join(f"#{iid}" for iid in reject_issue_ids) if reject_issue_ids else "なし"

        phase_rows = []
        for idx, (iid, issue) in enumerate(sorted(all_issues.items()), 1):
            dur = _duration(issue.get("created_at", ""), issue.get("updated_at", ""))
            reject_cnt = issue_reject_counts.get(iid, 0)
            last_comment = issue_last_comment.get(iid, "")
            preview = last_comment[:100] if last_comment else ""
            phase_rows.append(f"| {idx} | {issue.get('agent_type', '')} | {dur} | {reject_cnt} | {preview} |")

        root_created = root.get("created_at", "")
        root_updated = root.get("updated_at", "")
        total_duration = _duration(root_created, root_updated)

        report_lines = [
            f"[PROCESS REPORT] #{root_issue_id} {root.get('title', '')}",
            "",
            "## 実行フロー",
        ]
        report_lines.extend(tree_lines)
        report_lines += [
            "",
            "## フェーズサマリ",
            "| # | agent_type | 所要時間 | reject回数 | 最終コメント冒頭100字 |",
            "|---|---|---|---|---|",
        ]
        report_lines.extend(phase_rows)
        report_lines += [
            "",
            "## 反復記録",
            f"- reject発生: {total_rejects}件（対象イシュー: {reject_ids_str}）",
            "",
            "## 学習記録",
            f"- 適用済み知見: {applied_count}件（reflections.jsonより）",
            "",
            "## 総所要時間",
            f"{root_created} ~ {root_updated}（{total_duration}）",
        ]

        return "\n".join(report_lines)

    except Exception as e:
        return f"[PROCESS REPORT ERROR] #{root_issue_id}: {e}"
