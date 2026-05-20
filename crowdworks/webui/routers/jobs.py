import sqlite3
from pathlib import Path

from fastapi import APIRouter, Request
from fastapi.responses import HTMLResponse

router = APIRouter()

DB_PATH = Path(__file__).resolve().parent.parent.parent / "cw.db"


def get_conn() -> sqlite3.Connection:
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    return conn


@router.get("/", response_class=HTMLResponse)
def dashboard(request: Request):
    templates = request.app.state.templates
    conn = get_conn()
    try:
        summary_rows = conn.execute(
            "SELECT decision, COUNT(*) AS cnt FROM cw_jobs GROUP BY decision"
        ).fetchall()
        summary = {"accept": 0, "review": 0, "reject": 0}
        for row in summary_rows:
            key = row["decision"] or ""
            if key in summary:
                summary[key] = row["cnt"]

        top_rows = conn.execute(
            "SELECT title, score, budget, decision, url "
            "FROM cw_jobs WHERE decision = 'accept' "
            "ORDER BY score DESC LIMIT 10"
        ).fetchall()
        accepts = [dict(r) for r in top_rows]
    finally:
        conn.close()

    return templates.TemplateResponse(
        "dashboard.html",
        {"request": request, "summary": summary, "accepts": accepts},
    )
