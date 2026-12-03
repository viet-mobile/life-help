#!/usr/bin/env python3
"""
country_hybrid_366.py
Assembles full 366-item country living-guide files for any locale.
Supports both:
  - Gold v2 (266 master templates [100 univ + 166 inst w/ 120 factual vars] + 100 country-unique items = 366)
  - Legacy v1 (336 master templates [20 vars] + 30 country-unique items = 366)

Saves:
  public/daily-tips/countries/{slug}/ko.json (366-item array with topic-specific official relatedHref)
  public/daily-tips/countries/{slug}/{locale}.json (optional legacy 366-key dict)
"""

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TPL_DIR = ROOT / "public" / "daily-tips" / "templates"
TPL_266_DIR = ROOT / "public" / "daily-tips" / "templates_266"
PUB = ROOT / "public" / "daily-tips" / "countries"
FIELDS = ("title", "summary", "principle", "example", "actionItem")

STATIC_HREFS = {
    "who_url": "https://www.who.int",
    "iata_url": "https://www.iatatravelcentre.com",
}


def resolve_tpl_href(link_type: str, vars_map: dict[str, str], default_portal: str) -> str:
    if link_type in STATIC_HREFS:
        return STATIC_HREFS[link_type]
    val = vars_map.get(link_type, "").strip()
    if val.startswith("http://") or val.startswith("https://"):
        return val
    return default_portal


def render_template_item(tpl: dict, vars_map: dict[str, str]) -> dict[str, str]:
    out: dict[str, str] = {}
    for f in FIELDS:
        txt = str(tpl.get(f, ""))
        for k, v in vars_map.items():
            txt = txt.replace(f"{{{k}}}", v)
        out[f] = txt
    return out


def assemble_country_locale(slug: str, locale: str, write_legacy_overlay: bool = True) -> int:
    cdir = PUB / slug
    profile_ko = json.loads((cdir / "profile_ko.json").read_text(encoding="utf-8"))
    portal = str(profile_ko.get("portal") or profile_ko.get("vars", {}).get("portal") or f"https://{slug}.life.help")

    is_v2 = isinstance(profile_ko.get("unique_100"), list) and len(profile_ko["unique_100"]) == 100
    unique_list = profile_ko["unique_100"][:100] if is_v2 else profile_ko["unique_30"][:30]

    if locale == "ko":
        tpl_file = TPL_DIR / ("ko_266.json" if is_v2 else "ko_336.json")
        tpls = json.loads(tpl_file.read_text(encoding="utf-8"))
        vars_map = profile_ko["vars"]
        items = []
        idx = 0
        for t in tpls:
            idx += 1
            rendered = render_template_item(t, vars_map)
            href = resolve_tpl_href(t.get("linkType", "portal"), vars_map, portal)
            items.append({
                "id": f"{slug}-l-{idx:03d}",
                "category": t["category"],
                **rendered,
                "relatedHref": href,
                "dayOfYear": idx,
            })
        for u in unique_list:
            idx += 1
            items.append({
                "id": f"{slug}-l-{idx:03d}",
                "category": u.get("category", "problem"),
                **{f: u[f] for f in FIELDS},
                "relatedHref": u.get("relatedHref", portal),
                "dayOfYear": idx,
            })
        (cdir / "ko.json").write_text(json.dumps(items, ensure_ascii=False, indent=2), encoding="utf-8")
        return len(items)

    prof_loc = json.loads((cdir / "profiles" / f"{locale}.json").read_text(encoding="utf-8"))
    vars_map = prof_loc["vars"]
    is_loc_v2 = is_v2 and isinstance(prof_loc.get("unique_100"), dict) and len(prof_loc["unique_100"]) >= 100
    tpl_ko = json.loads((TPL_DIR / ("ko_266.json" if is_loc_v2 else "ko_336.json")).read_text(encoding="utf-8"))
    tpl_map = json.loads(((TPL_266_DIR if is_loc_v2 else TPL_DIR) / f"{locale}.json").read_text(encoding="utf-8"))
    unique_map = prof_loc["unique_100"] if is_loc_v2 else prof_loc["unique_30"]
    u_src_list = profile_ko["unique_100"][:100] if is_loc_v2 else profile_ko["unique_30"][:30]

    assembled: dict[str, dict[str, str]] = {}
    idx = 0
    for t in tpl_ko:
        idx += 1
        tid = t["id"]
        assembled[f"{slug}-l-{idx:03d}"] = render_template_item(tpl_map[tid], vars_map)
    for u in u_src_list:
        idx += 1
        uid = u["id"]
        assembled[f"{slug}-l-{idx:03d}"] = {f: unique_map[uid][f] for f in FIELDS}

    if write_legacy_overlay:
        (cdir / f"{locale}.json").write_text(
            json.dumps(assembled, ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8",
        )
    return len(assembled)


if __name__ == "__main__":
    if len(sys.argv) >= 3:
        n = assemble_country_locale(sys.argv[1], sys.argv[2])
        print(f"Assembled {sys.argv[1]}/{sys.argv[2]}.json ({n} items)")
