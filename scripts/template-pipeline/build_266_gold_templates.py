#!/usr/bin/env python3
"""
build_266_gold_templates.py
Builds the gold-standard 266-item Master Template Bank (100 Universal + 166 Institutional with 120 factual vars):
  - public/daily-tips/templates/ko_266.json
  - public/daily-tips/templates_266/{88}.json (pre-seeds the 100 universal items from templates/{88}.json at $0 cost!)
"""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(Path(__file__).resolve().parent))
from schema_120_vars import ALL_120_VARS
from templates_166_inst import INST_166_TEMPLATES

TPL_OLD_DIR = ROOT / "public" / "daily-tips" / "templates"
TPL_266_DIR = ROOT / "public" / "daily-tips" / "templates_266"
FIELDS = ("title", "summary", "principle", "example", "actionItem")

# 100 universally valid items from ko_336.json whose 88-language translations are 100% reusable ($0 cost)
UNIVERSAL_100_OLD_IDS = [
    # Health, Science & Everyday Safety (25)
    "tpl-157", "tpl-158", "tpl-159", "tpl-160", "tpl-161",
    "tpl-162", "tpl-163", "tpl-164", "tpl-165", "tpl-166",
    "tpl-167", "tpl-168", "tpl-134", "tpl-136", "tpl-138",
    "tpl-139", "tpl-141", "tpl-144", "tpl-146", "tpl-148",
    "tpl-149", "tpl-151", "tpl-152", "tpl-153", "tpl-154",
    # Finance & Anti-Fraud (20)
    "tpl-006", "tpl-014", "tpl-015", "tpl-016", "tpl-018",
    "tpl-019", "tpl-022", "tpl-026", "tpl-029", "tpl-031",
    "tpl-032", "tpl-034", "tpl-036", "tpl-037", "tpl-038",
    "tpl-040", "tpl-042", "tpl-209", "tpl-210", "tpl-233",
    # Saving & Practical Living (20)
    "tpl-044", "tpl-046", "tpl-049", "tpl-050", "tpl-051",
    "tpl-052", "tpl-056", "tpl-058", "tpl-062", "tpl-063",
    "tpl-064", "tpl-067", "tpl-069", "tpl-070", "tpl-071",
    "tpl-075", "tpl-076", "tpl-077", "tpl-080", "tpl-083",
    # Travel & Safety (15)
    "tpl-175", "tpl-180", "tpl-182", "tpl-183", "tpl-190",
    "tpl-195", "tpl-196", "tpl-200", "tpl-201", "tpl-206",
    "tpl-207", "tpl-238", "tpl-239", "tpl-240", "tpl-247",
    # Shopping & Energy Habits (20)
    "tpl-250", "tpl-255", "tpl-256", "tpl-257", "tpl-258",
    "tpl-260", "tpl-264", "tpl-265", "tpl-267", "tpl-269",
    "tpl-270", "tpl-272", "tpl-274", "tpl-276", "tpl-280",
    "tpl-296", "tpl-303", "tpl-308", "tpl-317", "tpl-323",
]
assert len(UNIVERSAL_100_OLD_IDS) == 100
assert len(set(UNIVERSAL_100_OLD_IDS)) == 100


def main():
    ko_336 = {x["id"]: x for x in json.loads((TPL_OLD_DIR / "ko_336.json").read_text(encoding="utf-8"))}

    ko_266: list[dict] = []
    old_to_new: dict[str, str] = {}

    for idx, old_id in enumerate(UNIVERSAL_100_OLD_IDS, 1):
        src = ko_336[old_id]
        new_id = f"tpl-{idx:03d}"
        old_to_new[old_id] = new_id
        ko_266.append({
            "id": new_id,
            "tier": "universal",
            "category": src["category"],
            "linkType": src.get("linkType", "gov_url"),
            **{f: src[f] for f in FIELDS},
        })

    for tid, cat, link_type, title, summary, principle, example, action_item in INST_166_TEMPLATES:
        ko_266.append({
            "id": tid,
            "tier": "institutional",
            "category": cat,
            "linkType": link_type,
            "title": title,
            "summary": summary,
            "principle": principle,
            "example": example,
            "actionItem": action_item,
        })

    assert len(ko_266) == 266
    (TPL_OLD_DIR / "ko_266.json").write_text(json.dumps(ko_266, ensure_ascii=False, indent=2), encoding="utf-8")

    # Pre-seed the 100 universal items across all 88 existing language files ($0)
    TPL_266_DIR.mkdir(parents=True, exist_ok=True)
    seeded_total = 0
    for f in sorted(TPL_OLD_DIR.glob("*.json")):
        if f.name in ("ko_336.json", "ko_266.json"):
            continue
        loc = f.stem
        old_data = json.loads(f.read_text(encoding="utf-8"))
        out_path = TPL_266_DIR / f"{loc}.json"
        existing_266 = json.loads(out_path.read_text(encoding="utf-8")) if out_path.exists() else {}
        for old_id, new_id in old_to_new.items():
            if new_id not in existing_266 and old_id in old_data:
                existing_266[new_id] = old_data[old_id]
        ordered = {x["id"]: existing_266[x["id"]] for x in ko_266 if x["id"] in existing_266}
        out_path.write_text(json.dumps(ordered, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        seeded_total += len(ordered)

    print(f"Built ko_266.json (100 universal + 166 institutional = 266 templates, 120 vars)")
    print(f"Pre-seeded {seeded_total}/8800 universal items across 88 languages ($0 cost).")


if __name__ == "__main__":
    main()
