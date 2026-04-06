import ast as _ast
import base64
import json
import os
import re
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


def _load_reject_keywords() -> list:
    path = Path(__file__).parent.parent / "mcp" / "issues_server.py"
    try:
        tree = _ast.parse(path.read_text(encoding="utf-8"))
        for node in _ast.walk(tree):
            if isinstance(node, _ast.Assign):
                for target in node.targets:
                    if isinstance(target, _ast.Name) and target.id == "REJECT_KEYWORDS":
                        return _ast.literal_eval(node.value)
    except Exception:
        pass
    return ["差し戻し", "reject", "差し戻す", "リジェクト", "rejected"]


REJECT_KEYWORDS = _load_reject_keywords()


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


def _duration_seconds(created_at: str, updated_at: str) -> int:
    try:
        fmt = "%Y-%m-%d %H:%M:%S"
        t1 = datetime.strptime(created_at[:19], fmt)
        t2 = datetime.strptime(updated_at[:19], fmt)
        return max(int((t2 - t1).total_seconds()), 0)
    except Exception:
        return 0


def _fetch_all_issues(root_issue_id: int) -> dict:
    all_issues: dict = {}
    queue: deque = deque([root_issue_id])
    visited: set = set()

    while queue:
        batch_ids = []
        while queue:
            cid = queue.popleft()
            if cid not in visited:
                visited.add(cid)
                batch_ids.append(cid)

        if not batch_ids:
            continue

        ids_str = ", ".join(str(i) for i in batch_ids)
        result = _sql(
            f"SELECT id, title, body, agent_type, status, created_at, updated_at, parent_id "
            f"FROM issues WHERE id IN ({ids_str})"
        )
        fetched_ids: set = set()
        if result.get("success") and result.get("data"):
            for issue in result["data"]:
                all_issues[issue["id"]] = issue
                fetched_ids.add(issue["id"])

        if fetched_ids:
            fetched_str = ", ".join(str(i) for i in fetched_ids)
            children_result = _sql(f"SELECT id FROM issues WHERE parent_id IN ({fetched_str})")
            if children_result.get("success") and children_result.get("data"):
                for child in children_result["data"]:
                    child_id = child["id"]
                    if child_id not in visited:
                        queue.append(child_id)

    return all_issues


def _fetch_comments(issue_id: int) -> list:
    result = _sql(
        f"SELECT id, body, created_at FROM issue_comments "
        f"WHERE issue_id = {int(issue_id)} ORDER BY id"
    )
    if result.get("success") and result.get("data"):
        return result["data"]
    return []


def _parse_pm_phase_comment(body: str) -> dict:
    extracted: dict = {}
    try:
        for line in body.splitlines():
            if line.startswith("PM_PHASE:"):
                extracted["phase_line"] = line.strip()
            m = re.search(r"次フェーズ[：:]\s*(.+)", line)
            if m:
                extracted["next_phase"] = m.group(1).strip()
            m = re.search(r"子イシュー[：:]\s*(.+)", line)
            if m:
                extracted["child_issues"] = m.group(1).strip()
            m = re.search(r"ゴール[：:]\s*(.+)", line)
            if m:
                extracted["goal"] = m.group(1).strip()
            m = re.search(r"進捗[：:]\s*(.+)", line)
            if m:
                extracted["progress"] = m.group(1).strip()
            m = re.search(r"残件[：:]\s*(.+)", line)
            if m:
                extracted["remaining"] = m.group(1).strip()
            m = re.search(r"状態[：:]\s*(.+)", line)
            if m:
                extracted["state"] = m.group(1).strip()
        pipeline_match = re.search(r"(パイプライン[^。\n]*)", body)
        if pipeline_match:
            extracted["pipeline_pattern"] = pipeline_match.group(1).strip()
    except Exception:
        extracted["raw"] = body
    return extracted


