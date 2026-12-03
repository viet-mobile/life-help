#!/usr/bin/env python3
"""
build_master_templates.py
Generates the 336-item master Korean living-guide template bank:
  public/daily-tips/templates/ko_336.json
Uses neutral placeholder syntax ({name}, {city}, {currency}, etc.) so substituting
country variables works cleanly across all 88 languages without grammatical concord errors.
"""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
from author_country_life_366_local import FOCUS_AREAS, TOPICS_BY_CAT

OUT_DIR = ROOT / "public" / "daily-tips" / "templates"

NEUTRAL_VARS = {
    "name_ko": "{name}",
    "city": "{city}",
    "currency": "{currency}",
    "emergency": "{emergency}",
    "portal": "{portal}",
    "gov": "{gov}",
    "tax_id": "{tax_id}",
    "tax_org": "{tax_org}",
    "health": "{health}",
    "transit": "{transit}",
    "telecom": "{telecom}",
    "pay": "{pay}",
}


def build_336_templates() -> list[dict]:
    items: list[dict] = []
    cats = list(TOPICS_BY_CAT.keys())
    idx = 0
    for round_no in range(7):  # 7 * 8 * 6 = 336 templates (+ 30 unique per country = 366)
        focus_label, focus_desc = FOCUS_AREAS[round_no]
        for cat in cats:
            for base_title, base_sum, base_prin, base_ex, base_act in TOPICS_BY_CAT[cat]:
                idx += 1
                fmt = lambda s: s.format(**NEUTRAL_VARS)
                sub_title = f"[{{name}} · {focus_label}] {base_title}" if round_no > 0 else f"[{{name}}] {base_title}"
                items.append({
                    "id": f"tpl-{idx:03d}",
                    "category": cat,
                    "title": sub_title,
                    "summary": f"({focus_desc}) {fmt(base_sum)}",
                    "principle": fmt(base_prin),
                    "example": f"[{{city}}] {fmt(base_ex)}",
                    "actionItem": fmt(base_act),
                })
    assert len(items) == 336, f"Expected 336 templates, got {len(items)}"
    return items


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    items = build_336_templates()
    out_file = OUT_DIR / "ko_336.json"
    out_file.write_text(json.dumps(items, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Generated {len(items)} master templates -> {out_file}")


if __name__ == "__main__":
    main()
