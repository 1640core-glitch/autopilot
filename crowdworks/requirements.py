"""Extract requirements from cw_jobs description and generate design.md."""
from __future__ import annotations

import json
import os
import re
import socket
import sys
import urllib.request
from pathlib import Path

from db import get_connection, init_db

MODEL = "claude-haiku-4-5"
OLLAMA_URL = "http://localhost:11434/api/chat"
OLLAMA_MODEL = "qwen2.5:7b"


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
        max_tokens=2048,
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

NON_WEB_KEYWORDS = [
    "動画編集", "動画制作", "YouTube編集", "SNS運用", "SNS投稿", "アンケート",
    "データ入力", "文字起こし", "テープ起こし", "ライティングのみ", "翻訳",
    "ナレーション", "音声", "イラスト作成のみ",
]

WEB_KEYWORDS = [
    "ホームページ", "Web", "ウェブ", "サイト", "LP", "ランディング",
    "コーポレート", "EC", "ショップ", "WordPress", "HTML", "CSS",
    "デザイン", "リニューアル", "制作",
]

FEATURE_KEYWORDS = {
    "問い合わせフォーム": ["問い合わせ", "フォーム", "contact"],
    "ブログ/お知らせ": ["ブログ", "お知らせ", "news", "blog"],
    "会社概要": ["会社概要", "企業情報", "about"],
    "サービス紹介": ["サービス", "事業内容"],
    "事例/実績": ["事例", "実績", "ポートフォリオ"],
    "採用情報": ["採用", "求人", "recruit"],
    "EC/カート": ["ec", "カート", "ショッピング", "決済"],
    "予約システム": ["予約"],
    "会員機能": ["会員", "ログイン", "マイページ"],
    "多言語対応": ["多言語", "英語対応", "english"],
    "レスポンシブ対応": ["レスポンシブ", "スマホ対応", "モバイル"],
    "CMS導入": ["wordpress", "cms", "更新"],
}


def _is_web_project(text: str) -> bool:
    t = text.lower()
    for ng in NON_WEB_KEYWORDS:
        if ng.lower() in t:
            return False
    return any(kw.lower() in t for kw in WEB_KEYWORDS)


def _rule_based_extract(description: str) -> dict:
    desc = description or ""
    lower = desc.lower()

    purpose = ""
    for line in desc.splitlines():
        s = line.strip()
        if len(s) >= 10:
            purpose = s[:120]
            break
    if not purpose:
        purpose = desc.strip()[:120] or "(目的不明)"

    pages = "5-10ページ想定"
    m = re.search(r"(\d+)\s*ページ", desc)
    if m:
        pages = f"{m.group(1)}ページ"

    features = []
    for label, kws in FEATURE_KEYWORDS.items():
        if any(k in lower for k in kws):
            features.append(label)
    if not features:
        features = ["トップページ", "会社概要", "サービス紹介", "問い合わせフォーム"]

    constraints = []
    if re.search(r"wordpress", lower):
        constraints.append("WordPress 利用")
    if "レスポンシブ" in desc or "スマホ" in desc:
        constraints.append("レスポンシブ必須")
    mb = re.search(r"(納期|希望納期)[^。\n]{0,30}", desc)
    if mb:
        constraints.append(mb.group(0))
    mp = re.search(r"(予算|報酬)[^。\n]{0,30}", desc)
    if mp:
        constraints.append(mp.group(0))

    unknowns = ["ブランドガイドラインの有無", "既存素材の有無", "公開予定日"]

    return {
        "purpose": purpose,
        "pages": pages,
        "features": features,
        "constraints": constraints,
        "unknowns": unknowns,
    }


def _ai_extract(description: str) -> dict:
    system = (
        "あなたはWeb制作の要件抽出アシスタントです。"
        "JSONのみ出力。コードブロック不要。"
    )
    user = (
        "以下のクラウドワークス案件説明から、Web制作要件を抽出してJSONで返してください。\n"
        "キー: purpose(string), pages(string), features(list[str]), "
        "constraints(list[str]), unknowns(list[str])\n\n案件:\n" + (description or "")
    )
    try:
        text = call_llm(system, user)
        m = re.search(r"\{.*\}", text, re.DOTALL)
        if not m:
            return _rule_based_extract(description)
        data = json.loads(m.group(0))
        for k in ("features", "constraints", "unknowns"):
            if not isinstance(data.get(k), list):
                data[k] = []
        for k in ("purpose", "pages"):
            data.setdefault(k, "")
        return data
    except Exception:
        return _rule_based_extract(description)


def extract_requirements(description: str) -> dict:
    """Extract requirements from a job description.

    Returns dict with keys: purpose, pages, features, constraints, unknowns.
    Uses call_llm (Anthropic → Ollama → exception); on failure falls back to rule-based.
    """
    return _ai_extract(description or "")


def _fetch_job(job_id) -> dict:
    init_db()
    conn = get_connection()
    try:
        cur = conn.execute(
            "SELECT id, job_id, title, url, description, budget FROM cw_jobs WHERE id=? OR job_id=?",
            (str(job_id), str(job_id)),
        )
        row = cur.fetchone()
        if not row:
            return {}
        return {
            "id": row[0],
            "job_id": row[1],
            "title": row[2] or "",
            "url": row[3] or "",
            "description": row[4] or "",
            "budget": row[5] or "",
        }
    finally:
        conn.close()