def _parse_work_report_comment(body: str) -> dict:
    extracted: dict = {}
    try:
        commit_match = re.search(r"コミット[：:]\s*([a-f0-9]{7,})", body)
        if commit_match:
            extracted["commit"] = commit_match.group(1)

        files: list = []
        in_files = False
        for line in body.splitlines():
            if re.match(r"変更ファイル[：:]", line):
                in_files = True
                continue
            if in_files:
                if line.startswith("- "):
                    files.append(re.sub(r"^- ", "", line).strip())
                elif line.strip() == "" or re.match(r"[^\s-]", line):
                    in_files = False
        extracted["files_changed"] = files

        summary_match = re.search(r"要約[：:]\s*(.+?)(?:\n\n|\Z)", body, re.DOTALL)
        if summary_match:
            extracted["summary"] = summary_match.group(1).strip()

    except Exception:
        extracted["raw"] = body
    return extracted


def _parse_pm_interpretation(root_issue: dict, comments: list) -> dict:
    strategy = ""
    decomposition_reason = ""

    for c in comments:
        body = c.get("body", "")
        if "PM_PHASE:" in body:
            parsed = _parse_pm_phase_comment(body)
            if parsed.get("pipeline_pattern"):
                strategy = parsed["pipeline_pattern"]
            if parsed.get("goal"):
                decomposition_reason = parsed["goal"]
            break

    return {
        "type": "pm_interpretation",
        "issue_id": root_issue["id"],
        "title": "PM解釈",
        "icon": "brain",
        "content": {
            "original_instruction": root_issue.get("body", ""),
            "strategy": strategy,
            "decomposition_reason": decomposition_reason,
        },
    }


def _parse_team_formation(child_issues: list) -> dict:
    agents_count: dict = {}
    tasks: list = []

    for issue in child_issues:
        agent_type = issue.get("agent_type", "")
        agents_count[agent_type] = agents_count.get(agent_type, 0) + 1
        body = issue.get("body", "") or ""
        tasks.append({
            "id": issue["id"],
            "title": issue.get("title", ""),
            "agent_type": agent_type,
            "body_summary": body[:100],
        })

    agents = [
        {
            "type": at,
            "display_name": AGENT_DISPLAY_NAMES.get(at, at),
            "count": cnt,
        }
        for at, cnt in sorted(agents_count.items())
    ]

    return {
        "type": "team_formation",
        "title": "チーム編成",
        "icon": "users",
        "content": {
            "agents": agents,
            "tasks": tasks,
        },
    }


def _parse_worker_execution(issue: dict, comments: list) -> dict:
    deliverable: dict = {}
    for c in comments:
        body = c.get("body", "")
        if "作業完了" in body and "コミット:" in body:
            parsed = _parse_work_report_comment(body)
            deliverable = {
                "commit": parsed.get("commit", ""),
                "files_changed": parsed.get("files_changed", []),
                "summary": parsed.get("summary", ""),
            }
            break
        if "作業完了" in body:
            parsed = _parse_work_report_comment(body)
            deliverable = {
                "commit": parsed.get("commit", ""),
                "files_changed": parsed.get("files_changed", []),
                "summary": parsed.get("summary", body[:200]),
            }

    body = issue.get("body", "") or ""
    duration = _duration_seconds(
        issue.get("created_at", ""),
        issue.get("updated_at", ""),
    )

    return {
        "type": "worker_execution",
        "issue_id": issue["id"],
        "title": f"タスク実行: {issue.get('title', '')}",
        "icon": "hammer",
        "agent_type": issue.get("agent_type", ""),
        "content": {
            "task_title": issue.get("title", ""),
            "task_body_summary": body[:100],
            "deliverable": deliverable,
            "duration_seconds": duration,
        },
    }


def _parse_review(issue: dict, comments: list) -> dict:
    result_status = "approved"
    comment_preview = ""

    for c in reversed(comments):
        body = c.get("body", "")
        if _has_reject(body):
            result_status = "rejected"
            comment_preview = body[:200]
            break
        if "承認" in body or "approve" in body.lower() or "lgtm" in body.lower():
            result_status = "approved"
            comment_preview = body[:200]
            break

    if not comment_preview and comments:
        comment_preview = comments[-1].get("body", "")[:200]

    return {
        "type": "review",
        "issue_id": issue["id"],
        "title": "レビュー",
        "icon": "check",
        "content": {
            "result": result_status,
            "comment_preview": comment_preview,
        },
    }


