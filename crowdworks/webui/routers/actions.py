import sys
from pathlib import Path

import markdown as _md
from fastapi import APIRouter, HTTPException
from fastapi.responses import FileResponse, HTMLResponse

router = APIRouter(prefix="/actions")

BASE_DIR = Path(__file__).resolve().parent.parent.parent
_PKG_PARENT = BASE_DIR.parent

if str(_PKG_PARENT) not in sys.path:
    sys.path.insert(0, str(_PKG_PARENT))


def _design_path(job_id: str) -> Path:
    return BASE_DIR / f"design_{job_id}.md"


def _lp_dir(job_id: str) -> Path:
    return BASE_DIR / "output" / f"lp_{job_id}"


@router.post("/design/{job_id}", response_class=HTMLResponse)
def generate_design(job_id: str):
    from crowdworks.requirements import generate_design_md

    out = _design_path(job_id)
    content = generate_design_md(job_id, str(out))
    html = _md.markdown(content, extensions=["fenced_code", "tables"])
    return HTMLResponse(
        f'<div id="design-preview" class="design-preview">'
        f'<div class="preview-status">生成済み</div>'
        f'<article class="markdown-body">{html}</article></div>'
    )


@router.post("/lp/{job_id}", response_class=HTMLResponse)
def generate_lp(job_id: str):
    design = _design_path(job_id)
    lp_index = _lp_dir(job_id) / "index.html"
    if lp_index.exists():
        status = "生成済み"
        iframe = f'<iframe class="lp-iframe" src="/actions/lp-file/{job_id}/index.html"></iframe>'
    elif design.exists():
        status = "design.md あり（LP は後続実装）"
        iframe = '<p class="empty">LP は未生成です。</p>'
    else:
        status = "未生成（先に design.md を生成してください）"
        iframe = '<p class="empty">LP は未生成です。</p>'
    return HTMLResponse(
        f'<div id="lp-preview" class="lp-preview">'
        f'<div class="preview-status">{status}</div>{iframe}</div>'
    )


@router.get("/lp-file/{job_id}/{filename:path}")
def serve_lp_file(job_id: str, filename: str):
    target = (_lp_dir(job_id) / filename).resolve()
    base = _lp_dir(job_id).resolve()
    try:
        target.relative_to(base)
    except ValueError:
        raise HTTPException(status_code=404)
    if not target.exists() or not target.is_file():
        raise HTTPException(status_code=404)
    return FileResponse(str(target))
