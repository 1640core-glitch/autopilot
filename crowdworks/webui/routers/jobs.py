import sqlite3
from pathlib import Path

from fastapi import APIRouter, HTTPException, Request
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


@router.get("/jobs/{job_id}", response_class=HTMLResponse)
def job_detail(job_id: str, request: Request):
    templates = request.app.state.templates
    conn = get_conn()
    try:
        row = conn.execute(
            "SELECT job_id, title, url, budget, posted_at, score, decision, description "
            "FROM cw_jobs WHERE job_id = ?",
            (job_id,),
        ).fetchone()
    finally:
        conn.close()

    if not row:
        raise HTTPException(status_code=404, detail="job not found")

    job = dict(row)

    base_dir = Path(__file__).resolve().parent.parent.parent
    design_path = base_dir / f"design_{job_id}.md"
    lp_index = base_dir / "output" / f"lp_{job_id}" / "index.html"

    design_html = ""
    if design_path.exists():
        import markdown as _md
        design_html = _md.markdown(
            design_path.read_text(encoding="utf-8"),
            extensions=["fenced_code", "tables"],
        )

    lp_exists = lp_index.exists()

    return templates.TemplateResponse(
        "job_detail.html",
        {
            "request": request,
            "job": job,
            "design_html": design_html,
            "design_exists": design_path.exists(),
            "lp_exists": lp_exists,
        },
    )