def _parse_rejection(issue: dict, reject_comment: dict, revision_body: str) -> dict:
    reason = reject_comment.get("body", "")[:300]
    reflection_match = re.search(r"振り返り|reflection|反省", revision_body, re.IGNORECASE)

    return {
        "type": "rejection",
        "issue_id": issue["id"],
        "title": "差し戻しと再実行",
        "icon": "rotate",
        "content": {
            "reason": reason,
            "revision_plan": revision_body[:200] if revision_body else "",
            "reflection_created": bool(reflection_match),
        },
    }


def _collect_final_deliverables(all_issues: dict, issue_comments: dict) -> list:
    deliverables = []
    for iid, issue in all_issues.items():
        if issue.get("agent_type") == "pm":
            continue
        comments = issue_comments.get(iid, [])
        for c in comments:
            body = c.get("body", "")
            if "作業完了" in body:
                parsed = _parse_work_report_comment(body)
                commit = parsed.get("commit", "")
                summary = parsed.get("summary", body[:100])
                if commit:
                    deliverables.append({
                        "issue_id": iid,
                        "commit": commit,
                        "summary": summary,
                    })
                break
    return deliverables


def parse_workflow_story(root_issue_id: int) -> dict:
    try:
        root_result = _sql(
            f"SELECT id, title, body, agent_type, status, created_at, updated_at, parent_id "
            f"FROM issues WHERE id = {int(root_issue_id)}"
        )
        if not root_result.get("success") or not root_result.get("data"):
            return {"error": f"Issue #{root_issue_id} not found"}

        root_issue = root_result["data"][0]

        all_issues = _fetch_all_issues(root_issue_id)

        issue_comments: dict = {}
        for iid in all_issues:
            issue_comments[iid] = _fetch_comments(iid)

        root_comments = issue_comments.get(root_issue_id, [])

        child_issues = [
            iss for iid, iss in sorted(all_issues.items())
            if str(iss.get("parent_id")) == str(root_issue_id) and iss.get("agent_type") != "pm"
        ]

        phases: list = []

        phases.append(_parse_pm_interpretation(root_issue, root_comments))

        if child_issues:
            phases.append(_parse_team_formation(child_issues))

        total_rejects = 0
        agents_involved: set = set()

        for issue in child_issues:
            iid = issue["id"]
            comments = issue_comments.get(iid, [])
            agents_involved.add(issue.get("agent_type", ""))

            reject_comments = [c for c in comments if _has_reject(c.get("body", ""))]
            total_rejects += len(reject_comments)

            phases.append(_parse_worker_execution(issue, comments))

            phases.append(_parse_review(issue, comments))

            for rc in reject_comments:
                body_after = issue.get("body", "") or ""
                phases.append(_parse_rejection(issue, rc, body_after))

        root_dur = _duration_seconds(
            root_issue.get("created_at", ""),
            root_issue.get("updated_at", ""),
        )
        hours = root_dur // 3600
        minutes = (root_dur % 3600) // 60
        total_duration_str = f"{hours}h{minutes}m" if hours > 0 else f"{minutes}m"

        reflections_path = Path(__file__).parent / "reflections.json"
        learnings_count = 0
        if reflections_path.exists():
            try:
                reflections_data = json.loads(reflections_path.read_text(encoding="utf-8"))
                issue_ids_in_tree = set(all_issues.keys())
                learnings_count = sum(
                    1 for e in reflections_data.get("entries", [])
                    if e.get("issue_id") in issue_ids_in_tree
                )
            except Exception:
                pass

        final_deliverables = _collect_final_deliverables(all_issues, issue_comments)

        phases.append({
            "type": "final_result",
            "title": "最終成果",
            "icon": "flag",
            "content": {
                "total_issues": len(all_issues),
                "total_duration": total_duration_str,
                "total_rejects": total_rejects,
                "agents_involved": len(agents_involved),
                "final_deliverables": final_deliverables,
                "learnings_accumulated": learnings_count,
            },
        })

        return _convert_to_frontend_format(phases, all_issues, issue_comments)

    except Exception as e:
        return {"error": f"#{root_issue_id}: {e}"}


