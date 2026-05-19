import sqlite3
from pathlib import Path

DB_PATH = Path(__file__).resolve().parent / "cw.db"

SCHEMA = """
CREATE TABLE IF NOT EXISTS cw_jobs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    job_id TEXT UNIQUE NOT NULL,
    title TEXT,
    url TEXT,
    description TEXT,
    budget TEXT,
    posted_at TEXT,
    score REAL,
    decision TEXT,
    fetched_at TEXT,
    notified_at TEXT
)
"""


def get_connection():
    return sqlite3.connect(str(DB_PATH))


def init_db():
    conn = get_connection()
    try:
        conn.execute(SCHEMA)
        conn.commit()
    finally:
        conn.close()


def upsert_job(job: dict):
    columns = [
        "job_id", "title", "url", "description", "budget",
        "posted_at", "score", "decision", "fetched_at", "notified_at",
    ]
    values = [job.get(c) for c in columns]
    placeholders = ", ".join(["?"] * len(columns))
    col_list = ", ".join(columns)
    sql = f"INSERT OR IGNORE INTO cw_jobs ({col_list}) VALUES ({placeholders})"
    conn = get_connection()
    try:
        cur = conn.execute(sql, values)
        conn.commit()
        return cur.rowcount > 0
    finally:
        conn.close()
