from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

from webui.routers import actions, jobs, proposals

BASE_DIR = Path(__file__).resolve().parent

app = FastAPI(title="CrowdWorks Dashboard")
app.mount("/static", StaticFiles(directory=str(BASE_DIR / "static")), name="static")

templates = Jinja2Templates(directory=str(BASE_DIR / "templates"))
app.state.templates = templates

app.include_router(jobs.router)
app.include_router(actions.router)
app.include_router(proposals.router)
