"""CrowdWorks Web制作カテゴリ案件スカウト。

Playwright (chromium headless) で CrowdWorks 公開ページから案件一覧を取得し、
db.py の upsert_job 経由で cw_jobs テーブルに保存する。
"""
from __future__ import annotations

import re
from datetime import datetime, timezone
from urllib.parse import urljoin

from playwright.sync_api import sync_playwright

from db import init_db, upsert_job

BASE_URL = "https://crowdworks.jp"
LIST_URL = "https://crowdworks.jp/public/jobs/category/web_products"


def extract_job_id(url: str) -> str | None:
    m = re.search(r"/public/jobs/(\d+)", url)
    return m.group(1) if m else None


def parse_jobs(page) -> list[dict]:
    jobs: list[dict] = []
    # 案件カードのアンカー要素を収集
    anchors = page.query_selector_all("a[href*='/public/jobs/']")
    seen: set[str] = set()
    fetched_at = datetime.now(timezone.utc).isoformat()

    for a in anchors:
        href = a.get_attribute("href") or ""
        job_id = extract_job_id(href)
        if not job_id or job_id in seen:
            continue
        seen.add(job_id)

        url = urljoin(BASE_URL, href)
        title = (a.inner_text() or "").strip()
        if not title:
            continue

        # 親カード要素から description / budget / posted_at を取得
        card = a.evaluate_handle(
            "el => el.closest('li, article, .job_offer, .jobs_list_item') || el.parentElement"
        )
        card_text = ""
        try:
            card_text = card.evaluate("el => el ? el.innerText : ''") or ""
        except Exception:
            card_text = ""

        budget = None
        posted_at = None
        description = card_text.strip() if card_text else None

        m_budget = re.search(r"(固定報酬制|時間単価制)[^\n]*", card_text)
        if m_budget:
            budget = m_budget.group(0).strip()

        m_posted = re.search(
            r"(\d{4}年\d{1,2}月\d{1,2}日|\d+\s*(?:分|時間|日)前)", card_text
        )
        if m_posted:
            posted_at = m_posted.group(0).strip()

        jobs.append({
            "job_id": job_id,
            "title": title,
            "url": url,
            "description": description,
            "budget": budget,
            "posted_at": posted_at,
            "fetched_at": fetched_at,
        })

    return jobs


def fetch_jobs(list_url: str = LIST_URL, timeout_ms: int = 30000) -> list[dict]:
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True)
        context = browser.new_context()
        page = context.new_page()
        page.goto(list_url, timeout=timeout_ms, wait_until="domcontentloaded")
        try:
            page.wait_for_selector("a[href*='/public/jobs/']", timeout=timeout_ms)
        except Exception:
            pass
        jobs = parse_jobs(page)
        browser.close()
        return jobs


def save_jobs(jobs: list[dict]) -> tuple[int, int]:
    inserted = 0
    skipped = 0
    for job in jobs:
        if upsert_job(job):
            inserted += 1
        else:
            skipped += 1
    return inserted, skipped


def main() -> None:
    init_db()
    jobs = fetch_jobs()
    inserted, skipped = save_jobs(jobs)
    print(f"fetched={len(jobs)} inserted={inserted} skipped={skipped}")


if __name__ == "__main__":
    main()
