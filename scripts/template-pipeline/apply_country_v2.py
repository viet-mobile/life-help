#!/usr/bin/env python3
"""
apply_country_v2.py
Validates and applies curated Gold v2 data (100 factual vars + 70 unique items u-031..u-100)
to public/daily-tips/countries/{slug}/profile_ko.json and re-assembles ko.json (366 items).
"""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
sys.path.insert(0, str(ROOT / "scripts"))
sys.path.insert(0, str(ROOT / "scripts" / "template-pipeline"))
from schema_120_vars import ALL_120_VARS, URL_VARS
from country_hybrid_366 import assemble_country_locale

PUB = ROOT / "public" / "daily-tips" / "countries"
TPL_266_KO = ROOT / "public" / "daily-tips" / "templates" / "ko_266.json"
FIELDS = ("title", "summary", "principle", "example", "actionItem")
CATEGORIES = ("wealth", "saving", "career", "health", "travel", "problem", "shopping", "energy")


def apply_country_v2(slug: str, factual_100_vars: dict[str, str], unique_70: list[dict]) -> int:
    pfile = PUB / slug / "profile_ko.json"
    if not pfile.exists():
        raise FileNotFoundError(f"Missing {pfile}")
    pk = json.loads(pfile.read_text(encoding="utf-8"))

    merged_vars = {**pk.get("vars", {}), **factual_100_vars}
    missing_v = [k for k in ALL_120_VARS if not isinstance(merged_vars.get(k), str) or not merged_vars[k].strip()]
    if missing_v:
        raise ValueError(f"[{slug}] Missing vars: {missing_v}")
    for uk in URL_VARS:
        if not merged_vars[uk].startswith("http"):
            raise ValueError(f"[{slug}] Invalid URL {uk}: {merged_vars[uk]}")

    tpl_titles = {x["title"] for x in json.loads(TPL_266_KO.read_text(encoding="utf-8"))}
    base_30 = list(pk.get("unique_30") or [])[:30]
    assert len(base_30) == 30, f"[{slug}] Expected 30 base unique items, got {len(base_30)}"
    assert len(unique_70) == 70, f"[{slug}] Expected 70 new unique items, got {len(unique_70)}"

    full_100 = list(base_30)
    seen_titles = {u["title"] for u in base_30}
    default_gov = merged_vars["gov_url"]

    for idx, raw in enumerate(unique_70, 31):
        uid = f"u-{idx:03d}"
        if isinstance(raw, (tuple, list)) and len(raw) == 7:
            raw = {
                "category": raw[0], "title": raw[1], "summary": raw[2],
                "principle": raw[3], "example": raw[4], "actionItem": raw[5], "relatedHref": raw[6],
            }
        cat = raw.get("category", "problem")
        if cat not in CATEGORIES:
            raise ValueError(f"[{slug}] Invalid category {cat} in {uid}")
        item = {"id": uid, "category": cat}
        for f in FIELDS:
            val = raw.get(f, "").strip()
            if not val:
                raise ValueError(f"[{slug}] Empty {f} in {uid}")
            item[f] = val
        if item["title"] in seen_titles or item["title"] in tpl_titles:
            raise ValueError(f"[{slug}] Duplicate title in {uid}: {item['title']}")
        seen_titles.add(item["title"])
        href = raw.get("relatedHref", default_gov).strip()
        if not href.startswith("http"):
            href = default_gov
        item["relatedHref"] = href
        full_100.append(item)

    pk["vars"] = merged_vars
    pk["unique_100"] = full_100
    pfile.write_text(json.dumps(pk, ensure_ascii=False, indent=2), encoding="utf-8")
    n = assemble_country_locale(slug, "ko", write_legacy_overlay=False)
    return n