def _convert_to_frontend_format(phases: list, all_issues: dict, issue_comments: dict) -> dict:
    """Convert internal phases list to WorkflowStoryData format expected by frontend."""
    pm_phase = next((p for p in phases if p["type"] == "pm_interpretation"), None)
    team_phase = next((p for p in phases if p["type"] == "team_formation"), None)
    final_phase = next((p for p in phases if p["type"] == "final_result"), None)

    # pm_interpretation
    pm_content = pm_phase["content"] if pm_phase else {}
    policies = []
    if pm_content.get("strategy"):
        policies.append(pm_content["strategy"])
    if pm_content.get("decomposition_reason"):
        policies.append(pm_content["decomposition_reason"])
    pm_interpretation = {
        "user_instruction": pm_content.get("original_instruction", ""),
        "policies": policies,
    }

    # team
    team_content = team_phase["content"] if team_phase else {}
    team_tasks = []
    for t in team_content.get("tasks", []):
        team_tasks.append({
            "id": int(t["id"]) if isinstance(t["id"], str) else t["id"],
            "title": t.get("title", ""),
            "body": t.get("body_summary", ""),
            "agent_type": t.get("agent_type", ""),
            "status": "closed",
            "duration_seconds": 0,
            "reject_count": 0,
        })
    team = {
        "total": len(team_tasks),
        "tasks": team_tasks,
    }

    # execution - group worker_execution phases
    exec_workers = []
    for p in phases:
        if p["type"] == "worker_execution":
            c = p.get("content", {})
            d = c.get("deliverable", {})
            exec_workers.append({
                "id": int(p["issue_id"]) if isinstance(p.get("issue_id"), str) else p.get("issue_id", 0),
                "title": c.get("task_title", ""),
                "body": c.get("task_body_summary", ""),
                "agent_type": p.get("agent_type", ""),
                "status": "closed",
                "duration_seconds": c.get("duration_seconds", 0),
                "reject_count": 0,
                "commits": [{"hash": d["commit"], "files": d.get("files_changed", []), "summary": d.get("summary", "")}] if d.get("commit") else [],
                "changed_files": d.get("files_changed", []),
                "summary": d.get("summary", ""),
            })
    execution = {"phases": [{"workers": exec_workers}]} if exec_workers else {"phases": []}

    # reviews
    reviews = []
    for p in phases:
        if p["type"] == "review":
            c = p.get("content", {})
            approved = c.get("result") == "approved"
            review_entry = {
                "task_id": int(p["issue_id"]) if isinstance(p.get("issue_id"), str) else p.get("issue_id", 0),
                "task_title": "",
                "approved": approved,
                "review_comment": c.get("comment_preview", ""),
            }
            if not approved:
                review_entry["reject_reason"] = c.get("comment_preview", "")
            reviews.append(review_entry)

    # outcome
    final_content = final_phase["content"] if final_phase else {}
    total_dur = final_content.get("total_duration", "0h")
    # Parse duration string to seconds
    dur_seconds = 0
    h_match = re.search(r"(\d+)h", str(total_dur))
    m_match = re.search(r"(\d+)m", str(total_dur))
    if h_match:
        dur_seconds += int(h_match.group(1)) * 3600
    if m_match:
        dur_seconds += int(m_match.group(1)) * 60

    commits = []
    for d in final_content.get("final_deliverables", []):
        commits.append({
            "hash": d.get("commit", ""),
            "issue_id": int(d["issue_id"]) if isinstance(d.get("issue_id"), str) else d.get("issue_id", 0),
            "summary": d.get("summary", ""),
        })

    outcome = {
        "metrics": {
            "total_tasks": final_content.get("total_issues", 0),
            "total_duration_seconds": dur_seconds,
            "total_rejects": final_content.get("total_rejects", 0),
            "reflections_count": final_content.get("learnings_accumulated", 0),
        },
        "commits": commits,
        "evaluation": "",
    }

    return {
        "pm_interpretation": pm_interpretation,
        "team": team,
        "execution": execution,
        "reviews": reviews,
        "outcome": outcome,
    }
