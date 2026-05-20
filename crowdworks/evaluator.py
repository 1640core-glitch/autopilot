import json
import os
import re
import socket
import sys
import urllib.request

from db import get_connection, init_db

MODEL = "claude-haiku-4-5"
OLLAMA_URL = "http://localhost:11434/api/chat"
OLLAMA_MODEL = "qwen2.5:7b"

SYSTEM_PROMPT = """あなたはクラウドワークスの案件評価アシスタントです。
案件のタイトルと説明から、受注すべきか判定してください。

受注OK (accept):
- 静的Webサイト制作（HTML / CSS / JavaScript）
- LP（ランディングページ）制作・コーディング
- コーポレートサイト制作（CMSなし）
- 既存サイトのHTML/CSS改修
- Webデザイン + コーディング両方を担当する募集

受注NG (reject):
- WordPress / Shopify / ECサイト構築
- デザインのみ（コーディングなし）
- SNS投稿画像・バナー画像のみの制作
- Instagram / Twitter / TikTok投稿用素材制作
- 動画編集・ショート動画制作
- YouTubeサムネイル制作
- アンケート回答・モニター・視聴系
- ライティング・記事執筆のみ
- イラスト・キャラクターデザインのみ
- ロゴ単体の制作（LPコーディング不要の場合）
- スクール受講・教材視聴系

review（要判断）:
- 改修案件で具体仕様不明確
- LPデザインのみでHTML/CSSコーディング言及なし
- デザイナー募集だがコーディング含むか曖昧

出力は厳密に以下のJSON形式のみ:
{"score": 0.0-1.0の数値, "decision": "accept" or "reject" or "review", "reason": "短い理由"}
score は受注したい度合い (1.0=最高, 0.0=最低)。"""


def _ollama_reachable(timeout: float = 1.0) -> bool:
    try:
        with socket.create_connection(("localhost", 11434), timeout=timeout):
            return True
    except OSError:
        return False


def _call_anthropic(system: str, user: str) -> str:
    from anthropic import Anthropic

    client = Anthropic(api_key=os.environ["ANTHROPIC_API_KEY"])
    resp = client.messages.create(
        model=MODEL,
        max_tokens=512,
        system=system,
        messages=[{"role": "user", "content": user}],
    )
    return "".join(
        block.text for block in resp.content if getattr(block, "type", None) == "text"
    )


def _call_ollama(system: str, user: str) -> str:
    payload = {
        "model": OLLAMA_MODEL,
        "stream": False,
        "options": {"temperature": 0.2},
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
    }
    req = urllib.request.Request(
        OLLAMA_URL,
        data=json.dumps(payload).encode("utf-8"),
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=60) as resp:
        data = json.loads(resp.read().decode("utf-8"))
    return data["message"]["content"]


def call_llm(system: str, user: str) -> str:
    if os.environ.get("ANTHROPIC_API_KEY"):
        return _call_anthropic(system, user)
    if _ollama_reachable():
        return _call_ollama(system, user)
    raise RuntimeError("No LLM backend available (ANTHROPIC_API_KEY unset and Ollama unreachable)")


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


def evaluate_job(title: str, description: str) -> dict:
    user = f"タイトル: {title or ''}\n\n説明:\n{description or ''}"
    text = call_llm(SYSTEM_PROMPT, user)
    data = parse_response(text)
    score = float(data["score"])
    decision = str(data["decision"]).lower()
    if decision not in ("accept", "reject", "review"):
        decision = "review"
    score = max(0.0, min(1.0, score))
    return {"score": score, "decision": decision}


ACCEPT_KEYWORDS = ("LP", "コーポレート", "HTML", "CSS")
REJECT_KEYWORDS = (
    "WordPress",
    "EC",
    "動画",
    "SNS",
    "投稿画像",
    "アンケート",
    "モニター",
    "ライティング",
    "ロゴ単体",
    "スクール",
    "視聴",
)


def keyword_score(title: str, description: str) -> dict:
    text = f"{title or ''}\n{description or ''}"
    if any(k in text for k in ACCEPT_KEYWORDS):
        return {"score": 0.7, "decision": "accept"}
    if any(k in text for k in REJECT_KEYWORDS):
        return {"score": 0.2, "decision": "reject"}
    return {"score": 0.5, "decision": "review"}


def main():
    init_db()
    conn = get_connection()
    try:
        rows = fetch_unscored(conn)
        print(f"unscored: {len(rows)}")
        for job_pk, title, description in rows:
            try:
                result = evaluate_job(title, description)
            except Exception as e:
                print(f"id={job_pk} llm_error: {e} -> fallback keyword", file=sys.stderr)
                result = keyword_score(title, description)
            try:
                update_score(conn, job_pk, result["score"], result["decision"])
                print(f"id={job_pk} score={result['score']:.2f} decision={result['decision']}")
            except Exception as e:
                print(f"id={job_pk} update_error: {e}", file=sys.stderr)
    finally:
        conn.close()
    return 0


if __name__ == "__main__":
    sys.exit(main())