def _latest_job_id() -> str | None:
    init_db()
    conn = get_connection()
    try:
        cur = conn.execute("SELECT job_id FROM cw_jobs ORDER BY id DESC LIMIT 1")
        row = cur.fetchone()
        return row[0] if row else None
    finally:
        conn.close()


def _non_web_md(job: dict) -> str:
    return (
        f"# design.md (scope外)\n\n"
        f"案件「{job.get('title','')}」は Web 制作以外と判定しました。\n"
        f"対応スコープ外のため、ブランドコンセプト等のデザイン要件は出力しません。\n\n"
        f"- job_id: {job.get('job_id','')}\n"
        f"- url: {job.get('url','')}\n"
    )


def _design_md_rule_based(job: dict, req: dict) -> str:
    title = job.get("title", "")
    job_id = job.get("job_id", "")
    features = req.get("features") or []
    constraints = req.get("constraints") or []
    unknowns = req.get("unknowns") or []

    lines = [
        f"# design.md - {title}",
        "",
        f"- job_id: {job_id}",
        f"- url: {job.get('url','')}",
        "",
        "## 要件サマリ",
        f"- 目的: {req.get('purpose','')}",
        f"- 想定ページ数: {req.get('pages','')}",
        f"- 必須機能: {', '.join(features) if features else '(なし)'}",
        f"- 制約: {', '.join(constraints) if constraints else '(特になし)'}",
        f"- 不明点: {', '.join(unknowns) if unknowns else '(なし)'}",
        "",
        "## ブランドコンセプト",
        "信頼感・誠実さを軸に、訪問者が安心して問い合わせまで進める落ち着いたトーン。",
        "クリーンでモダン、ビジネスシーンに馴染む上質な印象を目指す。",
        "",
        "## カラーパレット",
        "- Primary: #1F4E79 (ディープブルー / 信頼)",
        "- Secondary: #2E86AB (アクセントブルー)",
        "- Accent: #F39C12 (CTA / アンバー)",
        "- Neutral Dark: #2C3E50",
        "- Neutral Light: #F5F7FA",
        "- Base: #FFFFFF",
        "",
        "## タイポグラフィ",
        "- 見出し: Noto Sans JP Bold / 32-48px",
        "- 本文: Noto Sans JP Regular / 16px / line-height 1.75",
        "- 英字: Inter (見出し), system-ui (本文)",
        "- 数字強調: Inter SemiBold",
        "",
        "## コンポーネント一覧",
        "- Header (ロゴ + グローバルナビ + CTA)",
        "- Hero (キャッチコピー / サブコピー / CTA / ビジュアル)",
        "- Section Title (見出し + 補助テキスト)",
        "- Card (3カラム / アイコン + 見出し + 本文)",
        "- Feature List (アイコン + 説明)",
        "- CTA Banner (背景色 + ボタン)",
        "- Form (問い合わせ: 名前 / 会社 / メール / 内容)",
        "- Footer (リンク + コピーライト + SNS)",
        "",
        "## 余白・レイアウト方針",
        "- グリッド: 12カラム / max-width 1200px / gutter 24px",
        "- セクション縦余白: PC 96px / SP 64px",
        "- コンポーネント間: 24-32px (8px グリッド)",
        "- ブレイクポイント: 1024 / 768 / 480",
        "- レスポンシブ: モバイルファースト、PC で 2-3 カラム展開",
        "",
        "## ページ構成案",
    ]
    for f in features:
        lines.append(f"- {f}")
    lines.append("")
    return "\n".join(lines)


def _design_md_ai(job: dict, req: dict) -> str | None:
    system = (
        "あなたはWeb制作のデザインディレクターです。Markdownのみ出力してください。"
    )
    user = (
        "以下の Web 制作案件と抽出済み要件から design.md を生成してください。\n"
        "必須セクション: ブランドコンセプト / カラーパレット / タイポグラフィ / "
        "コンポーネント一覧 / 余白・レイアウト方針。\n\n"
        f"案件タイトル: {job.get('title','')}\n"
        f"説明: {job.get('description','')}\n\n"
        f"要件: {json.dumps(req, ensure_ascii=False)}\n"
    )
    try:
        text = call_llm(system, user)
        required = ["ブランドコンセプト", "カラーパレット", "タイポグラフィ",
                    "コンポーネント", "余白"]
        if not all(k in text for k in required):
            return None
        return text
    except Exception:
        return None


def generate_design_md(job_id, output_path: str) -> str:
    """Load job from cw_jobs and write design.md to output_path. Returns content."""
    job = _fetch_job(job_id)
    if not job:
        content = f"# design.md\n\njob_id={job_id} が cw_jobs に見つかりませんでした。\n"
        Path(output_path).write_text(content, encoding="utf-8")
        return content

    description = job.get("description", "")
    if not _is_web_project((job.get("title","") + "\n" + description)):
        content = _non_web_md(job)
        Path(output_path).write_text(content, encoding="utf-8")
        return content

    req = extract_requirements(description)
    content = _design_md_ai(job, req)
    if not content:
        content = _design_md_rule_based(job, req)

    Path(output_path).write_text(content, encoding="utf-8")
    return content


def main():
    argv = sys.argv[1:]
    if argv:
        job_id = argv[0]
    else:
        job_id = _latest_job_id()
        if not job_id:
            print("cw_jobs に案件がありません", file=sys.stderr)
            sys.exit(1)
    output = f"./design_{job_id}.md"
    generate_design_md(job_id, output)
    print(f"wrote {output}")


if __name__ == "__main__":
    main()
