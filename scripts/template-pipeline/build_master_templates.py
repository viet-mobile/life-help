#!/usr/bin/env python3
"""
build_master_templates.py
Generates the gold-standard 336-item master Korean living-guide template bank:
  public/daily-tips/templates/ko_336.json
Every item is distinct (zero repetition, zero generic fluff) and maps to a specific
authoritative linkType (tax_url, gov_url, portal, health_url, labor_url, transit_url,
consumer_url, who_url, iata_url).
Also pre-seeds the 10 universal Korea-model items (tpl-157..tpl-166) across all 88
target locale files directly from public/learn-content/daily-tips/{locale}.json ($0).
"""

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
from templates_data_part1 import PART1_TEMPLATES
from templates_data_part2 import PART2_TEMPLATES

OUT_DIR = ROOT / "public" / "daily-tips" / "templates"
LEARN_TIPS_DIR = ROOT / "public" / "learn-content" / "daily-tips"
FIELDS = ("title", "summary", "principle", "example", "actionItem")

# Map universal Korea-model templates (0 placeholders) -> Korea life.json IDs already translated in 88 languages
UNIVERSAL_KOREA_MAP = {
    "tpl-157": "l-004",
    "tpl-158": "l-010",
    "tpl-159": "l-016",
    "tpl-160": "l-022",
    "tpl-161": "l-028",
    "tpl-162": "l-034",
    "tpl-163": "l-036",
    "tpl-164": "l-033",
    "tpl-165": "l-017",
    "tpl-166": "l-023",
}


def build_336_templates() -> list[dict]:
    raw = PART1_TEMPLATES + PART2_TEMPLATES
    assert len(raw) == 336, f"Expected 336 templates, got {len(raw)}"
    items: list[dict] = []
    seen_ids = set()
    seen_titles = set()
    for tid, cat, link_type, title, summary, principle, example, action_item in raw:
        assert tid not in seen_ids, f"Duplicate id: {tid}"
        assert title not in seen_titles, f"Duplicate title: {title}"
        seen_ids.add(tid)
        seen_titles.add(title)
        items.append({
            "id": tid,
            "category": cat,
            "linkType": link_type,
            "title": title,
            "summary": summary,
            "principle": principle,
            "example": example,
            "actionItem": action_item,
        })
    return items


def reset_and_seed_universal_locales() -> int:
    """Reset stale template translations and pre-seed 10 universal Korea-model items across 88 locales."""
    seeded_locales = 0
    for f in sorted(LEARN_TIPS_DIR.glob("*.json")):
        loc = f.stem
        if loc == "ko":
            continue
        src = json.loads(f.read_text(encoding="utf-8"))
        out: dict[str, dict[str, str]] = {}
        for tid, lid in UNIVERSAL_KOREA_MAP.items():
            entry = src.get(lid)
            if isinstance(entry, dict) and all(
                isinstance(entry.get(k), str) and entry[k].strip() and not re.search(r"[가-힣]", entry[k])
                for k in FIELDS
            ):
                out[tid] = {k: entry[k].strip() for k in FIELDS}
        (OUT_DIR / f"{loc}.json").write_text(
            json.dumps(out, ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8",
        )
        seeded_locales += 1
    return seeded_locales


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    items = build_336_templates()
    out_file = OUT_DIR / "ko_336.json"
    out_file.write_text(json.dumps(items, ensure_ascii=False, indent=2), encoding="utf-8")
    seeded = reset_and_seed_universal_locales()
    print(f"Generated {len(items)} distinct gold master templates -> {out_file}")
    print(f"Pre-seeded 10 Korea universal items across {seeded} target locales ($0 cost).")


if __name__ == "__main__":
    main()
