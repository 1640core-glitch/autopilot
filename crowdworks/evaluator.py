import json
import os
import re
import sys

from anthropic import Anthropic

from db import get_connection, init_db

MODEL = "claude-haiku-4-5"

SYSTEM_PROMPT = """あなたはクラウドワークスの案件評価アシスタントです。
案件のタイトルと説明から、受注すべきか判定してください。

受注OK (accept): LP制作、コーポレートサイト、HTML/CSS静的サイト
受注NG (reject): WordPress、EC、デザインのみ
改修案件: review (スコア中位帯)

出力は厳密に以下のJSON形式のみ:
{"score": 0.0-1.0の数値, "decision": "accept" or "reject" or "review", "reason": "短い理由"}
score は受注したい度合い (1.0=最高, 0.0=最低)。"""


def fetch_unscored(conn):
    cur = conn.execute(
        "SELECT id, title, description FROM cw_jobs WHERE score IS NULL"
    )
    return cur.fetchall()


def update_score(conn, job_pk: int, score: float, decision: str):
    conn.execute(
        "UPDATE cw_jobs SET score = ?, decision = ? WHERE id = ?",
        (score, decision, job_pk),
    )
    conn.commit()


def parse_response(text: str) -> dict:
    m = re.search(r"\{.*\}", text, re.DOTALL)
    if not m:
        raise ValueError(f"JSON not found in response: {text}")
    return json.loads(m.group(0))


def evaluate_job(client: Anthropic, title: str, description: str) -> dict:
    user = f"タイトル: {title or ''}\n\n説明:\n{description or ''}"
    resp = client.messages.create(
        model=MODEL,
        max_tokens=512,
        system=SYSTEM_PROMPT,
        messages=[{"role": "user", "content": user}],
    )
    text = "".join(
        block.text for block in resp.content if getattr(block, "type", None) == "text"
    )
    data = parse_response(text)
    score = float(data["score"])
    decision = str(data["decision"]).lower()
    if decision not in ("accept", "reject", "review"):
        decision = "review"
    score = max(0.0, min(1.0, score))
    return {"score": score, "decision": decision}


def main():
    api_key = os.environ.get("ANTHROPIC_API_KEY")
    if not api_key:
        print("ANTHROPIC_API_KEY is not set", file=sys.stderr)
        return 1

    init_db()
    client = Anthropic(api_key=api_key)
    conn = get_connection()
    try:
        rows = fetch_unscored(conn)
        print(f"unscored: {len(rows)}")
        for job_pk, title, description in rows:
            try:
                result = evaluate_job(client, title, description)
                update_score(conn, job_pk, result["score"], result["decision"])
                print(f"id={job_pk} score={result['score']:.2f} decision={result['decision']}")
            except Exception as e:
                print(f"id={job_pk} error: {e}", file=sys.stderr)
    finally:
        conn.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
