import os
import re

from evaluator import call_llm


SYSTEM_PROMPT = """あなたはクラウドワークスの提案文作成アシスタントです。
案件のタイトル・説明・設計メモを踏まえ、クライアントへの提案文を3パターン作成してください。

各パターンの方針:
- short: 100〜150字程度の短文。要点のみ。
- medium: 250〜350字程度の中文。実績一言と進め方を含める。
- detail: 500〜700字程度の詳細。経歴・進め方・納期感・質問を含める。

出力は厳密に以下のJSON形式のみ:
{"short": "...", "medium": "...", "detail": "..."}
"""


def _parse_json(text: str) -> dict:
    m = re.search(r"\{.*\}", text, re.DOTALL)
    if not m:
        raise ValueError(f"JSON not found: {text}")
    import json
    return json.loads(m.group(0))


def _fallback(title: str, description: str, design_md: str) -> dict:
    title = (title or "").strip()
    desc_head = (description or "").strip().splitlines()[:2]
    desc_head_text = " / ".join(desc_head)[:120]
    short = (
        f"はじめまして。「{title}」を拝見しご提案いたします。"
        f"HTML/CSS/JSによる静的サイト・LP制作の実績がございます。"
        f"ご要望に沿った形で対応可能です。よろしくお願いいたします。"
    )
    medium = (
        f"はじめまして。「{title}」の募集を拝見いたしました。\n"
        f"これまで複数のLP・コーポレートサイトのコーディングを担当してまいりました。\n"
        f"概要: {desc_head_text}\n"
        f"進め方はワイヤー確認 → デザイン確認 → 実装 → 検収を想定しております。"
        f"詳細をご相談させてください。"
    )
    detail_lines = [
        f"はじめまして。「{title}」の募集を拝見し、ぜひお力になりたくご提案いたします。",
        "",
        "【実績】",
        "- LP / コーポレートサイトのHTML/CSS/JSコーディング多数",
        "- レスポンシブ対応・アクセシビリティ配慮",
        "",
        "【進め方】",
        "1. 要件・ワイヤー確認",
        "2. デザインデータ確認 (Figma等)",
        "3. 実装 (HTML/CSS/JS)",
        "4. 確認・修正対応・納品",
        "",
        "【納期】ご相談に応じて調整可能です。",
        "",
        "【ご確認したい点】",
        "- 対応範囲 (デザインの有無)",
        "- ブラウザ対応範囲",
        "- 想定スケジュール",
    ]
    if design_md:
        detail_lines += ["", "【設計メモより】", design_md.strip().splitlines()[0][:80]]
    return {"short": short, "medium": medium, "detail": "\n".join(detail_lines)}


def generate_proposals(title: str, description: str, design_md: str = "") -> dict:
    user = (
        f"タイトル: {title or ''}\n\n"
        f"説明:\n{description or ''}\n\n"
        f"設計メモ:\n{design_md or '(なし)'}"
    )
    try:
        text = call_llm(SYSTEM_PROMPT, user)
        data = _parse_json(text)
        return {
            "short": str(data.get("short", "")).strip(),
            "medium": str(data.get("medium", "")).strip(),
            "detail": str(data.get("detail", "")).strip(),
        }
    except Exception:
        return _fallback(title, description, design_md)
