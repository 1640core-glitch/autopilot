import html as _html
import sqlite3
import sys
from datetime import datetime
from pathlib import Path

from fastapi import APIRouter, Form, HTTPException
from fastapi.responses import HTMLResponse

router = APIRouter(prefix="/proposals")

BASE_DIR = Path(__file__).resolve().parent.parent.parent
DB_PATH = BASE_DIR / "cw.db"
_PKG_PARENT = BASE_DIR.parent

if str(BASE_DIR) not in sys.path:
    sys.path.insert(0, str(BASE_DIR))
if str(_PKG_PARENT) not in sys.path:
    sys.path.insert(0, str(_PKG_PARENT))


def _conn() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn


def _ensure_table(conn: sqlite3.Connection) -> None:
    conn.execute(
        "CREATE TABLE IF NOT EXISTS cw_proposals ("
        "job_id INTEGER, status TEXT, drafted_at TEXT, applied_at TEXT)"
    )
    conn.commit()


def _design_path(job_id: str) -> Path:
    return BASE_DIR / f"design_{job_id}.md"


def _fetch_job(job_id: str):
    conn = _conn()
    try:
        _ensure_table(conn)
        row = conn.execute(
            "SELECT job_id, title, description FROM cw_jobs WHERE job_id = ?",
            (job_id,),
        ).fetchone()
    finally:
        conn.close()
    return row


def _upsert_status(job_id: str, status: str) -> None:
    conn = _conn()
    try:
        _ensure_table(conn)
        now = datetime.utcnow().isoformat(timespec="seconds")
        existing = conn.execute(
            "SELECT job_id FROM cw_proposals WHERE job_id = ?", (job_id,)
        ).fetchone()
        if existing:
            if status == "draft":
                conn.execute(
                    "UPDATE cw_proposals SET status = ?, drafted_at = ? WHERE job_id = ?",
                    (status, now, job_id),
                )
            elif status == "applied":
                conn.execute(
                    "UPDATE cw_proposals SET status = ?, applied_at = ? WHERE job_id = ?",
                    (status, now, job_id),
                )
            else:
                conn.execute(
                    "UPDATE cw_proposals SET status = ? WHERE job_id = ?",
                    (status, job_id),
                )
        else:
            drafted = now if status == "draft" else None
            applied = now if status == "applied" else None
            conn.execute(
                "INSERT INTO cw_proposals (job_id, status, drafted_at, applied_at) "
                "VALUES (?, ?, ?, ?)",
                (job_id, status, drafted, applied),
            )
        conn.commit()
    finally:
        conn.close()


def _render_card(label: str, body: str, key: str) -> str:
    safe = _html.escape(body)
    return (
        f'<div class="proposal-card" data-key="{key}">'
        f'<h4>{_html.escape(label)}</h4>'
        f'<pre class="proposal-body" id="proposal-{key}">{safe}</pre>'
        f"<button type=\"button\" onclick=\"navigator.clipboard.writeText("
        f"document.getElementById('proposal-{key}').innerText)\">コピー</button>"
        f"</div>"
    )


@router.get("/{job_id}", response_class=HTMLResponse)
def get_proposals(job_id: str):
    from crowdworks.proposal import generate_proposals

    row = _fetch_job(job_id)
    if not row:
        raise HTTPException(status_code=404, detail="job not found")

    design = ""
    p = _design_path(job_id)
    if p.exists():
        design = p.read_text(encoding="utf-8")

    proposals = generate_proposals(row["title"] or "", row["description"] or "", design)
    _upsert_status(job_id, "draft")

    cards = "".join(
        [
            _render_card("短文", proposals.get("short", ""), "short"),
            _render_card("中文", proposals.get("medium", ""), "medium"),
            _render_card("詳細", proposals.get("detail", ""), "detail"),
        ]
    )
    return HTMLResponse(
        f'<div id="proposals-area" class="proposals-area">'
        f'<div class="preview-status">生成済み (draft)</div>'
        f'<div class="proposal-cards">{cards}</div></div>'
    )


@router.post("/{job_id}/status", response_class=HTMLResponse)
def post_status(job_id: str, status: str = Form(...)):
    if status not in ("draft", "applied", "contracted", "revision"):
        raise HTTPException(status_code=400, detail="invalid status")
    if not _fetch_job(job_id):
        raise HTTPException(status_code=404, detail="job not found")
    _upsert_status(job_id, status)
    return HTMLResponse(
        f'<div id="proposal-status" class="proposal-status">'
        f"現在のステータス: {_html.escape(status)}</div>"
    )
