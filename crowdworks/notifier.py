from datetime import datetime

from db import get_connection, init_db


def fetch_pending():
    conn = get_connection()
    try:
        cur = conn.execute(
            "SELECT id, title, url, score, decision, budget "
            "FROM cw_jobs WHERE score >= 0.6 AND notified_at IS NULL"
        )
        return cur.fetchall()
    finally:
        conn.close()


def mark_notified(ids):
    if not ids:
        return
    now = datetime.now().isoformat(timespec="seconds")
    conn = get_connection()
    try:
        conn.executemany(
            "UPDATE cw_jobs SET notified_at = ? WHERE id = ?",
            [(now, i) for i in ids],
        )
        conn.commit()
    finally:
        conn.close()


def notify(rows):
    for row in rows:
        _id, title, url, score, decision, budget = row
        print(f"title: {title}")
        print(f"url: {url}")
        print(f"score: {score}")
        print(f"decision: {decision}")
        print(f"budget: {budget}")
        print("-" * 40)


def main():
    init_db()
    rows = fetch_pending()
    notify(rows)
    mark_notified([r[0] for r in rows])
    print(f"notified: {len(rows)}")


if __name__ == "__main__":
    main()
